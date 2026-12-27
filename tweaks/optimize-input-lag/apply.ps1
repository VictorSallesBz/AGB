# Mouse and keyboard driver queue: 64 events (Windows uses 100), safe for 1000-8000 Hz mice
foreach ($driver in "mouclass", "kbdclass") {
    $path = "HKLM:\SYSTEM\CurrentControlSet\Services\$driver\Parameters"
    if (-not (Test-Path $path)) { New-Item -Path $path -Force | Out-Null }
    Set-ItemProperty -Path $path -Name "DataQueueSize" -Value 64 -Type DWord
}

# Turn off the shortcuts of StickyKeys, FilterKeys and ToggleKeys (e.g. pressing Shift 5 times)
$accessibility = "HKCU:\Control Panel\Accessibility"
$flags = @{ "StickyKeys" = "506"; "Keyboard Response" = "122"; "ToggleKeys" = "58" }
foreach ($name in $flags.Keys) {
    if (-not (Test-Path "$accessibility\$name")) { New-Item -Path "$accessibility\$name" -Force | Out-Null }
    Set-ItemProperty -Path "$accessibility\$name" -Name "Flags" -Value $flags[$name] -Type String
}
