import { execSync } from "child_process"
import path from "path"
import fs from "fs"

const TIMEOUT = 15_000
const WAIT_BEFORE_CHECK = 8_000

const unpackedDir = path.join(process.cwd(), "dist", "win-unpacked")
const exe = path.join(unpackedDir, "agb.exe")

if (!fs.existsSync(exe)) {
  console.error(`Executable not found: ${exe}`)
  process.exit(1)
}

console.log(`Launching ${exe}...`)

let pid

try {
  try {
    const ps = `(Start-Process -FilePath '${exe}' -Verb RunAs -PassThru).Id`
    const output = execSync(`powershell -Command "${ps}"`, {
      encoding: "utf-8",
      windowsHide: true,
    }).trim()
    pid = Number(output)
  } catch {
    try {
      const ps = `(Start-Process -FilePath '${exe}' -PassThru).Id`
      const output = execSync(`powershell -Command "${ps}"`, {
        encoding: "utf-8",
        windowsHide: true,
      }).trim()
      pid = Number(output)
    } catch {
      const { spawn } = await import("child_process")
      const child = spawn(exe, [], { detached: true, stdio: "ignore" })
      child.unref()
      pid = child.pid
    }
  }
  if (!pid) {
    console.error(`Failed to obtain PID for ${exe}`)
    process.exit(1)
  }
  console.log(`Launched with PID ${pid}`)
} catch (err) {
  console.error(`Failed to launch: ${err.message}`)
  process.exit(1)
}

function isRunning(targetPid) {
  try {
    // tasklist also succeeds when nothing matches, so the answer has to be read.
    const output = execSync(`tasklist /NH /FO CSV /FI "PID eq ${targetPid}"`, {
      encoding: "utf-8",
      windowsHide: true,
    })
    return output.includes(`"${targetPid}"`)
  } catch {
    return false
  }
}

setTimeout(() => {
  if (isRunning(pid)) {
    console.log("App is still running after smoke test - PASS")
    try {
      execSync(`powershell -Command "Stop-Process -Id ${pid} -Force"`, {
        stdio: "pipe",
        windowsHide: true,
      })
    } catch {
      // process already exited
    }
    process.exit(0)
  } else {
    console.error("App crashed or exited before smoke test completed - FAIL")
    process.exit(1)
  }
}, WAIT_BEFORE_CHECK)

setTimeout(() => {
  console.error("Smoke test timed out - FAIL")
  try {
    execSync(`powershell -Command "Stop-Process -Id ${pid} -Force"`, {
      stdio: "pipe",
      windowsHide: true,
    })
  } catch {
    // process already exited
  }
  process.exit(1)
}, TIMEOUT)
