# Goes back to the format of the user's region. Regions that already use 24 hours get AM/PM,
# otherwise undoing would change nothing.
$region = (New-Object System.Globalization.CultureInfo((Get-Culture).Name, $false)).DateTimeFormat
$short = $region.ShortTimePattern
$long = $region.LongTimePattern
if ($short.StartsWith("H")) {
    $short = "h:mm tt"
    $long = "h:mm:ss tt"
}
$intl = "HKCU:\Control Panel\International"
Set-ItemProperty -Path $intl -Name "sShortTime" -Value $short
Set-ItemProperty -Path $intl -Name "sTimeFormat" -Value $long
Restart-Explorer
