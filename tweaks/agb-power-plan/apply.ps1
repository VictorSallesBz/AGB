# Creates a separate power plan, so the plans you already have are never modified.
$guidRegex = '[a-fA-F0-9]{8}(-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}'
$agbKey = "HKLM:\SOFTWARE\AGB"
if (-not (Test-Path $agbKey)) { New-Item -Path $agbKey -Force | Out-Null }

$current = if ((powercfg /getactivescheme | Out-String) -match $guidRegex) { $matches[0] }
$plan = (Get-ItemProperty -Path $agbKey -Name "GamingPowerPlan" -ErrorAction SilentlyContinue).GamingPowerPlan
if (-not $plan -or -not (powercfg /list | Select-String -SimpleMatch $plan)) {
    $plan = $null
    # Ultimate Performance, High performance, Balanced: not every PC has all three.
    foreach ($base in "e9a42b02-d5df-448d-aa00-03f14749eb61", "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c", "381b4222-f694-41f0-9685-ff5bb260df2e") {
        if ((powercfg /duplicatescheme $base 2>&1 | Out-String) -match $guidRegex) {
            $plan = $matches[0]
            break
        }
    }
    if (-not $plan) { throw "Windows did not allow creating a power plan" }
    powercfg /changename $plan "AGB Gaming" "Created by AGB" | Out-Null
}
Set-ItemProperty -Path $agbKey -Name "GamingPowerPlan" -Value $plan -Type String
# Coming from AGB's other plan, the one to go back to is still the user's own
$other = Get-ItemProperty -Path $agbKey -ErrorAction SilentlyContinue
if ($current -and $current -eq $other.UltimatePowerPlan) { $current = $other.UltimatePowerPlanPrevious }
if ($current -and $current -ne $plan) {
    Set-ItemProperty -Path $agbKey -Name "GamingPowerPlanPrevious" -Value $current -Type String
}

# Core parking off (all cores stay available)
powercfg /setacvalueindex $plan SUB_PROCESSOR 0cc5b647-c1df-4596-9299-d7a6a057d115 100
powercfg /setacvalueindex $plan SUB_PROCESSOR 893de357-2a68-4d19-b2c0-0450e7a5abe7 100
# The clock may still drop while idle; only the 100% ceiling matters for boost
powercfg /setacvalueindex $plan SUB_PROCESSOR PROCTHROTTLEMIN 5
powercfg /setacvalueindex $plan SUB_PROCESSOR PROCTHROTTLEMAX 100
# PCI Express link power management off
powercfg /setacvalueindex $plan SUB_PCIEXPRESS ee12f906-9904-4f08-9b03-ba8115ca4127 0
# Screen and sleep: never, only while plugged in. Battery settings are left alone.
powercfg /setacvalueindex $plan SUB_VIDEO VIDEOIDLE 0
powercfg /setacvalueindex $plan SUB_SLEEP STANDBYIDLE 0

powercfg /setactive $plan
if ($LASTEXITCODE -ne 0) { throw "Windows did not accept the AGB power plan" }
