import fs from "fs"
import path from "path"
import { describe, expect, it } from "vitest"
import { translateTweakMessage } from "../tweakMessages"
import { summarize } from "../tweakPlan"

const root = path.resolve(__dirname, "../../../../../tweaks")
const messages = fs
  .readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".ps1") && !file.startsWith("debloat-windows"))
  .flatMap((file) =>
    [
      ...fs
        .readFileSync(path.join(root, file), "utf8")
        .matchAll(/(?:throw|Write-Error|Write-AgbWarning) "([^"]+)"/g),
    ].map(([, text]) => text.replace(/\$\([^)]*\)|\$\w+/g, "5")),
  )

describe("translateTweakMessage", () => {
  it("finds the messages of the scripts", () => {
    expect(messages.length).toBeGreaterThan(15)
  })

  it.each(messages)("has Portuguese for: %s", (message) => {
    expect(translateTweakMessage(message, "pt")).not.toBe(message)
    expect(translateTweakMessage(message, "en")).toBe(message)
  })

  it("keeps the details and what Windows wrote", () => {
    expect(
      translateTweakMessage(
        "The app Microsoft.BingNews could not be reinstalled. You can get it from the Microsoft Store.",
        "pt",
      ),
    ).toContain("Microsoft.BingNews")
    expect(translateTweakMessage("Acesso negado", "pt")).toBe("Acesso negado")
    expect(translateTweakMessage(undefined, "pt")).toBe("")
  })
})

it("summarize passes the warnings of successful tweaks on", () => {
  const result = summarize({}, { a: { success: true, warning: "one" }, b: { success: true } })
  expect(result.warnings).toEqual(["one"])
  expect(result.reverted).toEqual(["a", "b"])
})
