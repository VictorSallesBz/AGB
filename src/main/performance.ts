import { app, ipcMain } from "electron"
import { randomUUID } from "crypto"
import { spawn, type ChildProcess } from "child_process"
import fs from "fs"
import path from "path"
import readline from "readline"
import log from "electron-log"
import { executePowerShell } from "@main/powershell"
import { classifyGpu, detectGPU } from "@main/gpu"
import { FrameCollector, summarize, type FpsLabel, type FpsRun } from "@main/fpsMath"
import { getResourcePath } from "@main/utils"

console.log = log.log
console.error = log.error

// --- Checkup -------------------------------------------------------------------------------------

/** Only reads: nothing on the computer is changed. */
export const CHECKUP_SCRIPT = `
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class AGBDisplay { public string name; public string adapter; public int width; public int height; public int hz; public int maxHz; }
public static class AGBDisplays {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  struct DEVICE {
    public int cb;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string DeviceName;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceString;
    public int StateFlags;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceID;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceKey;
  }
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  struct MODE {
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string dmDeviceName;
    public short dmSpecVersion, dmDriverVersion, dmSize, dmDriverExtra;
    public int dmFields, dmPositionX, dmPositionY, dmDisplayOrientation, dmDisplayFixedOutput;
    public short dmColor, dmDuplex, dmYResolution, dmTTOption, dmCollate;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string dmFormName;
    public short dmLogPixels;
    public int dmBitsPerPel, dmPelsWidth, dmPelsHeight, dmDisplayFlags, dmDisplayFrequency;
    public int dmICMMethod, dmICMIntent, dmMediaType, dmDitherType, dmReserved1, dmReserved2, dmPanningWidth, dmPanningHeight;
  }
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool EnumDisplayDevices(string device, int index, ref DEVICE info, int flags);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool EnumDisplaySettings(string device, int mode, ref MODE info);
  public static List<AGBDisplay> Read() {
    var result = new List<AGBDisplay>();
    var device = new DEVICE(); device.cb = Marshal.SizeOf(typeof(DEVICE));
    for (int i = 0; EnumDisplayDevices(null, i, ref device, 0); i++) {
      if ((device.StateFlags & 1) == 0) continue;
      var mode = new MODE(); mode.dmSize = (short)Marshal.SizeOf(typeof(MODE));
      if (!EnumDisplaySettings(device.DeviceName, -1, ref mode)) continue;
      var display = new AGBDisplay { name = device.DeviceName, adapter = device.DeviceString, width = mode.dmPelsWidth, height = mode.dmPelsHeight, hz = mode.dmDisplayFrequency };
      display.maxHz = display.hz;
      for (int m = 0; EnumDisplaySettings(device.DeviceName, m, ref mode); m++)
        if (mode.dmPelsWidth == display.width && mode.dmPelsHeight == display.height && mode.dmDisplayFrequency > display.maxHz) display.maxHz = mode.dmDisplayFrequency;
      result.Add(display);
    }
    return result;
  }
}
'@
$memory = @(Get-CimInstance Win32_PhysicalMemory -ErrorAction SilentlyContinue | ForEach-Object {
  @{ rated = [int]$_.Speed; speed = [int]$_.ConfiguredClockSpeed; type = [int]$_.SMBIOSMemoryType }
})
$disk = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='$env:SystemDrive'" -ErrorAction SilentlyContinue
$battery = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1
$computer = Get-CimInstance Win32_ComputerSystem
$pcie = $null
$bar = $null
if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) {
  $line = [string](nvidia-smi --query-gpu=pcie.link.width.current,pcie.link.width.max,memory.total --format=csv,noheader,nounits 2>$null | Select-Object -First 1)
  if ($line -match '^\\s*(\\d+),\\s*(\\d+),\\s*(\\d+)') {
    $pcie = @{ width = [int]$matches[1]; maxWidth = [int]$matches[2] }
    $vram = [int]$matches[3]
    $text = (nvidia-smi -q -d MEMORY 2>$null) -join ' '
    if ($text -match 'BAR1 Memory Usage\\s+Total\\s+:\\s+(\\d+) MiB') { $bar = @{ size = [int]$matches[1]; vram = $vram } }
  }
}
ConvertTo-Json -Compress -Depth 4 -InputObject @{
  displays = @([AGBDisplays]::Read())
  memory = $memory
  freeGb = if ($disk.Size) { [math]::Round($disk.FreeSpace / 1GB, 1) } else { $null }
  freePercent = if ($disk.Size) { [math]::Round(100 * $disk.FreeSpace / $disk.Size) } else { $null }
  pageFile = [bool]($computer.AutomaticManagedPagefile -or (Get-CimInstance Win32_PageFileUsage -ErrorAction SilentlyContinue))
  laptop = $computer.PCSystemType -eq 2
  onBattery = [bool]($battery -and $battery.BatteryStatus -eq 1)
  powerSaver = "$(powercfg /getactivescheme)" -match 'a1841308-3541-4fab-bc81-f71556f20b4a'
  pcie = $pcie
  bar = $bar
}`

async function checkup(): Promise<{ success: boolean; error?: string; facts?: unknown }> {
  const [result, gpu] = await Promise.all([
    executePowerShell({ script: CHECKUP_SCRIPT, name: "checkup" }),
    detectGPU(),
  ])
  try {
    const facts = JSON.parse((result.output ?? "").trim())
    const displays = [facts.displays ?? []].flat().map((display) => ({
      ...display,
      integrated: classifyGpu(String(display.adapter ?? "")) === "integrated",
      // "Microsoft Basic Display Adapter", translated by Windows: no video driver is installed.
      noDriver: /microsoft.*(basic|b[aá]sico)|(basic|b[aá]sico).*microsoft/i.test(display.adapter),
    }))
    return { success: true, facts: { ...facts, displays, dedicatedGpu: gpu.hasGPU } }
  } catch {
    return { success: false, error: result.error || "Could not read the result" }
  }
}

// --- Frame rate ----------------------------------------------------------------------------------

/** Seconds to go back to the game after pressing the button, and seconds measured. */
export const FPS_DELAY = 10
export const FPS_SECONDS = 60
const MIN_FRAMES = 300
const MAX_RUNS = 200

const runsFile = (): string => path.join(app.getPath("userData"), "fpsRuns.json")

async function readRuns(): Promise<FpsRun[]> {
  try {
    const runs = JSON.parse(await fs.promises.readFile(runsFile(), "utf8"))
    return Array.isArray(runs) ? runs : []
  } catch (error: any) {
    if (error.code !== "ENOENT") console.error("Failed to read the frame rate history:", error)
    return []
  }
}

const saveRuns = (runs: FpsRun[]): Promise<void> =>
  fs.promises.writeFile(runsFile(), JSON.stringify(runs.slice(-MAX_RUNS), null, 2), "utf8")

/**
 * Following the frames up to the screen is what finds Vulkan and OpenGL games, but some video
 * drivers never confirm that a frame was shown and then nothing is reported. Without it only
 * DirectX games are seen. Both listen at the same time and the one that saw more frames is used.
 */
const LISTENERS = [
  { session: "AGB_FPS_SCREEN", options: [] },
  { session: "AGB_FPS_DIRECTX", options: ["--no_track_display"] },
]

let capture: { children: ChildProcess[]; cancelled: boolean } | null = null

interface FpsResult {
  success: boolean
  cancelled?: boolean
  error?: string
  run?: FpsRun
}

/** PresentMon listens to Windows events. It does not open, change or enter the game's process. */
function listen({ session, options }: (typeof LISTENERS)[number]): {
  child: ChildProcess
  done: Promise<{ frames: FrameCollector; problem: string | null }>
} {
  const frames = new FrameCollector()
  const child = spawn(
    getResourcePath("PresentMon.exe"),
    [
      ...["--session_name", session, "--stop_existing_session"],
      ...["--delay", String(FPS_DELAY), "--timed", String(FPS_SECONDS), "--terminate_after_timed"],
      ...["--output_stdout", "--no_console_stats", "--v1_metrics"],
      ...["--no_track_gpu", "--no_track_input", ...options],
    ],
    { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
  )
  let errors = ""
  child.stderr.on("data", (data) => (errors += data))
  readline.createInterface({ input: child.stdout }).on("line", (line) => frames.add(line))
  const done = new Promise<{ frames: FrameCollector; problem: string | null }>((resolve) => {
    child.on("error", (error) => resolve({ frames, problem: error.message }))
    child.on("close", (code) =>
      resolve({ frames, problem: code === 0 ? null : errors.trim() || `Exit code ${code}` }),
    )
  })
  return { child, done }
}

async function measure(label: FpsLabel): Promise<FpsResult> {
  if (capture) return { success: false, error: "A measurement is already running" }
  const listeners = LISTENERS.map(listen)
  const current = { children: listeners.map(({ child }) => child), cancelled: false }
  capture = current
  const results = await Promise.all(listeners.map(({ done }) => done))
  capture = null
  if (current.cancelled) return { success: false, cancelled: true }
  const problems = results.flatMap(({ problem }) => problem ?? [])
  if (problems.length > 0) console.error("Frame rate measurement failed:", problems.join(" | "))
  if (problems.length === results.length) return { success: false, error: problems[0] }

  const game = results
    .flatMap(({ frames }) => frames.game() ?? [])
    .sort((a, b) => b.times.length - a.times.length)[0]
  if (!game || game.times.length < MIN_FRAMES) return { success: false, error: "No game was found" }
  const run: FpsRun = {
    id: randomUUID(),
    date: new Date().toISOString(),
    game: game.app,
    label,
    ...summarize(game.times),
  }
  await saveRuns([...(await readRuns()), run])
  return { success: true, run }
}

/** Closing the trace session lets PresentMon finish; only killing it would leave the session open. */
function cancelMeasurement(): void {
  if (!capture) return
  capture.cancelled = true
  capture.children.forEach((child, index) => {
    const stop = ["--session_name", LISTENERS[index].session, "--terminate_existing_session"]
    spawn(getResourcePath("PresentMon.exe"), stop, { windowsHide: true, stdio: "ignore" })
      .on("error", () => child.kill())
      .on("close", () => child.kill())
  })
}
export const setupPerformanceHandlers = (): void => {
  ipcMain.handle("performance:checkup", checkup)
  ipcMain.handle("fps:measure", (_event, label: unknown) =>
    measure(label === "after" ? "after" : "before"),
  )
  ipcMain.handle("fps:cancel", cancelMeasurement)
  ipcMain.handle("fps:runs", readRuns)
  ipcMain.handle("fps:clear", async (_event, game: unknown) => {
    await saveRuns((await readRuns()).filter((run) => run.game !== game))
  })
  app.on("before-quit", cancelMeasurement)
}
