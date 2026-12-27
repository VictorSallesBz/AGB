$intl = "HKCU:\Control Panel\International"
Set-ItemProperty -Path $intl -Name "sShortTime" -Value "HH:mm"
Set-ItemProperty -Path $intl -Name "sTimeFormat" -Value "HH:mm:ss"
Restart-Explorer
