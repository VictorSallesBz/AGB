/// <reference types="vite/client" />

interface Window {
  electron: import("@shared/channels").ElectronBridge
}
