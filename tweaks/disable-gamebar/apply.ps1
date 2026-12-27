Get-AppxPackage Microsoft.XboxGamingOverlay | Remove-AppxPackage

# Turn off GameDVR and background recording
$settings = @(
    @{ Path = "HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR"; Name = "AppCaptureEnabled" },
    @{ Path = "HKCU:\System\GameConfigStore"; Name = "GameDVR_Enabled" },
    @{ Path = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\GameDVR"; Name = "AllowGameDVR" }
)
foreach ($setting in $settings) {
    if (-not (Test-Path $setting.Path)) { New-Item -Path $setting.Path -Force | Out-Null }
    Set-ItemProperty -Path $setting.Path -Name $setting.Name -Value 0 -Type DWord
}

# Avoid the "Get an app to open this ms-gamingoverlay link" popup
$overlay = "HKCU:\Software\Classes\ms-gamingoverlay"
if (-not (Test-Path $overlay)) { New-Item -Path $overlay -Force | Out-Null }
New-ItemProperty -Path $overlay -Name "NoOpenWith" -Value "" -PropertyType String -Force | Out-Null
