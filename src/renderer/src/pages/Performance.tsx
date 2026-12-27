import { useCallback, useEffect, useState } from "react"
import { AlertTriangle, CheckCircle2, Gauge, HelpCircle, Stethoscope, Trash2 } from "lucide-react"
import { toast } from "react-toastify"
import log from "electron-log/renderer"
import RootDiv from "@/components/rootdiv"
import Button from "@/components/ui/button"
import Card from "@/components/ui/Card"
import { invoke } from "@/lib/electron"
import {
  checkupItems,
  compareRuns,
  type CheckupFacts,
  type CheckupItem,
  type Comparison,
  type FpsRun,
} from "@/lib/performanceReports"
import useLanguageStore from "@/store/languageStore"

// The same times the main process uses.
const DELAY = 10
const SECONDS = 60

const statusIcon: Record<CheckupItem["status"], React.ReactNode> = {
  bad: <AlertTriangle className="w-5 h-5 text-amber-400" />,
  check: <HelpCircle className="w-5 h-5 text-agb-primary" />,
  good: <CheckCircle2 className="w-5 h-5 text-emerald-400" />,
}

function Checkup(): React.ReactElement {
  const language = useLanguageStore((state) => state.language)
  const isPt = language === "pt"
  const [facts, setFacts] = useState<CheckupFacts | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (): Promise<void> => {
    setBusy(true)
    try {
      const result = await invoke({ channel: "performance:checkup" })
      if (!result.success) throw new Error(result.error)
      setFacts(result.facts)
    } catch (error: any) {
      log.error("Checkup failed:", error)
      toast.error(`${isPt ? "O check-up falhou" : "The checkup failed"}: ${error.message}`)
    } finally {
      setBusy(false)
    }
  }

  const items = facts ? checkupItems(facts, language) : []
  const pending = items.filter((item) => item.status !== "good").length
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-agb-text">
            <Stethoscope className="w-5 h-5 text-agb-primary" />
            {isPt ? "Check-up do PC" : "PC checkup"}
          </h2>
          <p className="mt-1 text-sm text-agb-text-secondary">
            {isPt
              ? "Procura o que costuma tirar mais FPS do que qualquer ajuste resolve. Só lê: não altera nada."
              : "Looks for what usually costs more FPS than any tweak can recover. Read-only: it changes nothing."}
          </p>
        </div>
        <Button onClick={run} disabled={busy} className="shrink-0">
          {busy ? (isPt ? "Verificando…" : "Checking…") : isPt ? "Verificar" : "Check"}
        </Button>
      </div>
      {facts && (
        <>
          <p role="status" className="mt-4 text-sm font-medium text-agb-text">
            {pending === 0
              ? isPt
                ? "Tudo certo nos itens verificados."
                : "Every item checked is fine."
              : isPt
                ? `${pending} ${pending === 1 ? "item merece" : "itens merecem"} atenção.`
                : `${pending} ${pending === 1 ? "item needs" : "items need"} attention.`}
          </p>
          <ul className="mt-2 divide-y divide-agb-border rounded-xl border border-agb-border bg-agb-bg px-4">
            {items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 py-2.5">
                <span className="mt-0.5 shrink-0">{statusIcon[item.status]}</span>
                <div>
                  <h3 className="text-sm font-medium text-agb-text">{item.title}</h3>
                  <p className="text-sm text-agb-text-secondary">{item.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  )
}

const decimal = (value: number, isPt: boolean): string =>
  value.toLocaleString(isPt ? "pt-BR" : "en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })

function Result({
  comparison,
  onClear,
}: {
  comparison: Comparison
  onClear: () => void
}): React.ReactElement {
  const isPt = useLanguageStore((state) => state.language === "pt")
  const { game, before, after, gain, lowGain, verdict } = comparison
  const verdicts: Record<Comparison["verdict"], string> = {
    missing: before
      ? isPt
        ? "Falta medir depois do ajuste."
        : "Measure again after the tweak."
      : isPt
        ? "Falta medir antes do ajuste."
        : "Measure before the tweak too.",
    few: isPt
      ? "Ainda é cedo para concluir: faça pelo menos 3 medições de cada lado, no mesmo trecho do jogo."
      : "Too early to tell: take at least 3 measurements on each side, in the same part of the game.",
    noise: isPt
      ? "Sem diferença real: a mudança está dentro da variação normal entre medições."
      : "No real difference: the change is within the normal variation between measurements.",
    better: isPt ? "O FPS subiu." : "FPS went up.",
    worse: isPt
      ? "O FPS caiu. Considere desfazer o ajuste."
      : "FPS went down. Consider undoing the tweak.",
  }
  const tone =
    verdict === "better"
      ? "text-emerald-400"
      : verdict === "worse"
        ? "text-amber-400"
        : "text-agb-text"
  const cell = (side: Comparison["before"], key: "average" | "low1"): string =>
    side ? decimal(side[key], isPt) : "—"
  const percent = (value: number | null): string =>
    value === null ? "—" : `${value >= 0 ? "+" : ""}${decimal(value, isPt)}%`
  return (
    <div className="rounded-xl border border-agb-border bg-agb-bg p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-medium text-agb-text break-all">{game}</h3>
        <Button
          variant="secondary"
          size="sm"
          onClick={onClear}
          aria-label={isPt ? `Apagar as medições de ${game}` : `Delete the measurements of ${game}`}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
      <table className="mt-2 w-full text-sm">
        <thead className="text-left text-agb-text-secondary">
          <tr>
            <th className="py-1 font-normal" />
            <th className="py-1 font-normal">
              {isPt ? "Antes" : "Before"} ({before?.runs ?? 0})
            </th>
            <th className="py-1 font-normal">
              {isPt ? "Depois" : "After"} ({after?.runs ?? 0})
            </th>
            <th className="py-1 font-normal">{isPt ? "Diferença" : "Difference"}</th>
          </tr>
        </thead>
        <tbody className="text-agb-text">
          <tr>
            <td className="py-1">{isPt ? "FPS médio" : "Average FPS"}</td>
            <td>{cell(before, "average")}</td>
            <td>{cell(after, "average")}</td>
            <td>{percent(gain)}</td>
          </tr>
          <tr>
            <td className="py-1">{isPt ? "1% mais lento" : "1% low"}</td>
            <td>{cell(before, "low1")}</td>
            <td>{cell(after, "low1")}</td>
            <td>{percent(lowGain)}</td>
          </tr>
        </tbody>
      </table>
      <p className={`mt-2 text-sm font-medium ${tone}`}>{verdicts[verdict]}</p>
    </div>
  )
}

function FpsMeter(): React.ReactElement {
  const isPt = useLanguageStore((state) => state.language === "pt")
  const [runs, setRuns] = useState<FpsRun[]>([])
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)

  const load = useCallback(async (): Promise<void> => {
    setRuns(await invoke({ channel: "fps:runs" }))
  }, [])

  useEffect(() => {
    load().catch((error) => log.error("Failed to load the measurements:", error))
  }, [load])

  useEffect(() => {
    if (startedAt === null) return
    const timer = setInterval(() => setElapsed((Date.now() - startedAt) / 1000), 500)
    return () => clearInterval(timer)
  }, [startedAt])

  // Leaving the page ends the measurement: nothing would be left on screen to stop it.
  useEffect(() => () => void invoke({ channel: "fps:cancel" }), [])

  const measure = async (label: FpsRun["label"]): Promise<void> => {
    setElapsed(0)
    setStartedAt(Date.now())
    try {
      const result = await invoke({ channel: "fps:measure", payload: label })
      if (result.cancelled) return
      if (!result.success) {
        const none = result.error === "No game was found"
        toast.warning(
          none
            ? isPt
              ? "Nenhum jogo foi encontrado. Abra o jogo, aperte o botão e volte para ele em 10 segundos."
              : "No game was found. Open the game, press the button and go back to it within 10 seconds."
            : `${isPt ? "A medição falhou" : "The measurement failed"}: ${result.error}`,
          { autoClose: false },
        )
        return
      }
      const { game, average, low1 } = result.run as FpsRun
      toast.success(
        isPt
          ? `${game}: ${decimal(average, isPt)} FPS em média, ${decimal(low1, isPt)} no 1% mais lento.`
          : `${game}: ${decimal(average, isPt)} FPS on average, 1% low of ${decimal(low1, isPt)}.`,
        { autoClose: false },
      )
      await load()
    } catch (error: any) {
      log.error("Measurement failed:", error)
      toast.error(`${isPt ? "A medição falhou" : "The measurement failed"}: ${error.message}`)
    } finally {
      setStartedAt(null)
    }
  }

  const clear = async (game: string): Promise<void> => {
    await invoke({ channel: "fps:clear", payload: game })
    await load()
  }

  const measuring = startedAt !== null
  const waiting = elapsed < DELAY
  const left = Math.max(0, Math.ceil((waiting ? DELAY : DELAY + SECONDS) - elapsed))
  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 font-semibold text-agb-text">
        <Gauge className="w-5 h-5 text-agb-primary" />
        {isPt ? "Medidor de FPS: antes e depois" : "FPS meter: before and after"}
      </h2>
      <p className="mt-1 text-sm text-agb-text-secondary">
        {isPt
          ? "Descubra o que um ajuste faz no seu PC. Meça antes, aplique um ajuste por vez e meça de novo no mesmo trecho do jogo, 3 vezes de cada lado."
          : "Find out what a tweak does on your PC. Measure before, apply one tweak at a time and measure again in the same part of the game, 3 times on each side."}
      </p>
      {measuring ? (
        <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-agb-primary/40 bg-agb-primary/10 p-4">
          <p role="status" className="text-sm font-medium text-agb-text">
            {waiting
              ? isPt
                ? `Volte para o jogo. A medição começa em ${left} s.`
                : `Go back to the game. Measuring starts in ${left} s.`
              : isPt
                ? `Medindo. Continue jogando: faltam ${left} s.`
                : `Measuring. Keep playing: ${left} s left.`}
          </p>
          <Button variant="secondary" onClick={() => invoke({ channel: "fps:cancel" })}>
            {isPt ? "Cancelar" : "Cancel"}
          </Button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={() => measure("before")}>
            {isPt ? "Medir antes do ajuste" : "Measure before the tweak"}
          </Button>
          <Button variant="secondary" onClick={() => measure("after")}>
            {isPt ? "Medir depois do ajuste" : "Measure after the tweak"}
          </Button>
        </div>
      )}
      <p className="mt-3 text-xs text-agb-text-muted">
        {isPt
          ? "Usa o PresentMon, da Intel, que só escuta eventos do Windows e não entra no processo do jogo. Desligue o V-Sync e o limite de FPS durante o teste. Os resultados ficam só neste PC."
          : "Uses Intel's PresentMon, which only listens to Windows events and does not enter the game's process. Turn off V-Sync and frame limits during the test. Results stay on this PC."}
      </p>
      {runs.length > 0 && (
        <div className="mt-4 flex flex-col gap-3">
          {compareRuns(runs).map((comparison) => (
            <Result
              key={comparison.game}
              comparison={comparison}
              onClear={() => void clear(comparison.game)}
            />
          ))}
        </div>
      )}
    </Card>
  )
}

export default function Performance(): React.ReactElement {
  return (
    <RootDiv>
      <div className="flex flex-col gap-4 pb-12">
        <Checkup />
        <FpsMeter />
      </div>
    </RootDiv>
  )
}
