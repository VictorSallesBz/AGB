$searchPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Search"
if (Test-Path $searchPath) {
    Set-ItemProperty -Path $searchPath -Name "BingSearchEnabled" -Type DWord -Value 1
    Remove-ItemProperty -Path $searchPath -Name "CortanaConsent" -ErrorAction SilentlyContinue
}

$explorerPath = "HKCU:\Software\Policies\Microsoft\Windows\Explorer"
if (Test-Path $explorerPath) {
    Remove-ItemProperty -Path $explorerPath -Name "DisableSearchBoxSuggestions" -ErrorAction SilentlyContinue
}

# The other Bing apps no longer exist in the Microsoft Store
Restore-AgbApp -Name "Microsoft.BingNews" -StoreId "9WZDNCRFHVFW"
Restore-AgbApp -Name "Microsoft.BingWeather" -StoreId "9WZDNCRFJ3Q2"
