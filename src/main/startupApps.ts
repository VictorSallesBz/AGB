import { ipcMain } from "electron"
import fs from "fs"
import path from "path"
import log from "electron-log"
import { resolveIcon } from "@main/debloat"
import { executePowerShell, psQuote } from "@main/powershell"

console.log = log.log
console.error = log.error
console.warn = log.warn

export type StartupLocation =
  "HKCU" | "HKLM" | "HKLM32" | "FolderUser" | "FolderCommon" | "Service" | "Task"

export interface StartupAppItem {
  id: string
  name: string
  command: string
  location: StartupLocation
  enabled: boolean
  sourceType: "registry" | "folder" | "service" | "task"
  filePath?: string
  fileName?: string
  serviceName?: string
  taskPath?: string
  protectedReason?: string
  icon?: string
}

function extractExePath(cmd: string): string | null {
  if (!cmd) return null
  let raw = cmd.trim()
  raw = raw.replace(/%([^%]+)%/g, (_, name) => process.env[name] || `%${name}%`)
  const quoted = raw.match(/^"([^"]+)"/)
  if (quoted) {
    return quoted[1].trim()
  }
  const exeMatch = raw.match(/^([a-zA-Z]:\\[^,"]+?\.exe)(\s|,|$)/i)
  if (exeMatch) {
    return exeMatch[1].trim()
  }
  const firstToken = raw.split(/[\s,]+/)[0]
  if (firstToken && (firstToken.toLowerCase().endsWith(".exe") || firstToken.includes("\\"))) {
    return firstToken
  }
  return null
}

export const STARTUP_SCRIPT = `
$results = @()

function Test-StartupEnabled($approvedPath, $name) {
    try {
        if (Test-Path $approvedPath) {
            # Read through the key object: names may contain wildcard characters.
            $val = (Get-Item -Path $approvedPath).GetValue($name)
            # Windows uses 2 and 6 for enabled, 3 and 7 for disabled.
            if ($null -ne $val -and $val.Length -gt 0) {
                return (($val[0] -band 1) -eq 0)
            }
        }
    } catch {}
    return $true
}

# 1. Registry Run keys
$approved = "Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved"
foreach ($source in @(
    @{ location = "HKCU"; run = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"; approved = "HKCU:\\$approved\\Run" },
    @{ location = "HKLM"; run = "HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"; approved = "HKLM:\\$approved\\Run" },
    @{ location = "HKLM32"; run = "HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Run"; approved = "HKLM:\\$approved\\Run32" }
)) {
    $item = Get-Item -Path $source.run -ErrorAction SilentlyContinue
    if (-not $item) { continue }
    foreach ($propName in ($item.Property | Where-Object { $_ -ne "(default)" })) {
        $results += [PSCustomObject]@{
            id = "$($source.location)_$propName"
            name = $propName
            command = [string]$item.GetValue($propName)
            location = $source.location
            enabled = Test-StartupEnabled $source.approved $propName
            sourceType = "registry"
        }
    }
}

# 2. Startup folders
foreach ($source in @(
    @{ location = "FolderUser"; folder = [Environment]::GetFolderPath("Startup"); approved = "HKCU:\\$approved\\StartupFolder" },
    @{ location = "FolderCommon"; folder = [Environment]::GetFolderPath("CommonStartup"); approved = "HKLM:\\$approved\\StartupFolder" }
)) {
    if (-not $source.folder) { continue }
    Get-ChildItem -LiteralPath $source.folder -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -ne "desktop.ini" } | ForEach-Object {
        $results += [PSCustomObject]@{
            id = "$($source.location)_$($_.Name)"
            name = $_.BaseName
            command = $_.FullName
            location = $source.location
            enabled = Test-StartupEnabled $source.approved $_.Name
            sourceType = "folder"
            filePath = $_.FullName
            fileName = $_.Name
        }
    }
}

# 5. Third-Party Services (services.msc) - Auto & Manual
$winDir = $env:SystemRoot
Get-CimInstance Win32_Service -ErrorAction SilentlyContinue | Where-Object {
    $_.PathName -and
    ($_.StartMode -eq 'Auto' -or $_.StartMode -eq 'Manual')
} | ForEach-Object {
    $rawPath = $_.PathName.Trim()
    $exeClean = $rawPath
    if ($exeClean -match '^"([^"]+)"') {
        $exeClean = $matches[1]
    } else {
        $exeClean = ($exeClean -split ' ')[0]
    }

    $isWindowsCore = $false
    if ($exeClean -and $winDir) {
        if (
            $exeClean -like "$winDir\\System32\\*" -or
            $exeClean -like "$winDir\\SysWOW64\\*" -or
            $exeClean -like "$winDir\\servicing\\*" -or
            $exeClean -like "$winDir\\WinSxS\\*" -or
            $exeClean -like "$winDir\\SystemApps\\*" -or
            $exeClean -like "*\\svchost.exe"
        ) {
            $isWindowsCore = $true
        }
    }

    if (-not $isWindowsCore) {
        $svcName = $_.Name
        $dispName = if ($_.DisplayName) { $_.DisplayName } else { $svcName }
        $isProtected = $null
        if ($svcName -match '^(vgc|vgk|BEService|EasyAntiCheat|EasyAntiCheat_EOS|FACEITService)$' -or $rawPath -match 'Riot Vanguard|EasyAntiCheat|BattlEye|FACEIT') {
            $isProtected = "Anti-Cheat"
        } elseif ((Get-Item -LiteralPath "HKLM:\\SYSTEM\\CurrentControlSet\\Services\\$svcName" -ErrorAction SilentlyContinue).GetValue("LaunchProtected")) {
            # Antivirus services: Windows may accept one change and then refuse to take it back.
            $isProtected = "Antivirus"
        }
        $results += [PSCustomObject]@{
            id = "svc_$svcName"
            name = $dispName
            command = $rawPath
            location = "Service"
            enabled = ($_.StartMode -eq 'Auto')
            sourceType = "service"
            serviceName = $svcName
            protectedReason = $isProtected
        }
    }
}

# 6. Third-Party Scheduled Tasks (Boot / Logon triggers)
try {
    Get-ScheduledTask -ErrorAction SilentlyContinue | Where-Object {
        $_.TaskPath -notlike '\\Microsoft\\*' -and $_.Triggers
    } | ForEach-Object {
        $hasBootOrLogon = $false
        foreach ($trig in $_.Triggers) {
            if ($trig.CimClass.CimClassName -match 'BootTrigger|LogonTrigger') {
                $hasBootOrLogon = $true
                break
            }
        }
        if ($hasBootOrLogon) {
            $act = $_.Actions | Select-Object -First 1
            $execCmd = if ($act -and $act.Execute) { "$($act.Execute) $($act.Arguments)".Trim() } else { "$($_.TaskPath)$($_.TaskName)" }
            $results += [PSCustomObject]@{
                id = "task_$($_.TaskPath)$($_.TaskName)"
                name = $_.TaskName
                command = $execCmd
                location = "Task"
                # A running task reports "Running" even after it was turned off.
                enabled = [bool]$_.Settings.Enabled
                sourceType = "task"
                taskPath = $_.TaskPath
            }
        }
    }
} catch {}

if ($results.Count -eq 0) {
    Write-Output "[]"
} else {
    $results | ConvertTo-Json -Compress
}
`

async function getStartupApps(): Promise<StartupAppItem[]> {
  try {
    const res = await executePowerShell({ script: STARTUP_SCRIPT, name: "get-startup-apps" })
    if (!res.success || !res.output) return []
    const parsed = JSON.parse(res.output.trim())
    const list: StartupAppItem[] = Array.isArray(parsed) ? parsed : [parsed]
    known = new Map(list.map((item) => [item.id, item]))

    const appsWithIcons = await Promise.all(
      list.map(async (item) => {
        let iconPath: string | null = null
        if (item.sourceType === "folder" && item.filePath) {
          iconPath = item.filePath
        } else if (item.command) {
          iconPath = extractExePath(item.command)
          if (iconPath) {
            const appIco = path.join(path.dirname(iconPath), "app.ico")
            if (fs.existsSync(appIco)) iconPath = appIco
          }
        }

        let icon: string | undefined = undefined
        if (iconPath) {
          try {
            icon = await resolveIcon(iconPath)
          } catch {
            icon = undefined
          }
        }
        return {
          ...item,
          icon,
        }
      }),
    )
    return appsWithIcons
  } catch (error) {
    console.error("Failed to get startup apps:", error)
    return []
  }
}

const APPROVED = "Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved"
const APPROVED_KEYS: Partial<Record<StartupLocation, [hive: string, key: string]>> = {
  HKCU: ["CurrentUser", `${APPROVED}\\Run`],
  HKLM: ["LocalMachine", `${APPROVED}\\Run`],
  HKLM32: ["LocalMachine", `${APPROVED}\\Run32`],
  FolderUser: ["CurrentUser", `${APPROVED}\\StartupFolder`],
  FolderCommon: ["LocalMachine", `${APPROVED}\\StartupFolder`],
}

export function buildToggleScript(item: StartupAppItem, enabled: boolean): string | null {
  if (item.sourceType === "service") {
    if (!item.serviceName) return null
    return `Set-Service -Name ${psQuote(item.serviceName)} -StartupType ${enabled ? "Automatic" : "Manual"}`
  }
  if (item.sourceType === "task") {
    const verb = enabled ? "Enable" : "Disable"
    return `${verb}-ScheduledTask -TaskPath ${psQuote(item.taskPath || "\\")} -TaskName ${psQuote(item.name)} | Out-Null`
  }
  const target = APPROVED_KEYS[item.location]
  const name = item.sourceType === "folder" ? item.fileName : item.name
  if (!target || !name) return null
  // Same format Task Manager uses: state byte, and the moment it was disabled in the last 8 bytes.
  return `
$bytes = New-Object byte[] 12
$bytes[0] = ${enabled ? 2 : 3}
${enabled ? "" : "[BitConverter]::GetBytes([DateTime]::UtcNow.ToFileTimeUtc()).CopyTo($bytes, 4)"}
$key = [Microsoft.Win32.Registry]::${target[0]}.CreateSubKey(${psQuote(target[1])})
$key.SetValue(${psQuote(name)}, $bytes, [Microsoft.Win32.RegistryValueKind]::Binary)
$key.Close()`
}

let known = new Map<string, StartupAppItem>()

async function toggleStartupApp(
  _event: Electron.IpcMainInvokeEvent,
  payload: { id?: unknown; enabled?: unknown },
): Promise<{ success: boolean; error?: string }> {
  const item = known.get(String(payload?.id))
  if (!item) return { success: false, error: "Item not found. Refresh the list." }
  if (item.protectedReason) return { success: false, error: `Protected: ${item.protectedReason}` }
  const enabled = payload.enabled === true
  const script = buildToggleScript(item, enabled)
  if (!script) return { success: false, error: "This item cannot be changed" }
  const { success, error } = await executePowerShell({
    script: `$ErrorActionPreference = 'Stop'\n${script}`,
    name: "toggle-startup",
    strict: true,
  })
  if (success) known.set(item.id, { ...item, enabled })
  return { success, error }
}

export const setupStartupHandlers = (): void => {
  ipcMain.handle("get-startup-apps", getStartupApps)
  ipcMain.handle("toggle-startup-app", toggleStartupApp)
}
