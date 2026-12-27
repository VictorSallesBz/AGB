import type { SystemInfo } from "@/types/index"
import type { LanguageCode } from "@/i18n/types"

type Text = Record<LanguageCode, string>

export interface Caution {
  /** Likely enough to hurt that profiles leave the tweak out on this computer. */
  skip: boolean
  message: string
}

// Two chiplets, only one with 3D V-Cache. X3D2 has the cache on both and is not affected.
const DUAL_CHIPLET_X3D = /\b(7900|7950|9900|9950|7945HX|9955HX)X?3D\b/i
// HAGS needs GeForce GTX 10 / Radeon RX 5000 or newer.
const NO_HAGS = /\bGTX\s?[4-9]\d{2}\b|\bRX\s?[45]\d{2}\b|\bVega\b|\bR[579]\s/i

const GB = 1024 ** 3

/** Reasons why a tweak can lower performance (or be useless) on this computer. */
export function tweakCaution(
  name: string,
  info: SystemInfo | undefined,
  language: LanguageCode,
): Caution | null {
  if (!info) return null
  const caution = (skip: boolean, text: Text): Caution => ({ skip, message: text[language] })
  const cpu = info.cpu_model ?? ""
  const memory = (info.memory_total ?? 0) / GB
  const vram = parseInt(info.vram ?? "", 10)

  switch (name) {
    case "agb-power-plan":
    case "ultimate-performance-plan":
      if (DUAL_CHIPLET_X3D.test(cpu)) {
        return caution(true, {
          pt: "Neste PC pode baixar o FPS: o plano impede o Windows de estacionar os núcleos sem cache 3D, e o jogo pode ir parar neles. A AMD recomenda o plano Equilibrado para o seu processador.",
          en: "It can lower FPS on this PC: the plan stops Windows from parking the cores without 3D V-Cache, and the game may end up on them. AMD recommends the Balanced plan for your processor.",
        })
      }
      if (info.is_laptop) {
        return caution(false, {
          pt: "Neste notebook pode esquentar mais. Se o processador ou a placa de vídeo já trabalham no limite de temperatura, o FPS pode cair.",
          en: "It can make this laptop run hotter. If the processor or the graphics card is already at its temperature limit, FPS can drop.",
        })
      }
      return null
    case "disable-gamebar":
    case "remove-gaming-apps":
      if (!DUAL_CHIPLET_X3D.test(cpu)) return null
      return caution(true, {
        pt: "Neste PC pode baixar o FPS: o Windows usa a Game Bar para colocar o jogo nos núcleos com cache 3D do seu processador.",
        en: "It can lower FPS on this PC: Windows uses Game Bar to place the game on your processor's 3D V-Cache cores.",
      })
    case "enable-hags":
      if (NO_HAGS.test(info.gpu_model ?? "")) {
        return caution(true, {
          pt: "Sua placa de vídeo não oferece esse recurso, então o ajuste não muda nada.",
          en: "Your graphics card does not offer this feature, so the tweak changes nothing.",
        })
      }
      if (vram > 0 && vram <= 8) {
        return caution(vram <= 6, {
          pt: `Neste PC pode causar travadinhas: o recurso pode ocupar até cerca de 1 GB dos seus ${vram} GB de memória de vídeo. Só vale a pena se você usa DLSS Frame Generation.`,
          en: `It can cause stutters on this PC: the feature can take up to about 1 GB of your ${vram} GB of video memory. Only worth it if you use DLSS Frame Generation.`,
        })
      }
      return null
    case "disable-memory-compression":
      if (memory === 0 || memory >= 15) return null
      return caution(true, {
        pt: `Neste PC pode causar travadinhas: com ${Math.round(memory)} GB de RAM, sem a compressão o Windows passa a usar mais o disco.`,
        en: `It can cause stutters on this PC: with ${Math.round(memory)} GB of RAM and no compression, Windows uses the disk more.`,
      })
    case "disable-sysmain":
      if (!info.system_drive_hdd) return null
      return caution(true, {
        pt: "Neste PC os programas e jogos podem demorar mais para abrir: o Windows está num HD, e o SysMain ajuda justamente nesse caso.",
        en: "Programs and games may take longer to open on this PC: Windows is on a hard drive, which is exactly where SysMain helps.",
      })
    case "optimize-discord":
      if (!info.cpu_cores || info.cpu_cores > 4) return null
      return caution(false, {
        pt: `Seu processador tem ${info.cpu_cores} núcleos: sem a aceleração de hardware, o Discord usa mais o processador, e o FPS pode cair em chamadas de vídeo e transmissões.`,
        en: `Your processor has ${info.cpu_cores} cores: without hardware acceleration Discord uses the processor more, and FPS can drop during video calls and streams.`,
      })
    case "optimize-nvidia-settings":
    case "disable-usb-selective-suspend":
      if (!info.is_laptop) return null
      return caution(false, {
        pt: "Neste notebook aumenta o consumo e a bateria dura menos.",
        en: "On this laptop it raises power use and the battery lasts less.",
      })
    default:
      return null
  }
}

const VARIES: Text = {
  pt: "FPS: varia. Pode subir ou cair um pouco conforme o PC e o jogo.",
  en: "FPS: varies. It can go up or down slightly depending on the PC and the game.",
}
const LOAD: Text = {
  pt: "FPS: só ajuda se esses programas ou serviços estiverem pesando no seu PC.",
  en: "FPS: only helps if these programs or services are loading your PC.",
}
const NONE: Text = {
  pt: "FPS: não muda. O benefício é outro.",
  en: "FPS: no change. The benefit is something else.",
}

const FPS_EFFECT: Record<string, Text> = {
  // Published test of 15 games with an RTX 4090 (Tom's Hardware, VBS on and off).
  "disable-core-isolation": {
    pt: "FPS: cerca de +5% em média num teste publicado com 15 jogos e RTX 4090 (Tom's Hardware). Quando a placa de vídeo é o limite, tende a zero.",
    en: "FPS: about +5% on average in a published test of 15 games with an RTX 4090 (Tom's Hardware). It tends to zero when the graphics card is the limit.",
  },
}
for (const name of [
  "agb-power-plan",
  "ultimate-performance-plan",
  "enable-game-mode",
  "enable-hags",
  "disable-mpo",
  "enable-optimization-for-windowed-games",
  "optimize-nvidia-settings",
  "optimize-amd-settings",
  "disable-memory-compression",
  "disable-gamebar",
]) {
  FPS_EFFECT[name] = VARIES
}
for (const name of [
  "debloat-windows",
  "disable-background-ms-store-apps",
  "disable-copilot",
  "disable-defender-rtp",
  "disable-delivery-optimization",
  "disable-edge-pre-launching",
  "disable-sysmain",
  "disable-telemetry",
  "disable-windows-recall",
  "disable-xbox-services",
  "optimize-discord",
  "remove-gaming-apps",
  "remove-onedrive",
  "set-services-to-manual",
]) {
  FPS_EFFECT[name] = LOAD
}

const FPS_CATEGORIES = ["Performance", "Gaming", "GPU"]

/** What to expect in FPS. Null for tweaks that do not claim to be about performance. */
export function fpsEffect(
  name: string,
  category: string | string[] | undefined,
  language: LanguageCode,
): string | null {
  const known = FPS_EFFECT[name]
  if (known) return known[language]
  return [category ?? []].flat().some((item) => FPS_CATEGORIES.includes(item))
    ? NONE[language]
    : null
}
