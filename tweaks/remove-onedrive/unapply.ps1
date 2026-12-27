# Windows comes with the installer; winget is only needed where it was removed.
$setup = "$env:SystemRoot\System32\OneDriveSetup.exe", "$env:SystemRoot\SysWOW64\OneDriveSetup.exe" |
    Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
$installed = $false
if ($setup) {
    $process = Start-Process -FilePath $setup -ArgumentList "/silent" -PassThru
    $null = $process.Handle # without this Windows PowerShell loses the exit code
    $installed = $process.WaitForExit(180000) -and $process.ExitCode -eq 0
}
if (-not $installed) {
    winget install -e --id Microsoft.OneDrive --source winget --accept-source-agreements --accept-package-agreements --silent
    if ($LASTEXITCODE -ne 0) { throw "winget could not install OneDrive (code $LASTEXITCODE). You can download it from microsoft.com/onedrive." }
}
