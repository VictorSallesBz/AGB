
# Turn off the shortcuts of StickyKeys, FilterKeys and ToggleKeys (e.g. pressing Shift 5 times)
$accessibility = "HKCU:\Control Panel\Accessibility"
$flags = @{ "StickyKeys" = "506"; "Keyboard Response" = "122"; "ToggleKeys" = "58" }
foreach ($name in $flags.Keys) {
    if (-not (Test-Path "$accessibility\$name")) { New-Item -Path "$accessibility\$name" -Force | Out-Null }
    Set-ItemProperty -Path "$accessibility\$name" -Name "Flags" -Value $flags[$name] -Type String
}
