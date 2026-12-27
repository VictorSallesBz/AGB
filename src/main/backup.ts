import { ipcMain, IpcMainInvokeEvent } from "electron"
import fs from "fs"
import path from "path"
import log from "electron-log"
import { executePowerShell, psQuote } from "@main/powershell"
import { getAdminStatus } from "./system"

console.log = log.log
console.error = log.error
console.warn = log.warn

function sanitizeRestorePointName(name: string): string {
  return name
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .trim()
    .slice(0, 100)
}

function getTimestamp(): string {
  const date = new Date()
  const two = (value: number): string => String(value).padStart(2, "0")
  return (
    `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}` +
    `_${two(date.getHours())}-${two(date.getMinutes())}-${two(date.getSeconds())}`
  )
}

interface BackupResult {
  success: boolean
  label?: string
  message?: string
  error?: string
  points?: any[]
  deleted?: number
  isAdmin?: boolean
}

/**
 * Windows ignores Checkpoint-Computer when another point was created in the last 24 hours. The
 * limit is lifted only while this runs, and the point is looked up afterwards to be sure it exists.
 */
const createScript = (label: string): string => `
$ErrorActionPreference = 'Stop'
$label = ${psQuote(label)}
$key = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\SystemRestore'
$name = 'SystemRestorePointCreationFrequency'
$previous = (Get-ItemProperty -Path $key -Name $name -ErrorAction SilentlyContinue).$name
Enable-ComputerRestore -Drive "$env:SystemDrive\\"
try {
  New-ItemProperty -Path $key -Name $name -Value 0 -PropertyType DWord -Force | Out-Null
  Checkpoint-Computer -Description $label -RestorePointType MODIFY_SETTINGS
} finally {
  if ($null -eq $previous) {
    Remove-ItemProperty -Path $key -Name $name -ErrorAction SilentlyContinue
  } else {
    Set-ItemProperty -Path $key -Name $name -Value $previous
  }
}
if (-not (Get-ComputerRestorePoint | Where-Object { $_.Description -eq $label })) {
  throw 'Windows did not create the restore point.'
}
`

async function createRestorePoint(label: string): Promise<BackupResult> {
  const result = await executePowerShell({
    script: createScript(label),
    name: "create-restore-point",
    strict: true,
  })
  return result.success ? { success: true, label } : { success: false, error: result.error }
}

/** Removes only restore points. Other shadow copies (backup programs, File History) stay. */
const deleteScript = `
$ErrorActionPreference = 'Stop'
Add-Type -Namespace AGB -Name SystemRestore -MemberDefinition '[DllImport("srclient.dll")] public static extern int SRRemoveRestorePoint(int index);'
$deleted = 0
foreach ($point in @(Get-ComputerRestorePoint)) {
  $code = [AGB.SystemRestore]::SRRemoveRestorePoint([int]$point.SequenceNumber)
  if ($code -ne 0) { throw "Could not delete restore point '$($point.Description)' (error $code)." }
  $deleted++
}
$deleted
`

const listScript = `
try {
  $points = @(Get-ComputerRestorePoint -ErrorAction Stop | Select-Object SequenceNumber, Description, CreationTime, EventType, RestorePointType)
  ConvertTo-Json -InputObject @{ points = $points } -Compress -Depth 4
} catch {
  ConvertTo-Json -InputObject @{ points = @(); error = $_.Exception.Message } -Compress
}
`

async function listRestorePoints(): Promise<BackupResult> {
  const [isAdmin, result] = await Promise.all([
    getAdminStatus().catch(() => false),
    executePowerShell({ script: listScript, name: "get-restore-points" }),
  ])
  try {
    const data = JSON.parse((result.output ?? "").trim())
    return { success: !data.error, points: [data.points ?? []].flat(), isAdmin, error: data.error }
  } catch {
    return {
      success: false,
      points: [],
      isAdmin,
      error: result.error ?? "Could not read restore points",
    }
  }
}

export const setupBackupHandlers = (): void => {
  ipcMain.handle("create-agb-restore-point", () =>
    createRestorePoint(`AGBBackup-${getTimestamp()}`),
  )

  ipcMain.handle("create-restore-point", (_event: IpcMainInvokeEvent, name?: unknown) => {
    const safeName = typeof name === "string" ? sanitizeRestorePointName(name) : ""
    return createRestorePoint(`${safeName || "ManualRestore"}-${getTimestamp()}`)
  })

  ipcMain.handle("delete-all-restore-points", async (): Promise<BackupResult> => {
    const result = await executePowerShell({
      script: deleteScript,
      name: "delete-restore-points",
      strict: true,
    })
    if (!result.success) return { success: false, error: result.error }
    return { success: true, deleted: parseInt(result.output?.trim() ?? "0", 10) || 0 }
  })

  ipcMain.handle("get-restore-points", listRestorePoints)

  ipcMain.handle(
    "restore-restore-point",
    async (_event: IpcMainInvokeEvent, sequenceNumber: unknown): Promise<BackupResult> => {
      if (!Number.isInteger(sequenceNumber) || (sequenceNumber as number) < 0) {
        return { success: false, error: "Invalid restore point" }
      }
      const result = await executePowerShell({
        script: `Restore-Computer -RestorePoint ${sequenceNumber} -Confirm:$false -ErrorAction Stop`,
        name: "restore-computer",
        strict: true,
      })
      return { success: result.success, error: result.error }
    },
  )

  ipcMain.handle("delete-old-agb-backups", async (): Promise<BackupResult> => {
    const folder = path.join(`${process.env.SystemDrive || "C:"}\\`, "AGB")
    if (!fs.existsSync(folder)) return { success: true, deleted: 0 }
    try {
      await fs.promises.rm(folder, { recursive: true, force: true })
      return { success: true, deleted: 1 }
    } catch (error: any) {
      console.error(`Error deleting ${folder}:`, error)
      return { success: false, error: error.message }
    }
  })
  console.log("[AGB main/backup.ts]: Backup handlers setup complete")
}
