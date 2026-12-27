$wifi = "HKLM:\SOFTWARE\Microsoft\PolicyManager\default\WiFi"
foreach ($policy in "AllowWiFiHotSpotReporting", "AllowAutoConnectToWiFiSenseHotspots") {
    if (Test-Path "$wifi\$policy") { Set-ItemProperty -Path "$wifi\$policy" -Name "Value" -Type DWord -Value 1 }
}
