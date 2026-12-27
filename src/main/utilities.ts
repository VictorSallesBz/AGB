import { app, dialog, ipcMain, shell } from "electron"
import fs from "fs"
import path from "path"
import log from "electron-log"
import { executePowerShell, psQuote } from "@main/powershell"
import { mainWindow } from "@main/windowState"

console.log = log.log
console.error = log.error
console.warn = log.warn

export interface UtilityResult {
  success: boolean
  cancelled?: boolean
  error?: string
  /** Raw facts for the utilities that show a report; the text is written by the UI. */
  report?: any
}

/** Opens a window that stays open, so the user can follow a long command and read its result. */
const inConsole = (command: string): string =>
  `Start-Process powershell.exe -WorkingDirectory "$env:SystemRoot\\System32" -ArgumentList '-NoProfile', '-NoExit', '-Command', ${psQuote(command)} -ErrorAction Stop`

const SCRIPTS: Record<string, string> = {
  "System Information": "Start-Process msinfo32.exe -ErrorAction Stop",
  "Graphics Driver": `
$ErrorActionPreference = 'Stop'
$gpus = @(Get-PnpDevice -Class Display -Status OK)
foreach ($gpu in $gpus) {
  try {
    Disable-PnpDevice -InstanceId $gpu.InstanceId -Confirm:$false
    Start-Sleep -Seconds 1
  } finally {
    # A display adapter must never stay disabled, whatever happened above.
    Enable-PnpDevice -InstanceId $gpu.InstanceId -Confirm:$false
  }
}`,
  "Restart Windows Explorer": `
Stop-Process -Name explorer -Force -ErrorAction Stop
Start-Sleep -Seconds 2
if (-not (Get-Process -Name explorer -ErrorAction SilentlyContinue)) { Start-Process explorer.exe }`,
  "Windows Search and UI": `
$ErrorActionPreference = 'Stop'
Restart-Service -Name WSearch -Force
Stop-Process -Name SearchHost, StartMenuExperienceHost, ShellExperienceHost -Force -ErrorAction SilentlyContinue`,
  "Renew IP Connection": `
ipconfig /release | Out-Null
Start-Sleep -Seconds 1
ipconfig /renew | Out-Null
$connected = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' }
if (-not $connected) { throw 'No address was received from the router.' }`,
  "Fix Bluetooth": "Restart-Service -Name bthserv -Force -ErrorAction Stop",
  "Restart Audio Service": "Restart-Service -Name Audiosrv -Force -ErrorAction Stop",
  "Network Reset": `
foreach ($arguments in @(@('winsock', 'reset'), @('int', 'ip', 'reset'))) {
  $output = netsh @arguments
  # "int ip reset" returns 1 on some systems because of one protected key, after resetting the rest.
  if ($LASTEXITCODE -ne 0 -and $arguments[0] -eq 'winsock') { throw ($output -join ' ') }
}`,
  "System File Checker": inConsole("sfc.exe /scannow"),
  "DISM Health Restore": inConsole("dism.exe /online /cleanup-image /restorehealth"),
  "Check Disk": inConsole("chkdsk.exe $env:SystemDrive /scan"),
}

const TIMER_SCRIPT = `
Add-Type -TypeDefinition @'
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading;
public static class AGBTimer {
  [DllImport("winmm.dll")] static extern uint timeBeginPeriod(uint period);
  [DllImport("winmm.dll")] static extern uint timeEndPeriod(uint period);
  [DllImport("ntdll.dll")] static extern int NtQueryTimerResolution(out uint min, out uint max, out uint current);
  public static double Resolution() {
    uint min, max, current;
    NtQueryTimerResolution(out min, out max, out current);
    return current / 10000.0;
  }
  public static double[] Sample(int count) {
    var results = new double[count];
    timeBeginPeriod(1);
    try {
      for (int i = -5; i < count; i++) {
        long start = Stopwatch.GetTimestamp();
        Thread.Sleep(1);
        double ms = (Stopwatch.GetTimestamp() - start) * 1000.0 / Stopwatch.Frequency;
        if (i >= 0) results[i] = ms;
      }
    } finally { timeEndPeriod(1); }
    return results;
  }
}
'@
$cpu = Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1
$plan = ''
if ("$(powercfg /getactivescheme)" -match '\\((.+)\\)') { $plan = $matches[1] }
$resolution = [AGBTimer]::Resolution()
$samples = [AGBTimer]::Sample(200) | Sort-Object
$devices = @(Get-PnpDevice -PresentOnly -ErrorAction SilentlyContinue | Where-Object { $_.Status -in 'Error', 'Degraded' } | ForEach-Object {
  @{ name = [string]($_.FriendlyName, $_.Class, $_.InstanceId | Where-Object { $_ } | Select-Object -First 1); status = [string]$_.Status }
})
ConvertTo-Json -Compress -Depth 4 -InputObject @{
  cpu = [string]$cpu.Name
  vendor = [string]$cpu.Manufacturer
  powerPlan = $plan
  resolutionMs = $resolution
  averageMs = ($samples | Measure-Object -Average).Average
  p99Ms = $samples[197]
  worstMs = $samples[199]
  devices = $devices
}`

const ANTICHEAT_SCRIPT = `
$tpm = 'unknown'
try {
  $info = Get-CimInstance -Namespace root\\cimv2\\Security\\MicrosoftTpm -ClassName Win32_Tpm -ErrorAction Stop
  if (-not $info) { $tpm = 'missing' }
  elseif (-not $info.IsEnabled_InitialValue) { $tpm = 'disabled' }
  elseif ("$($info.SpecVersion)" -like '2.0*') { $tpm = 'ready' }
  else { $tpm = 'old' }
} catch {}
$secureBoot = 'unknown'
try { $secureBoot = if (Confirm-SecureBootUEFI -ErrorAction Stop) { 'on' } else { 'off' } }
catch [System.PlatformNotSupportedException] { $secureBoot = 'unsupported' }
catch {}
$guard = Get-CimInstance -Namespace root\\Microsoft\\Windows\\DeviceGuard -ClassName Win32_DeviceGuard -ErrorAction SilentlyContinue
$vbs = 'unknown'; $hvci = 'unknown'
if ($guard) {
  $vbs = switch ($guard.VirtualizationBasedSecurityStatus) { 2 { 'on' } 1 { 'pending' } default { 'off' } }
  $hvci = if ($guard.SecurityServicesRunning -contains 2) { 'on' } elseif ($guard.SecurityServicesConfigured -contains 2) { 'pending' } else { 'off' }
}
ConvertTo-Json -Compress -InputObject @{ tpm = $tpm; secureBoot = $secureBoot; vbs = $vbs; hvci = $hvci }`

async function runReport(script: string, name: string): Promise<UtilityResult> {
  const result = await executePowerShell({ script, name, strict: true })
  if (!result.success) return { success: false, error: result.error }
  try {
    return { success: true, report: JSON.parse((result.output ?? "").trim()) }
  } catch {
    return { success: false, error: "Could not read the result" }
  }
}

// --- Per-game settings -------------------------------------------------------------------------

const GPU_KEY = "HKCU:\\Software\\Microsoft\\DirectX\\UserGpuPreferences"
const LAYERS_KEY = "HKCU:\\Software\\Microsoft\\Windows NT\\CurrentVersion\\AppCompatFlags\\Layers"
const FSO_FLAG = "DISABLEDXMAXIMIZEDWINDOWEDMODE"
const DPI_FLAG = "HIGHDPIAWARE"

export interface GameRecord {
  exe: string
  /** Values that existed before AGB touched them; null when there was none. */
  gpu: string | null
  layers: string | null
}

/** Keeps what is already set for the game (Auto HDR, compatibility mode, run as administrator). */
export function mergeGpuPreference(current: string | null): string {
  const others = (current ?? "").split(";").filter((part) => part && !/^GpuPreference=/i.test(part))
  return [...others, "GpuPreference=2"].join(";") + ";"
}

export function mergeLayers(current: string | null): string {
  const flags = (current ?? "").split(/\s+/).filter((flag) => flag && flag !== "~")
  for (const flag of [FSO_FLAG, DPI_FLAG]) if (!flags.includes(flag)) flags.push(flag)
  return ["~", ...flags].join(" ")
}

const recordsPath = (): string => path.join(app.getPath("userData"), "gameSettings.json")

async function readGames(): Promise<GameRecord[]> {
  try {
    const parsed = JSON.parse(await fs.promises.readFile(recordsPath(), "utf8"))
    return Array.isArray(parsed) ? parsed.filter((game) => typeof game?.exe === "string") : []
  } catch (error: any) {
    if (error.code !== "ENOENT") console.error("Failed to read game settings:", error)
    return []
  }
}

const saveGames = (games: GameRecord[]): Promise<void> =>
  fs.promises.writeFile(recordsPath(), JSON.stringify(games, null, 2), "utf8")

const readValues = (exe: string): string => `
$exe = ${psQuote(exe)}
$gpu = (Get-Item -LiteralPath '${GPU_KEY}' -ErrorAction SilentlyContinue)
$layers = (Get-Item -LiteralPath '${LAYERS_KEY}' -ErrorAction SilentlyContinue)
ConvertTo-Json -Compress -InputObject @{
  gpu = if ($gpu) { $gpu.GetValue($exe) } else { $null }
  layers = if ($layers) { $layers.GetValue($exe) } else { $null }
}`

// Written through .NET: the registry cmdlets treat "[" and "*" in the game's path as wildcards.
const writeValue = (key: string, exe: string, value: string | null): string => {
  const target = psQuote(key.replace("HKCU:\\", ""))
  return value === null
    ? `$key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey(${target}, $true); if ($key) { $key.DeleteValue(${psQuote(exe)}, $false); $key.Close() }`
    : `$key = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey(${target}); $key.SetValue(${psQuote(exe)}, ${psQuote(value)}); $key.Close()`
}

const writeGame = ({
  exe,
  gpu,
  layers,
}: GameRecord): Promise<{ success: boolean; error?: string }> =>
  executePowerShell({
    script: [
      "$ErrorActionPreference = 'Stop'",
      writeValue(GPU_KEY, exe, gpu),
      writeValue(LAYERS_KEY, exe, layers),
    ].join("\n"),
    name: "game-settings",
    strict: true,
  })

async function optimizeGame(): Promise<UtilityResult> {
  const options: Electron.OpenDialogOptions = {
    properties: ["openFile"],
    filters: [{ name: "Executable", extensions: ["exe"] }],
  }
  const picked = mainWindow
    ? await dialog.showOpenDialog(mainWindow, options)
    : await dialog.showOpenDialog(options)
  const exe = picked.filePaths[0]
  if (picked.canceled || !exe) return { success: false, cancelled: true }

  const current = await runReport(readValues(exe), "read-game-settings")
  if (!current.success) return current
  const { gpu = null, layers = null } = current.report

  const games = await readGames()
  // Applying twice must not save AGB's own values as the original ones.
  if (!games.some((game) => game.exe.toLowerCase() === exe.toLowerCase())) {
    await saveGames([...games, { exe, gpu, layers }])
  }
  const written = await writeGame({
    exe,
    gpu: mergeGpuPreference(gpu),
    layers: mergeLayers(layers),
  })
  return written.success
    ? { success: true, report: { exe } }
    : { success: false, error: written.error }
}

/** AGB 1.0.0 kept no record, but always wrote exactly this pair of values. */
const FIND_UNTRACKED = `
$gpu = Get-Item -LiteralPath '${GPU_KEY}' -ErrorAction SilentlyContinue
$layers = Get-Item -LiteralPath '${LAYERS_KEY}' -ErrorAction SilentlyContinue
$found = @(if ($gpu -and $layers) {
  $layers.GetValueNames() | Where-Object {
    $layers.GetValue($_) -eq '~ ${FSO_FLAG} ${DPI_FLAG}' -and $gpu.GetValue($_) -eq 'GpuPreference=2;'
  }
})
ConvertTo-Json -Compress -InputObject $found`

async function gamesToRestore(): Promise<GameRecord[]> {
  const games = await readGames()
  const known = new Set(games.map((game) => game.exe.toLowerCase()))
  const { report } = await runReport(FIND_UNTRACKED, "find-game-settings")
  const untracked = (Array.isArray(report) ? report : [])
    .filter((exe) => typeof exe === "string" && !known.has(exe.toLowerCase()))
    .map((exe) => ({ exe, gpu: null, layers: null }))
  return [...games, ...untracked]
}

async function restoreGames(): Promise<UtilityResult> {
  const restored: string[] = []
  const failed: GameRecord[] = []
  let error: string | undefined
  for (const game of await gamesToRestore()) {
    const written = await writeGame(game)
    if (written.success) {
      restored.push(game.exe)
    } else {
      failed.push(game)
      error = written.error
    }
  }
  await saveGames(failed)
  if (failed.length > 0) return { success: false, error, report: { restored } }
  return { success: true, report: { restored } }
}

// -------------------------------------------------------------------------------------------------

const LINKS: Record<string, string> = {
  "windows-update": "ms-settings:windowsupdate",
  "optional-updates": "ms-settings:windowsupdate-optionalupdates",
  "intel-drivers": "https://www.intel.com/content/www/us/en/support/detect.html",
  "amd-drivers": "https://www.amd.com/en/support/download/drivers.html",
}

export async function runUtility(id: string): Promise<UtilityResult> {
  switch (id) {
    case "Windows Update":
      await shell.openExternal(LINKS["windows-update"])
      return { success: true }
    case "DPC Latency & Driver Diagnostics":
      return runReport(TIMER_SCRIPT, "timer-diagnostics")
    case "Anti-Cheat Readiness Checker":
      return runReport(ANTICHEAT_SCRIPT, "anticheat-check")
    case "Per-Game Exe Optimizer":
      return optimizeGame()
    case "Restore Per-Game Exe Optimizations":
      return restoreGames()
  }
  if (!Object.hasOwn(SCRIPTS, id)) return { success: false, error: `Unknown utility: ${id}` }
  const { success, error } = await executePowerShell({
    script: SCRIPTS[id],
    name: `utility-${id}`,
    strict: true,
  })
  return { success, error }
}

export const UTILITY_SCRIPTS = { ...SCRIPTS, timer: TIMER_SCRIPT, anticheat: ANTICHEAT_SCRIPT }

export const setupUtilityHandlers = (): void => {
  ipcMain.handle("utility:run", (_event, id: unknown) => runUtility(String(id)))
  ipcMain.handle("utility:open", async (_event, link: unknown) => {
    if (link === "device-manager") {
      const { success, error } = await executePowerShell({
        script: "Start-Process devmgmt.msc -ErrorAction Stop",
        name: "device-manager",
        strict: true,
      })
      return { success, error }
    }
    if (typeof link !== "string" || !Object.hasOwn(LINKS, link)) return { success: false }
    await shell.openExternal(LINKS[link])
    return { success: true }
  })
}
