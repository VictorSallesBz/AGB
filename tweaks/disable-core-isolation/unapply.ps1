# Without the value Windows decides by itself, which is the default.
$hvciPath = "HKLM:\SYSTEM\CurrentControlSet\Control\DeviceGuard\Scenarios\HypervisorEnforcedCodeIntegrity"
if (Test-Path $hvciPath) {
    Remove-ItemProperty -Path $hvciPath -Name "Enabled" -ErrorAction SilentlyContinue
}
