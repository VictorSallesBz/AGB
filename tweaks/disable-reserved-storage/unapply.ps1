DISM.exe /Online /Set-ReservedStorageState /State:Enabled /Quiet /NoRestart
if ($LASTEXITCODE -notin 0, 3010) { throw "DISM could not enable reserved storage (code $LASTEXITCODE). A pending Windows update can cause this." }
Remove-ItemProperty -Path "HKLM:\SOFTWARE\AGB" -Name "DisableReservedStorage" -ErrorAction SilentlyContinue
