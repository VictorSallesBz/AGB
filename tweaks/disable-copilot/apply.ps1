foreach ($path in "HKCU:\Software\Policies\Microsoft\Windows\WindowsCopilot", "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsCopilot") {
    if (-not (Test-Path $path)) { New-Item -Path $path -Force | Out-Null }
    Set-ItemProperty -Path $path -Name "TurnOffWindowsCopilot" -Value 1 -Type DWord
}
Remove-AgbApp "Microsoft.Copilot"
