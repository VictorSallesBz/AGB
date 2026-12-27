import os from "os"
import { app, ipcMain, shell } from "electron"
import si from "systeminformation"
import { execFile } from "child_process"
import util from "util"
import fs from "fs"
import path from "path"
import log from "electron-log"
import { executePowerShell, psQuote } from "@main/powershell"
import { detectGPU, clearGpuCache } from "@main/gpu"
import { mainWindow } from "@main/windowState"
import { TtlCache } from "@main/cache"
import type { DiskMetric, SystemInfo, SystemMetrics } from "../types"

const systemInfoCache = new TtlCache<SystemInfo>(5 * 60 * 1000)

const execFilePromise = util.promisify(execFile)

console.log = log.log
console.error = log.error
console.warn = log.warn

const runInline = async (command: string, timeout: number): Promise<string> => {
  const { stdout } = await execFilePromise(
    "powershell.exe",
    ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", command],
    { timeout, windowsHide: true },
  )
  return stdout.trim()
}

/** "2x 16 GB", or "1x 8 GB + 1x 16 GB" when the sticks differ. */
export function describeSticks(sizes: number[]): string {
  const inGb = sizes.map((bytes) => Math.round(bytes / 1024 ** 3))
  return [...new Set(inGb)]
    .map((size) => `${inGb.filter((other) => other === size).length}x ${size} GB`)
    .join(" + ")
}

// systeminformation shortens the processor name ("Gen Intel® Core™ i7-13700K").
const NAMES_SCRIPT = `
$systemDisk = try { Get-Partition -DriveLetter $env:SystemDrive[0] -ErrorAction Stop | Get-Disk | Get-PhysicalDisk } catch { $null }
ConvertTo-Json -Compress -InputObject @{
  laptop = (Get-CimInstance Win32_ComputerSystem).PCSystemType -eq 2
  hdd = [string]$systemDisk.MediaType -eq 'HDD'
  cpu = [string](Get-CimInstance Win32_Processor | Select-Object -First 1).Name
  version = [string](Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion').DisplayVersion
}`

interface Names {
  cpu?: string
  version?: string
  laptop?: boolean
  hdd?: boolean
}

async function readNames(): Promise<Names> {
  const { output } = await executePowerShell({ script: NAMES_SCRIPT, name: "system-names" })
  try {
    return JSON.parse((output ?? "").trim())
  } catch {
    return {}
  }
}

async function sendDiskInfo(): Promise<void> {
  try {
    const [diskLayout, fsSize, blockDevices] = await Promise.all([
      si.diskLayout(),
      si.fsSize(),
      si.blockDevices(),
    ])
    const systemDrive = (process.env.SystemDrive || "C:").toUpperCase()
    const system = fsSize.find((disk) => disk.mount.toUpperCase().startsWith(systemDrive))
    const block = blockDevices.find((b) => b.mount?.toUpperCase().startsWith(systemDrive))
    const primary = block
      ? diskLayout.find(
          (disk) =>
            disk.device?.toLowerCase() === block.device?.toLowerCase() ||
            (!!block.name && disk.name?.toLowerCase().includes(block.name.toLowerCase())),
        )
      : undefined
    const gb = (bytes: number): number => Math.round((bytes / 1024 ** 3) * 10) / 10

    mainWindow?.webContents.send("system-info-extra", {
      disk_model: primary?.name || primary?.device || "Storage",
      disk_size: system?.size ? `${gb(system.size)} GB` : "N/A",
      disks: fsSize.map((disk) => ({
        mount: disk.mount || disk.fs,
        size_gb: gb(disk.size),
        used_gb: gb(disk.used),
        free_gb: gb(disk.available ?? Math.max(0, disk.size - disk.used)),
        use_percent: Math.round(disk.use * 10) / 10,
      })),
    })
  } catch (error) {
    console.error("Failed to fetch disk info:", error)
  }
}

async function getSystemInfo(): Promise<SystemInfo> {
  const cached = systemInfoCache.get("systemInfo")
  if (cached) return cached

  const [names, cpu, osInfo, memLayout, gpu] = await Promise.all([
    readNames(),
    si.cpu(),
    si.osInfo(),
    si.memLayout(),
    detectGPU(),
  ])
  const sticks = (memLayout ?? []).filter((stick) => stick?.size > 0)

  const result: SystemInfo = {
    cpu_model: names.cpu?.replace(/\s+/g, " ").trim() || cpu.brand,
    cpu_cores: cpu.physicalCores || cpu.cores,
    cpu_threads: cpu.cores || os.cpus().length,
    is_laptop: names.laptop === true,
    system_drive_hdd: names.hdd === true,
    memory_total: os.totalmem(),
    memory_type: sticks[0]?.type || "",
    memory_clock: sticks[0]?.clockSpeed || undefined,
    memory_slots_used: sticks.length,
    // Windows only tells which sticks are installed, not in how many channels they run.
    memory_sticks_detail: describeSticks(sticks.map((stick) => stick.size)),
    os: osInfo.distro || "Windows",
    os_version: names.version || "",
    gpu_model: gpu.model,
    vram: gpu.vram,
    hasGPU: gpu.hasGPU,
    isNvidia: gpu.isNvidia,
    isAmd: gpu.isAmd,
    integrated_gpu: gpu.integratedModel,
    hasIntegratedGPU: gpu.hasIntegratedGPU,
  }
  systemInfoCache.set("systemInfo", result)
  void sendDiskInfo()
  return result
}

async function restartSystem(): Promise<{ success: boolean; error?: string }> {
  try {
    await execFilePromise("shutdown.exe", ["/r", "/t", "0"], { windowsHide: true })
    return { success: true }
  } catch (error: any) {
    console.error("Failed to restart system:", error)
    return { success: false, error: error.message }
  }
}

let adminStatus: Promise<boolean> | null = null

/**
 * A process never gains or loses elevation while it runs, so this is asked only once.
 * fltmc only runs for administrators. Starting PowerShell for this can take longer than any
 * reasonable limit on a busy computer, and the answer would wrongly be "no".
 */
export function getAdminStatus(): Promise<boolean> {
  adminStatus ??= execFilePromise(
    path.join(process.env.SystemRoot || "C:\\Windows", "System32", "fltmc.exe"),
    [],
    { windowsHide: true },
  ).then(
    () => true,
    (error) => {
      if (typeof error.code !== "number") {
        console.error("Could not check administrator rights:", error)
        adminStatus = null
      }
      return false
    },
  )
  return adminStatus
}

async function clearAgbCache(): Promise<{ success: boolean; error?: string }> {
  systemInfoCache.clear()
  clearGpuCache()
  const errors: string[] = []
  for (const name of ["scripts", "logs", "icon-cache"]) {
    const folder = path.join(app.getPath("userData"), name)
    const files = await fs.promises.readdir(folder).catch(() => [] as string[])
    for (const file of files) {
      const full = path.join(folder, file)
      try {
        // The current log is in use: it is emptied instead of deleted.
        if (name === "logs") await fs.promises.truncate(full)
        else await fs.promises.rm(full, { recursive: true, force: true })
      } catch (error: any) {
        errors.push(`${file}: ${error.message}`)
      }
    }
  }
  return errors.length === 0 ? { success: true } : { success: false, error: errors.join("; ") }
}

async function openLogFolder(): Promise<{ success: boolean; error?: string }> {
  const folder = path.join(app.getPath("userData"), "logs")
  if (!fs.existsSync(folder)) return { success: false, error: "There are no logs yet." }
  const error = await shell.openPath(folder)
  return error ? { success: false, error } : { success: true }
}

// Temperature and disks in one process: this runs every few seconds while the dashboard is open.
const COUNTERS_COMMAND =
  "$t = Get-CimInstance Win32_PerfFormattedData_Counters_ThermalZoneInformation -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty HighPrecisionTemperature; " +
  "$d = @(Get-CimInstance Win32_PerfFormattedData_PerfDisk_LogicalDisk -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^[A-Z]:' } | Select-Object Name, PercentDiskTime, DiskReadBytesPerSec, DiskWriteBytesPerSec); " +
  "ConvertTo-Json -Compress -InputObject @{ temperature = $t; disks = $d }"

export function parseCounters(output: string): {
  temperature: number | null
  disks: Record<string, DiskMetric>
} {
  const parsed = JSON.parse(output)
  const celsius = Math.round(Number(parsed.temperature) / 10 - 273.15)
  const disks: Record<string, DiskMetric> = {}
  for (const disk of [parsed.disks ?? []].flat()) {
    if (!disk?.Name) continue
    disks[String(disk.Name).toUpperCase()] = {
      activity: Math.min(100, Math.max(0, Math.round(Number(disk.PercentDiskTime) || 0))),
      readSpeedSec: Number(disk.DiskReadBytesPerSec) || 0,
      writeSpeedSec: Number(disk.DiskWriteBytesPerSec) || 0,
    }
  }
  return { temperature: celsius > 0 && celsius < 125 ? celsius : null, disks }
}

type GpuMetrics = { usage: number | null; temperature: number | null }

async function readNvidiaMetrics(): Promise<GpuMetrics> {
  const { stdout } = await execFilePromise(
    "nvidia-smi",
    ["--query-gpu=utilization.gpu,temperature.gpu", "--format=csv,noheader,nounits"],
    { timeout: 2500, windowsHide: true },
  )
  const [usage, temperature] = stdout
    .trim()
    .split(/\r?\n/)[0]
    .split(",")
    .map((value) => parseFloat(value))
  return {
    usage: Number.isFinite(usage) ? Math.round(usage) : null,
    temperature: Number.isFinite(temperature) ? Math.round(temperature) : null,
  }
}

async function getSystemMetrics(): Promise<SystemMetrics> {
  const noGpu: GpuMetrics = { usage: null, temperature: null }
  const { isNvidia } = await detectGPU()
  const [load, mem, counters, gpu] = await Promise.all([
    si.currentLoad(),
    si.mem(),
    runInline(COUNTERS_COMMAND, 8000)
      .then(parseCounters)
      .catch(() => ({ temperature: null, disks: {} })),
    isNvidia ? readNvidiaMetrics().catch(() => noGpu) : noGpu,
  ])
  return {
    cpu_usage: Math.round(load.currentLoad * 10) / 10,
    cpu_temp: counters.temperature,
    gpu_usage: gpu.usage,
    gpu_temp: gpu.temperature,
    memory_usage: Math.round((mem.active / mem.total) * 1000) / 10,
    memory_used_gb: Math.round((mem.active / 1024 ** 3) * 10) / 10,
    disk_metrics: counters.disks,
  }
}

/** Marks an instance that already went through the permission request, so it never asks in a loop. */
const ELEVATED_ARG = "--elevated"

/**
 * The executable must not require administrator rights in its manifest: the sandboxed processes of
 * Chromium use the same file, and on accounts without a split token (built-in Administrator, for
 * example) Windows refuses to start them, so the app would close without showing a window.
 * Returns true when an elevated instance took over and this one is ending.
 */
export async function elevateOnStart(): Promise<boolean> {
  if (!app.isPackaged || process.argv.includes(ELEVATED_ARG)) return false
  if (await getAdminStatus()) return false
  return (await relaunchAsAdmin()).success
}

export async function relaunchAsAdmin(): Promise<{ success: boolean }> {
  const appArgs = app.isPackaged ? [ELEVATED_ARG] : [`"${app.getAppPath()}"`]
  const args = ` -ArgumentList ${appArgs.map(psQuote).join(", ")}`
  // The new instance starts before this one ends, and would close itself if the lock were held.
  app.releaseSingleInstanceLock()
  const result = await executePowerShell({
    script: `Start-Process -FilePath ${psQuote(process.execPath)}${args} -Verb RunAs -ErrorAction Stop`,
    name: "relaunch-as-admin",
    strict: true,
  })
  if (!result.success) {
    console.warn("Not relaunched as administrator:", result.error)
    app.requestSingleInstanceLock()
    return { success: false }
  }
  app.exit(0)
  return { success: true }
}

export const setupSystemHandlers = (): void => {
  ipcMain.handle("restart", restartSystem)
  ipcMain.handle("open-log-folder", openLogFolder)
  ipcMain.handle("clear-agb-cache", clearAgbCache)
  ipcMain.handle("get-system-info", getSystemInfo)
  ipcMain.handle("get-system-metrics", getSystemMetrics)
  ipcMain.handle("get-user-name", () => os.userInfo().username)
  ipcMain.handle("get-admin-status", getAdminStatus)
  ipcMain.handle("relaunch-as-admin", relaunchAsAdmin)
  console.log("[AGB main/system.ts]: System handlers setup complete")
}
