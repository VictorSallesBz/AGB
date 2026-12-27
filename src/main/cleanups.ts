import { ipcMain, shell } from "electron"
import fs from "original-fs"
import path from "path"
import { promisify } from "util"
import log from "electron-log"
import { executePowerShell } from "@main/powershell"

console.log = log.log
console.error = log.error
console.warn = log.warn

// original-fs: Electron's own fs opens .asar files as if they were folders.
const fsp = fs.promises
const realpath = promisify(fs.realpath.native)

export interface SweepOptions {
  /** Leaves files changed or created more recently than this alone (installers in progress). */
  minAgeHours?: number
  /** Only files directly inside the folder whose name matches. */
  match?: RegExp
}

export interface SweepTarget extends SweepOptions {
  folder: string
}

export interface SweepResult {
  bytes: number
  failed: number
}

export interface CleanupResult {
  success: boolean
  freed: number
  /** Items in use or without permission, left where they were. */
  skipped: number
  error?: string
}

/**
 * Measures or deletes the content of a folder, never the folder itself. Symbolic links and
 * junctions are not followed, so nothing outside the folder is touched.
 */
export async function sweep(
  { folder, minAgeHours = 0, match }: SweepTarget,
  remove: boolean,
): Promise<SweepResult> {
  const result: SweepResult = { bytes: 0, failed: 0 }
  const limit = Date.now() - minAgeHours * 60 * 60 * 1000

  const visit = async (dir: string, isRoot: boolean): Promise<void> => {
    let entries: fs.Dirent[]
    try {
      entries = await fsp.readdir(dir, { withFileTypes: true })
    } catch (error: any) {
      if (error.code !== "ENOENT") result.failed++
      return
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isSymbolicLink()) continue
      if (entry.isDirectory()) {
        if (!match) await visit(full, false)
        continue
      }
      if (match && !match.test(entry.name)) continue
      try {
        const stat = await fsp.lstat(full)
        if (minAgeHours > 0 && Math.max(stat.mtimeMs, stat.birthtimeMs) > limit) continue
        if (remove) await fsp.rm(full, { force: true })
        result.bytes += stat.size
      } catch {
        result.failed++
      }
    }
    // Fails when something was left inside, which is expected.
    if (remove && !isRoot) await fsp.rmdir(dir).catch(() => undefined)
  }

  await visit(folder, true)
  return result
}

const env = (name: string): string => process.env[name] ?? ""
const local = (...parts: string[]): string => path.join(env("LOCALAPPDATA"), ...parts)
const roaming = (...parts: string[]): string => path.join(env("APPDATA"), ...parts)
const windows = (...parts: string[]): string => path.join(env("SystemRoot"), ...parts)

async function subfolders(dir: string): Promise<string[]> {
  try {
    const entries = await fsp.readdir(dir, { withFileTypes: true })
    return entries.filter((entry) => entry.isDirectory()).map((entry) => path.join(dir, entry.name))
  } catch {
    return []
  }
}

/** Every profile of each browser, cache folders only (no cookies, logins or history). */
export async function browserCacheFolders(): Promise<string[]> {
  const chromium = [
    local("Google", "Chrome", "User Data"),
    local("Microsoft", "Edge", "User Data"),
    local("BraveSoftware", "Brave-Browser", "User Data"),
    local("Vivaldi", "User Data"),
  ]
  const profiles = (await Promise.all(chromium.map(subfolders)))
    .flat()
    .filter((dir) => /^(Default|Profile \d+|Guest Profile)$/.test(path.basename(dir)))
  for (const name of ["Opera Stable", "Opera GX Stable"]) {
    for (const base of [roaming("Opera Software", name), local("Opera Software", name)]) {
      profiles.push(base, path.join(base, "Default"))
    }
  }
  const firefox = await subfolders(local("Mozilla", "Firefox", "Profiles"))
  return [
    ...profiles.flatMap((dir) => [
      path.join(dir, "Cache", "Cache_Data"),
      path.join(dir, "Code Cache"),
      path.join(dir, "GPUCache"),
    ]),
    ...firefox.flatMap((dir) => [path.join(dir, "cache2"), path.join(dir, "startupCache")]),
  ]
}

const folders = (list: string[], options: SweepOptions = {}): SweepTarget[] =>
  list.map((folder) => ({ folder, ...options }))

type FileCleanup = {
  targets: () => Promise<SweepTarget[]> | SweepTarget[]
  /** Services holding the files, stopped during the cleanup and started again afterwards. */
  services?: string[]
}

const FILE_CLEANUPS: Record<string, FileCleanup> = {
  temp: {
    targets: () =>
      folders([...new Set([windows("Temp"), env("TEMP"), local("Temp")])].filter(Boolean), {
        minAgeHours: 24,
      }),
  },
  prefetch: { targets: () => folders([windows("Prefetch")]) },
  "windows-update": {
    targets: () => folders([windows("SoftwareDistribution", "Download")]),
    services: ["wuauserv", "BITS"],
  },
  thumbnails: {
    targets: () => [
      { folder: local("Microsoft", "Windows", "Explorer"), match: /^thumbcache_.*\.db$/i },
    ],
  },
  errorreports: {
    targets: () =>
      folders([
        local("CrashDumps"),
        local("Microsoft", "Windows", "WER", "ReportArchive"),
        local("Microsoft", "Windows", "WER", "ReportQueue"),
        path.join(env("ProgramData"), "Microsoft", "Windows", "WER", "ReportArchive"),
        path.join(env("ProgramData"), "Microsoft", "Windows", "WER", "ReportQueue"),
        windows("Minidump"),
      ]),
  },
  shadercache: {
    targets: () =>
      folders([
        local("D3DSCache"),
        local("NVIDIA", "DXCache"),
        local("NVIDIA", "GLCache"),
        path.join(
          env("USERPROFILE"),
          "AppData",
          "LocalLow",
          "NVIDIA",
          "PerDriverVersion",
          "DXCache",
        ),
        roaming("NVIDIA", "ComputeCache"),
        local("AMD", "DxCache"),
        local("AMD", "DxcCache"),
        local("AMD", "GLCache"),
        local("AMD", "VkCache"),
        local("Intel", "ShaderCache"),
        path.join(env("ProgramFiles(x86)"), "Steam", "steamapps", "shadercache"),
      ]),
  },
  browsercache: { targets: async () => folders(await browserCacheFolders()) },
}

async function sweepAll(cleanup: FileCleanup, remove: boolean): Promise<SweepResult> {
  const total: SweepResult = { bytes: 0, failed: 0 }
  const seen = new Set<string>()
  for (const target of await cleanup.targets()) {
    // An environment variable that is missing would leave a relative path.
    if (!path.isAbsolute(target.folder)) continue
    // TEMP is often the short (8.3) name of a folder that is also listed by its long name.
    const real = await realpath(target.folder).catch(() => null)
    if (!real || seen.has(real.toLowerCase())) continue
    seen.add(real.toLowerCase())
    const { bytes, failed } = await sweep({ ...target, folder: real }, remove)
    total.bytes += bytes
    total.failed += failed
  }
  return total
}

const psNames = (names: string[]): string => names.map((name) => `'${name}'`).join(", ")

async function withServicesStopped<T>(services: string[], action: () => Promise<T>): Promise<T> {
  const stopped = await executePowerShell({
    script: `
$ErrorActionPreference = 'Stop'
foreach ($service in @(Get-Service -Name ${psNames(services)} | Where-Object Status -eq 'Running')) {
  Stop-Service -Name $service.Name -Force
  $service.Name
}`,
    name: "stop-services",
    strict: true,
  })
  const running = (stopped.output ?? "").split(/\r?\n/).filter((name) => services.includes(name))
  try {
    if (!stopped.success) throw new Error(stopped.error)
    return await action()
  } finally {
    if (running.length > 0) {
      await executePowerShell({
        script: `Start-Service -Name ${psNames(running)}`,
        name: "start-services",
        strict: true,
      })
    }
  }
}

const RECYCLE_BIN_SIZE = `
$items = (New-Object -ComObject Shell.Application).Namespace(0xA).Items()
$sum = 0
foreach ($item in $items) { $sum += [int64]$item.ExtendedProperty('Size') }
$sum`

const EMPTY_RECYCLE_BIN = `
$before = & { ${RECYCLE_BIN_SIZE} }
if ((New-Object -ComObject Shell.Application).Namespace(0xA).Items().Count -gt 0) {
  Clear-RecycleBin -Force -ErrorAction Stop
}
$after = & { ${RECYCLE_BIN_SIZE} }
$before - $after`

/**
 * Only processes without a window are touched. Trimming a game or the app in use makes it read its
 * memory back from disk, which is a stutter and not a gain.
 */
const TRIM_MEMORY = `
Add-Type -Namespace AGB -Name Memory -MemberDefinition '[DllImport("psapi.dll")] public static extern bool EmptyWorkingSet(IntPtr process);'
$withWindow = @(Get-Process | Where-Object { $_.MainWindowHandle -ne 0 } | ForEach-Object { $_.ProcessName })
$skip = $withWindow + @('Idle', 'System', 'Registry', 'Memory Compression', 'smss', 'csrss', 'wininit', 'winlogon', 'services', 'lsass', 'svchost', 'dwm', 'explorer', 'audiodg', 'MsMpEng', 'agb', 'electron', 'powershell', 'vgc', 'vgtray', 'EasyAntiCheat', 'EasyAntiCheat_EOS', 'BEService', 'faceitservice')
$before = (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory
Get-Process | Where-Object { $skip -notcontains $_.ProcessName -and $_.WorkingSet64 -gt 30MB } | ForEach-Object {
  try { [void][AGB.Memory]::EmptyWorkingSet($_.Handle) } catch {}
}
Start-Sleep -Milliseconds 500
$after = (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory
[Math]::Max(0, ($after - $before) * 1024)`

async function readNumber(script: string, name: string): Promise<CleanupResult> {
  const result = await executePowerShell({ script, name, strict: true })
  const freed = Math.max(0, parseInt((result.output ?? "").trim(), 10) || 0)
  return { success: result.success, freed, skipped: 0, error: result.error }
}

/** Bytes that the cleanup would remove now, or null when there is no such number (memory). */
async function measure(id: string): Promise<number | null> {
  if (id === "recyclebin") return (await readNumber(RECYCLE_BIN_SIZE, "size-recyclebin")).freed
  if (!Object.hasOwn(FILE_CLEANUPS, id)) return null
  return (await sweepAll(FILE_CLEANUPS[id], false)).bytes
}

async function run(id: string): Promise<CleanupResult> {
  if (id === "recyclebin") return readNumber(EMPTY_RECYCLE_BIN, "cleanup-recyclebin")
  if (id === "ramstandby") return readNumber(TRIM_MEMORY, "cleanup-memory")
  if (!Object.hasOwn(FILE_CLEANUPS, id)) {
    return { success: false, freed: 0, skipped: 0, error: `Unknown cleanup: ${id}` }
  }
  const cleanup = FILE_CLEANUPS[id]
  try {
    const sweepNow = (): Promise<SweepResult> => sweepAll(cleanup, true)
    const { bytes, failed } = cleanup.services
      ? await withServicesStopped(cleanup.services, sweepNow)
      : await sweepNow()
    return { success: bytes > 0 || failed === 0, freed: bytes, skipped: failed }
  } catch (error: any) {
    return { success: false, freed: 0, skipped: 0, error: error.message }
  }
}

const STORAGE_SENSE_KEY =
  "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\StorageSense\\Parameters\\StoragePolicy"

async function getStorageSense(): Promise<boolean> {
  const result = await executePowerShell({
    script: `(Get-ItemProperty -Path '${STORAGE_SENSE_KEY}' -Name '01' -ErrorAction SilentlyContinue).'01'`,
    name: "get-storage-sense",
  })
  return result.output?.trim() === "1"
}

export const setupCleanupHandlers = (): void => {
  ipcMain.handle("cleanup:size", (_event, id: unknown) => measure(String(id)))
  ipcMain.handle("cleanup:run", (_event, id: unknown) => run(String(id)))
  ipcMain.handle("storage-sense:get", getStorageSense)
  ipcMain.handle("storage-sense:set", async (_event, enabled: unknown) => {
    const { success, error } = await executePowerShell({
      script: `
$ErrorActionPreference = 'Stop'
$path = '${STORAGE_SENSE_KEY}'
if (-not (Test-Path $path)) { New-Item -Path $path -Force | Out-Null }
Set-ItemProperty -Path $path -Name '01' -Value ${enabled === true ? 1 : 0} -Type DWord`,
      name: "set-storage-sense",
      strict: true,
    })
    return { success, error }
  })
  ipcMain.handle("storage-sense:open-settings", () =>
    shell.openExternal("ms-settings:storagesense"),
  )
}
