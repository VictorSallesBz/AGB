$disabledByAgb = (Get-ItemProperty -Path "HKLM:\SOFTWARE\AGB" -Name "RecallFeatureDisabled" -ErrorAction SilentlyContinue).RecallFeatureDisabled

$path = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsAI"
Remove-ItemProperty -Path $path -Name "AllowRecallEnablement" -ErrorAction SilentlyContinue
Remove-ItemProperty -Path $path -Name "DisableAIDataAnalysis" -ErrorAction SilentlyContinue

if ($disabledByAgb -eq 1) {
    # LimitAccess: uses the files Windows kept instead of a download that can take many minutes
    DISM.exe /Online /Enable-Feature /FeatureName:Recall /LimitAccess /NoRestart /Quiet
    if ($LASTEXITCODE -notin 0, 3010) {
        Write-AgbWarning "Windows did not turn the Recall component back on (code $LASTEXITCODE). Use 'Turn Windows features on or off'."
    }
    Remove-ItemProperty -Path "HKLM:\SOFTWARE\AGB" -Name "RecallFeatureDisabled" -ErrorAction SilentlyContinue
}
