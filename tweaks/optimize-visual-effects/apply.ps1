$desktop = "HKCU:\Control Panel\Desktop"
$advanced = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced"
$effects = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\VisualEffects"
if (-not (Test-Path $effects)) { New-Item -Path $effects -Force | Out-Null }
Set-ItemProperty -Path $effects -Name "VisualFXSetting" -Value 3 -Type DWord # Custom
# Animations, fades and shadows off; smooth fonts and window contents while dragging stay on
Set-ItemProperty -Path $desktop -Name "UserPreferencesMask" -Value ([byte[]](0x90, 0x12, 0x03, 0x80, 0x10, 0x00, 0x00, 0x00)) -Type Binary
Set-ItemProperty -Path $desktop -Name "FontSmoothing" -Value "2" -Type String
Set-ItemProperty -Path "$desktop\WindowMetrics" -Name "MinAnimate" -Value "0" -Type String
foreach ($name in "TaskbarAnimations", "ListviewAlphaSelect", "ListviewShadow") {
    Set-ItemProperty -Path $advanced -Name $name -Value 0 -Type DWord
}
