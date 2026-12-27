import fs from "fs"
import path from "path"
import { describe, expect, it } from "vitest"
import { listedTweaks } from "../retiredTweaks"
import type { Tweak } from "@/types/index"

const root = path.join(__dirname, "../../../../..")
const metas: Tweak[] = fs
  .readdirSync(path.join(root, "tweaks"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) =>
    JSON.parse(fs.readFileSync(path.join(root, "tweaks", entry.name, "meta.json"), "utf8")),
  )
const retired = metas.filter((tweak) => tweak.retired).map((tweak) => tweak.name)

describe("retired tweaks", () => {
  it("are listed only while active", () => {
    const names = (active: string[]): string[] =>
      listedTweaks(metas, (name) => active.includes(name)).map((tweak) => tweak.name)
    expect(retired.length).toBeGreaterThan(0)
    expect(names([]).length).toBe(metas.length - retired.length)
    expect(names([retired[0]])).toContain(retired[0])
  })

  it("can always be undone and are in no profile", () => {
    const home = fs.readFileSync(path.join(root, "src/renderer/src/pages/Home.tsx"), "utf8")
    for (const name of retired) {
      expect(fs.existsSync(path.join(root, "tweaks", name, "unapply.ps1"))).toBe(true)
      expect(home).not.toContain(`"${name}"`)
    }
  })

  it("match the README, which documents every tweak still offered", () => {
    const readme = fs.readFileSync(path.join(root, "README.md"), "utf8")
    const offered = metas.length - retired.length
    expect(readme).toContain(`Ajustes-${offered}_Tweaks`)
    for (const { name } of metas) expect(readme).toContain(`<a id="${name}"></a>`)
  })
})
