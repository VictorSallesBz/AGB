# The files are moved out first. Nothing is uninstalled or changed unless that worked.
$oneDrive = $env:OneDrive
if (-not $oneDrive) {
    $oneDrive = (Get-ItemProperty -Path "HKCU:\Environment" -Name "OneDrive" -ErrorAction SilentlyContinue).OneDrive
}

# 1. Find the uninstaller (installed for this user or for the whole computer)
$command = $null
foreach ($root in "HKCU:\Software", "HKLM:\SOFTWARE", "HKLM:\SOFTWARE\WOW6432Node") {
    $key = "$root\Microsoft\Windows\CurrentVersion\Uninstall\OneDriveSetup.exe"
    $command = (Get-ItemProperty -Path $key -Name "UninstallString" -ErrorAction SilentlyContinue).UninstallString
    if ($command) { break }
}
if (-not $command) { throw "OneDrive is not installed on this computer" }
if ($command -notmatch '^\s*(?:"([^"]+)"|(.+?\.exe))\s*(.*)$') { throw "The OneDrive uninstaller could not be read: $command" }
$setup = if ($matches[1]) { $matches[1] } else { $matches[2] }
$setupArgs = $matches[3]

Get-Process -Name "OneDrive" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

# 2. Move the files to the user's folder
if ($oneDrive -and (Test-Path -LiteralPath $oneDrive)) {
    # Files that exist only in the cloud cannot be moved, they would have to be downloaded first
    $cloudOnly = @(Get-ChildItem -LiteralPath $oneDrive -Recurse -File -Force -ErrorAction SilentlyContinue |
        Where-Object { ([int]$_.Attributes -band 0x400000) -or ([int]$_.Attributes -band 0x1000) })
    if ($cloudOnly.Count -gt 0) {
        throw "$($cloudOnly.Count) file(s) exist only in the OneDrive cloud. Right-click the OneDrive folder, choose 'Always keep on this device', wait for the download and try again."
    }
    $target = $env:USERPROFILE.TrimEnd("\", " ")
    # /xo keeps the newer file when the same name exists in both places
    & robocopy.exe $oneDrive $target /e /mov /xj /xo /r:1 /w:1 /np /nfl /ndl | Out-Null
    if ($LASTEXITCODE -ge 8) {
        throw "Some files could not be moved out of $oneDrive (robocopy code $LASTEXITCODE). OneDrive was not removed."
    }
}

# 3. Point Desktop, Documents and Pictures back to the local folders
$shell = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders"
$folders = @{
    "Desktop"                                = "Desktop"
    "Personal"                               = "Documents"
    "{F42EE2D3-909F-4907-8871-4C22FC0BF756}" = "Documents"
    "My Pictures"                            = "Pictures"
    "{0DDD015D-B06C-45D5-8C4C-F59713854639}" = "Pictures"
    "My Music"                               = "Music"
    "My Video"                               = "Videos"
    "{374DE290-123F-4565-9164-39C4925E467B}" = "Downloads"
}
$registry = Get-Item -Path $shell
foreach ($name in $folders.Keys) {
    # Only folders that really were inside OneDrive: someone may keep Documents on another drive
    $current = [string]$registry.GetValue($name)
    if ($oneDrive -and $current -like "$($oneDrive.TrimEnd('\'))\*") {
        $local = Join-Path $env:USERPROFILE $folders[$name]
        if (-not (Test-Path -LiteralPath $local)) { New-Item -ItemType Directory -Path $local -Force | Out-Null }
        # Written directly so that undoing never points these folders back to an empty OneDrive
        [Microsoft.Win32.Registry]::SetValue($registry.Name, $name, "%USERPROFILE%\$($folders[$name])", "ExpandString")
    }
}

# 4. Uninstall
$process = Start-Process -FilePath $setup -ArgumentList ("$setupArgs /silent".Trim()) -PassThru -Wait
if ($process.ExitCode -ne 0) { Write-Error "The OneDrive uninstaller returned code $($process.ExitCode)" }

# 5. Leftovers
foreach ($path in "$env:LOCALAPPDATA\Microsoft\OneDrive", "$env:LOCALAPPDATA\OneDrive", "$env:ProgramData\Microsoft OneDrive", "$env:SystemDrive\OneDriveTemp") {
    if (Test-Path -LiteralPath $path) { Remove-Item -LiteralPath $path -Recurse -Force -ErrorAction SilentlyContinue }
}
if ($oneDrive -and (Test-Path -LiteralPath $oneDrive)) {
    $left = @(Get-ChildItem -LiteralPath $oneDrive -Recurse -File -Force -ErrorAction SilentlyContinue)
    if ($left.Count -eq 0) { Remove-Item -LiteralPath $oneDrive -Recurse -Force -ErrorAction SilentlyContinue }
}
foreach ($clsid in "Registry::HKEY_CLASSES_ROOT\CLSID\{018D5C66-4533-4307-9B53-224DE2ED1FE6}", "Registry::HKEY_CLASSES_ROOT\Wow6432Node\CLSID\{018D5C66-4533-4307-9B53-224DE2ED1FE6}") {
    if (Test-Path $clsid) { Set-ItemProperty -Path $clsid -Name "System.IsPinnedToNameSpaceTree" -Value 0 -Type DWord -ErrorAction SilentlyContinue }
}
Remove-Item -Force -ErrorAction SilentlyContinue "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\OneDrive.lnk"
Get-ScheduledTask -TaskPath "\" -TaskName "OneDrive*" -ErrorAction SilentlyContinue | Unregister-ScheduledTask -Confirm:$false
Restart-Explorer
