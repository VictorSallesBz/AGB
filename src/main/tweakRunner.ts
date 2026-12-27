import { executePowerShell } from "@main/powershell"
import type { CapturedValue, RestoreOperation } from "@main/tweakSnapshots"

export type TweakMode = "apply" | "unapply"

export interface TweakScript {
  name: string
  script: string
  restore?: RestoreOperation[]
}

export interface TweakRun {
  errors: string[]
  /** Optional steps that did not work although the tweak itself did. */
  warnings: string[]
  captured: CapturedValue[]
}

const START = "__AGB_RUN_START__"
const END = "__AGB_RUN_END__"

/**
 * Wraps the registry/service cmdlets used by the tweak scripts.
 *  - apply:   the value found before the first write is captured.
 *  - unapply: a value AGB has a snapshot of is restored instead of the script's fixed default.
 */
const PRELUDE = `
$ErrorActionPreference = 'Continue'
$global:AGBCaptured = @{}
$global:AGBRestore = @{}
$global:AGBRestored = @{}
$global:AGBRestartExplorer = $false
$global:AGBWarnings = New-Object System.Collections.ArrayList

# Restarting the shell once at the end is enough, however many tweaks ask for it.
function global:Restart-Explorer { $global:AGBRestartExplorer = $true }

# For an optional step that did not work: the tweak counts as done, and the user is told.
function global:Write-AgbWarning([string]$Message) { [void]$global:AGBWarnings.Add($Message) }

# Removes Store apps for this user and remembers which ones were really there.
function global:Remove-AgbApp([string[]]$Name) {
    $record = "HKLM:\\SOFTWARE\\AGB\\RemovedApps"
    foreach ($app in $Name) {
        foreach ($package in @(Get-AppxPackage -Name $app -ErrorAction SilentlyContinue)) {
            try {
                Remove-AppxPackage -Package $package.PackageFullName -ErrorAction Stop
                if (-not (Test-Path $record)) { Microsoft.PowerShell.Management\\New-Item -Path $record -Force | Out-Null }
                Microsoft.PowerShell.Management\\New-ItemProperty -Path $record -Name $app -Value 1 -PropertyType DWord -Force | Out-Null
            } catch { Write-AgbWarning "$app could not be removed: $($_.Exception.Message)" }
        }
    }
}

# Windows keeps the files of the apps it came with, so most return without a download.
function global:Restore-AgbApp([string]$Name, [string]$StoreId) {
    $record = "HKLM:\\SOFTWARE\\AGB\\RemovedApps"
    $removedByAgb = (Get-ItemProperty -Path $record -Name $Name -ErrorAction SilentlyContinue).$Name -eq 1
    if (-not (Get-AppxPackage -Name $Name)) {
        # AGB 1.0.0 kept no record (nor values to restore): there the app is assumed to be its removal.
        if (-not $removedByAgb -and $global:AGBRestore.Count -gt 0) { return }
        foreach ($package in @(Get-AppxPackage -AllUsers -Name $Name -ErrorAction SilentlyContinue | Sort-Object { [version]$_.Version } -Descending)) {
            $manifest = Join-Path $package.InstallLocation "AppxManifest.xml"
            if (-not (Test-Path -LiteralPath $manifest)) { continue }
            try { Add-AppxPackage -Register $manifest -DisableDevelopmentMode -ErrorAction Stop; break } catch {}
        }
        if (-not (Get-AppxPackage -Name $Name) -and (Get-Command winget -ErrorAction SilentlyContinue)) {
            winget install $StoreId --source msstore --accept-source-agreements --accept-package-agreements --silent | Out-Null
        }
        if (-not (Get-AppxPackage -Name $Name)) {
            Write-AgbWarning "The app $Name could not be reinstalled. You can get it from the Microsoft Store."
            return
        }
    }
    if ($removedByAgb) { Microsoft.PowerShell.Management\\Remove-ItemProperty -Path $record -Name $Name -ErrorAction SilentlyContinue }
}

function global:Resolve-AgbKey([string]$Path) {
    if (-not $Path) { return $null }
    try { $full = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Path) } catch { return $null }
    if ($full -like 'HKEY_*') { return $full.TrimEnd('\\') }
    return $null
}

function global:Read-AgbValue([string]$Key, [string]$Name) {
    $item = Get-Item -LiteralPath "Registry::$Key" -ErrorAction Ignore
    if (-not $item -or $item.GetValueNames() -notcontains $Name) { return @{ exists = $false } }
    $kind = [string]$item.GetValueKind($Name)
    $raw = $item.GetValue($Name, $null, 'DoNotExpandEnvironmentNames')
    switch ($kind) {
        'DWord'       { $data = [string][BitConverter]::ToUInt32([BitConverter]::GetBytes([int]$raw), 0) }
        'QWord'       { $data = [string][BitConverter]::ToUInt64([BitConverter]::GetBytes([long]$raw), 0) }
        'Binary'      { $data = [Convert]::ToBase64String([byte[]]$raw) }
        'MultiString' { $data = @($raw) }
        default       { $data = [string]$raw }
    }
    return @{ exists = $true; kind = $kind; data = $data }
}

function global:Save-AgbValue([string]$Key, [string]$Name) {
    $id = "$Key|$Name".ToLowerInvariant()
    if (-not $global:AGBCaptured.ContainsKey($id)) {
        $global:AGBCaptured[$id] = @{ path = $Key; name = $Name; before = (Read-AgbValue $Key $Name) }
    }
}

function global:Write-AgbValue($Operation) {
    $id = "$($Operation.path)|$($Operation.name)".ToLowerInvariant()
    if ($global:AGBRestored.ContainsKey($id)) { return }
    $global:AGBRestored[$id] = $true
    $value = $Operation.value

    # The service manager only notices a new start type when it is changed through its own API.
    if ($Operation.path -match '\\\\Services\\\\([^\\\\]+)$' -and $Operation.name -in 'Start', 'DelayedAutostart') {
        $service = $matches[1]
        # Per-user services get a new name at every sign-in, so an old one may be gone.
        if (-not (Test-Path -LiteralPath "Registry::$($Operation.path)")) { return }
        $global:AGBRestored["$($Operation.path)|Start".ToLowerInvariant()] = $true
        $global:AGBRestored["$($Operation.path)|DelayedAutostart".ToLowerInvariant()] = $true
        $startOp = $global:AGBRestore["$($Operation.path)|Start".ToLowerInvariant()]
        $delayedOp = $global:AGBRestore["$($Operation.path)|DelayedAutostart".ToLowerInvariant()]
        $startValue = if ($startOp) { $startOp.value } else { Read-AgbValue $Operation.path 'Start' }
        $delayedValue = if ($delayedOp) { $delayedOp.value } else { Read-AgbValue $Operation.path 'DelayedAutostart' }
        $isDelayed = $delayedValue.exists -and $delayedValue.data -eq '1'
        $start = switch ([string]$startValue.data) { '2' { if ($isDelayed) { 'delayed-auto' } else { 'auto' } } '3' { 'demand' } '4' { 'disabled' } }
        if ($start) {
            & sc.exe config $service start= $start | Out-Null
            if ($LASTEXITCODE -ne 0) { Write-Error "Could not restore the start type of service $service (code $LASTEXITCODE)" }
        }
        return
    }

    $target = "Registry::$($Operation.path)"
    if (-not $value.exists) {
        if (Test-Path -LiteralPath $target) {
            Microsoft.PowerShell.Management\\Remove-ItemProperty -LiteralPath $target -Name $Operation.name -Force -ErrorAction Ignore
        }
        return
    }
    switch ($value.kind) {
        'DWord'       { $data = [BitConverter]::ToInt32([BitConverter]::GetBytes([uint32]$value.data), 0) }
        'QWord'       { $data = [BitConverter]::ToInt64([BitConverter]::GetBytes([uint64]$value.data), 0) }
        'Binary'      { $data = [Convert]::FromBase64String($value.data) }
        'MultiString' { $data = [string[]]@($value.data) }
        default       { $data = [string]$value.data }
    }
    if (-not (Test-Path -LiteralPath $target)) { Microsoft.PowerShell.Management\\New-Item -Path $target -Force | Out-Null }
    Microsoft.PowerShell.Management\\New-ItemProperty -LiteralPath $target -Name $Operation.name -Value $data -PropertyType $value.kind -Force | Out-Null
}

# Returns $true when the script's own write must not happen: either the user's value was restored
# instead, or the tweak has a snapshot and never touched this value when it was applied.
function global:Invoke-AgbHook([string]$Path, [string[]]$Names) {
    $key = Resolve-AgbKey $Path
    if (-not $key) { return $false }
    $handled = $global:AGBRestore.Count -gt 0
    foreach ($n in $Names) {
        $operation = $global:AGBRestore["$key|$n".ToLowerInvariant()]
        if ($operation) { Write-AgbValue $operation; $handled = $true } else { Save-AgbValue $key $n }
    }
    return $handled
}

function global:Set-ItemProperty {
    [CmdletBinding()]
    param([Parameter(Position = 0)][string]$Path, [string]$LiteralPath, [Parameter(Position = 1)][string]$Name,
          [Parameter(Position = 2)]$Value, [Alias('PropertyType')][string]$Type, [switch]$Force)
    if (Invoke-AgbHook $(if ($Path) { $Path } else { $LiteralPath }) $Name) { return }
    Microsoft.PowerShell.Management\\Set-ItemProperty @PSBoundParameters
}

function global:New-ItemProperty {
    [CmdletBinding()]
    param([Parameter(Position = 0)][string]$Path, [string]$LiteralPath, [Parameter(Position = 1)][string]$Name,
          $Value, [Alias('Type')][string]$PropertyType, [switch]$Force)
    if (Invoke-AgbHook $(if ($Path) { $Path } else { $LiteralPath }) $Name) { return }
    Microsoft.PowerShell.Management\\New-ItemProperty @PSBoundParameters
}

function global:Remove-ItemProperty {
    [CmdletBinding()]
    param([Parameter(Position = 0)][string]$Path, [string]$LiteralPath, [Parameter(Position = 1)][string[]]$Name, [switch]$Force)
    if (Invoke-AgbHook $(if ($Path) { $Path } else { $LiteralPath }) $Name) { return }
    Microsoft.PowerShell.Management\\Remove-ItemProperty @PSBoundParameters
}

function global:Set-Service {
    [CmdletBinding()]
    param([Parameter(Position = 0)][string]$Name, [string]$StartupType)
    $key = "HKEY_LOCAL_MACHINE\\SYSTEM\\CurrentControlSet\\Services\\$Name"
    if (Test-Path -LiteralPath "Registry::$key") {
        $operation = $global:AGBRestore["$key|Start".ToLowerInvariant()]
        if ($operation) { Write-AgbValue $operation }
        if ($global:AGBRestore.Count -gt 0) { return }
        Save-AgbValue $key 'Start'
        Save-AgbValue $key 'DelayedAutostart'
    }
    # Windows PowerShell 5.1 has no AutomaticDelayedStart.
    if ($StartupType -eq 'AutomaticDelayedStart') {
        & sc.exe config $Name start= delayed-auto | Out-Null
        return
    }
    Microsoft.PowerShell.Management\\Set-Service @PSBoundParameters
}
`

export function buildRunnerScript(scripts: TweakScript[]): string {
  const payload = Buffer.from(
    JSON.stringify(
      scripts.map(({ name, script, restore }) => ({ name, script, restore: restore ?? [] })),
    ),
    "utf8",
  ).toString("base64")

  return `${PRELUDE}
$agbItems = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${payload}')) | ConvertFrom-Json
$agbRuns = @{}
foreach ($agbItem in $agbItems) {
    $global:AGBCaptured = @{}
    $global:AGBRestore = @{}
    $global:AGBRestored = @{}
    $global:AGBWarnings.Clear()
    foreach ($op in @($agbItem.restore)) { if ($op) { $global:AGBRestore["$($op.path)|$($op.name)".ToLowerInvariant()] = $op } }

    $agbErrors = New-Object System.Collections.ArrayList
    try {
        & ([ScriptBlock]::Create($agbItem.script)) 2>&1 | ForEach-Object {
            if ($_ -is [System.Management.Automation.ErrorRecord] -and $_.FullyQualifiedErrorId -notlike 'NativeCommandError*') {
                [void]$agbErrors.Add([string]$_.Exception.Message)
            }
        }
        foreach ($op in @($global:AGBRestore.Values)) { Write-AgbValue $op }
    } catch {
        [void]$agbErrors.Add([string]$_.Exception.Message)
    }

    $agbCaptured = @(foreach ($entry in @($global:AGBCaptured.Values)) {
        $entry.after = Read-AgbValue $entry.path $entry.name
        $entry
    })
    $agbRuns[$agbItem.name] = @{ errors = @($agbErrors); warnings = @($global:AGBWarnings); captured = $agbCaptured }
}
if ($global:AGBRestartExplorer) {
    Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    # Windows normally brings the shell back by itself; starting it twice opens a folder window.
    if (-not (Get-Process -Name explorer -ErrorAction SilentlyContinue)) { Start-Process explorer.exe }
}
# Escaped to plain ASCII, so that no console encoding can damage the values to give back later.
$agbJson = [regex]::Replace((ConvertTo-Json -InputObject $agbRuns -Compress -Depth 8), '[^ -~]', { '\\u{0:x4}' -f [int][char]$args[0].Value })
Write-Output ('${START}' + $agbJson + '${END}')
`
}

export function parseRunnerOutput(output: string | undefined): Record<string, TweakRun> | null {
  const start = output?.indexOf(START) ?? -1
  const end = output?.lastIndexOf(END) ?? -1
  if (!output || start === -1 || end < start) return null
  try {
    const parsed = JSON.parse(output.slice(start + START.length, end))
    const runs: Record<string, TweakRun> = {}
    for (const [name, run] of Object.entries<any>(parsed)) {
      runs[name] = {
        errors: [run.errors ?? []].flat(),
        warnings: [run.warnings ?? []].flat(),
        captured: [run.captured ?? []].flat(),
      }
    }
    return runs
  } catch {
    return null
  }
}

/** Runs the scripts in one PowerShell process. A script that cannot be read back is a failure. */
export async function runTweakScripts(
  scripts: TweakScript[],
  mode: TweakMode,
): Promise<Record<string, TweakRun>> {
  if (scripts.length === 0) return {}
  const result = await executePowerShell({
    script: buildRunnerScript(scripts),
    name: scripts.length === 1 ? `${mode}-${scripts[0].name}` : `batch-${mode}`,
  })
  const runs = parseRunnerOutput(result.output) ?? {}
  for (const { name } of scripts) {
    runs[name] ??= {
      errors: [result.error || "PowerShell did not report a result"],
      warnings: [],
      captured: [],
    }
  }
  return runs
}
