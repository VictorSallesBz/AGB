$path = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsAI"
if (-not (Test-Path $path)) { New-Item -Path $path -Force | Out-Null }
Set-ItemProperty -Path $path -Name "AllowRecallEnablement" -Type DWord -Value 0
Set-ItemProperty -Path $path -Name "DisableAIDataAnalysis" -Type DWord -Value 1

# Most computers do not have the Recall component. Only when it was on is it turned off here, and
# this is remembered so undoing never installs it on a computer that did not have it.
$feature = Get-WindowsOptionalFeature -Online -FeatureName Recall -ErrorAction SilentlyContinue
if ($feature -and [string]$feature.State -in "Enabled", "EnablePending") {
    DISM.exe /Online /Disable-Feature /FeatureName:Recall /NoRestart /Quiet
    if ($LASTEXITCODE -in 0, 3010) {
        if (-not (Test-Path "HKLM:\SOFTWARE\AGB")) { New-Item -Path "HKLM:\SOFTWARE\AGB" -Force | Out-Null }
        Set-ItemProperty -Path "HKLM:\SOFTWARE\AGB" -Name "RecallFeatureDisabled" -Value 1 -Type DWord
    } else {
        Write-AgbWarning "Recall is blocked, but Windows did not remove its component (code $LASTEXITCODE)."
    }
}
