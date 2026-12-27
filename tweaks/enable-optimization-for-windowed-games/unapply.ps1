# This single value holds several DirectX options (Auto HDR, variable refresh rate...).
# Only the one about windowed games is changed; the others are kept.
$key = "HKEY_CURRENT_USER\Software\Microsoft\DirectX\UserGpuPreferences"
$name = "DirectXUserGlobalSettings"
$agbKey = "HKLM:\SOFTWARE\AGB"
$current = @(([string][Microsoft.Win32.Registry]::GetValue($key, $name, "")) -split ";" | Where-Object { $_ })
$options = @($current | Where-Object { $_ -notlike "SwapEffectUpgradeEnable=*" })
# Most computers have no value at all, which is not the same as one that turns it off
if ((Get-ItemProperty -Path $agbKey -Name "WindowedGamesWasOff" -ErrorAction SilentlyContinue).WindowedGamesWasOff -eq 1) {
    $options += "SwapEffectUpgradeEnable=0"
}
if ($options.Count -gt 0) {
    [Microsoft.Win32.Registry]::SetValue($key, $name, ($options -join ";") + ";", "String")
} else {
    Remove-ItemProperty -Path "Registry::$key" -Name $name -ErrorAction SilentlyContinue
}
Remove-ItemProperty -Path $agbKey -Name "WindowedGamesWasOff" -ErrorAction SilentlyContinue
