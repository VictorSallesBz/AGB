import type { EventChannel, InvokeChannel } from "@shared/channels"

export const minimize = (): void => window.electron.send("window-minimize")
export const toggleMaximize = (): void => window.electron.send("window-toggle-maximize")
export const close = (): void => window.electron.send("window-close")

export function invoke({
  channel,
  payload,
}: {
  channel: InvokeChannel
  payload?: unknown
}): Promise<any> {
  return window.electron.invoke(channel, payload)
}

/** Listens to an event of the main process. Returns the function that stops listening. */
export const listen = (channel: EventChannel, listener: (payload: any) => void): (() => void) =>
  window.electron.on(channel, listener)
