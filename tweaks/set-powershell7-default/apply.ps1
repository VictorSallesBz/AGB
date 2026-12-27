# winget installs the Microsoft Store version; the .msi version goes to Program Files
function Test-PowerShell7 { (Test-Path "$env:ProgramFiles\PowerShell\7\pwsh.exe") -or [bool](Get-AppxPackage -Name "Microsoft.PowerShell") }
if (-not (Test-PowerShell7)) {
    winget install -e --id Microsoft.PowerShell --source winget --silent --accept-source-agreements --accept-package-agreements
    if (-not (Test-PowerShell7)) { throw "winget could not install PowerShell 7 (code $LASTEXITCODE). You can download it from the Microsoft Store." }
}

$file = "$env:LOCALAPPDATA\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json"
function Get-PowerShell7Profile {
    if (-not (Test-Path $file)) { return }
    ([IO.File]::ReadAllText($file) | ConvertFrom-Json -ErrorAction Stop).profiles.list | Where-Object { $_.name -eq "PowerShell" } | Select-Object -First 1
}
$target = Get-PowerShell7Profile
if (-not $target -and (Get-Command wt.exe -ErrorAction SilentlyContinue)) {
    # The Terminal only lists a newly installed shell after being opened; this window closes by itself
    Start-Process wt.exe -ArgumentList "cmd /c exit"
    for ($i = 0; $i -lt 20 -and -not $target; $i++) {
        Start-Sleep -Milliseconds 500
        try { $target = Get-PowerShell7Profile } catch {} # the file may be half written
    }
}
if (-not (Test-Path $file)) { throw "Windows Terminal was not found, or was never opened on this computer" }
if (-not $target) { throw "PowerShell 7 is not in the Windows Terminal list yet. Open the Terminal once and try again." }

$settings = [IO.File]::ReadAllText($file) | ConvertFrom-Json -ErrorAction Stop
$agbKey = "HKCU:\Software\AGB"
if ($settings.defaultProfile -and $settings.defaultProfile -ne $target.guid) {
    if (-not (Test-Path $agbKey)) { New-Item -Path $agbKey -Force | Out-Null }
    Set-ItemProperty -Path $agbKey -Name "PreviousTerminalProfile" -Value $settings.defaultProfile -Type String
}
$settings | Add-Member -NotePropertyName defaultProfile -NotePropertyValue $target.guid -Force
[IO.File]::WriteAllText($file, ($settings | ConvertTo-Json -Depth 100))
