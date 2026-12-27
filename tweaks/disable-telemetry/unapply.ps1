$cu = "HKCU:\Software\Microsoft"
$added = @(
    @("$cu\Windows\CurrentVersion\AdvertisingInfo", "Enabled"),
    @("$cu\Windows\CurrentVersion\Privacy", "TailoredExperiencesWithDiagnosticDataEnabled"),
    @("$cu\Speech_OneCore\Settings\OnlineSpeechPrivacy", "HasAccepted"),
    @("$cu\Input\TIPC", "Enabled"),
    @("$cu\InputPersonalization", "RestrictImplicitInkCollection"),
    @("$cu\InputPersonalization", "RestrictImplicitTextCollection"),
    @("$cu\InputPersonalization\TrainedDataStore", "HarvestContacts"),
    @("$cu\Personalization\Settings", "AcceptedPrivacyPolicy"),
    @("$cu\Windows\CurrentVersion\Explorer\Advanced", "Start_TrackProgs"),
    @("$cu\Siuf\Rules", "NumberOfSIUFInPeriod"),
    @("$cu\Windows\CurrentVersion\UserProfileEngagement", "ScoobeSystemSettingEnabled"),
    @("$cu\Windows\CurrentVersion\ContentDeliveryManager", "SubscribedContent-310093Enabled"),
    @("$cu\Windows\CurrentVersion\ContentDeliveryManager", "SubscribedContent-338389Enabled"),
    @("HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\DataCollection", "AllowTelemetry"),
    @("HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection", "AllowTelemetry"),
    @("HKLM:\SOFTWARE\Policies\Microsoft\Windows\System", "PublishUserActivities"),
    @("HKLM:\SOFTWARE\Policies\Microsoft\Windows\OOBE", "DisablePrivacyExperience"),
    @("HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\OOBE", "PrivacyConsentStatus"),
    @("HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\OOBE", "DisablePrivacyExperience")
)
foreach ($entry in $added) {
    Remove-ItemProperty -Path $entry[0] -Name $entry[1] -ErrorAction SilentlyContinue
}

# Defender sample submission: back to what it was (1 = send safe samples, the Windows default)
$samples = (Get-ItemProperty -Path "HKLM:\SOFTWARE\AGB" -Name "PreviousSamplesConsent" -ErrorAction SilentlyContinue).PreviousSamplesConsent
if ($null -eq $samples) { $samples = 1 }
Set-MpPreference -SubmitSamplesConsent $samples -ErrorAction SilentlyContinue
Remove-ItemProperty -Path "HKLM:\SOFTWARE\AGB" -Name "PreviousSamplesConsent" -ErrorAction SilentlyContinue

Set-Service -Name diagtrack -StartupType Automatic -ErrorAction SilentlyContinue
Start-Service -Name diagtrack -ErrorAction SilentlyContinue
Set-Service -Name WerSvc -StartupType Manual -ErrorAction SilentlyContinue

# Windows default: 3.5 GB
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control" -Name "SvcHostSplitThresholdInKB" -Value 0x380000 -Type DWord -ErrorAction SilentlyContinue
