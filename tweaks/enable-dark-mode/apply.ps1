$Path = "HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Themes\Personalize"
Set-ItemProperty -Path $Path -Name AppsUseLightTheme -Value 0 -Type DWord
Set-ItemProperty -Path $Path -Name SystemUsesLightTheme -Value 0 -Type DWord
Restart-Explorer
