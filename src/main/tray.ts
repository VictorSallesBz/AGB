import { Tray, Menu, app } from "electron"
import { getResourcePath } from "@main/utils"

export function createTray({ show, toggle }: { show: () => void; toggle: () => void }): Tray {
  const pt = app.getLocale().startsWith("pt")
  const tray = new Tray(getResourcePath("agb.ico"))
  tray.setToolTip("AGB - Advanced Gaming Booster")
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: pt ? "Abrir" : "Open", click: show },
      { label: pt ? "Sair" : "Quit", click: () => app.quit() },
    ]),
  )
  tray.on("click", toggle)
  return tray
}
