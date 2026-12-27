import Button from "@/components/ui/button"
import Toggle from "@/components/ui/Toggle"
import { useState, useEffect } from "react"
import { invoke } from "@/lib/electron"
import RootDiv from "@/components/rootdiv"
import {
  Icon,
  FileX,
  Gauge,
  Trash2,
  Download,
  Image,
  Bug,
  LoaderCircle,
  HardDrive,
  ExternalLink,
  Globe,
  Cpu,
} from "lucide-react"
import { broom } from "@lucide/lab"
import { toast } from "react-toastify"
import log from "electron-log/renderer"
import Card from "@/components/ui/Card"
import useLanguageStore from "@/store/languageStore"
import { formatBytes } from "@/lib/format"

const MEMORY = "ramstandby"

const cleanups = [
  { id: "temp", path: "%SystemRoot%\\Temp, %TEMP%", icon: <FileX className="w-5 h-5" /> },
  { id: "prefetch", path: "%SystemRoot%\\Prefetch", icon: <Gauge className="w-5 h-5" /> },
  { id: "recyclebin", icon: <Trash2 className="w-5 h-5" /> },
  {
    id: "windows-update",
    path: "%SystemRoot%\\SoftwareDistribution\\Download",
    icon: <Download className="w-5 h-5" />,
  },
  {
    id: "thumbnails",
    path: "%LocalAppData%\\Microsoft\\Windows\\Explorer",
    icon: <Image className="w-5 h-5" />,
  },
  {
    id: "errorreports",
    path: "CrashDumps, Windows Error Reporting, Minidump",
    icon: <Bug className="w-5 h-5" />,
  },
  {
    id: "shadercache",
    path: "DirectX, NVIDIA, AMD, Intel, Steam",
    icon: <Gauge className="w-5 h-5" />,
  },
  {
    id: "browsercache",
    path: "Chrome, Edge, Brave, Vivaldi, Opera, Firefox",
    icon: <Globe className="w-5 h-5" />,
  },
  { id: MEMORY, icon: <Cpu className="w-5 h-5" /> },
]

interface CleanupResult {
  success: boolean
  freed: number
  skipped: number
  error?: string
}

function Clean(): React.ReactElement {
  const { t, language, tCleanup } = useLanguageStore()
  const isPt = language === "pt"
  const [selected, setSelected] = useState<string[]>([])
  const [current, setCurrent] = useState<string | null>(null)
  const [lastClean, setLastClean] = useState(localStorage.getItem("last-clean") || "")
  const [isCleaning, setIsCleaning] = useState(false)
  const [results, setResults] = useState<Record<string, CleanupResult>>({})
  const [sizes, setSizes] = useState<Record<string, number>>({})
  const [loadingSizes, setLoadingSizes] = useState(true)
  const [storageSenseEnabled, setStorageSenseEnabled] = useState(false)
  const [loadingStorageSense, setLoadingStorageSense] = useState(true)

  const labelOf = (id: string): string => tCleanup(id, id, "").label

  const toggleStorageSense = async (enabled: boolean): Promise<void> => {
    setLoadingStorageSense(true)
    const result = await invoke({ channel: "storage-sense:set", payload: enabled }).finally(() =>
      setLoadingStorageSense(false),
    )
    if (result.success) {
      setStorageSenseEnabled(enabled)
      toast.success(t(enabled ? "storageSenseEnabledToast" : "storageSenseDisabledToast"))
    } else {
      toast.error(
        `${isPt ? "Falha ao alterar o Sensor de Armazenamento" : "Failed to change Storage Sense"}: ${result.error}`,
      )
    }
  }

  const toggleCleanup = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const fetchSizes = async (): Promise<void> => {
    await Promise.all(
      cleanups.map(async ({ id }) => {
        try {
          const size: number | null = await invoke({ channel: "cleanup:size", payload: id })
          if (size !== null) setSizes((prev) => ({ ...prev, [id]: size }))
        } catch (error) {
          log.error(`Failed to measure ${id}:`, error)
        }
      }),
    )
    setLoadingSizes(false)
  }

  useEffect(() => {
    void fetchSizes()
    invoke({ channel: "storage-sense:get" })
      .then(setStorageSenseEnabled)
      .catch((error) => log.error("Failed to read Storage Sense:", error))
      .finally(() => setLoadingStorageSense(false))
  }, [])

  const totalSize = Object.values(sizes).reduce((sum, size) => sum + size, 0)
  // Memory is not disk space: it is shown only in its own row.
  const freedOnDisk = (list: Record<string, CleanupResult>): number =>
    Object.entries(list).reduce((sum, [id, { freed }]) => (id === MEMORY ? sum : sum + freed), 0)
  const totalFreed = freedOnDisk(results)

  const runSelectedCleanups = async (): Promise<void> => {
    const ids = cleanups.map(({ id }) => id).filter((id) => selected.includes(id))
    if (ids.length === 0) return

    setIsCleaning(true)
    setResults({})
    const done: Record<string, CleanupResult> = {}
    const toastId = toast.loading(isPt ? "Iniciando limpeza..." : "Starting cleanup...")

    for (const [index, id] of ids.entries()) {
      setCurrent(id)
      toast.update(toastId, { render: `${labelOf(id)} (${index + 1}/${ids.length})...` })
      try {
        done[id] = await invoke({ channel: "cleanup:run", payload: id })
      } catch (error: any) {
        done[id] = { success: false, freed: 0, skipped: 0, error: error.message }
      }
      setResults({ ...done })
    }
    setCurrent(null)
    setIsCleaning(false)

    const failed = ids.filter((id) => !done[id].success)
    const skipped = ids.reduce((sum, id) => sum + done[id].skipped, 0)
    const freed = formatBytes(freedOnDisk(done))
    const parts = [isPt ? `${freed} liberados no disco.` : `${freed} freed on disk.`]
    if (done[MEMORY]?.success) {
      const memory = formatBytes(done[MEMORY].freed)
      parts.push(isPt ? `${memory} de memória liberados.` : `${memory} of memory freed.`)
    }
    if (skipped > 0) {
      parts.push(
        isPt
          ? `${skipped} arquivo(s) em uso foram mantidos.`
          : `${skipped} file(s) in use were kept.`,
      )
    }
    for (const id of failed) {
      log.error(`Cleanup ${id} failed:`, done[id].error)
      parts.push(
        `${isPt ? "Falhou" : "Failed"}: ${labelOf(id)}${done[id].error ? ` (${done[id].error})` : ""}.`,
      )
    }
    toast.update(toastId, {
      render: parts.join(" "),
      type: failed.length === ids.length ? "error" : failed.length > 0 ? "warning" : "success",
      isLoading: false,
      closeButton: true,
      autoClose: failed.length > 0 ? false : 6000,
    })

    if (failed.length < ids.length) {
      const now = new Date().toLocaleString()
      setLastClean(now)
      localStorage.setItem("last-clean", now)
    }
    void fetchSizes()
  }

  return (
    <RootDiv>
      <div className="flex flex-col gap-6 pb-12">
        <Card className="flex flex-col @2xl:flex-row items-start @2xl:items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-agb-primary/10 text-agb-primary shrink-0 shadow-xs">
              <Icon iconNode={broom} className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-agb-text">{t("systemCleanerTitle")}</h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-0.5 text-xs text-agb-text-secondary">
                <span>
                  {t("lastCleanedLabel")}{" "}
                  <strong className="text-agb-text font-medium">
                    {lastClean || t("notCleanedYet")}
                  </strong>
                </span>
                <span className="text-agb-border">•</span>
                <span>
                  {loadingSizes ? (
                    t("calculatingTotalSize")
                  ) : (
                    <>
                      {t("totalSizeLabel")}{" "}
                      <span className="font-semibold text-agb-primary">
                        {formatBytes(totalSize)}
                      </span>
                    </>
                  )}
                </span>
                {totalFreed > 0 && (
                  <>
                    <span className="text-agb-border">•</span>
                    <span className="text-emerald-400 font-semibold">
                      {t("totalFreedLabel")} {formatBytes(totalFreed)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end @2xl:self-auto shrink-0">
            {selected.length > 0 ? (
              <Button onClick={() => setSelected([])} variant="secondary" size="sm">
                {t("deselectAll")}
              </Button>
            ) : (
              <Button
                onClick={() => setSelected(cleanups.map((c) => c.id))}
                variant="secondary"
                size="sm"
              >
                {t("selectAll")}
              </Button>
            )}
            <Button
              onClick={runSelectedCleanups}
              disabled={isCleaning || selected.length === 0}
              size="md"
              variant="primary"
              className="min-w-44 flex items-center justify-center gap-2 font-semibold shadow-md shadow-agb-primary/20"
            >
              {isCleaning ? (
                <>
                  <LoaderCircle className="animate-spin w-4 h-4" />
                  <span>{t("cleaningProgress")}</span>
                </>
              ) : (
                <>
                  <Icon iconNode={broom} className="w-4 h-4" />
                  <span>{t("cleanSelected")}</span>
                </>
              )}
            </Button>
          </div>
        </Card>

        {/* Sensor de Armazenamento Automático do Windows 11 */}
        <Card className="flex flex-col @2xl:flex-row items-start @2xl:items-center justify-between gap-4 p-4.5">
          <div className="flex items-center gap-3.5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-agb-primary/10 text-agb-primary shrink-0">
              <HardDrive className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-sm font-semibold text-agb-text">{t("storageSenseTitle")}</h3>
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium border ${
                    storageSenseEnabled
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/20"
                      : "bg-agb-border/60 text-agb-text-secondary border-agb-border"
                  }`}
                >
                  {storageSenseEnabled ? t("enabled") : t("disabled")}
                </span>
              </div>
              <p className="text-xs text-agb-text-secondary mt-0.5">{t("storageSenseDesc")}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 self-end @2xl:self-auto @2xl:ml-auto shrink-0">
            <Button
              onClick={() => invoke({ channel: "storage-sense:open-settings" })}
              variant="secondary"
              size="sm"
              className="text-xs flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t("storageSenseOpenSettings")}</span>
            </Button>
            <Toggle
              label={t("storageSenseTitle")}
              checked={storageSenseEnabled}
              disabled={loadingStorageSense}
              onChange={toggleStorageSense}
            />
          </div>
        </Card>

        <div className="flex flex-col gap-3 pb-8">
          {cleanups.map(({ id, path, icon }) => {
            const isSelected = selected.includes(id)
            const currentSize = sizes[id]
            const result = results[id]
            const { label, description } = tCleanup(id, id, "")

            return (
              <Card
                key={id}
                onClick={() => !isCleaning && toggleCleanup(id)}
                // The switch inside is the control for the keyboard.
                role={undefined}
                tabIndex={undefined}
                className={`relative flex items-center justify-between p-4 rounded-xl cursor-pointer select-none transition-all duration-150 ${
                  isSelected
                    ? "border-agb-primary/60 bg-agb-card/90"
                    : "hover:border-agb-border-secondary"
                }`}
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <div
                    className={`flex items-center justify-center w-10 h-10 rounded-xl shrink-0 transition-colors ${
                      isSelected
                        ? "bg-agb-primary/20 text-agb-primary"
                        : "bg-agb-primary/10 text-agb-primary"
                    }`}
                  >
                    {icon}
                  </div>
                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-agb-text truncate">{label}</span>
                      {result && (
                        <span
                          className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                            result.success
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-red-500/15 text-red-400"
                          }`}
                        >
                          {result.success
                            ? `${formatBytes(result.freed)} ${t("freed")}`
                            : isPt
                              ? "Falhou"
                              : "Failed"}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-agb-text-secondary mt-0.5 leading-relaxed">
                      {description}
                    </span>
                    <div className="flex items-center gap-3 mt-2">
                      {id !== MEMORY && (
                        <span className="text-xs text-agb-text-muted flex items-center gap-1">
                          <span className="font-medium">{t("size")}:</span>
                          {currentSize !== undefined ? (
                            <span className="text-agb-primary font-medium">
                              {formatBytes(currentSize)}
                            </span>
                          ) : loadingSizes ? (
                            <span className="text-agb-text-secondary">{t("calculating")}</span>
                          ) : (
                            <span className="text-agb-text-secondary">{t("unknown")}</span>
                          )}
                        </span>
                      )}
                      {path && (
                        <span className="text-[11px] font-mono text-agb-text-muted/80 truncate max-w-sm bg-agb-accent/40 border border-agb-border/50 px-2 py-0.5 rounded">
                          {path}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div
                  className="ml-4 flex items-center shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Toggle
                    label={label}
                    checked={isSelected}
                    onChange={() => toggleCleanup(id)}
                    disabled={isCleaning}
                  />
                </div>
                {current === id && (
                  <div className="absolute inset-0 flex items-center justify-center z-10 rounded-xl bg-agb-card/80 backdrop-blur-xs">
                    <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-agb-card border border-agb-primary/40 shadow-lg">
                      <LoaderCircle className="animate-spin text-agb-primary" size={18} />
                      <span className="text-sm font-medium text-agb-text">{t("cleaning")}</span>
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      </div>
    </RootDiv>
  )
}

export default Clean
