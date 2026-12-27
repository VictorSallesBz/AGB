$advanced = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced"
Set-ItemProperty -Path $advanced -Name "ShowTaskViewButton" -Type DWord -Value 0
# Recent Windows versions protect this value; removing the package below is what hides Widgets there
Set-ItemProperty -Path $advanced -Name "TaskbarDa" -Type DWord -Value 0 -ErrorAction SilentlyContinue
Get-AppxPackage *WebExperience* | Remove-AppxPackage -ErrorAction SilentlyContinue
Restart-Explorer
