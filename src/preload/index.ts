import { contextBridge, ipcRenderer } from "electron"
import {
  EVENT_CHANNELS,
  INVOKE_CHANNELS,
  SEND_CHANNELS,
  type ElectronBridge,
} from "../shared/channels"

function assertAllowed(allowed: readonly string[], channel: string): void {
  if (!allowed.includes(channel)) throw new Error(`Channel not allowed: ${channel}`)
}

const bridge: ElectronBridge = {
  invoke: (channel, payload) => {
    assertAllowed(INVOKE_CHANNELS, channel)
    return ipcRenderer.invoke(channel, payload)
  },
  send: (channel) => {
    assertAllowed(SEND_CHANNELS, channel)
    ipcRenderer.send(channel)
  },
  on: (channel, listener) => {
    assertAllowed(EVENT_CHANNELS, channel)
    const handler = (_event: Electron.IpcRendererEvent, payload: unknown): void => listener(payload)
    ipcRenderer.on(channel, handler)
    return () => ipcRenderer.removeListener(channel, handler)
  },
}

contextBridge.exposeInMainWorld("electron", bridge)
