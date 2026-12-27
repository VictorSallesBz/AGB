$Path = "HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Themes\Personalize"
Set-ItemProperty -Path $Path -Name AppsUseLightTheme -Value 1 -Type DWord
Set-ItemProperty -Path $Path -Name SystemUsesLightTheme -Value 1 -Type DWord
Restart-Explorer
