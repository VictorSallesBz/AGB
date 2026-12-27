winget install -e --id Microsoft.OneDrive --accept-source-agreements --accept-package-agreements --silent
if ($LASTEXITCODE -ne 0) { throw "winget could not install OneDrive (code $LASTEXITCODE). You can download it from microsoft.com/onedrive." }
