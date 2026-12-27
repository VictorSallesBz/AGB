import { execFileSync, spawn } from "child_process"
import fs from "fs"
import path from "path"

// Opens the packaged app and checks that its window appears and that it keeps running.
const WAIT_BEFORE_CHECK = 10_000

const exe = path.join(process.cwd(), "dist", "win-unpacked", "agb.exe")
if (!fs.existsSync(exe)) {
  console.error(`Executable not found: ${exe}`)
  process.exit(1)
}

const logFile = path.join(process.env.APPDATA ?? "", "agb", "logs", "main.log")
const readLog = () =>
  fs.existsSync(logFile) ? fs.readFileSync(logFile, "utf8").split(/\r?\n/) : []

const powershell = (command) =>
  execFileSync("powershell.exe", ["-NoProfile", "-Command", command], {
    encoding: "utf8",
    windowsHide: true,
  }).trim()

function fail(message) {
  console.error(`${message} - FAIL`)
  console.error(`--- end of ${logFile}`)
  console.error(readLog().slice(-60).join("\n"))
  process.exit(1)
}

function isAdmin() {
  try {
    execFileSync("fltmc.exe", { stdio: "ignore", windowsHide: true })
    return true
  } catch {
    return false
  }
}

/**
 * Without administrator rights the app opens an elevated instance and ends, so from a normal
 * terminal it is started elevated here: Windows asks for permission.
 */
async function launch() {
  if (!isAdmin()) {
    const file = exe.replaceAll("'", "''")
    return Number(
      powershell(`(Start-Process -FilePath '${file}' -Verb RunAs -PassThru -ErrorAction Stop).Id`),
    )
  }
  const child = spawn(exe, ["--enable-logging"], { stdio: ["ignore", "inherit", "inherit"] })
  child.on("exit", (code, signal) => console.log(`agb.exe ended: code ${code}, signal ${signal}`))
  await new Promise((resolve, reject) => {
    child.once("spawn", resolve)
    child.once("error", reject)
  })
  return child.pid
}

const isRunning = (pid) =>
  powershell(`@(Get-Process -Id ${pid} -ErrorAction SilentlyContinue).Count`) === "1"

/** The process alone proves little: it can run with no window when the interface fails to start. */
const windowShownSince = (time) =>
  readLog().some((line) => {
    const [, date] = line.match(/^\[([\d-]+ [\d:.]+)\].*Window shown/) ?? []
    return date !== undefined && new Date(date).getTime() >= time
  })

console.log(`Launching ${exe}...`)
const startedAt = Date.now()
const pid = await launch().catch((error) => fail(`Could not launch: ${error.message}`))
console.log(`Launched with PID ${pid}`)
await new Promise((resolve) => setTimeout(resolve, WAIT_BEFORE_CHECK))
if (!isRunning(pid)) fail("The app ended before the check")
if (!windowShownSince(startedAt)) fail("The window did not appear")
console.log("The window appeared and the app is still running - PASS")
try {
  powershell(`Stop-Process -Id ${pid} -Force`)
} catch {
  console.warn("The app could not be closed from here; close it by hand.")
}
process.exit(0)
