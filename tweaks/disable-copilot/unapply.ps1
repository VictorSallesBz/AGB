foreach ($path in "HKCU:\Software\Policies\Microsoft\Windows\WindowsCopilot", "HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsCopilot") {
    Remove-ItemProperty -Path $path -Name "TurnOffWindowsCopilot" -ErrorAction SilentlyContinue
}
Restore-AgbApp -Name "Microsoft.Copilot" -StoreId "9NHT9RB2F4HD"
