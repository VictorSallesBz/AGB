$fs = "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem"
# 0x80000002: last access time managed by Windows (default)
Set-ItemProperty -Path $fs -Name "NtfsDisableLastAccessUpdate" -Value ([int]0x80000002) -Type DWord
# 2: decided per volume (default)
Set-ItemProperty -Path $fs -Name "NtfsDisable8dot3NameCreation" -Value 2 -Type DWord
