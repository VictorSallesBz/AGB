$agbKey = "HKLM:\SOFTWARE\AGB"
$saved = Get-ItemProperty -Path $agbKey -ErrorAction SilentlyContinue
$plan = $saved.GamingPowerPlan
$previous = $saved.GamingPowerPlanPrevious
if (-not $previous -or -not (powercfg /list | Select-String -SimpleMatch $previous)) {
    $previous = "381b4222-f694-41f0-9685-ff5bb260df2e" # Balanced, the Windows default
}
# Another plan may have been chosen in the meantime
if (-not $plan -or (powercfg /getactivescheme | Out-String) -like "*$plan*") {
    powercfg /setactive $previous
    if ($LASTEXITCODE -ne 0) { throw "Windows did not accept the previous power plan ($previous)" }
}
if ($plan) { powercfg /delete $plan | Out-Null }
Remove-ItemProperty -Path $agbKey -Name "GamingPowerPlan" -ErrorAction SilentlyContinue
Remove-ItemProperty -Path $agbKey -Name "GamingPowerPlanPrevious" -ErrorAction SilentlyContinue
