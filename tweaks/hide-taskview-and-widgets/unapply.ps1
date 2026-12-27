$advanced = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced"
Set-ItemProperty -Path $advanced -Name "ShowTaskViewButton" -Type DWord -Value 1
Set-ItemProperty -Path $advanced -Name "TaskbarDa" -Type DWord -Value 1 -ErrorAction SilentlyContinue
Restore-AgbApp -Name "MicrosoftWindows.Client.WebExperience" -StoreId "9MSSGKG348SP"
Restart-Explorer
