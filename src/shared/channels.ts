/**
 * Everything the interface may ask of the main process, which runs as administrator. The preload
 * refuses any other channel, and channels.test.ts keeps this list in step with both sides.
 */
export const INVOKE_CHANNELS = [
  "activate-game-mode",
  "clear-agb-cache",
  "cleanup:run",
  "cleanup:size",
  "create-agb-restore-point",
  "create-restore-point",
  "deactivate-game-mode",
  "delete-all-restore-points",
  "delete-old-agb-backups",
  "dns:apply",
  "dns:flush-cache",
  "dns:get-current",
  "dns:ping-all",
  "dns:ping-ip",
  "fps:cancel",
  "fps:clear",
  "fps:measure",
  "fps:runs",
  "game-mode:status",
  "get-admin-status",
  "get-installed-apps",
  "get-restore-points",
  "get-startup-apps",
  "get-system-info",
  "get-system-metrics",
  "get-user-name",
  "open-log-folder",
  "performance:checkup",
  "relaunch-as-admin",
  "reload-installed-apps",
  "restart",
  "restore-restore-point",
  "storage-sense:get",
  "storage-sense:open-settings",
  "storage-sense:set",
  "toggle-startup-app",
  "tray:get",
  "tray:set",
  "tweak-states:load",
  "tweak:active",
  "tweak:applied-by-agb",
  "tweak:apply",
  "tweak:apply-batch",
  "tweak:unapply",
  "tweak:unapply-batch",
  "tweaks:fetch",
  "uninstall-apps",
  "updater:check",
  "updater:download",
  "updater:install",
  "utility:open",
  "utility:run",
] as const

export const SEND_CHANNELS = ["window-close", "window-minimize", "window-toggle-maximize"] as const

export const EVENT_CHANNELS = [
  "system-info-extra",
  "uninstall-progress",
  "updater:available",
  "updater:download-progress",
  "updater:downloaded",
] as const

export type InvokeChannel = (typeof INVOKE_CHANNELS)[number]
export type SendChannel = (typeof SEND_CHANNELS)[number]
export type EventChannel = (typeof EVENT_CHANNELS)[number]

export interface ElectronBridge {
  invoke: (channel: InvokeChannel, payload?: unknown) => Promise<any>
  send: (channel: SendChannel) => void
  /** Returns the function that stops listening. */
  on: (channel: EventChannel, listener: (payload: any) => void) => () => void
}
