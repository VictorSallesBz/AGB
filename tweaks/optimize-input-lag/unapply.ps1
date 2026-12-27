foreach ($driver in "mouclass", "kbdclass") {
    Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\$driver\Parameters" -Name "DataQueueSize" -Value 100 -Type DWord
}
$accessibility = "HKCU:\Control Panel\Accessibility"
Set-ItemProperty -Path "$accessibility\StickyKeys" -Name "Flags" -Value "510" -Type String
Set-ItemProperty -Path "$accessibility\Keyboard Response" -Name "Flags" -Value "126" -Type String
Set-ItemProperty -Path "$accessibility\ToggleKeys" -Name "Flags" -Value "62" -Type String
