import { app } from "electron"
import { execFile } from "child_process"
import { promises as fs } from "fs"
import path from "path"
import { executePowerShell, psQuote } from "@main/powershell"
import type { TweakOutcome } from "@main/tweakOutcome"

const backupPath = (): string => path.join(app.getPath("userData"), "nvidiaProfileBackup.json")

const resourcePath = (file: string): string =>
  app.isPackaged
    ? path.join(process.resourcesPath, file)
    : path.resolve(app.getAppPath(), "resources", file)

/** Settings of the driver's global profile, addressed through the public NVAPI DRS functions. */
export const NVAPI_PRELUDE = `
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public static class AgbNvapi {
    const int SettingSize = 12320;
    const uint SettingVersion = 0x13020;
    const int EndEnumeration = -7;
    const int SettingNotFound = -160;

    [DllImport("nvapi64.dll", EntryPoint = "nvapi_QueryInterface", CallingConvention = CallingConvention.Cdecl)]
    static extern IntPtr Query(uint id);

    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int D0();
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int DOut(out IntPtr a);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int D1(IntPtr a);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int DProfile(IntPtr session, out IntPtr profile);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int DEnum(IntPtr session, IntPtr profile, uint start, ref uint count, IntPtr buffer);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int DSet(IntPtr session, IntPtr profile, IntPtr setting);
    [UnmanagedFunctionPointer(CallingConvention.Cdecl)] delegate int DDelete(IntPtr session, IntPtr profile, uint id);

    static T Get<T>(uint id) {
        IntPtr p = Query(id);
        if (p == IntPtr.Zero) throw new Exception("NVAPI function not available");
        return (T)(object)Marshal.GetDelegateForFunctionPointer(p, typeof(T));
    }

    static void Check(int status, string what) {
        if (status != 0) throw new Exception("NVIDIA driver returned " + status + " (" + what + ")");
    }

    static IntPtr session, profile;

    public static void Open() {
        Check(Get<D0>(0x0150E828)(), "Initialize");
        Check(Get<DOut>(0x0694D52E)(out session), "CreateSession");
        Check(Get<D1>(0x375DBD6B)(session), "LoadSettings");
        Check(Get<DProfile>(0xDA8466A0)(session, out profile), "GetBaseProfile");
    }

    public static void Close() {
        if (session != IntPtr.Zero) Get<D1>(0xDAD9CFF8)(session);
        session = IntPtr.Zero;
    }

    public static void Save() { Check(Get<D1>(0xFCBC7E14)(session), "SaveSettings"); }

    // Every setting stored in the global profile that is not the driver's own default.
    // The driver lists a setting again for each time it was written; the copies are identical.
    public static List<byte[]> ReadCustomSettings() {
        var result = new List<byte[]>();
        var seen = new HashSet<uint>();
        IntPtr buffer = Marshal.AllocHGlobal(SettingSize);
        try {
            for (uint index = 0; ; index++) {
                Marshal.Copy(new byte[SettingSize], 0, buffer, SettingSize);
                Marshal.WriteInt32(buffer, (int)SettingVersion);
                uint count = 1;
                int status = Get<DEnum>(0xAE3039DA)(session, profile, index, ref count, buffer);
                if (status == EndEnumeration || (status == 0 && count == 0)) break;
                Check(status, "EnumSettings");
                var data = new byte[SettingSize];
                Marshal.Copy(buffer, data, 0, SettingSize);
                bool predefined = BitConverter.ToInt32(data, 4112) == 1;
                if (!predefined && seen.Add(Id(data))) result.Add(data);
            }
        } finally { Marshal.FreeHGlobal(buffer); }
        return result;
    }

    public static uint Id(byte[] setting) { return BitConverter.ToUInt32(setting, 4100); }
    public static uint Kind(byte[] setting) { return BitConverter.ToUInt32(setting, 4104); }
    public static uint DwordValue(byte[] setting) { return BitConverter.ToUInt32(setting, 8220); }

    public static void Write(byte[] setting) {
        IntPtr buffer = Marshal.AllocHGlobal(SettingSize);
        try {
            Marshal.Copy(setting, 0, buffer, SettingSize);
            Check(Get<DSet>(0x577DD202)(session, profile, buffer), "SetSetting");
        } finally { Marshal.FreeHGlobal(buffer); }
    }

    public static void Delete(uint id) {
        int status = Get<DDelete>(0xE4A26362)(session, profile, id);
        if (status != SettingNotFound) Check(status, "DeleteProfileSetting");
    }
}
'@

function Compress-AgbBytes([byte[]]$Bytes) {
    $stream = New-Object System.IO.MemoryStream
    $deflate = New-Object System.IO.Compression.DeflateStream($stream, [System.IO.Compression.CompressionMode]::Compress)
    $deflate.Write($Bytes, 0, $Bytes.Length); $deflate.Dispose()
    return [Convert]::ToBase64String($stream.ToArray())
}

function Expand-AgbBytes([string]$Text) {
    $source = New-Object System.IO.MemoryStream(, [Convert]::FromBase64String($Text))
    $deflate = New-Object System.IO.Compression.DeflateStream($source, [System.IO.Compression.CompressionMode]::Decompress)
    $target = New-Object System.IO.MemoryStream
    $deflate.CopyTo($target); $deflate.Dispose()
    return , $target.ToArray()
}
`

export const buildBackupScript = (file: string): string => `${NVAPI_PRELUDE}
[AgbNvapi]::Open()
try {
    $settings = @([AgbNvapi]::ReadCustomSettings() | ForEach-Object { @{ id = [AgbNvapi]::Id($_); raw = (Compress-AgbBytes $_) } })
    [IO.File]::WriteAllText(${psQuote(file)}, (ConvertTo-Json -InputObject @{ settings = $settings } -Depth 4 -Compress))
} finally { [AgbNvapi]::Close() }
`

export const buildRestoreScript = (
  file: string,
  nip: string,
  save = true,
): string => `${NVAPI_PRELUDE}
$backup = Get-Content -LiteralPath ${psQuote(file)} -Raw | ConvertFrom-Json
[xml]$nip = Get-Content -LiteralPath ${psQuote(nip)} -Raw
$kept = @{}
[AgbNvapi]::Open()
try {
    $current = @{}
    foreach ($setting in [AgbNvapi]::ReadCustomSettings()) { $current[[string][AgbNvapi]::Id($setting)] = Compress-AgbBytes $setting }
    foreach ($setting in @($backup.settings)) {
        if (-not $setting) { continue }
        $kept[[string]$setting.id] = $true
        if ($current[[string]$setting.id] -ne $setting.raw) { [AgbNvapi]::Write((Expand-AgbBytes $setting.raw)) }
    }
    foreach ($id in $nip.ArrayOfProfile.Profile.Settings.ProfileSetting.SettingID) {
        if (-not $kept.ContainsKey([string]$id) -and $current.ContainsKey([string]$id)) { [AgbNvapi]::Delete([uint32]$id) }
    }
    ${save ? "[AgbNvapi]::Save()" : "# dry run"}
} finally { [AgbNvapi]::Close() }
`

/** Prints how many of the profile's numeric settings differ from what the driver has stored. */
export const buildCompareScript = (nip: string): string => `${NVAPI_PRELUDE}
[xml]$nip = Get-Content -LiteralPath ${psQuote(nip)} -Raw
[AgbNvapi]::Open()
try {
    $current = @{}
    foreach ($setting in [AgbNvapi]::ReadCustomSettings()) {
        if ([AgbNvapi]::Kind($setting) -eq 0) { $current[[string][AgbNvapi]::Id($setting)] = [string][AgbNvapi]::DwordValue($setting) }
    }
    $wanted = @($nip.ArrayOfProfile.Profile.Settings.ProfileSetting | Where-Object { $_.ValueType -eq 'Dword' })
    $matching = @($wanted | Where-Object { $current[[string]$_.SettingID] -eq [string]$_.SettingValue })
    Write-Output "$($matching.Count)/$($wanted.Count)"
} finally { [AgbNvapi]::Close() }
`

const exists = (file: string): Promise<boolean> =>
  fs.access(file).then(
    () => true,
    () => false,
  )

function importProfile(): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(
      resourcePath("nvidiaProfileInspector.exe"),
      [resourcePath("agbnvidia.nip"), "-silentImport"],
      { windowsHide: true, timeout: 60_000 },
      (error) => (error ? reject(error) : resolve()),
    )
  })
}

/** How many of the profile's settings the driver has now; null when it could not be read. */
async function readMatches(): Promise<{ matching: number; wanted: number } | null> {
  const { success, output } = await executePowerShell({
    script: buildCompareScript(resourcePath("agbnvidia.nip")),
    name: "nvidia-verify",
    strict: true,
  })
  const found = output?.match(/(\d+)\/(\d+)/)
  return success && found ? { matching: Number(found[1]), wanted: Number(found[2]) } : null
}

/**
 * Part of the profile often matches beforehand, so on the first time the number has to grow.
 * The driver may refuse some settings, which is why not all of them are required.
 */
export function profileWasKept(
  before: number | null,
  after: { matching: number; wanted: number },
  firstTime: boolean,
): boolean {
  if (after.matching === 0) return false
  if (after.matching === after.wanted || !firstTime || before === null) return true
  return after.matching > before
}

export async function applyNvidiaProfile(): Promise<TweakOutcome> {
  try {
    // Keep the first backup: applying twice must not replace the user's own settings with ours.
    const firstTime = !(await exists(backupPath()))
    if (firstTime) {
      await fs.mkdir(path.dirname(backupPath()), { recursive: true })
      const backup = await executePowerShell({
        script: buildBackupScript(backupPath()),
        name: "nvidia-backup",
        strict: true,
      })
      if (!backup.success) {
        await fs.unlink(backupPath()).catch(() => {})
        return { success: false, error: `Could not back up the NVIDIA settings: ${backup.error}` }
      }
    }
    const before = await readMatches()
    let error = await importProfile().then(
      () => "",
      (reason) => reason?.message || String(reason),
    )
    const after = await readMatches()
    if (!error && after && !profileWasKept(before?.matching ?? null, after, firstTime)) {
      error = "The NVIDIA driver did not keep the new settings"
    }
    if (!error) return { success: true }
    // Nothing was changed: the next attempt is again the first one, and takes a new backup.
    if (firstTime && before && after?.matching === before.matching) {
      await fs.unlink(backupPath()).catch(() => {})
    }
    return { success: false, error }
  } catch (error: any) {
    return { success: false, error: error?.message || String(error) }
  }
}

export async function restoreNvidiaProfile(): Promise<TweakOutcome> {
  if (!(await exists(backupPath()))) {
    return {
      success: false,
      error:
        "There is no backup of the NVIDIA settings (applied by an older AGB version). Use 'Restore' in the NVIDIA Control Panel.",
    }
  }
  const result = await executePowerShell({
    script: buildRestoreScript(backupPath(), resourcePath("agbnvidia.nip")),
    name: "nvidia-restore",
    strict: true,
  })
  if (!result.success) return { success: false, error: result.error }
  await fs.unlink(backupPath()).catch(() => {})
  return { success: true }
}
