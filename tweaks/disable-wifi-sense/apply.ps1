# Recent Windows installations do not have these keys
$wifi = "HKLM:\SOFTWARE\Microsoft\PolicyManager\default\WiFi"
foreach ($policy in "AllowWiFiHotSpotReporting", "AllowAutoConnectToWiFiSenseHotspots") {
    if (-not (Test-Path "$wifi\$policy")) { New-Item -Path "$wifi\$policy" -Force | Out-Null }
    Set-ItemProperty -Path "$wifi\$policy" -Name "Value" -Type DWord -Value 0
}
