DISM.exe /Online /Set-ReservedStorageState /State:Disabled /Quiet /NoRestart
if ($LASTEXITCODE -notin 0, 3010) { throw "DISM could not disable reserved storage (code $LASTEXITCODE). A pending Windows update can cause this." }
if (-not (Test-Path "HKLM:\SOFTWARE\AGB")) { New-Item -Path "HKLM:\SOFTWARE\AGB" -Force | Out-Null }
Set-ItemProperty -Path "HKLM:\SOFTWARE\AGB" -Name "DisableReservedStorage" -Value 1 -Type DWord
