/** Turns the facts collected by the utilities into text. Nothing here talks to Windows. */

export interface TimerReport {
  cpu: string
  vendor: string
  powerPlan: string
  resolutionMs: number
  averageMs: number
  p99Ms: number
  worstMs: number
  devices: { name: string; status: string }[]
}

export interface AntiCheatReport {
  tpm: "ready" | "old" | "disabled" | "missing" | "unknown"
  secureBoot: "on" | "off" | "unsupported" | "unknown"
  vbs: "on" | "pending" | "off" | "unknown"
  hvci: "on" | "pending" | "off" | "unknown"
}

export type Tone = "good" | "warning" | "neutral"

export interface ReportLine {
  label: string
  value: string
  tone?: Tone
}

export interface UtilityReport {
  lines: ReportLine[]
  notes: string[]
  /** Devices with driver problems: the window offers the driver pages. */
  driverVendor?: "intel" | "amd" | "other"
}

export function timerReport(facts: TimerReport, isPt: boolean): UtilityReport {
  const ms = (value: number): string => `${value.toFixed(2)} ms`
  // Sleep(1) with a 1 ms timer normally takes between 1 and 2 ms.
  const steady = facts.p99Ms < 2.5
  const devices = [facts.devices ?? []].flat()
  const lines: ReportLine[] = [
    { label: isPt ? "Processador" : "Processor", value: facts.cpu.trim() || "—" },
    { label: isPt ? "Plano de energia" : "Power plan", value: facts.powerPlan || "—" },
    {
      label: isPt ? "Resolução do temporizador" : "Timer resolution",
      value: ms(facts.resolutionMs),
    },
    { label: isPt ? "Pausa de 1 ms: média" : "1 ms pause: average", value: ms(facts.averageMs) },
    {
      label: isPt ? "Pausa de 1 ms: 99% até" : "1 ms pause: 99% within",
      value: ms(facts.p99Ms),
      tone: steady ? "good" : "warning",
    },
    { label: isPt ? "Pausa de 1 ms: pior caso" : "1 ms pause: worst", value: ms(facts.worstMs) },
    ...devices.map((device): ReportLine => ({
      label: isPt ? "Dispositivo com problema" : "Device with a problem",
      value: `${device.name} (${device.status})`,
      tone: "warning",
    })),
  ]
  const notes = [
    steady
      ? isPt
        ? "O temporizador do Windows está estável."
        : "The Windows timer is steady."
      : isPt
        ? "O temporizador oscilou durante o teste. Feche programas pesados e repita: um único resultado ruim não indica defeito."
        : "The timer varied during the test. Close heavy programs and run it again: a single bad result does not mean a fault.",
  ]
  if (devices.length > 0) {
    notes.push(
      isPt
        ? "Instale os drivers dos dispositivos listados, de preferência pelo site do fabricante do computador ou da placa-mãe."
        : "Install the drivers for the devices listed, preferably from the computer or motherboard maker's website.",
    )
  } else {
    notes.push(
      isPt ? "Nenhum dispositivo com erro de driver." : "No device reports a driver problem.",
    )
  }
  notes.push(
    isPt
      ? "Este teste não mede a latência DPC de cada driver. Para isso, use o programa LatencyMon."
      : "This test does not measure the DPC latency of each driver. For that, use LatencyMon.",
  )
  const vendor = /intel/i.test(facts.vendor) ? "intel" : /amd/i.test(facts.vendor) ? "amd" : "other"
  return { lines, notes, driverVendor: devices.length > 0 ? vendor : undefined }
}

export function antiCheatReport(facts: AntiCheatReport, isPt: boolean): UtilityReport {
  const unknown: ReportLine["value"] = isPt ? "Não foi possível ler" : "Could not be read"
  const tpm = {
    ready: isPt ? "Ativo" : "Enabled",
    old: isPt ? "Versão antiga (1.2)" : "Old version (1.2)",
    disabled: isPt ? "Desativado na BIOS" : "Disabled in the BIOS",
    missing: isPt ? "Não encontrado" : "Not found",
    unknown,
  }[facts.tpm]
  const secureBoot = {
    on: isPt ? "Ativado" : "On",
    off: isPt ? "Desativado" : "Off",
    unsupported: isPt ? "Indisponível (BIOS em modo Legacy)" : "Unavailable (BIOS in Legacy mode)",
    unknown,
  }[facts.secureBoot]
  const feature = {
    on: isPt ? "Em execução" : "Running",
    pending: isPt ? "Ativada, aguardando reinicialização" : "Enabled, waiting for a restart",
    off: isPt ? "Desativada" : "Off",
    unknown,
  }
  const tone = (state: string, good: string): Tone =>
    state === good ? "good" : state === "unknown" ? "neutral" : "warning"

  const notes: string[] = []
  if (facts.tpm !== "ready" && facts.tpm !== "unknown") {
    notes.push(
      isPt
        ? "Ative o TPM 2.0 na BIOS (também chamado de fTPM ou PTT): o Vanguard exige no Windows 11."
        : "Turn on TPM 2.0 in the BIOS (also called fTPM or PTT): Vanguard requires it on Windows 11.",
    )
  }
  if (facts.secureBoot === "off" || facts.secureBoot === "unsupported") {
    notes.push(
      isPt
        ? "Ative o Secure Boot na BIOS: o Vanguard exige no Windows 11, e a FACEIT pode exigir."
        : "Turn on Secure Boot in the BIOS: Vanguard requires it on Windows 11, and FACEIT may require it.",
    )
  }
  if (facts.hvci !== "on" && facts.hvci !== "unknown") {
    notes.push(
      isPt
        ? "A integridade de memória está desligada. Alguns anti-cheats pedem que ela seja ligada: ative só se o seu pedir."
        : "Memory integrity is off. Some anti-cheats ask for it: turn it on only if yours does.",
    )
  }
  if ([facts.tpm, facts.secureBoot, facts.vbs, facts.hvci].includes("unknown")) {
    notes.push(
      isPt
        ? "Para ler todos os itens, abra o AGB como administrador."
        : "To read every item, open AGB as administrator.",
    )
  }
  if (notes.length === 0) {
    notes.push(
      isPt ? "Todos os itens verificados estão ativos." : "Every item checked is turned on.",
    )
  }
  notes.push(
    isPt
      ? "Os requisitos mudam: confirme no site do seu jogo ou anti-cheat."
      : "Requirements change: check your game's or anti-cheat's website.",
  )
  return {
    lines: [
      { label: "TPM 2.0", value: tpm, tone: tone(facts.tpm, "ready") },
      { label: "Secure Boot", value: secureBoot, tone: tone(facts.secureBoot, "on") },
      {
        label: isPt ? "Segurança por virtualização (VBS)" : "Virtualization-based security (VBS)",
        value: feature[facts.vbs],
      },
      {
        label: isPt ? "Integridade de memória (HVCI)" : "Memory integrity (HVCI)",
        value: feature[facts.hvci],
      },
    ],
    notes,
  }
}

export function gameReport({ exe }: { exe: string }, isPt: boolean): UtilityReport {
  return {
    lines: [
      { label: isPt ? "Jogo" : "Game", value: exe },
      { label: "GPU", value: isPt ? "Alto desempenho" : "High performance", tone: "good" },
      {
        label: isPt ? "Otimizações de tela cheia" : "Fullscreen optimizations",
        value: isPt ? "Desativadas" : "Disabled",
        tone: "good",
      },
      {
        label: isPt ? "Escala de DPI" : "DPI scaling",
        value: isPt ? "Controlada pelo jogo" : "Controlled by the game",
        tone: "good",
      },
    ],
    notes: [
      isPt
        ? "Só este jogo foi alterado, e as outras opções dele foram mantidas. Use a restauração por jogo para desfazer."
        : "Only this game was changed, and its other options were kept. Use the per-game restore to undo it.",
    ],
  }
}

export function restoredGamesReport(
  { restored }: { restored: string[] },
  isPt: boolean,
): UtilityReport {
  const games = [restored ?? []].flat()
  return {
    lines: games.map((exe) => ({
      label: isPt ? "Restaurado" : "Restored",
      value: exe,
      tone: "good",
    })),
    notes: [
      games.length > 0
        ? isPt
          ? "Os valores que esses jogos tinham antes do AGB foram devolvidos."
          : "The values these games had before AGB are back."
        : isPt
          ? "Nenhum jogo alterado pelo AGB foi encontrado."
          : "No game changed by AGB was found.",
    ],
  }
}
