$key = "HKCU:\Software\Classes\CLSID\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}"
if (Test-Path $key) { Remove-Item -Path $key -Recurse -Force -Confirm:$false }
Restart-Explorer
