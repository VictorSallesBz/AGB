import { useState } from "react"
import {
  BluetoothIcon,
  Download,
  ExternalLink,
  Gamepad2,
  GpuIcon,
  HardDrive,
  Monitor,
  NetworkIcon,
  RotateCw,
  SearchIcon,
  ShieldCheck,
  Star,
  Volume2Icon,
  WifiIcon,
  Wrench,
} from "lucide-react"
import { toast } from "react-toastify"
import log from "electron-log/renderer"
import RootDiv from "@/components/rootdiv"
import ConfirmModal from "@/components/ConfirmModal"
import Button from "@/components/ui/button"
import Card from "@/components/ui/Card"
import Modal from "@/components/ui/modal"
import { LargeInput } from "@/components/ui/input"
import { invoke } from "@/lib/electron"
import {
  antiCheatReport,
  gameReport,
  restoredGamesReport,
  timerReport,
  type Tone,
  type UtilityReport,
} from "@/lib/utilityReports"
import useLanguageStore from "@/store/languageStore"
import useRestartStore from "@/store/restartState"

interface Utility {
  /** Also the key of the translation and of the script in the main process. */
  name: string
  command?: string
  icon: React.ReactNode
  /** What will be interrupted. When present, the user confirms first. */
  confirm?: { pt: string; en: string }
  restart?: boolean
  report?: (facts: any, isPt: boolean) => UtilityReport
}

const utilities: Utility[] = [
  { name: "System Information", command: "msinfo32", icon: <Monitor /> },
  {
    name: "Graphics Driver",
    icon: <GpuIcon />,
    confirm: {
      pt: "A tela ficará preta por alguns segundos e jogos ou vídeos abertos podem fechar. Salve seu trabalho antes.",
      en: "The screen will go black for a few seconds, and open games or videos may close. Save your work first.",
    },
  },
  {
    name: "Restart Windows Explorer",
    icon: <Monitor />,
    confirm: {
      pt: "A barra de tarefas some por um instante e as pastas abertas serão fechadas. Cópias de arquivos em andamento serão interrompidas.",
      en: "The taskbar disappears for a moment and open folders will close. File copies in progress will stop.",
    },
  },
  { name: "Windows Search and UI", icon: <SearchIcon /> },
  {
    name: "Renew IP Connection",
    command: "ipconfig /renew",
    icon: <NetworkIcon />,
    confirm: {
      pt: "A internet cai por alguns segundos: partidas on-line, chamadas e downloads serão interrompidos.",
      en: "The internet drops for a few seconds: online matches, calls and downloads will be interrupted.",
    },
  },
  { name: "Fix Bluetooth", icon: <BluetoothIcon /> },
  { name: "System File Checker", command: "sfc /scannow", icon: <Wrench /> },
  { name: "DISM Health Restore", command: "dism /restorehealth", icon: <Star /> },
  { name: "Check Disk", command: "chkdsk /scan", icon: <HardDrive /> },
  { name: "Restart Audio Service", icon: <Volume2Icon /> },
  {
    name: "Network Reset",
    command: "netsh",
    icon: <WifiIcon />,
    restart: true,
    confirm: {
      pt: "As configurações de rede do Windows voltam ao padrão, inclusive IP fixo e componentes instalados por VPNs. É preciso reiniciar o computador, e não há como desfazer pelo AGB.",
      en: "Windows network settings go back to their defaults, including static IP addresses and components installed by VPNs. The computer must be restarted, and AGB cannot undo it.",
    },
  },
  { name: "DPC Latency & Driver Diagnostics", icon: <Wrench />, report: timerReport },
  { name: "Windows Update", icon: <Download /> },
  { name: "Anti-Cheat Readiness Checker", icon: <ShieldCheck />, report: antiCheatReport },
  { name: "Per-Game Exe Optimizer", icon: <Gamepad2 />, report: gameReport },
  {
    name: "Restore Per-Game Exe Optimizations",
    icon: <RotateCw />,
    report: restoredGamesReport,
    confirm: {
      pt: "Todos os jogos otimizados individualmente pelo AGB voltam às configurações que tinham antes.",
      en: "Every game optimized individually by AGB goes back to the settings it had before.",
    },
  },
]

const toneClass: Record<Tone, string> = {
  good: "text-emerald-400",
  warning: "text-amber-400",
  neutral: "text-agb-text-secondary",
}

function Utilities(): React.ReactElement {
  const { t, language, tUtility } = useLanguageStore()
  const setNeedsRestart = useRestartStore((state) => state.setNeedsRestart)
  const [search, setSearch] = useState("")
  const [running, setRunning] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<Utility | null>(null)
  const [result, setResult] = useState<{ title: string; report: UtilityReport } | null>(null)
  const isPt = language === "pt"

  const textOf = (name: string): ReturnType<typeof tUtility> =>
    tUtility(name, name, "", t("runNow"))

  const query = search.toLowerCase().trim()
  const visible = utilities.filter(({ name, command = "" }) => {
    const text = textOf(name)
    return [text.name, text.description, name, command].some((s) => s.toLowerCase().includes(query))
  })

  const run = async (utility: Utility): Promise<void> => {
    const { name } = textOf(utility.name)
    setRunning(utility.name)
    const toastId = toast.loading(`${isPt ? "Executando" : "Running"} ${name}...`)
    try {
      const outcome = await invoke({ channel: "utility:run", payload: utility.name })
      if (outcome.cancelled) {
        toast.dismiss(toastId)
        return
      }
      if (!outcome.success) throw new Error(outcome.error)
      if (utility.restart) setNeedsRestart(true)
      if (utility.report) {
        toast.dismiss(toastId)
        setResult({ title: name, report: utility.report(outcome.report, isPt) })
        return
      }
      toast.update(toastId, {
        render: utility.restart
          ? `${name}: ${isPt ? "concluído. Reinicie o computador." : "done. Restart the computer."}`
          : `${name}: ${isPt ? "concluído." : "done."}`,
        type: "success",
        isLoading: false,
        autoClose: 3000,
      })
    } catch (error: any) {
      log.error(`Error running ${utility.name}:`, error)
      toast.update(toastId, {
        render: `${isPt ? "Falha ao executar" : "Failed to run"} ${name}: ${error.message}`,
        type: "error",
        isLoading: false,
        closeButton: true,
        autoClose: false,
      })
    } finally {
      setRunning(null)
    }
  }

  const open = async (link: string): Promise<void> => {
    const outcome = await invoke({ channel: "utility:open", payload: link })
    if (!outcome.success) toast.error(isPt ? "Não foi possível abrir." : "Could not open it.")
  }

  const vendor = result?.report.driverVendor
  return (
    <>
      <RootDiv>
        <div className="flex gap-3 flex-col pb-12">
          <LargeInput
            placeholder={t("searchUtilitiesPlaceholder")}
            className="w-full mb-1"
            icon={SearchIcon}
            onChange={(e) => setSearch(e.target.value)}
            value={search}
          />
          {visible.length === 0 && (
            <p className="text-agb-text-secondary text-center">
              {isPt ? "Nenhum utilitário encontrado." : "No utilities match your search."}
            </p>
          )}
          {visible.map((utility) => {
            const text = textOf(utility.name)
            return (
              <Card
                className="p-4 @lg:p-5 flex items-center justify-between gap-4 hover:border-agb-primary/50"
                key={utility.name}
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-agb-primary/10 text-agb-primary flex items-center justify-center shrink-0 [&>svg]:w-5 [&>svg]:h-5">
                    {utility.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap gap-x-2 gap-y-1 items-center">
                      <h3 className="text-sm font-semibold text-agb-text">{text.name}</h3>
                      {utility.command && (
                        <span className="text-[11px] font-mono text-agb-text-muted bg-agb-accent/40 border border-agb-border/60 px-2 py-0.5 rounded-md">
                          {utility.command}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-agb-text-secondary mt-0.5 leading-relaxed">
                      {text.description}
                    </p>
                  </div>
                </div>
                <Button
                  onClick={() => (utility.confirm ? setConfirming(utility) : run(utility))}
                  disabled={running !== null}
                  variant="secondary"
                  className="min-w-24 justify-center shrink-0"
                  aria-label={`${text.buttonText}: ${text.name}`}
                >
                  {text.buttonText}
                </Button>
              </Card>
            )
          })}
        </div>
      </RootDiv>

      <ConfirmModal
        open={confirming !== null}
        title={confirming ? textOf(confirming.name).name : ""}
        confirmLabel={isPt ? "Continuar" : "Continue"}
        danger
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          if (confirming) void run(confirming)
          setConfirming(null)
        }}
      >
        {confirming?.confirm?.[language]}
      </ConfirmModal>

      <Modal open={result !== null} onClose={() => setResult(null)} label={result?.title}>
        {result && (
          <div className="p-6 bg-agb-card border border-agb-border rounded-2xl max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl">
            <h2 className="text-lg font-bold text-agb-text mb-4">{result.title}</h2>
            <div className="overflow-y-auto min-h-0">
              {result.report.lines.length > 0 && (
                <dl className="mb-4 divide-y divide-agb-border rounded-xl border border-agb-border bg-agb-bg px-4 text-sm">
                  {result.report.lines.map((line, index) => (
                    <div key={index} className="flex flex-wrap justify-between gap-x-4 py-2">
                      <dt className="text-agb-text-secondary">{line.label}</dt>
                      <dd
                        className={`font-medium break-all ${line.tone ? toneClass[line.tone] : "text-agb-text"}`}
                      >
                        {line.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              <ul className="mb-5 list-disc space-y-1.5 pl-5 text-sm text-agb-text-secondary">
                {result.report.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {vendor && (
                <>
                  <Button variant="secondary" onClick={() => open("device-manager")}>
                    {isPt ? "Gerenciador de Dispositivos" : "Device Manager"}
                  </Button>
                  <Button variant="secondary" onClick={() => open("optional-updates")}>
                    Windows Update
                  </Button>
                  {vendor !== "other" && (
                    <Button
                      variant="secondary"
                      className="gap-1.5"
                      onClick={() => open(`${vendor}-drivers`)}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {isPt ? "Drivers no site da" : "Drivers from"}{" "}
                      {vendor === "intel" ? "Intel" : "AMD"}
                    </Button>
                  )}
                </>
              )}
              <Button onClick={() => setResult(null)}>{isPt ? "Fechar" : "Close"}</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

export default Utilities
