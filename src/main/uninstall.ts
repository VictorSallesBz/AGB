import { psQuote } from "@main/powershell"

export type InstallerKind = "nsis" | "inno" | "unknown"

export interface UninstallCommand {
  file: string
  args: string
  /** False when the uninstaller shows its own window and waits for the user. */
  silent: boolean
}

const MSI_PRODUCT_CODE = /\{[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\}/i

/** Splits a registry UninstallString, which may or may not quote a path with spaces. */
export function parseCommandLine(raw: string): { file: string; args: string } | null {
  const command = raw.trim()
  const match =
    command.match(/^"([^"]+)"\s*(.*)$/s) ??
    command.match(/^(.+?\.(?:exe|cmd|bat|com))(?=\s|$)\s*(.*)$/is) ??
    command.match(/^(\S+)\s*(.*)$/s)
  return match ? { file: match[1].trim(), args: match[2].trim() } : null
}

const baseName = (file: string): string => file.split(/[\\/]/).pop()!.toLowerCase()

export const isInnoUninstaller = (file: string): boolean => /^unins\d{3}\.exe$/.test(baseName(file))

function silentSwitches(kind: InstallerKind): string {
  if (kind === "inno") return "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART"
  if (kind === "nsis") return "/S"
  return ""
}

/**
 * MSI entries often register "/I{GUID}" (change), so only the product code is taken from them.
 * Silent switches are added only for installers whose switches are known: passing "/S" to any other
 * uninstaller may do nothing or be read as something else.
 */
export function buildUninstallCommand(
  uninstallString: string,
  quietUninstallString: string,
  kindOf: (file: string) => InstallerKind,
): UninstallCommand | null {
  const quiet = quietUninstallString.trim()
  const parsed = parseCommandLine(quiet || uninstallString)
  if (!parsed) return null

  if (/^msiexec(\.exe)?$/.test(baseName(parsed.file))) {
    const code = `${uninstallString} ${quiet}`.match(MSI_PRODUCT_CODE)?.[0]
    if (!code) return null
    return { file: "msiexec.exe", args: `/X${code} /quiet /norestart`, silent: true }
  }
  if (quiet) return { ...parsed, silent: true }

  const extra = silentSwitches(isInnoUninstaller(parsed.file) ? "inno" : kindOf(parsed.file))
  return {
    file: parsed.file,
    args: [parsed.args, extra].filter(Boolean).join(" "),
    silent: extra !== "",
  }
}

/**
 * Many uninstallers copy themselves to the temp folder and return at once, so the exit code says
 * little: the app is considered removed when its registry entry is gone.
 */
export function buildUninstallScript(command: UninstallCommand, registryPath: string): string {
  return `
$key = ${psQuote(registryPath)}
$start = @{ FilePath = ${psQuote(command.file)}; PassThru = $true; ErrorAction = 'Stop' }
${command.args ? `$start.ArgumentList = ${psQuote(command.args)}` : ""}
$since = Get-Date
$process = Start-Process @start
# Without a cached handle, ExitCode comes back empty for processes that end quickly.
try { $null = $process.Handle } catch {}
$process.WaitForExit()
$idle = 0
while ((Test-Path -LiteralPath $key) -and $idle -lt 5) {
  Start-Sleep -Seconds 1
  $helpers = Get-Process -ErrorAction SilentlyContinue |
    Where-Object { $_.ProcessName -match '^(Au_|Un_[A-Z]|_iu[0-9A-Z]+|_unins|unins\\d{3})$' -and $_.StartTime -ge $since }
  if ($helpers) { $idle = 0 } else { $idle++ }
}
@{ exitCode = $process.ExitCode; removed = -not (Test-Path -LiteralPath $key) } | ConvertTo-Json -Compress
`
}

export type UninstallStatus = "removed" | "restart" | "not-removed"

export function readUninstallResult(output: string): {
  status: UninstallStatus
  exitCode: number | null
} {
  try {
    const { exitCode, removed } = JSON.parse(output.trim())
    if (removed) return { status: "removed", exitCode }
    if (exitCode === 3010 || exitCode === 1641) return { status: "restart", exitCode }
    return { status: "not-removed", exitCode }
  } catch {
    return { status: "not-removed", exitCode: null }
  }
}
