Enable-MMAgent -MemoryCompression -ErrorAction Stop
Remove-ItemProperty -Path "HKLM:\SOFTWARE\AGB" -Name "DisableMemoryCompression" -ErrorAction SilentlyContinue
