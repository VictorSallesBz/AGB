if (-not (Test-Path "$env:ProgramFiles\PowerShell\7\pwsh.exe")) {
    winget install --id Microsoft.PowerShell --silent --accept-source-agreements --accept-package-agreements
}
$file = "$env:LOCALAPPDATA\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json"
if (-not (Test-Path $file)) { throw "Windows Terminal was not found, or was never opened on this computer" }
$settings = [IO.File]::ReadAllText($file) | ConvertFrom-Json -ErrorAction Stop
$agbKey = "HKCU:\Software\AGB"
$target = $settings.profiles.list | Where-Object { $_.name -eq "PowerShell" } | Select-Object -First 1
if (-not $target) { throw "PowerShell 7 is not in the Windows Terminal list yet. Open the Terminal once and try again." }

if ($settings.defaultProfile -and $settings.defaultProfile -ne $target.guid) {
    if (-not (Test-Path $agbKey)) { New-Item -Path $agbKey -Force | Out-Null }
    Set-ItemProperty -Path $agbKey -Name "PreviousTerminalProfile" -Value $settings.defaultProfile -Type String
}
$settings | Add-Member -NotePropertyName defaultProfile -NotePropertyValue $target.guid -Force
[IO.File]::WriteAllText($file, ($settings | ConvertTo-Json -Depth 100))
