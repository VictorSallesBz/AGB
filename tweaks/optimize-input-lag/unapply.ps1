# AGB 1.0.0 wrote this value, which Windows does not read
foreach ($driver in "mouclass", "kbdclass") {
    Remove-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\$driver\Parameters" -Name "DataQueueSize" -ErrorAction SilentlyContinue
}
$accessibility = "HKCU:\Control Panel\Accessibility"
Set-ItemProperty -Path "$accessibility\StickyKeys" -Name "Flags" -Value "510" -Type String
Set-ItemProperty -Path "$accessibility\Keyboard Response" -Name "Flags" -Value "126" -Type String
Set-ItemProperty -Path "$accessibility\ToggleKeys" -Name "Flags" -Value "62" -Type String
