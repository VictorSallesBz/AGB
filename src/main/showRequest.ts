import fs from "fs"
import path from "path"
import { app } from "electron"

/**
 * Windows blocks the "second-instance" message from a normal process to an elevated one, which is
 * what happens when the user opens the app again. A file in the data folder reaches both.
 */
const requestFile = (): string => path.join(app.getPath("userData"), "show-request")

export function requestShow(): void {
  try {
    fs.writeFileSync(requestFile(), String(Date.now()))
  } catch (error) {
    console.error("Could not ask the open window to show:", error)
  }
}

export function onShowRequest(show: () => void): void {
  try {
    fs.writeFileSync(requestFile(), "")
    fs.watch(requestFile(), { persistent: false }, () => {
      // Writing raises more than one event, and the first one can find the file still empty.
      if (fs.statSync(requestFile(), { throwIfNoEntry: false })?.size) show()
    }).on("error", (error) => console.error("Show requests stopped:", error))
  } catch (error) {
    console.error("Show requests are not available:", error)
  }
}
