import { app, ipcMain } from "electron"
import fs from "fs"
import path from "path"
import log from "electron-log"
import { executePowerShell } from "@main/powershell"

console.log = log.log
console.error = log.error
console.warn = log.warn

/** Windows Search and the download/update services: disk and network activity during a match. */
export const PAUSED_SERVICES = ["WSearch", "wuauserv", "DoSvc", "BITS"]

export interface GameModeSession {
  previousPowerPlan: string
  /** Services that were running and were stopped by game mode. */
  services: string[]
  /** Previous toast setting; null when the value did not exist (Windows default: enabled). */
  toasts: number | null
  activatedAt: number
}

export interface GameModeResult {
  success: boolean
  active: boolean
  error?: string
}

const GUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i

/** Accepts the current format and the one saved by AGB 1.0.0. Returns null when unusable. */
export function parseSession(raw: any): GameModeSession | null {
  if (!raw || typeof raw !== "object") return null
  const plan = typeof raw.previousPowerPlan === "string" ? raw.previousPowerPlan : ""
  const legacy: Record<string, unknown> = {
    WSearch: raw.wSearchWasRunning,
    wuauserv: raw.wuauservWasRunning,
    DoSvc: raw.doSvcWasRunning,
    BITS: raw.bitsWasRunning,
  }
  const services = Array.isArray(raw.services)
    ? PAUSED_SERVICES.filter((name) => raw.services.includes(name))
    : PAUSED_SERVICES.filter((name) => legacy[name] === true)
  return {
    previousPowerPlan: GUID.test(plan) ? plan : "",
    services,
    toasts: typeof raw.toasts === "number" ? raw.toasts : null,
    activatedAt: Number(raw.activatedAt) || 0,
  }
}

const sessionPath = (): string => path.join(app.getPath("userData"), "gameModeSession.json")

async function loadSession(): Promise<GameModeSession | null> {
  try {
    return parseSession(JSON.parse(await fs.promises.readFile(sessionPath(), "utf8")))
  } catch (error: any) {
    if (error.code !== "ENOENT") console.error("Failed to read game mode session:", error)
    return null
  }
}

const TOAST_KEY = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Notifications\\Settings"
const TOAST_VALUE = "NOC_GLOBAL_SETTING_TOASTS_ENABLED"

/** Read before anything changes, so the session is on disk even if a later step fails. */
const readScript = `
$plan = ''
if ("$(powercfg /getactivescheme)" -match '([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})') { $plan = $matches[1] }
$services = @(${PAUSED_SERVICES.map((s) => `'${s}'`).join(", ")} | Where-Object { (Get-Service -Name $_ -ErrorAction SilentlyContinue).Status -eq 'Running' })
$toasts = (Get-ItemProperty -Path '${TOAST_KEY}' -Name '${TOAST_VALUE}' -ErrorAction SilentlyContinue).${TOAST_VALUE}
ConvertTo-Json -InputObject @{ previousPowerPlan = $plan; services = $services; toasts = $toasts } -Compress
`

const activateScript = `
$ErrorActionPreference = 'Stop'
# A gaming/ultimate plan that is already in use stays; otherwise the best one available is chosen.
$plans = @(powercfg /list)
$markers = Get-ItemProperty -Path 'HKLM:\\SOFTWARE\\AGB' -ErrorAction SilentlyContinue
$wanted = @($markers.GamingPowerPlan, $markers.UltimatePowerPlan, 'AGB', 'Ultimate Performance', 'Desempenho m.ximo', '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c') | Where-Object { $_ }
foreach ($pattern in $wanted) {
  $line = $plans | Where-Object { $_ -match $pattern } | Select-Object -First 1
  if ($line -and $line -match '([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})') {
    powercfg /setactive $matches[1]
    if ($LASTEXITCODE -ne 0) { throw 'Could not change the power plan.' }
    break
  }
}
foreach ($name in ${PAUSED_SERVICES.map((s) => `'${s}'`).join(", ")}) {
  $service = Get-Service -Name $name -ErrorAction SilentlyContinue
  if ($service -and $service.Status -eq 'Running') { Stop-Service -Name $name -Force }
}
$key = '${TOAST_KEY}'
if (-not (Test-Path $key)) { New-Item -Path $key -Force | Out-Null }
Set-ItemProperty -Path $key -Name '${TOAST_VALUE}' -Value 0 -Type DWord
`

export function buildRestoreScript(session: GameModeSession): string {
  const lines = ["$ErrorActionPreference = 'Continue'"]
  if (GUID.test(session.previousPowerPlan)) {
    lines.push(
      `powercfg /setactive ${session.previousPowerPlan}`,
      "if ($LASTEXITCODE -ne 0) { Write-Error 'Could not restore the power plan.' }",
    )
  }
  for (const name of session.services.filter((s) => PAUSED_SERVICES.includes(s))) {
    lines.push(`Start-Service -Name '${name}'`)
  }
  lines.push(
    session.toasts === null
      ? `Remove-ItemProperty -Path '${TOAST_KEY}' -Name '${TOAST_VALUE}' -ErrorAction SilentlyContinue`
      : `Set-ItemProperty -Path '${TOAST_KEY}' -Name '${TOAST_VALUE}' -Value ${session.toasts} -Type DWord`,
  )
  return lines.join("\n")
}

async function restore(session: GameModeSession): Promise<GameModeResult> {
  const result = await executePowerShell({
    script: buildRestoreScript(session),
    name: "deactivate-game-mode",
    strict: true,
  })
  // The saved session is what allows another attempt, so it only goes away when all was restored.
  if (!result.success) return { success: false, active: true, error: result.error }
  await fs.promises.rm(sessionPath(), { force: true })
  return { success: true, active: false }
}

async function activateGameMode(): Promise<GameModeResult> {
  // Activating again would save the game mode values as if they were the user's own.
  if (await loadSession()) return { success: true, active: true }

  const read = await executePowerShell({ script: readScript, name: "read-game-mode", strict: true })
  let session: GameModeSession | null = null
  try {
    session = parseSession({ ...JSON.parse((read.output ?? "").trim()), activatedAt: Date.now() })
  } catch {
    // handled below
  }
  if (!read.success || !session) {
    return {
      success: false,
      active: false,
      error: read.error ?? "Could not read the current settings",
    }
  }
  await fs.promises.writeFile(sessionPath(), JSON.stringify(session, null, 2), "utf8")

  const result = await executePowerShell({
    script: activateScript,
    name: "activate-game-mode",
    strict: true,
  })
  if (result.success) return { success: true, active: true }

  const undone = await restore(session)
  return { success: false, active: undone.active, error: result.error }
}

async function deactivateGameMode(): Promise<GameModeResult> {
  const session = await loadSession()
  if (!session) return { success: true, active: false }
  return restore(session)
}

const guard = (action: () => Promise<GameModeResult>) => async (): Promise<GameModeResult> => {
  try {
    return await action()
  } catch (error: any) {
    console.error("Game mode error:", error)
    return { success: false, active: (await loadSession()) !== null, error: error.message }
  }
}

export const setupGameModeHandlers = (): void => {
  ipcMain.handle("game-mode:status", async () => (await loadSession()) !== null)
  ipcMain.handle("activate-game-mode", guard(activateGameMode))
  ipcMain.handle("deactivate-game-mode", guard(deactivateGameMode))
}
