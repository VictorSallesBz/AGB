import { execFileSync, spawn } from "child_process"
import fs from "fs"
import path from "path"

// Opens the packaged app and checks that it is still running after a while.
const WAIT_BEFORE_CHECK = 10_000

const exe = path.join(process.cwd(), "dist", "win-unpacked", "agb.exe")
if (!fs.existsSync(exe)) {
  console.error(`Executable not found: ${exe}`)
  process.exit(1)
}

const powershell = (command) =>
  execFileSync("powershell.exe", ["-NoProfile", "-Command", command], {
    encoding: "utf8",
    windowsHide: true,
  }).trim()

function fail(message) {
  console.error(`${message} - FAIL`)
  const logFile = path.join(process.env.APPDATA ?? "", "agb", "logs", "main.log")
  if (fs.existsSync(logFile)) {
    console.error(`--- end of ${logFile}`)
    console.error(fs.readFileSync(logFile, "utf8").split(/\r?\n/).slice(-60).join("\n"))
  }
  process.exit(1)
}

/** The app needs administrator rights: from a normal terminal, Windows asks for permission. */
async function launch() {
  const child = spawn(exe, ["--enable-logging"], { stdio: ["ignore", "inherit", "inherit"] })
  child.on("exit", (code, signal) => console.log(`agb.exe ended: code ${code}, signal ${signal}`))
  const error = await new Promise((resolve) => {
    child.once("spawn", () => resolve(null))
    child.once("error", resolve)
  })
  if (!error) return child.pid
  if (error.code !== "EACCES") throw error
  return Number(
    powershell(
      `(Start-Process -FilePath '${exe.replaceAll("'", "''")}' -Verb RunAs -PassThru -ErrorAction Stop).Id`,
    ),
  )
}

const isRunning = (pid) =>
  powershell(`@(Get-Process -Id ${pid} -ErrorAction SilentlyContinue).Count`) === "1"

console.log(`Launching ${exe}...`)
const pid = await launch().catch((error) => fail(`Could not launch: ${error.message}`))
console.log(`Launched with PID ${pid}`)
await new Promise((resolve) => setTimeout(resolve, WAIT_BEFORE_CHECK))
if (!isRunning(pid)) fail("The app ended before the check")
console.log("App is still running after smoke test - PASS")
try {
  powershell(`Stop-Process -Id ${pid} -Force`)
} catch {
  console.warn("The app could not be closed from here; close it by hand.")
}
process.exit(0)
