import { app, ipcMain, BrowserWindow } from "electron"
import { autoUpdater, UpdateInfo } from "electron-updater"
import log from "electron-log"

console.error = log.error

export function initAutoUpdater(getMainWindow: () => BrowserWindow | null): void {
  autoUpdater.setFeedURL({
    provider: "github",
    owner: "VictorSallesBz",
    repo: "AGB",
  })
  autoUpdater.autoDownload = false
  autoUpdater.disableWebInstaller = true
  autoUpdater.autoInstallOnAppQuit = false

  autoUpdater.on("update-available", (info: UpdateInfo) => {
    announced = true
    const win = getMainWindow()
    win?.webContents.send("updater:available", {
      version: info.version,
      releaseNotes: info.releaseNotes ?? undefined,
    })
  })

  // Without a listener, a failed check would be an unhandled "error" event. Failures reach the UI
  // through the answer of the call that caused them.
  autoUpdater.on("error", (err: Error) => console.error("Updater error:", err))

  autoUpdater.on("download-progress", (progress: any) => {
    const win = getMainWindow()
    win?.webContents.send("updater:download-progress", {
      percent: progress.percent,
      transferred: progress.transferred,
      total: progress.total,
      bytesPerSecond: progress.bytesPerSecond,
    })
  })

  autoUpdater.on("update-downloaded", (info: UpdateInfo) => {
    const win = getMainWindow()
    win?.webContents.send("updater:downloaded", { version: info.version })
  })

  ipcMain.handle("updater:check", async () => {
    try {
      const result = await autoUpdater.checkForUpdates()
      // updateInfo is filled in even when the published version is the one already installed.
      const updateInfo = result?.isUpdateAvailable ? result.updateInfo : null
      return { ok: true, updateInfo }
    } catch (error: any) {
      return { ok: false, error: String(error) }
    }
  })

  ipcMain.handle("updater:download", async () => {
    try {
      await autoUpdater.downloadUpdate()
      return { ok: true }
    } catch (error: any) {
      return { ok: false, error: String(error) }
    }
  })

  ipcMain.handle("updater:install", () => {
    try {
      autoUpdater.quitAndInstall(false, true)
      return { ok: true }
    } catch (error: any) {
      return { ok: false, error: String(error) }
    }
  })
}

const CHECK_INTERVAL = 60 * 60 * 1000
let announced = false
let checking = false

async function checkQuietly(): Promise<void> {
  // Once per run: a player who chose "Later" is not interrupted again.
  if (announced) return
  await autoUpdater.checkForUpdates().catch(() => null)
}

/**
 * Silent checks at startup and every hour: the app may open before the network is up, or stay in the
 * tray for days. Only an available update is announced.
 */
export function startUpdateChecks(): void {
  if (!app.isPackaged || checking) return
  checking = true
  setTimeout(() => void checkQuietly(), 5000)
  setInterval(() => void checkQuietly(), CHECK_INTERVAL)
}
