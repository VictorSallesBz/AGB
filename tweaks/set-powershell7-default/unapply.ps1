$file = "$env:LOCALAPPDATA\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json"
if (-not (Test-Path $file)) { throw "Windows Terminal was not found, or was never opened on this computer" }
$settings = [IO.File]::ReadAllText($file) | ConvertFrom-Json -ErrorAction Stop
$agbKey = "HKCU:\Software\AGB"
$target = (Get-ItemProperty -Path $agbKey -Name "PreviousTerminalProfile" -ErrorAction SilentlyContinue).PreviousTerminalProfile
if (-not $target) {
    $target = ($settings.profiles.list | Where-Object { $_.name -eq "Windows PowerShell" } | Select-Object -First 1).guid
}
if (-not $target) { throw "No other profile was found in Windows Terminal" }
$settings | Add-Member -NotePropertyName defaultProfile -NotePropertyValue $target -Force
[IO.File]::WriteAllText($file, ($settings | ConvertTo-Json -Depth 100))
Remove-ItemProperty -Path $agbKey -Name "PreviousTerminalProfile" -ErrorAction SilentlyContinue
