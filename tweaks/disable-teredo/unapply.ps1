netsh interface teredo set state default | Out-Null
if ($LASTEXITCODE -ne 0) { throw "netsh could not restore Teredo (code $LASTEXITCODE)" }
Remove-ItemProperty -Path "HKLM:\SOFTWARE\AGB" -Name "DisableTeredo" -ErrorAction SilentlyContinue
