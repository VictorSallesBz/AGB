# This single value holds several DirectX options (Auto HDR, variable refresh rate...).
# Only the one about windowed games is changed; the others are kept.
$key = "HKEY_CURRENT_USER\Software\Microsoft\DirectX\UserGpuPreferences"
$name = "DirectXUserGlobalSettings"
$agbKey = "HKLM:\SOFTWARE\AGB"
$current = @(([string][Microsoft.Win32.Registry]::GetValue($key, $name, "")) -split ";" | Where-Object { $_ })
$options = @($current | Where-Object { $_ -notlike "SwapEffectUpgradeEnable=*" })
if ($current -contains "SwapEffectUpgradeEnable=0") {
    if (-not (Test-Path $agbKey)) { New-Item -Path $agbKey -Force | Out-Null }
    Set-ItemProperty -Path $agbKey -Name "WindowedGamesWasOff" -Value 1 -Type DWord
}
$options += "SwapEffectUpgradeEnable=1"
[Microsoft.Win32.Registry]::SetValue($key, $name, ($options -join ";") + ";", "String")
