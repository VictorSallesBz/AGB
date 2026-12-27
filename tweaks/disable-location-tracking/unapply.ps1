$consent = "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\location"
if (-not (Test-Path $consent)) { New-Item -Path $consent -Force | Out-Null }
Set-ItemProperty -Path $consent -Name "Value" -Value "Allow" -Type String

$sensor = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Sensor\Overrides\{BFA794E4-F964-4FDB-90F6-51056BFE4B44}"
if (Test-Path $sensor) {
    Set-ItemProperty -Path $sensor -Name "SensorPermissionState" -Value 1 -Type DWord
}

$policy = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\LocationAndSensors"
if (Test-Path $policy) {
    Remove-ItemProperty -Path $policy -Name "DisableLocation" -ErrorAction SilentlyContinue
}

Set-Service -Name "lfsvc" -StartupType Manual -ErrorAction SilentlyContinue
