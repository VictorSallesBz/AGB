import fs from "fs"
import path from "path"
import { describe, expect, it } from "vitest"
import { EVENT_CHANNELS, INVOKE_CHANNELS, SEND_CHANNELS } from "../../shared/channels"

const root = path.resolve(__dirname, "../..")

function sources(dir: string): string {
  return fs
    .readdirSync(path.join(root, dir), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.tsx?$/.test(e.name) && !e.parentPath.includes("__tests__"))
    .map((e) => fs.readFileSync(path.join(e.parentPath, e.name), "utf8"))
    .join("\n")
}

const main = sources("main")
const renderer = sources("renderer/src")
const find = (source: string, pattern: RegExp): string[] =>
  [...new Set([...source.matchAll(pattern)].map((match) => match[1]))].sort()

describe("IPC channels", () => {
  it("every allowed request has a handler, and every handler is allowed", () => {
    expect(find(main, /ipcMain\.handle\(\s*"([^"]+)"/g)).toEqual([...INVOKE_CHANNELS].sort())
    expect(find(main, /ipcMain\.on\(\s*"([^"]+)"/g)).toEqual([...SEND_CHANNELS].sort())
  })

  it("every event is sent by the main process and listened to by the interface", () => {
    expect(find(main, /webContents\.send\(\s*"([^"]+)"/g)).toEqual([...EVENT_CHANNELS].sort())
    expect(find(renderer, /listen\(\s*"([^"]+)"/g)).toEqual([...EVENT_CHANNELS].sort())
  })

  it("no channel is left without use in the interface", () => {
    const unused = INVOKE_CHANNELS.filter((channel) => !renderer.includes(`"${channel}"`))
    expect(unused).toEqual([])
  })
})
