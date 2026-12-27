Set-ItemProperty -Path "Registry::HKEY_USERS\.DEFAULT\Control Panel\Keyboard" -Name "InitialKeyboardIndicators" -Value "2" -ErrorAction SilentlyContinue
Set-ItemProperty -Path "HKCU:\Control Panel\Keyboard" -Name "InitialKeyboardIndicators" -Value "2"
# When the user signs out, Windows saves the current state of the key over this setting
if (-not [Console]::NumberLock) { (New-Object -ComObject WScript.Shell).SendKeys("{NUMLOCK}") }
