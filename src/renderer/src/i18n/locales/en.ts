import { LocaleData } from "../types"

export const en: LocaleData = {
  ui: {
    // Navigation
    navHome: "Dashboard",
    navTweaks: "Tweaks",
    navPerformance: "Performance",
    navDebloat: "Apps",
    navUtilities: "Utilities",
    navCleaner: "Clean",
    navRestore: "System Restore",
    navDns: "DNS Manager",
    navSettings: "Settings",

    // Common actions & status
    apply: "Apply",
    cancel: "Cancel",
    delete: "Delete",
    refresh: "Refresh",
    flushDnsBtn: "Flush DNS Cache",
    flushDnsSuccess: "Windows DNS cache flushed successfully!",
    storageSenseTitle: "Storage Sense (Auto Clean)",
    storageSenseDesc:
      "Allows Windows 11 to automatically clean temporary files and recycle bin in the background.",
    storageSenseOpenSettings: "Windows Settings",
    storageSenseEnabledToast: "Storage Sense enabled successfully!",
    storageSenseDisabledToast: "Storage Sense disabled.",
    loading: "Loading...",
    success: "Success",
    error: "Error",
    warning: "Warning",
    runNow: "Run Now",
    cleaning: "Cleaning...",
    uninstall: "Uninstall",
    uninstalling: "Uninstalling...",
    enabled: "Enabled",
    disabled: "Disabled",
    recommended: "Recommended",
    safe: "Safe",
    risky: "Risky",
    caution: "Caution",
    active: "Active",
    inactive: "Inactive",
    size: "Size",
    freed: "freed",
    unknown: "Unknown",
    calculating: "Calculating...",
    version: "Version",
    totalSizeLabel: "Total size:",
    totalFreedLabel: "Total freed:",
    lastCleanedLabel: "Last cleaned:",
    notCleanedYet: "Not cleaned yet.",
    selectAll: "Select All",
    deselectAll: "Unselect All",
    cleanSelected: "Clean Selected",

    // Dashboard
    cpuTitle: "CPU",
    cpuSubtitle: "Processor Information",
    model: "Model",
    cores: "Cores",
    threads: "Threads",
    usage: "Usage",
    temperature: "Temperature",
    gpuTitle: "GPU",
    gpuSubtitle: "Graphics Information",
    vram: "VRAM",
    type: "Type",
    memoryTitle: "Memory",
    memorySubtitle: "RAM Information",
    totalMemory: "Total Memory",
    speed: "Speed",
    systemTitle: "System",
    systemSubtitle: "OS Information",
    os: "Operating System",
    storageTitle: "Storage",
    storageSubtitle: "Disk Information",
    drive: "Drive",
    activity: "Activity",
    readSpeed: "Read",
    writeSpeed: "Write",
    tweaksTitle: "Tweaks",
    tweaksSubtitle: "Applied Tweaks",
    availableTweaks: "Available Tweaks",
    activeTweaks: "Active Tweaks",
    loadingSystemData: "Loading latest system data...",

    // Game Mode / Game Booster
    gameModeTitle: "Game Booster",
    gameModeDesc:
      "While you play, uses the best available power plan and pauses Windows Search, update downloads and notifications.",
    gameModeActive: "Active",
    gameModeInactive: "Inactive",
    gameModeActivate: "Activate Game Mode",
    gameModeDeactivate: "Deactivate Game Mode",
    gameModeTelemetryPaused:
      "Windows Search, update downloads, notifications and the readings on this page are paused. Turn it off when you finish playing to bring everything back.",
    gameModeActivatedToast: "Game Mode is on.",
    gameModeDeactivatedToast: "Game Mode is off. Your previous settings are back.",

    // Tweaks
    searchTweaksPlaceholder: "Search tweaks...",
    catAll: "All",
    catGeneral: "General",
    catAppearance: "Appearance",
    catPerformance: "Performance",
    catPrivacy: "Privacy",
    catGaming: "Gaming",
    catNetwork: "Network",
    catGPU: "GPU",
    catSystem: "System",
    reapplyTip: "Tip: Hold 'Alt' to force reapply tweaks.",
    badgeDocs: "Manual",
    badgeApply: "Apply",
    badgeReapply: "Reapply",

    // Clean
    systemCleanerTitle: "System Cleaner",
    calculatingTotalSize: "Calculating total size...",
    cleaningProgress: "Cleaning...",

    // Utilities
    searchUtilitiesPlaceholder: "Search utilities...",

    // Restore Points
    searchRestorePointsPlaceholder: "Search Restore Points...",
    createRestorePoint: "Create a Quick Restore Point",
    createCustomRestorePoint: "Custom Restore Point",
    deleteAllRestorePoints: "Delete All",
    quickRestorePoint: "Quick Restore Point",
    noRestorePointsFound: "No Restore Points Found",
    noRestorePointsMatch: "No restore points match your search.",
    restorePointNotice: "Create a restore point to preserve your system state.",
    colName: "Name",
    colActions: "Actions",
    btnRestore: "Restore",
    tabRestorePoints: "Restore Points",
    tabRevertTweaks: "Revert Applied Tweaks",
    undoAllTweaks: "Undo All Tweaks",
    undo: "Undo",
    tweak: "Tweak",
    notReversible: "Not reversible",
    whyNotReversible: "Why are some tweaks not reversible?",
    undoWarningFootnote:
      "Undoing some tweaks downloads apps again, so it can take a few minutes and needs internet access.",
    systemRestoreNotice:
      "Listing and creating restore points works directly via Windows System Restore.",
    restoreSystemTitle: "Restore System",
    restoreSystemConfirm: "Are you sure you want to restore your system to",
    restoreSystemWarning:
      "Your PC will restart shortly and the restore point will be applied. Your files will not be affected, but recently installed applications may be lost.",
    createCustomRestorePointTitle: "Create Custom Restore Point",
    enterRestorePointName: "Enter restore point name",
    deleteAllRestorePointsTitle: "Delete All Restore Points",
    deleteAllRestorePointsConfirm:
      "Are you sure you want to delete all restore points? This action cannot be undone and will remove all system restore points from your computer.",
    noAppliedTweaks: "No Applied Tweaks",
    noAppliedTweaksDesc: "You don't have any tweaks applied. Go to the Tweaks page to apply some.",
    confirmUndoAllTitle: "Undo All Tweaks",

    // DNS Manager
    testLatency: "Test Latency",
    customDNS: "Custom DNS",
    primaryDNS: "Primary DNS",
    secondaryDNS: "Secondary DNS (Optional)",
    applyCustomDNS: "Apply Custom DNS",
    timeout: "Timeout",
    confirmDNSChange: "Confirm DNS Change",
    confirmDNSChangeText: "You are about to change your DNS servers to",
    dnsFlushWarning:
      "This applies to the network adapters connected to the internet, and the DNS cache is flushed. Choose Automatic to go back to your provider's DNS.",
    enterValidIpv4: "Enter valid IPv4 addresses for custom DNS servers.",
    testCustomDnsPing: "Test DNS Ping",
    testPingIpTitle: "Test Ping to IP / Domain",
    testPingIpPlaceholder: "Enter an IP or domain (e.g. 8.8.8.8, 1.1.1.1, google.com)...",
    testPingBtn: "Test Ping",
    testPingTesting: "Testing...",
    testPingQuickPresets: "Quick Tests:",
    pingStatusExcellent: "Excellent",
    pingStatusGood: "Good",
    pingStatusModerate: "Moderate",
    pingStatusHigh: "High",
    pingStatusTimeout: "Timeout / Unreachable",
    customDnsPingResults: "Custom DNS Latency:",

    // Apps (Debloat)
    subTabInstalledApps: "Installed Apps",
    subTabStartupApps: "Windows Startup",
    searchAppsPlaceholder: "Search installed apps...",
    searchStartupPlaceholder: "Search startup programs...",
    uninstallSelected: "Uninstall Selected",
    confirmUninstall: "Confirm Uninstallation",
    loadingInstalledApps: "Loading installed apps...",
    loadingStartupApps: "Loading startup programs...",
    noInstalledAppsFound: "No installed apps found.",
    noStartupAppsFound: "No startup programs found.",
    colAppName: "Name",
    colAppPublisher: "Publisher",
    colAppVersion: "Version",
    colAppDate: "Install Date",
    colAppSize: "Size",
    colStartupName: "Program",
    colStartupLocation: "Location",
    colStartupCommand: "Command / Path",
    colStartupStatus: "Status",
    startupToggleSuccess: "Startup status changed successfully.",
    startupToggleError: "Failed to change startup status.",

    // Settings
    appearance: "Appearance",
    theme: "Theme",
    themeSystem: "System",
    themeDark: "Dark",
    themeLight: "Light",
    updates: "Updates",
    checkForUpdates: "Check for Updates",
    dataManagement: "Data Management",
    legacyBackups: "Legacy Backups",
    legacyBackupsDesc: "Removes the C:\\AGB folder, where old versions kept registry backups",
    deleteBackups: "Delete Backups",
    deleteLegacyBackupsTitle: "Delete Legacy Backups",
    deleteLegacyBackupsConfirm:
      "The C:\\AGB folder and everything in it will be permanently deleted. Do you want to continue?",
    clearCache: "Clear AGB Cache",
    clearCacheDesc: "Remove temporary files/logs AGB may leave behind.",
    clearCacheBtn: "Clear Cache",
    language: "Language",
    languageDesc: "Select the interface language for the application",
    loadingSystemDataDesc: "This may take a while depending on your system",
  },

  tweaks: {
    "24-hour-clock": {
      title: "Set 24-Hour Clock",
      description: "Changes clock to display 24-hour format.",
    },
    "align-taskbar-left": {
      title: "Align Taskbar to Left",
      description: "Aligns the taskbar icons to the left side of the screen.",
    },
    "debloat-windows": {
      title: "Debloat Windows",
      description:
        "Opens the list of built-in Windows apps so you can choose which ones to uninstall.",
    },
    "detailed-bsod": {
      title: "Detailed BSOD",
      description: "Enables detailed crash information on the Blue Screen of Death.",
    },
    "disable-background-ms-store-apps": {
      title: "Disable Background MS Store Apps",
      description:
        "Prevents Microsoft Store apps from running in the background and consuming CPU and RAM.",
    },
    "consumer-features": {
      title: "Disable Consumer Features",
      description:
        "Disables automatic installation of suggested apps and sponsored Microsoft Store shortcuts.",
      warning: "Some default apps may become inaccessible.",
      modal:
        "Disabling consumer features may make some default apps inaccessible (e.g., Phone Link). Are you sure?",
    },
    "disable-copilot": {
      title: "Disable Microsoft Copilot",
      description:
        "Removes the Microsoft Copilot app and blocks the assistant through Windows policy.",
    },
    "disable-core-isolation": {
      title: "Disable Core Isolation (Memory Integrity)",
      description:
        "Turns off Memory Integrity (HVCI). May add a few frames in CPU-limited games, at the cost of less protection against malicious drivers.",
      warning:
        "Lowers Windows security. Do not use it if you play on FACEIT, GamersClub or Valorant (Vanguard), which may require HVCI.",
      modal:
        "Memory Integrity stops malicious drivers from running with full access to the system. Turning it off may add a few frames in CPU-limited games, but **leaves the PC less protected**.\n\n**Do not use it** if you play **CS2 on FACEIT / GamersClub** or **Valorant (Vanguard)**: these platforms may require HVCI.",
    },
    "disable-defender-rtp": {
      title: "Disable Defender Real-Time Protection",
      description:
        "Disables continuous background scans by Microsoft Defender to free up disk and CPU usage.",
      warning: "Requires Tamper Protection to be disabled in Windows Security first.",
      modal:
        "To disable Defender Real-Time Protection on Windows 10/11, you must first disable **Tamper Protection**:\n\n1. Open **Windows Security** -> **Virus & threat protection**\n2. Click **Manage settings** under 'Virus & threat protection settings'\n3. Turn **Tamper Protection** to **Off**\n\nOnce Tamper Protection is Off, this tweak will disable Real-Time scanning. Note: This does not disable the entire Defender suite.",
    },
    "disable-edge-pre-launching": {
      title: "Disable Edge Pre-Launching",
      description: "Prevents Microsoft Edge from pre-launching background processes at startup.",
    },
    "disable-gamebar": {
      title: "Disable Xbox Game Bar",
      description: "Removes Xbox Game Bar and turns off background game recording.",
      warning:
        "Do not use on dual-chiplet Ryzen X3D CPUs (7900X3D, 7950X3D, 9900X3D, 9950X3D): Windows uses Game Bar to place the game on the right cores.",
      modal:
        "Removes Game Bar (Win + G) and background recording. You won't miss it if you record with another program.\n\n**Do not use** on dual-chiplet Ryzen X3D CPUs (7900X3D, 7950X3D, 9900X3D, 9950X3D): Windows uses Game Bar there to recognize the game and place it on the 3D V-Cache cores. Single-chiplet X3D CPUs such as the 5800X3D, 7800X3D and 9800X3D do not depend on it.",
    },
    "disable-hibernation": {
      title: "Disable Hibernation",
      description:
        "Disables hibernation and deletes hiberfil.sys, freeing up several gigabytes on drive C:.",
      warning:
        "When to use: Desktop PCs to free SSD space. When NOT to use: Laptops relying on hibernation.",
    },
    "disable-location-tracking": {
      title: "Disable Location Tracking",
      description: "Blocks Windows and background applications from accessing geolocation data.",
    },
    "disable-lockscreen-blur": {
      title: "Disable Lockscreen Blur",
      description:
        "Shows a sharp background picture on the sign-in screen, without the blur effect.",
    },
    "disable-mouse-acceleration": {
      title: "Disable Mouse Acceleration (1:1 Raw Input)",
      description:
        "Removes pointer acceleration for consistent, pixel-perfect 1:1 aiming in games.",
      modal: "This overrides the default mouse acceleration settings in Windows.",
    },
    "disable-telemetry": {
      title: "Disable Telemetry and Data Collection",
      description:
        "Turns off diagnostic data, the DiagTrack service, Windows error reports and Defender's automatic sample submission.",
    },
    "disable-windows-recall": {
      title: "Disable Windows Recall",
      description:
        "Disables continuous background snapshot recording and AI processing in Windows 11.",
    },
    "disable-xbox-services": {
      title: "Disable Xbox Services",
      description:
        "Disables background Xbox ecosystem services if you don't use Xbox App or Game Pass.",
      warning:
        "When to use: Steam/Riot/Epic players. When NOT to use: PC Game Pass, Xbox App, or Xbox wireless adapter users.",
      modal:
        "**When to use:** Recommended if you only play on Steam/Epic/Riot and want to disable background Xbox services.\n\n**When NOT to use:** Do NOT apply if you use **PC Game Pass**, the **Xbox App**, or Microsoft Store multiplayer.",
    },
    "enable-dark-mode": {
      title: "Enable Dark Mode",
      description: "Enables system-wide dark theme across Windows and compatible applications.",
    },
    "enable-end-task-right-click": {
      title: "Enable 'End Task' in Taskbar Right-Click",
      description: "Adds quick 'End Task' option to the taskbar context menu.",
    },
    "enable-game-mode": {
      title: "Enable Windows Game Mode",
      description:
        "Turns on Windows Game Mode, which prioritizes the game and holds back updates while you play.",
    },
    "enable-hags": {
      title: "Enable Hardware Accelerated GPU Scheduling",
      description:
        "Moves part of video memory scheduling to the GPU itself. Required for DLSS Frame Generation; gains in other games vary.",
      warning:
        "When to use: Modern RTX/RX GPUs (required for DLSS Frame Gen). When NOT to use: If you experience OBS stutters or use older GTX/RX 500 GPUs.",
    },
    "enable-legacy-photo-viewer": {
      title: "Restore Classic Windows Photo Viewer",
      description: "Restores the lightweight and instant classic Windows 7 Photo Viewer.",
    },
    "enable-optimization-for-windowed-games": {
      title: "Optimizations for Windowed Games",
      description: "Enables modern DirectX presentation model and Auto HDR for windowed games.",
    },
    "hide-taskview-and-widgets": {
      title: "Hide Task View and Widgets",
      description:
        "Removes the Widgets and Task View buttons from the taskbar and uninstalls the Widgets package.",
      modal:
        "The Windows Widgets feature will be uninstalled. Undoing the tweak reinstalls it from the Microsoft Store.\n\nTo reinstall it yourself, search for 'Windows Web Experience Pack' in the Microsoft Store.",
    },
    "menu-show-delay-zero": {
      title: "Remove Menu Show Delay",
      description: "Sets context menu popup delay to 0ms for instant UI responsiveness.",
    },
    "optimize-amd-settings": {
      title: "Optimize AMD Radeon Settings",
      description:
        "Turns off ULPS, enables the driver's shader cache, shortens the frame queue and raises the GPU response timeout on AMD Radeon cards.",
      modal:
        "Changes these AMD Radeon driver settings in the registry:\n- turns off ULPS, a low-power state that can cause stutters;\n- turns on the driver's shader cache;\n- shortens the frame queue to 1;\n- raises to 8 seconds the time Windows waits before restarting the driver.",
      warning:
        "The shorter frame queue lowers latency, but can reduce FPS when the processor is the limit.",
    },
    "optimize-discord": {
      title: "Optimize Discord Performance",
      description:
        "Closes Discord, turns off hardware acceleration and opening with Windows, and clears caches and logs.",
      modal:
        "Discord will be **closed**, and then AGB:\n- turns off hardware acceleration, so Discord doesn't compete with the game for the GPU (Discord then uses a little more CPU);\n- stops it from opening with Windows;\n- turns on minimize to tray;\n- clears caches, crash reports and logs.\n\nThe in-game overlay is not changed: turn it off in Discord's settings if you want to. Undoing the tweak brings your settings back.",
    },
    "optimize-network-settings": {
      title: "Optimize Network Settings (TCP/IP)",
      description:
        "Turns off Nagle's algorithm, network card power saving and the network limit during media playback, and tunes TCP options. Helps most in games that use TCP.",
    },
    "optimize-ntfs": {
      title: "Optimize NTFS File System",
      description:
        "Disables 8.3 short name creation and last access timestamps to speed up disk I/O.",
      warning:
        "Ideal for SSDs and NVMe: eliminates last-access write timestamps and legacy 8.3 short names.",
    },
    "optimize-nvidia-settings": {
      title: "Optimize NVIDIA Settings",
      description:
        "Applies a performance-oriented global profile to the NVIDIA driver: maximum power, low latency, unlimited shader cache and V-Sync off.",
      modal:
        "AGB replaces the NVIDIA driver's global settings with a performance-oriented profile.\n\nIt saves a copy of your current settings first, and **Undo** brings them back. Profiles you created for specific games are not changed.",
      warning:
        "Turns V-Sync off for all games. If you use G-SYNC together with V-Sync, tearing may appear: turn V-Sync back on in the NVIDIA panel.",
    },
    "optimize-visual-effects": {
      title: "Optimize Visual Effects",
      description:
        "Turns off Windows animations and shadows, keeping smooth fonts and window contents while dragging.",
    },
    "remove-gaming-apps": {
      title: "Remove Gaming Apps",
      description: "Removes Xbox and pre-installed game packages from Windows.",
      warning:
        "Do not use if you play on PC Game Pass or the Xbox App, or on dual-chiplet Ryzen X3D CPUs (7900X3D, 7950X3D, 9900X3D, 9950X3D).",
      modal:
        "**Do not use** if you play on **PC Game Pass** or the **Xbox App**, or on dual-chiplet Ryzen X3D CPUs (7900X3D, 7950X3D, 9900X3D, 9950X3D), which rely on Game Bar to place the game on the right cores.\n\nThis tweak has no undo button. To reinstall, search for 'Xbox' and 'Xbox Game Bar' in the Microsoft Store.",
    },
    "remove-ms-bing-integration": {
      title: "Remove Bing Search & Web Integration",
      description:
        "Removes Bing web results from Windows Search and uninstalls Bing News/Weather apps.",
      modal:
        "Removes the Bing apps (News, Weather, Finance and others) and turns off web results in Windows Search.\n\nUndoing it brings web search back and reinstalls News and Weather. The others can be reinstalled from the Microsoft Store.",
    },
    "remove-onedrive": {
      title: "Uninstall and Remove Microsoft OneDrive",
      description:
        "Completely removes Microsoft OneDrive and prevents it from starting with Windows.",
      warning:
        "When to use: If you don't use OneDrive cloud sync. When NOT to use: If your Desktop/Documents depend on OneDrive sync.",
      modal:
        "**When to use:** When you do not use Microsoft OneDrive cloud sync and want to stop its background sync/startup usage.\n\n**When NOT to use:** If you rely on OneDrive to keep Desktop/Documents synced across PCs. Files will be moved back to your local user profile folder.",
    },
    "set-powershell7-default": {
      title: "Set PowerShell 7 as Default",
      description: "Sets PowerShell 7 as the default profile in Windows Terminal.",
      modal:
        "This tweak will change your Windows Terminal default profile from Windows PowerShell 5 to PowerShell 7. PowerShell 7 will be installed automatically if it is not already present.",
    },
    "set-services-to-manual": {
      title: "Set Non-Essential Services to Manual",
      description:
        "Sets dozens of Windows services to manual start, so they only run when needed. The gain on current PCs is usually small.",
    },
    "set-win32-priority-separation": {
      title: "Prioritize CPU for Foreground Apps",
      description:
        "Makes sure the foreground program gets more CPU time. This is already the Windows default; it only changes something if another optimizer altered the value.",
    },
    "show-seconds-in-taskbar-clock": {
      title: "Show Seconds in Taskbar Clock",
      description: "Enables seconds display in the Windows taskbar clock.",
    },
    "agb-power-plan": {
      title: "AGB Ultimate Gaming Power Plan",
      description:
        "Creates its own power plan with every core available, turbo allowed and PCI Express power saving off. While plugged in, the screen and PC never sleep.",
      warning:
        "Do not use on dual-chiplet Ryzen X3D CPUs (7900X3D, 7950X3D, 9900X3D, 9950X3D): it stops core parking and can lower FPS. Laptops may run hotter.",
    },
    "optimize-input-lag": {
      title: "Turn Off Shortcuts That Interrupt Games",
      description:
        "Turns off accessibility shortcuts that interrupt games, such as the prompt shown after pressing Shift 5 times.",
    },
    "ultimate-performance-plan": {
      title: "Ultimate Performance Power Plan",
      description:
        "Creates and activates a copy of the Windows Ultimate Performance plan. While plugged in, the screen and PC never sleep, and idle power use goes up.",
      warning:
        "Do not use on dual-chiplet Ryzen X3D CPUs (7900X3D, 7950X3D, 9900X3D, 9950X3D): it stops core parking and can lower FPS. Laptops may run hotter.",
    },
    wpbt: {
      title: "Disable WPBT (Motherboard Bloatware)",
      description:
        "Prevents BIOS/UEFI vendor software binaries from automatically executing at boot.",
      warning: "Some vendor software may not run at startup.",
      modal:
        "Disabling WPBT prevents vendors from running programs on boot. Confirm you want to apply this tweak?",
    },
    "disable-mpo": {
      title: "Disable Multiplane Overlay (MPO)",
      description:
        "Turns off Windows MPO. Only worth it if you see flickering, black screens or stutters on NVIDIA or AMD GPUs.",
      warning:
        "Only use it if you see flickering or black screens. Without MPO, windowed and borderless games may lose G-SYNC/FreeSync and get more latency.",
    },
    "disable-usb-selective-suspend": {
      title: "Disable USB Selective Suspend",
      description:
        "Prevents Windows from suspending USB ports and wireless dongles, eliminating wake-up lag on mice and keyboards.",
    },
    "disable-delivery-optimization": {
      title: "Disable Delivery Optimization (P2P Updates)",
      description:
        "Stops Windows from using your upload bandwidth to distribute Windows Updates to other PCs on the internet.",
    },
    "disable-fast-startup": {
      title: "Disable Fast Startup",
      description:
        "Ensures clean driver, GPU, and network initialization on shutdown/boot instead of hybrid hibernation.",
    },
    "disable-reserved-storage": {
      title: "Disable Reserved Storage",
      description:
        "Reclaims the 7-10 GB of disk space permanently reserved by Windows for updates and temporary files.",
      warning: "Recommended for SSDs where you want to reclaim 7-10 GB reserved by Windows.",
    },
    "disable-sysmain": {
      title: "Disable SysMain (Superfetch)",
      description:
        "Stops and disables SysMain, the service that preloads programs into memory. Reduces background disk reads.",
      warning:
        "Recommended only if Windows is installed on an SSD or NVMe. Do NOT enable on mechanical HDDs.",
      modal:
        "SysMain preloads apps into RAM. On fast SSD/NVMe drives it adds unnecessary background disk I/O and RAM usage, but on mechanical HDDs it helps loading times. Do you want to disable it?",
    },
    "disable-memory-compression": {
      title: "Disable Memory Compression",
      description:
        "Stops Windows from compressing idle memory pages in the background, reducing CPU overhead during gaming.",
      warning: "Recommended only for PCs with 16 GB or more of RAM.",
      modal:
        "Disabling Memory Compression prevents CPU cycles from being spent compressing RAM pages during games like CS2. Recommended only if you have 16 GB+ RAM. Requires a restart.",
    },
    "keyboard-repeat-rate": {
      title: "Maximize Keyboard Repeat Rate",
      description:
        "Sets keyboard repeat delay to minimum and repeat speed to maximum allowed by Windows.",
    },
    "prefer-ipv4-over-ipv6": {
      title: "Prefer IPv4 over IPv6",
      description:
        "Makes Windows prefer IPv4 connections first without disabling IPv6, preventing handshake delays on IPv4-only networks.",
      warning: "Prioritizes IPv4 without disabling IPv6, avoiding Windows service breakages.",
    },
    "disable-teredo": {
      title: "Disable Teredo IPv6 Tunneling",
      description:
        "Disables legacy Teredo IPv6 tunneling that can add network latency on some routers.",
      warning:
        "Do not enable if you use Xbox Party voice chat or Microsoft Store games relying on Xbox Live P2P.",
    },
    "enable-long-paths": {
      title: "Enable Long Paths (>260 Characters)",
      description:
        "Removes the legacy 260-character path limit for deeply nested folders and files.",
    },
    "show-hidden-files": {
      title: "Show Hidden Files and Folders",
      description: "Reveals hidden files and folders in Windows File Explorer.",
    },
    "show-file-extensions": {
      title: "Show File Extensions",
      description: "Displays real file extensions (.exe, .bat, .jpg, etc.) in File Explorer.",
    },
    "revert-start-menu-layout": {
      title: "Revert Start Menu Layout & Hide Recommendations",
      description:
        "Hides suggested/recommended files and apps and simplifies the Windows 11 Start Menu layout.",
    },
    "disable-store-search-suggestions": {
      title: "Disable Store Search Suggestions",
      description: "Prevents Windows Search and Start Menu from suggesting Microsoft Store apps.",
    },
    "remove-explorer-home-and-gallery": {
      title: "Open Explorer to 'This PC' & Hide Gallery",
      description:
        "Opens File Explorer directly to 'This PC' and hides the Gallery section from the sidebar.",
    },
    "enable-numlock-on-startup": {
      title: "Enable Num Lock on Startup",
      description: "Automatically enables Num Lock at system boot and on the sign-in screen.",
    },
    "disable-lockscreen": {
      title: "Disable Lock Screen",
      description:
        "Skips the lock screen wallpaper and goes straight to the sign-in password or PIN prompt.",
    },
    "disable-lockscreen-tips": {
      title: "Disable Lockscreen Tips",
      description: "Disables tips on the lockscreen.",
    },
    "disable-rdp-warnings": {
      title: "Disable RDP Warnings for Unsigned Files",
      description:
        "Suppresses Windows security warnings when opening unsigned Remote Desktop (.rdp) files.",
      warning:
        "RDP files have been abused in attacks; it is strongly recommended to keep these protections enabled.",
      modal:
        "This disables Microsoft's RDP file security warnings. Unsigned RDP files from unknown publishers will connect without warning. Only disable if you understand the security risks.",
    },
    "disable-taskbar-search": {
      title: "Disable Taskbar Search",
      description: "Hides the search box from the taskbar.",
    },
    "disable-wifi-sense": {
      title: "Disable Wifi Sense",
      description:
        "Blocks Wi-Fi Sense, which joined open networks on its own. Microsoft removed it in Windows 10 1803, so this only matters on older versions.",
    },
    "revert-context-menu": {
      title: "Revert Context Menu",
      description: "Reverts the context menu to the default Windows 10 context menu.",
    },
  },

  utilities: {
    "Disk Cleaner": {
      name: "Disk Cleaner",
      description: "Free up space by removing unnecessary files.",
      buttonText: "Clean Now",
    },
    "Storage Sense": {
      name: "Storage Sense",
      description: "Automatically free up space by getting rid of files you don't need.",
    },
    "System Information": {
      name: "System Information",
      description: "View detailed information about your system.",
      buttonText: "View Info",
    },
    "Graphics Driver": {
      name: "Graphics Driver",
      description:
        "Restarts the graphics driver to fix display glitches. The screen goes black for a few seconds; close your games first.",
      buttonText: "Restart",
    },
    "Restart Windows Explorer": {
      name: "Restart Windows Explorer",
      description: "Restarts Windows Explorer and taskbar to fix display issues or freezes.",
      buttonText: "Restart",
    },
    "Windows Search and UI": {
      name: "Windows Search and UI",
      description: "Restarts Windows Search and the Start menu when they stop responding.",
      buttonText: "Restart",
    },
    "Flush DNS Cache": {
      name: "Flush DNS Cache",
      description: "Fix connection issues by clearing DNS resolver cache.",
      buttonText: "Flush",
    },
    "Renew IP Connection": {
      name: "Renew IP Connection",
      description:
        "Asks the router for a new IP address to fix drops and conflicts. The internet goes down for a few seconds.",
      buttonText: "Renew IP",
    },
    "Fix Bluetooth": {
      name: "Fix Bluetooth",
      description: "Restarts the Bluetooth service. Connected devices drop for a few seconds.",
      buttonText: "Fix",
    },
    "System File Checker": {
      name: "System File Checker",
      description: "Checks Windows files and repairs the corrupted ones.",
      buttonText: "Repair",
    },
    "DISM Health Restore": {
      name: "DISM Health Restore",
      description: "Use DISM to repair the Windows image and fix system issues.",
      buttonText: "Repair",
    },
    "Check Disk": {
      name: "Check Disk (CHKDSK)",
      description:
        "Checks the file system of the Windows drive without a restart. Does not fix errors that need the drive offline.",
      buttonText: "Check",
    },
    "Restart Audio Service": {
      name: "Restart Audio Service",
      description: "Fix sound issues by restarting Windows Audio.",
      buttonText: "Restart",
    },
    "Network Reset": {
      name: "Network Reset",
      description:
        "Resets Winsock and the TCP/IP stack to default. Needs a restart and clears static IP addresses.",
      buttonText: "Reset",
    },
    "Volume Mixer": {
      name: "Volume Mixer",
      description: "Open the legacy Windows volume mixer.",
      buttonText: "Open",
    },
    "Windows Update": {
      name: "Windows Update",
      description: "Opens Windows Update and shows shortcuts to optional and manufacturer drivers.",
      buttonText: "Check / Open",
    },
    "DPC Latency & Driver Diagnostics": {
      name: "Timer Precision & Drivers",
      description:
        "Measures Windows timer precision and lists devices with errors. It does not measure each driver's DPC latency; use LatencyMon for that.",
      buttonText: "Check",
    },
    "Anti-Cheat Readiness Checker": {
      name: "Anti-Cheat Readiness Checker",
      description:
        "Shows whether TPM 2.0, Secure Boot, VBS and Memory Integrity (HVCI), which some anti-cheats require, are active.",
      buttonText: "Verify",
    },
    "Per-Game Exe Optimizer": {
      name: "Per-Game Exe Optimizer",
      description:
        "Pick a game's .exe to use the high-performance GPU, turn off Fullscreen Optimizations and ignore DPI scaling just for it.",
      buttonText: "Select .exe",
    },
    "Restore Per-Game Exe Optimizations": {
      name: "Restore Per-Game Exe Optimizations",
      description: "Gives the games optimized by AGB back the settings they had before.",
      buttonText: "Revert Games",
    },
  },

  cleanups: {
    temp: {
      label: "Clean Temporary Files",
      description: "Removes Windows and user temporary files older than 24 hours.",
    },
    prefetch: {
      label: "Clean Prefetch Files",
      description:
        "Deletes preloading data. Windows recreates it; programs may open more slowly the first time.",
    },
    recyclebin: {
      label: "Empty Recycle Bin",
      description: "Permanently remove files from the Recycle Bin.",
    },
    "windows-update": {
      label: "Clean Windows Update Cache",
      description:
        "Removes files already downloaded by Windows Update. Pending updates will be downloaded again.",
    },
    thumbnails: {
      label: "Clear Thumbnail Cache",
      description: "Remove cached thumbnail images used by File Explorer.",
    },
    errorreports: {
      label: "Clear Error Reports",
      description: "Remove error report and crash dump files.",
    },
    shadercache: {
      label: "Deep Shader Cache Cleaner",
      description:
        "Removes compiled shaders (DirectX, NVIDIA, AMD, Intel and Steam). Useful after a driver change or with visual glitches; games rebuild them, which may cause stutters in the first match.",
    },
    browsercache: {
      label: "Clean Browser Cache",
      description:
        "Removes only the cache of Chrome, Edge, Brave, Vivaldi, Opera and Firefox. Passwords, cookies, logins and history stay. Close the browser first.",
    },
    ramstandby: {
      label: "Free Memory from Background Processes",
      description:
        "Trims the memory of processes without a window. The effect is temporary and only helps when RAM is short; games and open programs are not touched.",
    },
  },

  dns: {
    cloudflare: {
      description: "Fast, secure and privacy-focused DNS.",
      features: ["Fast", "Privacy Focused", "Secure"],
    },
    gcore: {
      description: "Ultra-low latency gaming routes & infrastructure.",
      features: ["Low Latency", "Gaming Optimized", "Anycast"],
    },
    controld: {
      description: "Modern high-speed DNS with zero log retention.",
      features: ["No Logs", "Ultra Fast", "Anycast"],
    },
    google: {
      description: "Reliable and widely used DNS service.",
      features: ["Reliable", "Fast", "Widely Supported"],
    },
    opendns: {
      description: "Cisco-owned DNS with content filtering and threat protection.",
      features: ["Content Filtering", "Reliable", "Security"],
    },
    quad9: {
      description: "Blocks malware, phishing, and malicious domains.",
      features: ["Security", "No Logging", "Malware Protection"],
    },
    cleanbrowsing: {
      description: "Blocks adult content and malicious domains.",
      features: ["Family Friendly", "Secure", "Adult Filter"],
    },
    adguard: {
      description: "DNS with ad blocking and privacy protection.",
      features: ["Ad Blocker", "Privacy", "Anti-Tracking"],
    },
    automatic: {
      description: "Use your ISP or local router default DNS servers.",
      features: ["Default", "ISP Provided", "No Configuration"],
    },
    custom: {
      description: "Custom primary and secondary DNS configuration.",
      features: ["Custom"],
    },
  },
}
