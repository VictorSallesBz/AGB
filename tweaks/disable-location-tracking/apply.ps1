$consent = "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\location"
if (-not (Test-Path $consent)) { New-Item -Path $consent -Force | Out-Null }
Set-ItemProperty -Path $consent -Name "Value" -Value "Deny" -Type String

$sensor = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Sensor\Overrides\{BFA794E4-F964-4FDB-90F6-51056BFE4B44}"
if (-not (Test-Path $sensor)) { New-Item -Path $sensor -Force | Out-Null }
Set-ItemProperty -Path $sensor -Name "SensorPermissionState" -Value 0 -Type DWord

$policy = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\LocationAndSensors"
if (-not (Test-Path $policy)) { New-Item -Path $policy -Force | Out-Null }
Set-ItemProperty -Path $policy -Name "DisableLocation" -Value 1 -Type DWord

Stop-Service -Name "lfsvc" -Force -ErrorAction SilentlyContinue
Set-Service -Name "lfsvc" -StartupType Disabled -ErrorAction SilentlyContinue
