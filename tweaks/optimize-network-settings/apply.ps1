# 1. TCP options (safe for home routers and UDP games)
netsh int tcp set global rss=enabled
netsh int tcp set global ecncapability=default
netsh int tcp set global timestamps=disabled
netsh int tcp set global fastopen=enabled
netsh int tcp set global fastopenfallback=enabled

# 2. Nagle's algorithm off for TCP connections
Get-ChildItem -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Tcpip\Parameters\Interfaces" | ForEach-Object {
    Set-ItemProperty -Path $_.PSPath -Name "TcpAckFrequency" -Value 1 -Type DWord
    Set-ItemProperty -Path $_.PSPath -Name "TCPNoDelay" -Value 1 -Type DWord
}

# 3. No bandwidth reserved for QoS
$psched = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\Psched"
if (-not (Test-Path $psched)) { New-Item -Path $psched -Force | Out-Null }
Set-ItemProperty -Path $psched -Name "NonBestEffortLimit" -Value 0 -Type DWord

# 4. DNS cache: forget failed lookups quickly
$dns = "HKLM:\SYSTEM\CurrentControlSet\Services\Dnscache\Parameters"
Set-ItemProperty -Path $dns -Name "MaxCacheTtl" -Value 86400 -Type DWord
Set-ItemProperty -Path $dns -Name "MaxNegativeCacheTtl" -Value 5 -Type DWord

# 5. No network throttling while media plays; 10% of the CPU stays free for audio and helpers
$profilePath = "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile"
Set-ItemProperty -Path $profilePath -Name "NetworkThrottlingIndex" -Value 0xffffffff -Type DWord
Set-ItemProperty -Path $profilePath -Name "SystemResponsiveness" -Value 10 -Type DWord

# 6. Network card power saving off. The previous values are saved first.
# Registry keywords are used because the displayed names change with the Windows language.
$agbKey = "HKLM:\SOFTWARE\AGB"
if (-not (Test-Path $agbKey)) { New-Item -Path $agbKey -Force | Out-Null }
$wanted = @{ "*EEE" = "0"; "EnableGreenEthernet" = "0"; "*RSS" = "1" }
$backup = @()
foreach ($adapter in @(Get-NetAdapter -Physical -ErrorAction SilentlyContinue)) {
    foreach ($keyword in $wanted.Keys) {
        $property = Get-NetAdapterAdvancedProperty -Name $adapter.Name -RegistryKeyword $keyword -ErrorAction SilentlyContinue
        if (-not $property -or $property.RegistryValue[0] -eq $wanted[$keyword]) { continue }
        $backup += @{ adapter = $adapter.Name; keyword = $keyword; value = [string]$property.RegistryValue[0] }
        Set-NetAdapterAdvancedProperty -Name $adapter.Name -RegistryKeyword $keyword -RegistryValue $wanted[$keyword] -NoRestart -ErrorAction SilentlyContinue
    }
}
if ($backup.Count -gt 0) {
    Set-ItemProperty -Path $agbKey -Name "NetworkCardBackup" -Value (ConvertTo-Json -InputObject $backup -Compress) -Type String
}
