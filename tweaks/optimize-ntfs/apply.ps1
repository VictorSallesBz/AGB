$fs = "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem"
# 0x80000001: last access time off, chosen by the user
Set-ItemProperty -Path $fs -Name "NtfsDisableLastAccessUpdate" -Value ([int]0x80000001) -Type DWord
Set-ItemProperty -Path $fs -Name "NtfsDisable8dot3NameCreation" -Value 1 -Type DWord
