Get-Process -Name "Discord", "DiscordPTB", "DiscordCanary" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Milliseconds 800

foreach ($name in "discord", "discordptb", "discordcanary") {
    $file = Join-Path $env:APPDATA "$name\settings.json"
    $backup = "$file.agb_backup"
    if (-not (Test-Path $backup)) { continue }
    $original = [IO.File]::ReadAllText($backup) | ConvertFrom-Json -ErrorAction Stop
    $text = if (Test-Path $file) { [IO.File]::ReadAllText($file) } else { "{}" }
    $settings = $text | ConvertFrom-Json -ErrorAction Stop
    if (-not $settings) { $settings = New-Object PSObject }

    # Only the options AGB changed go back; anything you changed since then is kept
    foreach ($option in "enableHardwareAcceleration", "ENABLE_HWACCEL", "MINIMIZE_TO_TRAY", "OPEN_ON_STARTUP") {
        $settings.PSObject.Properties.Remove($option)
        if ($original -and $original.PSObject.Properties[$option]) {
            $settings | Add-Member -NotePropertyName $option -NotePropertyValue $original.$option
        }
    }
    [IO.File]::WriteAllText($file, ($settings | ConvertTo-Json -Depth 20))
    Remove-Item -Path $backup -Force
}

# Set by AGB versions up to 1.0.0
[Environment]::SetEnvironmentVariable("DISCORD_DISABLE_OVERLAY", $null, "User")
