$folders = @("discord", "discordptb", "discordcanary" | ForEach-Object { Join-Path $env:APPDATA $_ } | Where-Object { Test-Path $_ })
if ($folders.Count -eq 0) { throw "Discord was not found on this computer" }

# Discord rewrites its settings when it closes, so it has to be closed first
Get-Process -Name "Discord", "DiscordPTB", "DiscordCanary" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Milliseconds 800

$changes = @{
    enableHardwareAcceleration = $false # current versions
    ENABLE_HWACCEL             = $false # older versions
    MINIMIZE_TO_TRAY           = $true
    OPEN_ON_STARTUP            = $false
}

foreach ($folder in $folders) {
    $file = Join-Path $folder "settings.json"
    $backup = "$file.agb_backup"
    $text = if (Test-Path $file) { [IO.File]::ReadAllText($file) } else { "{}" }
    # An unreadable file stops here, before anything is written
    $settings = $text | ConvertFrom-Json -ErrorAction Stop
    if (-not $settings) { $settings = New-Object PSObject }
    if (-not (Test-Path $backup)) { [IO.File]::WriteAllText($backup, $text) }

    foreach ($name in $changes.Keys) {
        $settings | Add-Member -NotePropertyName $name -NotePropertyValue $changes[$name] -Force
    }
    # WriteAllText writes UTF-8 without BOM; Discord cannot read a file that starts with one
    [IO.File]::WriteAllText($file, ($settings | ConvertTo-Json -Depth 20))

    foreach ($cache in "Cache", "Code Cache", "GPUCache", "DawnGraphiteCache", "DawnWebGPUCache", "Crashpad", "logs", "sentry") {
        $target = Join-Path $folder $cache
        if (Test-Path $target) { Remove-Item -Path "$target\*" -Recurse -Force -ErrorAction SilentlyContinue }
    }
}
