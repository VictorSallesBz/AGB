Set-ItemProperty -Path "Registry::HKEY_USERS\.DEFAULT\Control Panel\Keyboard" -Name "InitialKeyboardIndicators" -Value "0" -ErrorAction SilentlyContinue
$keyboard = "HKCU:\Control Panel\Keyboard"
Set-ItemProperty -Path $keyboard -Name "InitialKeyboardIndicators" -Value "0"
# When the user signs out, Windows saves the current state of the key over this setting
if ((Get-ItemProperty -Path $keyboard).InitialKeyboardIndicators -eq "0" -and [Console]::NumberLock) {
    (New-Object -ComObject WScript.Shell).SendKeys("{NUMLOCK}")
}
