import si from "systeminformation"
import log from "electron-log"
import { TtlCache } from "@main/cache"

console.log = log.log
console.error = log.error
console.warn = log.warn

const gpuCache = new TtlCache<GPUInfo>(5 * 60 * 1000)

export interface GPUInfo {
  model: string
  vram: string
  hasGPU: boolean
  isNvidia: boolean
  isAmd: boolean
  integratedModel: string
  hasIntegratedGPU: boolean
}

const NVIDIA = /nvidia|geforce|quadro/i
const AMD = /\b(amd|ati|radeon|firepro)\b/i
const INTEL = /\bintel\b/i

export type GpuKind = "dedicated" | "integrated" | "other"

/**
 * Names vary with the driver version: "AMD Radeon(TM) RX 480 Graphics" is a card, while
 * "AMD Radeon(TM) Graphics" and "Radeon 780M" are part of the processor. The model number decides.
 */
export function classifyGpu(model: string): GpuKind {
  const name = model
    .replace(/\((tm|r|c)\)|[™®©]/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (NVIDIA.test(name)) return "dedicated"
  if (INTEL.test(name)) {
    // Arc cards: A380, A770, B580, Pro A60. "Arc Graphics" and "Arc 140V" are integrated.
    return /\barc\b.*\b[ab]\d{2,3}m?\b/i.test(name) ? "dedicated" : "integrated"
  }
  if (AMD.test(name)) {
    // RX Vega 56/64 are cards; "RX Vega 10 Graphics" and "Vega 8" belong to Ryzen processors.
    if (/\brx vega$/i.test(name)) return "dedicated"
    const vega = name.match(/\bvega (\d+)/i)
    if (vega) return Number(vega[1]) >= 56 ? "dedicated" : "integrated"
    if (/\b(rx|pro|vii|firepro|instinct|hd|r[579])\b.*\d|\bvii\b/i.test(name)) return "dedicated"
    return "integrated"
  }
  return "other"
}

export async function detectGPU(): Promise<GPUInfo> {
  const cached = gpuCache.get("gpu")
  if (cached) return cached

  const defaults: GPUInfo = {
    model: "GPU not found",
    vram: "N/A",
    hasGPU: false,
    isNvidia: false,
    isAmd: false,
    integratedModel: "Not detected",
    hasIntegratedGPU: false,
  }

  try {
    const graphicsData = await si.graphics()
    if (!graphicsData.controllers || graphicsData.controllers.length === 0) {
      gpuCache.set("gpu", defaults)
      return defaults
    }

    const integratedControllers = graphicsData.controllers.filter(
      (c) => classifyGpu(c.model || "") === "integrated",
    )

    const dedicatedControllers = graphicsData.controllers.filter(
      (c) => classifyGpu(c.model || "") === "dedicated",
    )

    const dedicatedGPU = dedicatedControllers.sort(
      (a: any, b: any) => (b.vram || 0) - (a.vram || 0),
    )[0]

    const integratedGPU = integratedControllers.sort(
      (a: any, b: any) => (b.vram || 0) - (a.vram || 0),
    )[0]

    const result = { ...defaults }

    if (integratedGPU) {
      result.integratedModel = integratedGPU.model || "Unknown Integrated GPU"
      result.hasIntegratedGPU = true
    }

    if (dedicatedGPU) {
      result.model = dedicatedGPU.model || "Unknown GPU"
      result.vram = dedicatedGPU.vram ? `${Math.round(dedicatedGPU.vram / 1024)} GB` : "Unknown"
      result.hasGPU = true
      result.isNvidia = NVIDIA.test(dedicatedGPU.model)
      result.isAmd = !result.isNvidia && AMD.test(dedicatedGPU.model)
    } else if (integratedGPU) {
      result.isAmd = AMD.test(integratedGPU.model)
    }

    gpuCache.set("gpu", result)
    return result
  } catch (error) {
    console.error("Error detecting GPU:", error)
    gpuCache.set("gpu", defaults)
    return defaults
  }
}

export function clearGpuCache(): void {
  gpuCache.clear()
}
