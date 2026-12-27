$desktop = "HKCU:\Control Panel\Desktop"
$advanced = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced"
$effects = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\VisualEffects"
if (-not (Test-Path $effects)) { New-Item -Path $effects -Force | Out-Null }
Set-ItemProperty -Path $effects -Name "VisualFXSetting" -Value 0 -Type DWord # Let Windows choose
Set-ItemProperty -Path $desktop -Name "UserPreferencesMask" -Value ([byte[]](0x9E, 0x1E, 0x07, 0x80, 0x12, 0x00, 0x00, 0x00)) -Type Binary
Set-ItemProperty -Path "$desktop\WindowMetrics" -Name "MinAnimate" -Value "1" -Type String
foreach ($name in "TaskbarAnimations", "ListviewAlphaSelect", "ListviewShadow") {
    Set-ItemProperty -Path $advanced -Name $name -Value 1 -Type DWord
}
