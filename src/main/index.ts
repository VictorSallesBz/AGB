import { app, shell, BrowserWindow, ipcMain, Tray } from "electron"
import { join } from "path"
import { pathToFileURL } from "url"
import log from "electron-log"
import Store from "electron-store"
import { createTray } from "@main/tray"
import { elevateOnStart, setupSystemHandlers } from "@main/system"
import { setupStartupHandlers } from "@main/startupApps"
import { setupGameModeHandlers } from "@main/gameMode"
import { setupCleanupHandlers } from "@main/cleanups"
import { setupPerformanceHandlers } from "@main/performance"
import { setupUtilityHandlers } from "@main/utilities"
import { setupTweaksHandlers } from "@main/tweakHandler"
import { setupDNSHandlers } from "@main/dnsHandler"
import { setupBackupHandlers } from "@main/backup"
import { setupDebloatHandlers } from "@main/debloat"
import { checkForUpdatesQuietly, initAutoUpdater } from "@main/updates"
import { setMainWindow } from "@main/windowState"
import { getResourcePath } from "@main/utils"
import { isAllowedExternalUrl, isSamePage } from "@main/externalLinks"
import { startDiscordRPC } from "@main/rpc"
import { onShowRequest, requestShow } from "@main/showRequest"

console.log = log.log
console.error = log.error
console.warn = log.warn

log.initialize()

const store = new Store()
let mainWindow: BrowserWindow | null = null
let trayInstance: Tray | null = null
let quitting = false

const trayEnabled = (): boolean => store.get("showTray") === true

function showWindow(): void {
  if (quitting) return
  if (!mainWindow) {
    createWindow()
    return
  }
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

function toggleWindow(): void {
  if (mainWindow?.isVisible()) mainWindow.hide()
  else showWindow()
}

function updateTray(): void {
  if (trayEnabled() && !trayInstance) {
    trayInstance = createTray({ show: showWindow, toggle: toggleWindow })
  } else if (!trayEnabled() && trayInstance) {
    trayInstance.destroy()
    trayInstance = null
  }
}

function createWindow(): void {
  const rendererFile = join(__dirname, "../renderer/index.html")
  const devUrl = app.isPackaged ? undefined : process.env["ELECTRON_RENDERER_URL"]
  const appUrl = devUrl ?? pathToFileURL(rendererFile).href

  const window = new BrowserWindow({
    title: "AGB - Advanced Gaming Booster",
    width: 1380,
    height: 760,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: "#111214",
    center: true,
    frame: false,
    show: false,
    autoHideMenuBar: true,
    icon: getResourcePath("agb.ico"),
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      devTools: !app.isPackaged,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  })
  mainWindow = window
  setMainWindow(window)

  // The app runs as administrator: links open in the browser, and only web pages.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) void shell.openExternal(url)
    else console.warn("Blocked link:", url)
    return { action: "deny" }
  })
  window.webContents.on("will-navigate", (event, url) => {
    if (!isSamePage(url, appUrl)) event.preventDefault()
  })

  window.once("ready-to-show", () => {
    window.maximize()
    window.show()
    console.log("Window shown")
    setTimeout(() => void checkForUpdatesQuietly(), 5000)
  })
  // Alt+F4 and the taskbar close button come here too, not only the button in the title bar.
  window.on("close", (event) => {
    if (quitting || !trayEnabled()) return
    event.preventDefault()
    window.hide()
  })
  window.on("closed", () => {
    mainWindow = null
    setMainWindow(null)
  })
  window.webContents.on("did-fail-load", (_event, code, description) => {
    console.error("Renderer failed to load:", code, description)
  })
  window.webContents.on("render-process-gone", (_event, details) => {
    console.error("Renderer process ended:", details)
  })

  if (devUrl) void window.loadURL(devUrl)
  else void window.loadFile(rendererFile)
}

function setupWindowHandlers(): void {
  ipcMain.on("window-minimize", () => mainWindow?.minimize())
  ipcMain.on("window-toggle-maximize", () => {
    if (mainWindow?.isMaximized()) mainWindow.unmaximize()
    else mainWindow?.maximize()
  })
  ipcMain.on("window-close", () => mainWindow?.close())
  ipcMain.handle("tray:get", trayEnabled)
  ipcMain.handle("tray:set", (_event, value: unknown) => {
    store.set("showTray", value === true)
    updateTray()
    return trayEnabled()
  })
}

async function start(): Promise<void> {
  // Already open: that window is shown, and there is no permission to ask for.
  if (!app.requestSingleInstanceLock()) {
    requestShow()
    return app.quit()
  }
  if (await elevateOnStart()) return
  // Asking for permission releases the lock, and another instance may have started meanwhile.
  if (!app.requestSingleInstanceLock()) return app.quit()

  app.on("second-instance", showWindow)
  app.on("before-quit", () => {
    quitting = true
  })
  app.on("window-all-closed", () => app.quit())

  await app.whenReady()
  // Before the window: the interface asks for data as soon as it loads.
  setupWindowHandlers()
  setupSystemHandlers()
  setupStartupHandlers()
  setupGameModeHandlers()
  setupCleanupHandlers()
  setupPerformanceHandlers()
  setupUtilityHandlers()
  setupTweaksHandlers()
  setupDNSHandlers()
  setupBackupHandlers()
  setupDebloatHandlers()
  initAutoUpdater(() => mainWindow)
  createWindow()
  onShowRequest(showWindow)
  updateTray()
  if (store.get("rpcEnabled") === true) void startDiscordRPC()
}

start().catch((error) => {
  console.error("Startup failed:", error)
  app.exit(1)
})
