import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("@main/cache", () => ({
  TtlCache: vi.fn(function () {
    return {
      get: vi.fn(),
      set: vi.fn(),
      delete: vi.fn(),
      clear: vi.fn(),
    }
  }),
}))

vi.mock("electron-log", () => ({
  default: {
    log: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
  },
  log: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
}))

const mockGraphics = vi.fn()

vi.mock("systeminformation", () => ({
  default: {
    graphics: mockGraphics,
  },
}))

const { classifyGpu, detectGPU } = await import("@main/gpu")

beforeEach(() => {
  vi.clearAllMocks()
})

describe("classifyGpu", () => {
  it.each([
    "NVIDIA GeForce RTX 4070 Ti",
    "NVIDIA RTX A2000",
    "Radeon RX 580 Series",
    "Radeon (TM) RX 480 Graphics",
    "AMD Radeon(TM) RX 480 Graphics",
    "AMD Radeon RX 7900 XTX",
    "AMD Radeon VII",
    "AMD Radeon RX Vega 64",
    "Radeon RX Vega",
    "AMD Radeon HD 7800 Series",
    "AMD Radeon R9 200 Series",
    "AMD Radeon Pro W6600",
    "Intel(R) Arc(TM) A770 Graphics",
    "Intel(R) Arc(TM) B580 Graphics",
  ])("dedicated: %s", (model) => expect(classifyGpu(model)).toBe("dedicated"))

  it.each([
    "AMD Radeon(TM) Graphics",
    "AMD Radeon 780M Graphics",
    "AMD Radeon(TM) Vega 8 Graphics",
    "AMD Radeon(TM) RX Vega 10 Graphics",
    "Intel(R) UHD Graphics 770",
    "Intel(R) Iris(R) Xe Graphics",
    "Intel(R) Graphics",
    "Intel(R) Arc(TM) Graphics",
    "Intel(R) Arc(TM) 140V GPU (16GB)",
  ])("integrated: %s", (model) => expect(classifyGpu(model)).toBe("integrated"))

  it.each(["Microsoft Basic Display Adapter", "Parsec Virtual Display Adapter", ""])(
    "neither: %s",
    (model) => expect(classifyGpu(model)).toBe("other"),
  )
})

describe("detectGPU", () => {
  it("returns defaults when no controllers exist", async () => {
    mockGraphics.mockResolvedValue({ controllers: [] })

    const result = await detectGPU()

    expect(result).toEqual({
      model: "GPU not found",
      vram: "N/A",
      hasGPU: false,
      isNvidia: false,
      isAmd: false,
      integratedModel: "Not detected",
      hasIntegratedGPU: false,
    })
  })

  it("returns defaults when controllers is undefined", async () => {
    mockGraphics.mockResolvedValue({})

    const result = await detectGPU()

    expect(result.hasGPU).toBe(false)
    expect(result.hasIntegratedGPU).toBe(false)
  })

  it("detects NVIDIA dedicated GPU", async () => {
    mockGraphics.mockResolvedValue({
      controllers: [
        {
          model: "NVIDIA GeForce RTX 3080",
          vram: 10240,
        },
      ],
    })

    const result = await detectGPU()

    expect(result).toMatchObject({
      model: "NVIDIA GeForce RTX 3080",
      vram: "10 GB",
      hasGPU: true,
      isNvidia: true,
    })
    expect(result.hasIntegratedGPU).toBe(false)
  })

  it("detects AMD dedicated GPU", async () => {
    mockGraphics.mockResolvedValue({
      controllers: [
        {
          model: "AMD Radeon RX 7900 XTX",
          vram: 24576,
        },
      ],
    })

    const result = await detectGPU()

    expect(result).toMatchObject({
      model: "AMD Radeon RX 7900 XTX",
      vram: "24 GB",
      hasGPU: true,
      isNvidia: false,
    })
  })

  it("detects both integrated and dedicated GPU", async () => {
    mockGraphics.mockResolvedValue({
      controllers: [
        {
          model: "Intel Iris Xe Graphics",
          vram: 0,
        },
        {
          model: "NVIDIA GeForce RTX 4060",
          vram: 8192,
        },
      ],
    })

    const result = await detectGPU()

    expect(result).toMatchObject({
      model: "NVIDIA GeForce RTX 4060",
      vram: "8 GB",
      hasGPU: true,
      isNvidia: true,
      integratedModel: "Intel Iris Xe Graphics",
      hasIntegratedGPU: true,
    })
  })

  it("detects AMD integrated GPU without false positive", async () => {
    mockGraphics.mockResolvedValue({
      controllers: [
        {
          model: "AMD Radeon(TM) Graphics",
          vram: 512,
        },
      ],
    })

    const result = await detectGPU()

    expect(result.hasGPU).toBe(false)
    expect(result.isNvidia).toBe(false)
    expect(result.hasIntegratedGPU).toBe(true)
    expect(result.integratedModel).toContain("AMD Radeon")
  })

  it("picks the dedicated GPU with highest VRAM", async () => {
    mockGraphics.mockResolvedValue({
      controllers: [
        {
          model: "AMD Radeon RX 6800",
          vram: 16384,
        },
        {
          model: "AMD Radeon RX 6700",
          vram: 12288,
        },
      ],
    })

    const result = await detectGPU()

    expect(result.model).toBe("AMD Radeon RX 6800")
    expect(result.vram).toBe("16 GB")
  })

  it("handles error from systeminformation gracefully", async () => {
    mockGraphics.mockRejectedValue(new Error("GPU query failed"))

    const result = await detectGPU()

    expect(result).toEqual({
      model: "GPU not found",
      vram: "N/A",
      hasGPU: false,
      isNvidia: false,
      isAmd: false,
      integratedModel: "Not detected",
      hasIntegratedGPU: false,
    })
  })

  it("detects Intel Arc as dedicated GPU", async () => {
    mockGraphics.mockResolvedValue({
      controllers: [
        {
          model: "Intel Arc A770",
          vram: 16384,
        },
      ],
    })

    const result = await detectGPU()

    expect(result).toMatchObject({
      hasGPU: true,
      isNvidia: false,
      model: "Intel Arc A770",
    })
  })

  it("classifies AMD Radeon RX as dedicated GPU", async () => {
    mockGraphics.mockResolvedValue({
      controllers: [
        {
          model: "AMD Radeon RX 570",
          vram: 4096,
        },
      ],
    })

    const result = await detectGPU()

    expect(result.hasGPU).toBe(true)
    expect(result.isNvidia).toBe(false)
    expect(result.isAmd).toBe(true)
  })

  it("does not flag isAmd when dedicated GPU is NVIDIA and iGPU is AMD", async () => {
    mockGraphics.mockResolvedValue({
      controllers: [
        {
          model: "AMD Radeon(TM) Graphics",
          vram: 512,
        },
        {
          model: "NVIDIA GeForce RTX 4070",
          vram: 12288,
        },
      ],
    })

    const result = await detectGPU()

    expect(result.hasGPU).toBe(true)
    expect(result.isNvidia).toBe(true)
    expect(result.isAmd).toBe(false)
  })
})
