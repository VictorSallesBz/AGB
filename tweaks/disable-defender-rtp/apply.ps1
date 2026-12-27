# With Tamper Protection on (the Windows default) Defender ignores every change made by a program
if ((Get-MpComputerStatus -ErrorAction SilentlyContinue).IsTamperProtected) {
    throw "Tamper Protection is on. Turn it off in Windows Security > Virus & threat protection > Manage settings, then try again."
}
Set-MpPreference -DisableRealtimeMonitoring $true -ErrorAction SilentlyContinue
$policyPath = "HKLM:\SOFTWARE\Policies\Microsoft\Windows Defender\Real-Time Protection"
if (-not (Test-Path $policyPath)) { New-Item -Path $policyPath -Force | Out-Null }
Set-ItemProperty -Path $policyPath -Name "DisableRealtimeMonitoring" -Type DWord -Value 1
