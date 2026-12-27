$path = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Search"
if (-not (Test-Path $path)) { New-Item -Path $path -Force | Out-Null }
Set-ItemProperty -Path $path -Name "SearchboxTaskbarMode" -Value 0 -Type DWord
Restart-Explorer
