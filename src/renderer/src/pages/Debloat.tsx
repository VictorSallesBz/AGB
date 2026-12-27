import { useState, useEffect, useCallback, useMemo } from "react"
import RootDiv from "@/components/rootdiv"
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table"
import Checkbox from "@/components/ui/Checkbox"
import Button from "@/components/ui/button"
import ConfirmModal from "@/components/ConfirmModal"
import Toggle from "@/components/ui/Toggle"
import { invoke, listen } from "@/lib/electron"
import {
  AppWindow,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  RotateCw,
  Search,
  Trash2,
  Package,
  Rocket,
  Cog,
} from "lucide-react"
import { toast } from "react-toastify"
import { LargeInput } from "@/components/ui/input"
import useLanguageStore from "@/store/languageStore"
import useRestartStore from "@/store/restartState"

interface InstalledApp {
  id: string
  name: string
  publisher: string
  version: string
  installDate: string
  icon?: string
  isStoreApp: boolean
  size?: number
}

interface UninstallResult {
  id: string
  name: string
  success: boolean
  needsRestart?: boolean
  /** The uninstaller ended and the app is still there, usually because its window was closed. */
  unfinished?: boolean
  error?: string
}

const LOCATION_LABELS = {
  HKCU: { pt: "Registro (usuário)", en: "Registry (user)" },
  HKLM: { pt: "Registro (sistema)", en: "Registry (system)" },
  HKLM32: { pt: "Registro (sistema, 32 bits)", en: "Registry (system, 32-bit)" },
  FolderUser: { pt: "Pasta Inicializar (usuário)", en: "Startup folder (user)" },
  FolderCommon: { pt: "Pasta Inicializar (todos)", en: "Startup folder (all users)" },
  Service: { pt: "Serviço", en: "Service" },
  Task: { pt: "Tarefa agendada", en: "Scheduled task" },
}

interface StartupApp {
  id: string
  name: string
  command: string
  location: keyof typeof LOCATION_LABELS
  enabled: boolean
  sourceType: "registry" | "folder" | "service" | "task"
  protectedReason?: string
  icon?: string
}

type SubTab = "installed" | "startup" | "services"
type SortField = "name" | "publisher" | "version" | "installDate" | "size"
type StartupSortField = "name" | "location" | "command" | "status"
type SortOrder = "asc" | "desc"

const sortState = (active: boolean, order: SortOrder): "ascending" | "descending" | undefined =>
  active ? (order === "asc" ? "ascending" : "descending") : undefined

function formatSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return "-"
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`
  }
  return `${bytes} B`
}

function formatInstallDate(rawDate?: string): string {
  if (!rawDate || rawDate.toLowerCase() === "unknown") return "-"
  const match = rawDate.match(/^(\d{4})(\d{2})(\d{2})$/)
  if (match) {
    const [, y, m, d] = match
    return `${d}/${m}/${y}`
  }
  return rawDate
}

function AppIcon({
  icon,
  name,
  fallbackIcon,
}: {
  icon?: string
  name: string
  fallbackIcon?: React.ReactNode
}) {
  const [failed, setFailed] = useState(false)

  if (!icon || failed) {
    return (
      <div
        className="w-5 h-5 rounded-md bg-agb-accent/40 border border-agb-border flex items-center justify-center shrink-0 shadow-sm"
        title={name}
      >
        {fallbackIcon || <AppWindow className="w-3 h-3 text-agb-text-secondary/75" />}
      </div>
    )
  }

  return (
    <img
      src={icon}
      alt={name}
      className="w-5 h-5 object-contain rounded shrink-0"
      onError={() => setFailed(true)}
    />
  )
}

function Debloat() {
  const { t, language } = useLanguageStore()
  const [activeTab, setActiveTab] = useState<SubTab>("installed")

  // Installed Apps state
  const [apps, setApps] = useState<InstalledApp[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [uninstalling, setUninstalling] = useState(false)
  const [currentApp, setCurrentApp] = useState("")
  const setNeedsRestart = useRestartStore((state) => state.setNeedsRestart)
  const locationLabel = useCallback(
    (item: StartupApp): string => LOCATION_LABELS[item.location][language],
    [language],
  )
  const [showConfirm, setShowConfirm] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [sortField, setSortField] = useState<SortField>("name")
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc")

  // Startup Apps state
  const [startupApps, setStartupApps] = useState<StartupApp[]>([])
  const [startupLoading, setStartupLoading] = useState(false)
  const [startupSearchTerm, setStartupSearchTerm] = useState("")
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [startupSortField, setStartupSortField] = useState<StartupSortField>("name")
  const [startupSortOrder, setStartupSortOrder] = useState<SortOrder>("asc")

  const loadApps = useCallback(async function () {
    setLoading(true)
    try {
      const result = await invoke({ channel: "get-installed-apps" })
      setApps(result || [])
    } catch (err) {
      console.error("Failed to load installed apps:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadStartupApps = useCallback(async function () {
    setStartupLoading(true)
    try {
      const result = await invoke({ channel: "get-startup-apps" })
      setStartupApps(result || [])
    } catch (err) {
      console.error("Failed to load startup apps:", err)
    } finally {
      setStartupLoading(false)
    }
  }, [])

  useEffect(() => {
    loadApps()
    loadStartupApps()
  }, [loadApps, loadStartupApps])

  // Name of the app being removed right now; the uninstallers run one after the other.
  useEffect(() => listen("uninstall-progress", (name) => setCurrentApp(String(name ?? ""))), [])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
  }

  const filteredAndSortedApps = useMemo(() => {
    const term = searchTerm.toLowerCase().trim()
    const filtered = apps.filter((app) => {
      if (!term) return true
      return (
        app.name.toLowerCase().includes(term) ||
        (app.publisher && app.publisher.toLowerCase().includes(term)) ||
        (app.version && app.version.toLowerCase().includes(term))
      )
    })

    return filtered.sort((a, b) => {
      let result = 0
      if (sortField === "size") {
        const sizeA = a.size || 0
        const sizeB = b.size || 0
        result = sizeA - sizeB
      } else if (sortField === "installDate") {
        const dateA = a.installDate || ""
        const dateB = b.installDate || ""
        result = dateA.localeCompare(dateB)
      } else if (sortField === "version") {
        const verA = a.version || ""
        const verB = b.version || ""
        result = verA.localeCompare(verB)
      } else if (sortField === "publisher") {
        const pubA = a.publisher || ""
        const pubB = b.publisher || ""
        result = pubA.localeCompare(pubB)
      } else {
        result = a.name.localeCompare(b.name)
      }
      return sortOrder === "asc" ? result : -result
    })
  }, [apps, searchTerm, sortField, sortOrder])

  const handleStartupSort = (field: StartupSortField) => {
    if (startupSortField === field) {
      setStartupSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
    } else {
      setStartupSortField(field)
      setStartupSortOrder("asc")
    }
  }

  const startupOnlyApps = useMemo(
    () => startupApps.filter((a) => a.sourceType !== "service"),
    [startupApps],
  )

  const serviceOnlyApps = useMemo(
    () => startupApps.filter((a) => a.sourceType === "service"),
    [startupApps],
  )

  const filteredStartupApps = useMemo(() => {
    const sourceList = activeTab === "services" ? serviceOnlyApps : startupOnlyApps
    const term = startupSearchTerm.toLowerCase().trim()
    const filtered = sourceList.filter((app) => {
      if (!term) return true
      return (
        app.name.toLowerCase().includes(term) ||
        app.command.toLowerCase().includes(term) ||
        locationLabel(app).toLowerCase().includes(term)
      )
    })

    return filtered.sort((a, b) => {
      let result = 0
      if (startupSortField === "status") {
        const statusA = a.enabled ? 1 : 0
        const statusB = b.enabled ? 1 : 0
        result = statusA - statusB
      } else if (startupSortField === "location") {
        result = locationLabel(a).localeCompare(locationLabel(b))
      } else if (startupSortField === "command") {
        result = a.command.localeCompare(b.command)
      } else {
        result = a.name.localeCompare(b.name)
      }
      return startupSortOrder === "asc" ? result : -result
    })
  }, [
    activeTab,
    startupOnlyApps,
    serviceOnlyApps,
    startupSearchTerm,
    startupSortField,
    startupSortOrder,
    locationLabel,
  ])

  const handleToggleStartup = async (appItem: StartupApp) => {
    if (appItem.protectedReason) {
      toast.info(
        language === "pt"
          ? `${appItem.name} é protegido (${appItem.protectedReason}) e não pode ser alterado por aqui.`
          : `${appItem.name} is protected (${appItem.protectedReason}) and cannot be changed here.`,
      )
      return
    }
    setTogglingId(appItem.id)
    const nextEnabled = !appItem.enabled
    try {
      const result = await invoke({
        channel: "toggle-startup-app",
        payload: { id: appItem.id, enabled: nextEnabled },
      })
      if (!result.success) throw new Error(result.error)
      setStartupApps((prev) =>
        prev.map((item) => (item.id === appItem.id ? { ...item, enabled: nextEnabled } : item)),
      )
      toast.success(t("startupToggleSuccess"))
    } catch (err: any) {
      console.error("Failed to toggle startup app:", err)
      toast.error(`${t("startupToggleError")} ${err.message}`)
    } finally {
      setTogglingId(null)
    }
  }

  const selectedNames = useMemo(() => {
    return apps.filter((a) => selected.has(a.id)).map((a) => a.name)
  }, [apps, selected])

  async function handleUninstall(): Promise<void> {
    setShowConfirm(false)
    setUninstalling(true)
    const isPt = language === "pt"
    try {
      const { results }: { results: UninstallResult[] } = await invoke({
        channel: "uninstall-apps",
        payload: [...selected],
      })
      const removed = results.filter((r) => r.success)
      const names = (list: UninstallResult[]): string => list.map((r) => r.name).join(", ")
      if (removed.length > 0) {
        toast.success(`${isPt ? "Desinstalado(s)" : "Uninstalled"}: ${names(removed)}`)
      }
      const restart = results.filter((r) => r.needsRestart)
      if (restart.length > 0) {
        setNeedsRestart(true)
        toast.info(
          `${isPt ? "Reinicie o computador para concluir" : "Restart the computer to finish"}: ${names(restart)}`,
        )
      }
      const unfinished = results.filter((r) => !r.success && r.unfinished)
      if (unfinished.length > 0) {
        toast.warning(
          `${isPt ? "O desinstalador foi fechado, mas o aplicativo continua instalado" : "The uninstaller was closed, but the app is still installed"}: ${names(unfinished)}`,
          { autoClose: false },
        )
      }
      for (const failure of results.filter((r) => !r.success && !r.unfinished && !r.needsRestart)) {
        toast.error(
          `${isPt ? "Falha ao desinstalar" : "Failed to uninstall"} ${failure.name}: ${failure.error ?? ""}`,
          { autoClose: false },
        )
      }
    } catch (err: any) {
      console.error("Uninstall failed:", err)
      toast.error(
        `${isPt ? "Falha ao desinstalar aplicativos" : "Failed to uninstall apps"}: ${err.message}`,
      )
    } finally {
      setUninstalling(false)
      setCurrentApp("")
      setSelected(new Set())
      await refreshApps()
    }
  }

  // "All" refers to the rows on screen; apps selected before a search stay selected.
  const allSelected =
    filteredAndSortedApps.length > 0 && filteredAndSortedApps.every((a) => selected.has(a.id))

  function toggleAll(): void {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const { id } of filteredAndSortedApps) {
        if (allSelected) next.delete(id)
        else next.add(id)
      }
      return next
    })
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  async function refreshApps(): Promise<void> {
    setLoading(true)
    await invoke({ channel: "reload-installed-apps" }).catch((err) =>
      console.error("Failed to reload installed apps:", err),
    )
    await loadApps()
  }

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return (
        <ArrowUpDown className="w-3.5 h-3.5 opacity-30 group-hover:opacity-75 transition-opacity shrink-0" />
      )
    }
    return sortOrder === "asc" ? (
      <ArrowUp className="w-3.5 h-3.5 text-agb-primary shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-agb-primary shrink-0" />
    )
  }

  const renderStartupSortIndicator = (field: StartupSortField) => {
    if (startupSortField !== field) {
      return (
        <ArrowUpDown className="w-3.5 h-3.5 opacity-30 group-hover:opacity-75 transition-opacity shrink-0" />
      )
    }
    return startupSortOrder === "asc" ? (
      <ArrowUp className="w-3.5 h-3.5 text-agb-primary shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-agb-primary shrink-0" />
    )
  }

  return (
    <RootDiv>
      {/* Sub-tabs Switcher */}
      <div className="flex items-center gap-1.5 bg-agb-card border border-agb-border rounded-xl p-1.5 w-fit max-w-full overflow-x-auto no-scrollbar mb-6">
        <button
          onClick={() => setActiveTab("installed")}
          className={`flex items-center gap-2 px-3 @2xl:px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all cursor-pointer active:scale-95 ${
            activeTab === "installed"
              ? "bg-agb-primary text-white shadow-md shadow-agb-primary/20"
              : "text-agb-text-secondary hover:text-agb-text hover:bg-agb-accent/30"
          }`}
        >
          <Package className="w-4 h-4" />
          <span>{t("subTabInstalledApps")}</span>
          {!loading && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-black/20 font-mono">
              {apps.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("startup")}
          className={`flex items-center gap-2 px-3 @2xl:px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all cursor-pointer active:scale-95 ${
            activeTab === "startup"
              ? "bg-agb-primary text-white shadow-md shadow-agb-primary/20"
              : "text-agb-text-secondary hover:text-agb-text hover:bg-agb-accent/30"
          }`}
        >
          <Rocket className="w-4 h-4" />
          <span>{t("subTabStartupApps")}</span>
          {startupLoading && startupApps.length === 0 ? (
            <span className="text-xs px-2 py-0.5 rounded-full bg-black/20 font-mono animate-pulse">
              ...
            </span>
          ) : (
            <span className="text-xs px-2 py-0.5 rounded-full bg-black/20 font-mono">
              {startupOnlyApps.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("services")}
          className={`flex items-center gap-2 px-3 @2xl:px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all cursor-pointer active:scale-95 ${
            activeTab === "services"
              ? "bg-agb-primary text-white shadow-md shadow-agb-primary/20"
              : "text-agb-text-secondary hover:text-agb-text hover:bg-agb-accent/30"
          }`}
        >
          <Cog className="w-4 h-4" />
          <span>{language === "pt" ? "Serviços" : "Services"}</span>
          {startupLoading && startupApps.length === 0 ? (
            <span className="text-xs px-2 py-0.5 rounded-full bg-black/20 font-mono animate-pulse">
              ...
            </span>
          ) : (
            <span className="text-xs px-2 py-0.5 rounded-full bg-black/20 font-mono">
              {serviceOnlyApps.length}
            </span>
          )}
        </button>
      </div>

      {activeTab === "installed" && (
        <>
          <ConfirmModal
            open={showConfirm}
            title={t("confirmUninstall")}
            confirmLabel={t("uninstall")}
            danger
            onConfirm={handleUninstall}
            onClose={() => setShowConfirm(false)}
          >
            <p className="mb-3">
              {language === "pt"
                ? "Estes aplicativos serão desinstalados. Alguns abrem a própria janela de desinstalação e esperam sua resposta."
                : "These apps will be uninstalled. Some open their own uninstall window and wait for your answer."}
            </p>
            <ul className="max-h-48 overflow-y-auto space-y-1">
              {selectedNames.map((name) => (
                <li key={name} className="text-agb-text bg-agb-accent/50 rounded px-3 py-1">
                  {name}
                </li>
              ))}
            </ul>
          </ConfirmModal>

          <div className="flex flex-col @2xl:flex-row items-start @2xl:items-center justify-between gap-4 mb-4">
            <div className="relative w-full @2xl:w-96">
              <LargeInput
                placeholder={t("searchAppsPlaceholder")}
                className="w-full"
                icon={Search}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 self-end @2xl:self-auto">
              <Button
                variant="secondary"
                size="sm"
                onClick={refreshApps}
                disabled={loading || uninstalling}
                className="flex items-center gap-1.5"
              >
                <RotateCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                {t("refresh")}
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={selected.size === 0 || uninstalling}
                onClick={() => setShowConfirm(true)}
                className="flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {uninstalling ? `${t("uninstalling")} ${currentApp}` : t("uninstallSelected")}
                {selected.size > 0 && ` (${selected.size})`}
              </Button>
            </div>
          </div>
          <Table className="mb-4">
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    ariaLabel={t("selectAll")}
                    checked={allSelected}
                    indeterminate={
                      !allSelected && filteredAndSortedApps.some((a) => selected.has(a.id))
                    }
                    onChange={toggleAll}
                  />
                </TableHead>
                <TableHead
                  onClick={() => handleSort("name")}
                  sort={sortState(sortField === "name", sortOrder)}
                  className="cursor-pointer select-none group"
                >
                  <div className="flex items-center gap-1.5">
                    <span>{t("colAppName")}</span>
                    {renderSortIndicator("name")}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => handleSort("publisher")}
                  sort={sortState(sortField === "publisher", sortOrder)}
                  className="cursor-pointer select-none group"
                >
                  <div className="flex items-center gap-1.5">
                    <span>{t("colAppPublisher")}</span>
                    {renderSortIndicator("publisher")}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => handleSort("version")}
                  sort={sortState(sortField === "version", sortOrder)}
                  className="cursor-pointer select-none group"
                >
                  <div className="flex items-center gap-1.5">
                    <span>{t("colAppVersion")}</span>
                    {renderSortIndicator("version")}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => handleSort("installDate")}
                  sort={sortState(sortField === "installDate", sortOrder)}
                  className="cursor-pointer select-none group"
                >
                  <div className="flex items-center gap-1.5">
                    <span>{t("colAppDate")}</span>
                    {renderSortIndicator("installDate")}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => handleSort("size")}
                  sort={sortState(sortField === "size", sortOrder)}
                  className="cursor-pointer select-none group"
                >
                  <div className="flex items-center gap-1.5">
                    <span>{t("colAppSize")}</span>
                    {renderSortIndicator("size")}
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <tr className="border-b border-agb-border">
                  <td colSpan={6} className="p-4 text-center text-agb-text-secondary">
                    {t("loadingInstalledApps")}
                  </td>
                </tr>
              ) : filteredAndSortedApps.length === 0 ? (
                <tr className="border-b border-agb-border">
                  <td colSpan={6} className="p-4 text-center text-agb-text-secondary">
                    {t("noInstalledAppsFound")}
                  </td>
                </tr>
              ) : (
                filteredAndSortedApps.map((app) => (
                  <tr
                    key={app.id}
                    className={`border-b border-agb-border transition-colors hover:bg-agb-accent/50 cursor-pointer ${selected.has(app.id) ? "bg-agb-accent/30" : ""}`}
                    onClick={() => !uninstalling && toggleOne(app.id)}
                  >
                    <td className="p-4 align-middle text-agb-text w-10">
                      <div onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          ariaLabel={app.name}
                          checked={selected.has(app.id)}
                          onChange={() => toggleOne(app.id)}
                        />
                      </div>
                    </td>
                    <td className="align-middle text-agb-text">
                      <div className="flex items-center gap-2">
                        <AppIcon icon={app.icon} name={app.name} />
                        <span>{app.name}</span>
                      </div>
                    </td>
                    <td className="p-4 align-middle text-agb-text">{app.publisher || "-"}</td>
                    <td className="p-4 align-middle text-agb-text">{app.version || "-"}</td>
                    <td className="p-4 align-middle text-agb-text">
                      {formatInstallDate(app.installDate)}
                    </td>
                    <td className="p-4 align-middle text-agb-text font-medium whitespace-nowrap">
                      {formatSize(app.size)}
                    </td>
                  </tr>
                ))
              )}
            </TableBody>
          </Table>
          <p className="text-sm text-agb-text-secondary mt-2">
            {language === "pt"
              ? "Os aplicativos são salvos em cache para melhor desempenho. Você pode atualizar a lista a qualquer momento."
              : "Apps are cached locally for performance. You can refresh the list at any time."}
          </p>
        </>
      )}

      {(activeTab === "startup" || activeTab === "services") && (
        <>
          <div className="flex flex-col @2xl:flex-row items-start @2xl:items-center justify-between gap-4 mb-4">
            <div className="relative w-full @2xl:w-96">
              <LargeInput
                placeholder={
                  activeTab === "services"
                    ? language === "pt"
                      ? "Pesquisar serviços de terceiros..."
                      : "Search third-party services..."
                    : t("searchStartupPlaceholder")
                }
                className="w-full"
                icon={Search}
                value={startupSearchTerm}
                onChange={(e) => setStartupSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 self-end @2xl:self-auto">
              <Button
                variant="secondary"
                size="sm"
                onClick={loadStartupApps}
                disabled={startupLoading}
                className="flex items-center gap-1.5"
              >
                <RotateCw className={`w-3.5 h-3.5 ${startupLoading ? "animate-spin" : ""}`} />
                {t("refresh")}
              </Button>
            </div>
          </div>

          <Table className="mb-4">
            <TableHeader>
              <TableRow>
                <TableHead
                  onClick={() => handleStartupSort("name")}
                  sort={sortState(startupSortField === "name", startupSortOrder)}
                  className="w-64 cursor-pointer select-none group"
                >
                  <div className="flex items-center gap-1.5">
                    <span>
                      {activeTab === "services"
                        ? language === "pt"
                          ? "Serviço"
                          : "Service"
                        : t("colStartupName")}
                    </span>
                    {renderStartupSortIndicator("name")}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => handleStartupSort("location")}
                  sort={sortState(startupSortField === "location", startupSortOrder)}
                  className="w-44 cursor-pointer select-none group"
                >
                  <div className="flex items-center gap-1.5">
                    <span>{t("colStartupLocation")}</span>
                    {renderStartupSortIndicator("location")}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => handleStartupSort("command")}
                  sort={sortState(startupSortField === "command", startupSortOrder)}
                  className="cursor-pointer select-none group"
                >
                  <div className="flex items-center gap-1.5">
                    <span>{t("colStartupCommand")}</span>
                    {renderStartupSortIndicator("command")}
                  </div>
                </TableHead>
                <TableHead
                  onClick={() => handleStartupSort("status")}
                  sort={sortState(startupSortField === "status", startupSortOrder)}
                  className="w-36 text-right cursor-pointer select-none group"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span>{t("colStartupStatus")}</span>
                    {renderStartupSortIndicator("status")}
                  </div>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {startupLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-16 text-agb-text-secondary">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <RotateCw className="w-6 h-6 animate-spin text-agb-primary" />
                      <span>{t("loadingStartupApps")}</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredStartupApps.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-16 text-agb-text-secondary">
                    {t("noStartupAppsFound")}
                  </TableCell>
                </TableRow>
              ) : (
                filteredStartupApps.map((item) => (
                  <TableRow key={item.id} className="hover:bg-agb-accent/30 transition-colors">
                    <TableCell className="font-semibold text-agb-text">
                      <div className="flex items-center gap-2.5">
                        <AppIcon
                          icon={item.icon}
                          name={item.name}
                          fallbackIcon={
                            <Rocket className="w-3.5 h-3.5 text-agb-primary shrink-0" />
                          }
                        />
                        <span className="truncate max-w-[240px]" title={item.name}>
                          {item.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs px-2.5 py-1 rounded-md bg-agb-accent text-agb-text-secondary font-mono whitespace-nowrap">
                        {locationLabel(item)}
                      </span>
                    </TableCell>
                    <TableCell
                      className="text-xs text-agb-text-secondary font-mono max-w-xs @2xl:max-w-md truncate"
                      title={item.command}
                    >
                      {item.command}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-3">
                        {item.protectedReason ? (
                          <span
                            className="text-xs px-2 py-0.5 rounded whitespace-nowrap bg-amber-500/15 text-amber-400 border border-amber-500/30 font-medium"
                            title={
                              language === "pt"
                                ? `Protegido (${item.protectedReason})`
                                : `Protected (${item.protectedReason})`
                            }
                          >
                            {item.protectedReason}
                          </span>
                        ) : (
                          <span
                            className={`text-xs font-semibold ${item.enabled ? "text-emerald-400" : "text-agb-text-secondary"}`}
                          >
                            {item.sourceType === "service"
                              ? item.enabled
                                ? language === "pt"
                                  ? "Automático"
                                  : "Automatic"
                                : "Manual"
                              : item.enabled
                                ? t("enabled")
                                : t("disabled")}
                          </span>
                        )}
                        <Toggle
                          label={item.name}
                          checked={item.enabled}
                          onChange={() => handleToggleStartup(item)}
                          disabled={togglingId === item.id || !!item.protectedReason}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <p className="text-sm text-agb-text-secondary mt-2 pb-8">
            {activeTab === "services"
              ? language === "pt"
                ? "Gerencie serviços de terceiros (services.msc) alternando entre inicialização Automática e Manual."
                : "Manage third-party Windows services by toggling between Automatic and Manual startup."
              : language === "pt"
                ? "Gerencie os aplicativos e tarefas agendadas que iniciam junto com o Windows."
                : "Manage apps and scheduled tasks that start automatically with Windows."}
          </p>
        </>
      )}
    </RootDiv>
  )
}

export default Debloat
