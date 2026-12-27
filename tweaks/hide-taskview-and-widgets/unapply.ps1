$advanced = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced"
Set-ItemProperty -Path $advanced -Name "ShowTaskViewButton" -Type DWord -Value 1
Set-ItemProperty -Path $advanced -Name "TaskbarDa" -Type DWord -Value 1 -ErrorAction SilentlyContinue
if (-not (Get-AppxPackage *WebExperience*)) {
    winget install 9MSSGKG348SP --source msstore --accept-source-agreements --accept-package-agreements --silent
}
Restart-Explorer
