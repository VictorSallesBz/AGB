netsh int tcp set global rss=default
netsh int tcp set global ecncapability=default
netsh int tcp set global timestamps=default
netsh int tcp set global fastopen=default
netsh int tcp set global fastopenfallback=default

Get-ChildItem -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Tcpip\Parameters\Interfaces" | ForEach-Object {
    Remove-ItemProperty -Path $_.PSPath -Name "TcpAckFrequency" -ErrorAction SilentlyContinue
    Remove-ItemProperty -Path $_.PSPath -Name "TCPNoDelay" -ErrorAction SilentlyContinue
}

Remove-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\Psched" -Name "NonBestEffortLimit" -ErrorAction SilentlyContinue

$dns = "HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters"
Remove-ItemProperty -Path $dns -Name "MaxCacheTtl" -ErrorAction SilentlyContinue
Remove-ItemProperty -Path $dns -Name "MaxNegativeCacheTtl" -ErrorAction SilentlyContinue

$profilePath = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile"
Set-ItemProperty -Path $profilePath -Name "NetworkThrottlingIndex" -Value 10 -Type DWord
Set-ItemProperty -Path $profilePath -Name "SystemResponsiveness" -Value 20 -Type DWord

$agbKey = "HKLM:\SOFTWARE\AGB"
$saved = (Get-ItemProperty -Path $agbKey -Name "NetworkCardBackup" -ErrorAction SilentlyContinue).NetworkCardBackup
if ($saved) {
    foreach ($entry in ($saved | ConvertFrom-Json)) {
        Set-NetAdapterAdvancedProperty -Name $entry.adapter -RegistryKeyword $entry.keyword -RegistryValue $entry.value -NoRestart -ErrorAction SilentlyContinue
    }
    Remove-ItemProperty -Path $agbKey -Name "NetworkCardBackup" -ErrorAction SilentlyContinue
}
