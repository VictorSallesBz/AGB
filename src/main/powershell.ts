import { promises as fsp } from "fs"
import path from "path"
import { randomUUID } from "crypto"
import { execFile } from "child_process"
import { app } from "electron"
import log from "electron-log"

console.log = log.log
console.error = log.error
console.warn = log.warn

const ERROR_MARKER = "__AGB_ERRORS__"
const MAX_BUFFER = 64 * 1024 * 1024

export interface PowerShellResult {
  success: boolean
  output?: string
  error?: string
}

export interface PowerShellOptions {
  script: string
  name?: string
  /**
   * PowerShell exits with code 0 even when cmdlets fail, unless the error is terminating.
   * In strict mode any unsuppressed cmdlet error makes the call fail.
   */
  strict?: boolean
}

/** Names can come from installed apps ("Foo: Bar/Baz"), so never use them as-is in a path. */
export function sanitizeScriptName(name: string): string {
  const safe = name.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^[._]+/, "")
  return safe.slice(0, 60) || "script"
}

/** Quotes a value as a PowerShell single-quoted literal (typographic quotes also delimit). */
export function psQuote(value: string): string {
  return `'${value.replace(/['\u2018\u2019\u201a\u201b]/g, "$&$&")}'`
}

function buildCommand(scriptPath: string, strict: boolean): string {
  const file = psQuote(scriptPath)
  const setup =
    "[Console]::InputEncoding = [System.Text.Encoding]::UTF8; " +
    "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; " +
    "$OutputEncoding = [System.Text.Encoding]::UTF8; "
  if (!strict) return `${setup}& ${file}`
  return (
    setup +
    "$agbErrors = New-Object System.Collections.ArrayList; " +
    `try { & ${file} 2>&1 | ForEach-Object { ` +
    "if ($_ -is [System.Management.Automation.ErrorRecord]) { " +
    "if ($_.FullyQualifiedErrorId -notlike 'NativeCommandError*') { [void]$agbErrors.Add([string]$_.Exception.Message) } " +
    "} else { $_ } } } catch { [void]$agbErrors.Add([string]$_.Exception.Message) }; " +
    `if ($agbErrors.Count -gt 0) { Write-Output ('${ERROR_MARKER}' + (ConvertTo-Json -InputObject @($agbErrors) -Compress)); exit 1 }`
  )
}

function runFile(
  command: string,
): Promise<{ stdout: string; stderr: string; error: Error | null }> {
  return new Promise((resolve) => {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", command],
      { windowsHide: true, maxBuffer: MAX_BUFFER, encoding: "utf8" },
      (error, stdout, stderr) => resolve({ stdout: stdout ?? "", stderr: stderr ?? "", error }),
    )
  })
}

function extractStrictErrors(stdout: string): { output: string; errors: string[] } {
  const index = stdout.lastIndexOf(ERROR_MARKER)
  if (index === -1) return { output: stdout, errors: [] }
  const output = stdout.slice(0, index)
  try {
    const parsed = JSON.parse(stdout.slice(index + ERROR_MARKER.length).trim())
    return { output, errors: Array.isArray(parsed) ? parsed.map(String) : [String(parsed)] }
  } catch {
    return { output, errors: ["PowerShell reported errors that could not be read"] }
  }
}

export async function executePowerShell({
  script,
  name = "script",
  strict = false,
}: PowerShellOptions): Promise<PowerShellResult> {
  const tempDir = path.join(app.getPath("userData"), "scripts")
  const tempFile = path.join(tempDir, `${sanitizeScriptName(name)}-${randomUUID()}.ps1`)

  try {
    await fsp.mkdir(tempDir, { recursive: true })
    await fsp.writeFile(tempFile, "\ufeff" + script, "utf8")

    const { stdout, stderr, error } = await runFile(buildCommand(tempFile, strict))
    const { output, errors } = extractStrictErrors(stdout)

    if (stderr) console.warn(`PowerShell stderr [${name}]:`, stderr)
    console.log(`PowerShell stdout [${name}]:`, output)

    if (errors.length > 0) {
      console.error(`PowerShell errors [${name}]:`, errors)
      return { success: false, output, error: errors.join("; ") }
    }
    if (error) {
      console.error(`PowerShell execution error [${name}]:`, error)
      return { success: false, output, error: stderr.trim() || error.message }
    }
    return { success: true, output }
  } catch (error: any) {
    console.error(`PowerShell execution error [${name}]:`, error)
    return { success: false, error: error?.message || String(error) }
  } finally {
    await fsp.unlink(tempFile).catch(() => {})
  }
}
