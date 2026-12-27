import type { LanguageCode } from "@/i18n/types"

/** Turns the facts about the computer and the measurements into text. */

export interface CheckupFacts {
  displays: {
    name: string
    adapter: string
    width: number
    height: number
    hz: number
    maxHz: number
    integrated: boolean
    noDriver: boolean
  }[]
  memory: { rated: number; speed: number; type: number }[]
  freeGb: number | null
  freePercent: number | null
  pageFile: boolean
  laptop: boolean
  onBattery: boolean
  powerSaver: boolean
  dedicatedGpu: boolean
  pcie: { width: number; maxWidth: number } | null
  bar: { size: number; vram: number } | null
}

export interface CheckupItem {
  id: string
  /** bad: costs performance. check: may cost, only the user can tell. */
  status: "good" | "bad" | "check"
  title: string
  detail: string
}

// Speeds memory runs at when the XMP/EXPO profile is off (SMBIOS type 26 is DDR4, 34 is DDR5).
const BASE_SPEED: Record<number, number> = { 26: 2666, 34: 4800 }

export function checkupItems(facts: CheckupFacts, language: LanguageCode): CheckupItem[] {
  const text = (pt: string, en: string): string => (language === "pt" ? pt : en)
  const items: CheckupItem[] = []
  const add = (id: string, status: CheckupItem["status"], title: string, detail: string): void => {
    items.push({ id, status, title, detail })
  }

  const displays = [facts.displays ?? []].flat()
  displays.forEach((display, index) => {
    const screen = displays.length > 1 ? ` ${index + 1}` : ""
    // 59/60 and 143/144 are the same mode for Windows.
    const slow = display.maxHz - display.hz > 2
    add(
      `refresh-${index}`,
      slow ? "bad" : "good",
      text(`Taxa do monitor${screen}`, `Monitor refresh rate${screen}`),
      slow
        ? text(
            `Está em ${display.hz} Hz, mas aceita ${display.maxHz} Hz em ${display.width}x${display.height}. Mude em Configurações > Sistema > Tela > Tela avançada.`,
            `Running at ${display.hz} Hz, but it supports ${display.maxHz} Hz at ${display.width}x${display.height}. Change it in Settings > System > Display > Advanced display.`,
          )
        : text(
            `${display.hz} Hz, o máximo em ${display.width}x${display.height}.`,
            `${display.hz} Hz, the maximum at ${display.width}x${display.height}.`,
          ),
    )
  })
  if (displays.some((display) => display.noDriver)) {
    add(
      "driver",
      "bad",
      text("Driver de vídeo", "Video driver"),
      text(
        "O Windows está usando o vídeo básico, sem o driver da placa. Instale o driver do site da NVIDIA, AMD ou Intel.",
        "Windows is using basic video, without the card's driver. Install the driver from the NVIDIA, AMD or Intel website.",
      ),
    )
  }
  // On laptops the screen is often wired to the integrated graphics by design.
  if (facts.dedicatedGpu && !facts.laptop && displays.length > 0) {
    const wrong = displays.some((display) => display.integrated)
    add(
      "cable",
      wrong ? "bad" : "good",
      text("Cabo do monitor", "Monitor cable"),
      wrong
        ? text(
            "Há um monitor ligado na placa-mãe. Ligue o cabo na placa de vídeo dedicada para não perder desempenho.",
            "A monitor is plugged into the motherboard. Plug it into the dedicated graphics card so you don't lose performance.",
          )
        : text("Ligado na placa de vídeo dedicada.", "Plugged into the dedicated graphics card."),
    )
  }

  const memory = [facts.memory ?? []].flat().filter((stick) => stick.speed > 0)
  if (memory.length > 0) {
    const speed = Math.min(...memory.map((stick) => stick.speed))
    const rated = Math.min(...memory.map((stick) => stick.rated || stick.speed))
    const below = rated - speed > 50
    const base = speed <= (BASE_SPEED[memory[0].type] ?? 0)
    add(
      "memory-speed",
      below ? "bad" : base ? "check" : "good",
      text("Velocidade da RAM", "RAM speed"),
      below
        ? text(
            `Está em ${speed} MT/s, mas os pentes são de ${rated} MT/s. Ative o XMP ou EXPO na BIOS.`,
            `Running at ${speed} MT/s, but the sticks are rated for ${rated} MT/s. Turn on XMP or EXPO in the BIOS.`,
          )
        : base
          ? text(
              `${speed} MT/s, a velocidade básica. Se a embalagem da memória indicar mais, ative o XMP ou EXPO na BIOS.`,
              `${speed} MT/s, the basic speed. If the memory package says more, turn on XMP or EXPO in the BIOS.`,
            )
          : text(`${speed} MT/s.`, `${speed} MT/s.`),
    )
    add(
      "memory-sticks",
      memory.length === 1 ? "check" : "good",
      text("Pentes de RAM", "RAM sticks"),
      memory.length === 1
        ? text(
            "Só um pente. Com dois iguais, o processador lê a memória em dois canais, o que costuma ajudar bastante em jogos.",
            "Only one stick. With two matching sticks the processor reads memory in dual channel, which usually helps games a lot.",
          )
        : text(`${memory.length} pentes instalados.`, `${memory.length} sticks installed.`),
    )
  }

  if (facts.pcie) {
    const narrow = facts.pcie.width < facts.pcie.maxWidth
    add(
      "pcie",
      narrow ? "check" : "good",
      text("Conexão da placa de vídeo", "Graphics card connection"),
      narrow
        ? text(
            `Está em x${facts.pcie.width}, e a placa aceita x${facts.pcie.maxWidth}. Confira se ela está no primeiro slot e bem encaixada; um SSD M.2 também pode dividir essas linhas.`,
            `Running at x${facts.pcie.width}, and the card supports x${facts.pcie.maxWidth}. Check that it is in the first slot and well seated; an M.2 SSD can also share these lanes.`,
          )
        : `PCI Express x${facts.pcie.width}.`,
    )
  }
  if (facts.bar) {
    const on = facts.bar.size >= facts.bar.vram
    add(
      "rebar",
      on ? "good" : "check",
      "Resizable BAR",
      on
        ? text("Ativado.", "On.")
        : text(
            "Desativado. Se a placa de vídeo e a placa-mãe aceitarem, ative na BIOS (Above 4G Decoding e Re-Size BAR). O ganho varia por jogo.",
            "Off. If the graphics card and the motherboard support it, turn it on in the BIOS (Above 4G Decoding and Re-Size BAR). The gain varies by game.",
          ),
    )
  }

  if (facts.freePercent !== null && facts.freeGb !== null) {
    const full = facts.freePercent < 10
    add(
      "disk",
      full ? "bad" : "good",
      text("Espaço no disco do Windows", "Space on the Windows drive"),
      full
        ? text(
            `Só ${facts.freeGb} GB livres (${facts.freePercent}%). Disco cheio deixa o PC lento e impede atualizações: use a aba Limpeza.`,
            `Only ${facts.freeGb} GB free (${facts.freePercent}%). A full drive slows the PC and blocks updates: use the Clean tab.`,
          )
        : text(
            `${facts.freeGb} GB livres (${facts.freePercent}%).`,
            `${facts.freeGb} GB free (${facts.freePercent}%).`,
          ),
    )
  }
  add(
    "page-file",
    facts.pageFile ? "good" : "bad",
    text("Memória virtual", "Page file"),
    facts.pageFile
      ? text("Ativada.", "On.")
      : text(
          "Desativada. Jogos podem fechar sozinhos quando a RAM enche. Deixe o Windows gerenciar o tamanho.",
          "Off. Games can close on their own when RAM fills up. Let Windows manage its size.",
        ),
  )
  const slowPower = facts.onBattery || facts.powerSaver
  add(
    "power",
    slowPower ? "bad" : "good",
    text("Energia", "Power"),
    facts.onBattery
      ? text(
          "O notebook está na bateria, e nela o desempenho cai. Ligue na tomada para jogar.",
          "The laptop is on battery, which lowers performance. Plug it in to play.",
        )
      : facts.powerSaver
        ? text(
            "O plano Economia de energia está ativo e segura o processador. Mude para Equilibrado.",
            "The Power saver plan is active and holds the processor back. Switch to Balanced.",
          )
        : text("Nada limitando o processador.", "Nothing is holding the processor back."),
  )

  const order = { bad: 0, check: 1, good: 2 }
  return items.sort((a, b) => order[a.status] - order[b.status])
}

export interface FpsRun {
  id: string
  date: string
  game: string
  label: "before" | "after"
  seconds: number
  frames: number
  average: number
  low1: number
}

export interface Comparison {
  game: string
  before: { runs: number; average: number; low1: number } | null
  after: { runs: number; average: number; low1: number } | null
  /** Percent. Null while one of the sides is missing. */
  gain: number | null
  lowGain: number | null
  /** Only above the variation between equal runs is the difference real. */
  verdict: "missing" | "few" | "noise" | "better" | "worse"
}

const MIN_RUNS = 3
/** Two equal runs of the same game easily differ by this much. */
const MIN_DIFFERENCE = 2

export function compareRuns(runs: FpsRun[]): Comparison[] {
  const mean = (values: number[]): number => values.reduce((a, b) => a + b, 0) / values.length
  const spread = (values: number[]): number =>
    (100 * (Math.max(...values) - Math.min(...values))) / mean(values)

  return [...new Set(runs.map((run) => run.game))].map((game) => {
    const averages = (label: FpsRun["label"]): FpsRun[] =>
      runs.filter((run) => run.game === game && run.label === label)
    const [before, after] = [averages("before"), averages("after")]
    const side = (list: FpsRun[]): Comparison["before"] =>
      list.length === 0
        ? null
        : {
            runs: list.length,
            average: mean(list.map((run) => run.average)),
            low1: mean(list.map((run) => run.low1)),
          }
    const [a, b] = [side(before), side(after)]
    if (!a || !b)
      return { game, before: a, after: b, gain: null, lowGain: null, verdict: "missing" }

    const gain = 100 * (b.average / a.average - 1)
    const lowGain = 100 * (b.low1 / a.low1 - 1)
    const noise = Math.max(
      MIN_DIFFERENCE,
      ...[before, after].map((list) => spread(list.map((run) => run.average))),
    )
    const verdict =
      Math.min(before.length, after.length) < MIN_RUNS
        ? "few"
        : Math.abs(gain) <= noise
          ? "noise"
          : gain > 0
            ? "better"
            : "worse"
    return { game, before: a, after: b, gain, lowGain, verdict }
  })
}
