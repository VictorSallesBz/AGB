import fs from "fs"
import os from "os"
import path from "path"
import { afterAll, expect, it, vi } from "vitest"

const folder = fs.mkdtempSync(path.join(os.tmpdir(), "agb-show-"))
vi.mock("electron", () => ({ app: { getPath: () => folder } }))

const { onShowRequest, requestShow } = await import("@main/showRequest")

afterAll(() => {
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5 })
})

it("shows the window for every request, and not for one left from before", async () => {
  const show = vi.fn()
  requestShow()
  onShowRequest(show)
  await new Promise((resolve) => setTimeout(resolve, 200))
  expect(show).not.toHaveBeenCalled()

  for (let i = 0; i < 2; i++) {
    show.mockClear()
    requestShow()
    await vi.waitFor(() => expect(show).toHaveBeenCalled())
  }
})
