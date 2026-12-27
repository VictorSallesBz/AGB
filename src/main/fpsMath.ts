/** Frame rate maths. Nothing here talks to Windows. */

export type FpsLabel = "before" | "after"

export interface FpsRun {
  id: string
  date: string
  game: string
  label: FpsLabel
  seconds: number
  frames: number
  average: number
  /** Frame rate of the slowest 1% of the frames: what is felt as stutter. */
  low1: number
}

/** Programs that also draw on the screen and are not the game being measured. */
const NOT_GAMES = new Set([
  ...["agb.exe", "dwm.exe", "explorer.exe", "electron.exe", "taskmgr.exe", "code.exe"],
  ...["chrome.exe", "msedge.exe", "msedgewebview2.exe", "firefox.exe", "brave.exe", "opera.exe"],
  ...["vivaldi.exe", "discord.exe", "discordptb.exe", "discordcanary.exe", "steamwebhelper.exe"],
  ...["epicgameslauncher.exe", "riotclientux.exe", "riot client.exe", "battle.net.exe"],
  ...["obs64.exe", "nvidia overlay.exe", "nvidia app.exe", "nvidia share.exe"],
  ...["radeonsoftware.exe", "gamebar.exe", "gamebarftserver.exe", "searchhost.exe"],
  ...["startmenuexperiencehost.exe", "shellexperiencehost.exe", "textinputhost.exe"],
  ...["applicationframehost.exe", "lockapp.exe", "windowsterminal.exe", "systemsettings.exe"],
  ...["widgets.exe", "spotify.exe", "rtss.exe", "msiafterburner.exe"],
])

export function summarize(
  frameTimes: number[],
): Pick<FpsRun, "frames" | "average" | "low1" | "seconds"> {
  const sum = (times: number[]): number => times.reduce((total, ms) => total + ms, 0)
  const round = (value: number): number => Math.round(value * 10) / 10
  const total = sum(frameTimes)
  const count = Math.max(1, Math.round(frameTimes.length / 100))
  const slowest = [...frameTimes].sort((a, b) => b - a).slice(0, count)
  return {
    frames: frameTimes.length,
    seconds: round(total / 1000),
    average: round((frameTimes.length * 1000) / total),
    low1: round((slowest.length * 1000) / sum(slowest)),
  }
}

/** Collects the lines PresentMon writes. Each window has its own sequence of frames. */
export class FrameCollector {
  private columns: { app: number; pid: number; chain: number; time: number } | null = null
  private readonly windows = new Map<string, { app: string; times: number[] }>()

  add(line: string): void {
    const cells = line.trim().split(",")
    if (!this.columns) {
      const app = cells.indexOf("Application")
      const time = cells.indexOf("msBetweenPresents")
      if (app === -1 || time === -1) return
      const pid = cells.indexOf("ProcessID")
      this.columns = { app, time, pid, chain: cells.indexOf("SwapChainAddress") }
      return
    }
    const { app, pid, chain, time } = this.columns
    const ms = Number(cells[time])
    if (!cells[app] || !(ms > 0)) return
    const key = `${cells[pid]}/${cells[chain]}`
    const found = this.windows.get(key)
    if (found) found.times.push(ms)
    else this.windows.set(key, { app: cells[app], times: [ms] })
  }

  /** The game is the program that drew the most frames. */
  game(): { app: string; times: number[] } | null {
    const games = [...this.windows.values()].filter(({ app }) => !NOT_GAMES.has(app.toLowerCase()))
    return games.sort((a, b) => b.times.length - a.times.length)[0] ?? null
  }
}
