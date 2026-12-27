# This single value holds several DirectX options (Auto HDR, variable refresh rate...).
# Only the one about windowed games is changed; the others are kept.
$key = "HKEY_CURRENT_USER\Software\Microsoft\DirectX\UserGpuPreferences"
$name = "DirectXUserGlobalSettings"
$current = [string][Microsoft.Win32.Registry]::GetValue($key, $name, "")
$options = @($current -split ";" | Where-Object { $_ -and $_ -notlike "SwapEffectUpgradeEnable=*" })
$options += "SwapEffectUpgradeEnable=1"
[Microsoft.Win32.Registry]::SetValue($key, $name, ($options -join ";") + ";", "String")
