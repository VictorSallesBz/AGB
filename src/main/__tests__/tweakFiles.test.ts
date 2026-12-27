import fs from "fs"
import path from "path"
import { describe, expect, it } from "vitest"
import { pt } from "@/i18n/locales/pt"

const root = path.resolve(__dirname, "../../../tweaks")
const tweaks = fs
  .readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => {
    const read = (file: string): string | null => {
      const full = path.join(root, entry.name, file)
      return fs.existsSync(full) ? fs.readFileSync(full, "utf8") : null
    }
    return {
      dir: entry.name,
      meta: JSON.parse(read("meta.json") ?? "null"),
      apply: read("apply.ps1"),
      unapply: read("unapply.ps1"),
    }
  })

describe.each(tweaks)("tweak $dir", ({ dir, meta, apply, unapply }) => {
  it("has metadata, a script and a Portuguese translation", () => {
    expect(meta?.title && meta?.description).toBeTruthy()
    expect(apply).toBeTruthy()
    expect(pt.tweaks[meta.name || dir]?.description).toBeTruthy()
  })

  it("can be undone unless it is marked as not reversible", () => {
    if (meta.reversible !== false) expect(unapply).toBeTruthy()
  })

  it("never ends the process: all tweaks of a batch share one", () => {
    const code = `${apply}\n${unapply ?? ""}`.replace(/#.*$/gm, "")
    expect(code).not.toMatch(/(^|[\s{;])exit(\s|;|$)/m)
  })

  it("removes and restores Store apps through the runner, which reports failures", () => {
    if (meta.reversible === false) return
    expect(`${apply}\n${unapply ?? ""}`).not.toMatch(/Remove-AppxPackage|--source msstore/)
  })

  it("does not restart the shell by itself", () => {
    expect(`${apply}\n${unapply ?? ""}`).not.toMatch(
      /Stop-Process[^\n]*explorer|taskkill[^\n]*explorer/i,
    )
  })
})
