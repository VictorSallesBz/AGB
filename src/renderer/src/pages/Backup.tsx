import { useEffect, useEffectEvent, useState } from "react"
import {
  RotateCw,
  PlusCircle,
  Shield,
  RotateCcw,
  Loader2,
  Search,
  Wrench,
  Undo2,
  HelpCircle,
  AlertCircle,
} from "lucide-react"
import RootDiv from "@/components/rootdiv"
import { invoke } from "@/lib/electron"
import Button from "@/components/ui/button"
import Modal from "@/components/ui/modal"
import { toast } from "react-toastify"
import { Trash } from "lucide-react"
import log from "electron-log/renderer"
import { Input, LargeInput } from "@/components/ui/input"
import useLanguageStore, { translateTweakTitle, translateTweakDesc } from "@/store/languageStore"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
import type { Tweak } from "@/types/index"
import { translateTweakMessage } from "@/lib/tweakMessages"
import { needsRestart, type TweakOutcome } from "@/lib/tweakPlan"
import useRestartStore from "@/store/restartState"

type RestorePoint = {
  SequenceNumber: number
  Description: string
  CreationTime: string
  EventType: number
  RestorePointType: number
}

type RestorePointList = RestorePoint[]

/** WMI date, in UTC: "20260131154500.000000-000". */
function formatCreation(value: string): string {
  const [, y, mo, d, h, mi, s] = value.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/) ?? []
  if (!y) return value
  return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s)).toLocaleString()
}

function RestorePointsTab() {
  const { t, language } = useLanguageStore()
  const [restorePoints, setRestorePoints] = useState<RestorePointList>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [modalState, setModalState] = useState<{
    isOpen: boolean
    type: string | null
    restorePoint: any | null
  }>({
    isOpen: false,
    type: null,
    restorePoint: null,
  })

  const [customModalOpen, setCustomModalOpen] = useState(false)
  const [customName, setCustomName] = useState("")
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false)
  const [isNotAdmin, setIsNotAdmin] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const isPt = language === "pt"

  const fetchRestorePoints = async () => {
    setLoading(true)
    try {
      const response = await invoke({ channel: "get-restore-points" })
      setRestorePoints(
        [...(response.points ?? [])].sort((a, b) => b.CreationTime.localeCompare(a.CreationTime)),
      )
      setIsNotAdmin(!response.isAdmin)
      setLoadError(response.success || !response.isAdmin ? null : response.error || "")
    } catch (error: any) {
      setLoadError(error.message)
      log.error("Failed to load restore points:", error)
      setRestorePoints([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRestorePoints()
  }, [])

  const handleCreateRestorePoint = async () => {
    toast.dismiss()
    setProcessing(true)
    try {
      const res = await invoke({ channel: "create-agb-restore-point" })
      if (!res?.success) {
        throw new Error(res?.error || "Failed to create restore point")
      }
      toast.success(language === "pt" ? "Ponto de restauração criado!" : "Restore point created!")
      await fetchRestorePoints()
    } catch (err: any) {
      toast.error(
        `${isPt ? "Falha ao criar ponto de restauração" : "Failed to create restore point"}: ${err.message}`,
      )
      log.error("Failed to create restore point:", err)
    }
    setProcessing(false)
  }

  const handleRestore = (restorePoint) => {
    setModalState({ isOpen: true, type: "restore", restorePoint })
  }

  const executeRestore = async () => {
    setProcessing(true)
    try {
      const res = await invoke({
        channel: "restore-restore-point",
        payload: modalState.restorePoint.SequenceNumber,
      })
      if (!res?.success) {
        throw new Error(res?.error || "Failed to start system restore")
      }
      toast.success(
        language === "pt"
          ? "Restauração iniciada. Seu computador pode reiniciar."
          : "System restore started. Your PC may restart.",
      )
    } catch (err: any) {
      toast.error(
        `${isPt ? "Falha ao iniciar a restauração do sistema" : "Failed to start system restore"}: ${err.message}`,
      )
      log.error("Failed to start system restore:", err)
    }
    setProcessing(false)
    setModalState({ isOpen: false, type: null, restorePoint: null })
  }

  const handleCustomRestorePoint = async () => {
    setProcessing(true)
    try {
      if (!customName.trim()) {
        toast.error(
          language === "pt"
            ? "Por favor, digite um nome para o ponto de restauração."
            : "Please enter a name for the restore point.",
        )
        setProcessing(false)
        return
      }
      const res = await invoke({ channel: "create-restore-point", payload: customName })
      if (!res?.success) {
        throw new Error(res?.error || "Failed to create restore point")
      }
      toast.success(language === "pt" ? "Ponto de restauração criado!" : "Restore point created!")
      setCustomModalOpen(false)
      setCustomName("")
      await fetchRestorePoints()
    } catch (err: any) {
      toast.error(
        `${isPt ? "Falha ao criar ponto de restauração" : "Failed to create restore point"}: ${err.message}`,
      )
      log.error("Failed to create restore point:", err)
    }
    setProcessing(false)
  }
  const handleDeleteAll = async () => {
    setConfirmDeleteAll(false)
    setProcessing(true)
    try {
      const res = await invoke({ channel: "delete-all-restore-points" })
      if (!res?.success) {
        throw new Error(res?.error || "Failed to delete restore points")
      }
      toast.success(
        language === "pt"
          ? "Todos os pontos de restauração foram excluídos."
          : "All restore points deleted successfully.",
      )
      await fetchRestorePoints()
    } catch (err: any) {
      toast.error(
        `${isPt ? "Falha ao excluir pontos de restauração" : "Failed to delete restore points"}: ${err.message}`,
      )
      log.error("Failed to delete restore points:", err)
    } finally {
      setProcessing(false)
    }
  }
  const filteredRestorePoints = restorePoints.filter((rp: RestorePoint) =>
    (rp.Description || "").toLowerCase().includes(searchQuery.toLowerCase()),
  )
  return (
    <>
      <div className="h-full max-w-full space-y-6">
        <div className="flex flex-col @2xl:flex-row items-start @2xl:items-center justify-between gap-4">
          <div className="relative w-full @2xl:w-96">
            <LargeInput
              placeholder={t("searchRestorePointsPlaceholder")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={Search}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-end">
            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmDeleteAll(true)}
              disabled={loading || processing || restorePoints.length === 0}
              className="flex items-center gap-1.5"
            >
              <Trash size={15} /> {t("deleteAllRestorePoints")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={fetchRestorePoints}
              className="flex items-center gap-1.5"
              disabled={loading || processing}
            >
              <RotateCw size={15} className={loading ? "animate-spin" : ""} /> {t("refresh")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCustomModalOpen(true)}
              disabled={loading || processing}
              className="flex items-center gap-1.5"
            >
              <PlusCircle size={15} />
              {t("createCustomRestorePoint")}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleCreateRestorePoint}
              className="flex items-center gap-1.5 shadow-sm shadow-agb-primary/20"
              disabled={loading || processing}
            >
              {processing ? <Loader2 size={15} className="animate-spin" /> : <Shield size={15} />}
              {t("quickRestorePoint")}
            </Button>
          </div>
        </div>

        {isNotAdmin && (
          <div className="mb-4 p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center gap-3 text-amber-400 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>
              {language === "pt"
                ? "O Windows requer privilégios de Administrador para listar e criar pontos de restauração. Execute o AGB como Administrador."
                : "Windows requires Administrator privileges to list and create restore points. Please run AGB as Administrator."}
            </span>
          </div>
        )}

        {loadError !== null && (
          <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3 text-red-400 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>
              {isPt
                ? "Não foi possível ler os pontos de restauração"
                : "The restore points could not be read"}
              : {loadError}
            </span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-96">
            <Loader2 size={32} className="text-agb-primary animate-spin" />
          </div>
        ) : filteredRestorePoints.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center bg-agb-card border border-agb-border rounded-lg">
            <div className="p-4 bg-agb-accent rounded-full mb-4">
              <Shield size={28} className="text-agb-text" />
            </div>
            <h3 className="text-lg font-medium mb-2 text-agb-text">{t("noRestorePointsFound")}</h3>
            <p className="text-agb-text-secondary max-w-sm mb-4">
              {searchQuery ? t("noRestorePointsMatch") : t("restorePointNotice")}
            </p>
            {!searchQuery && (
              <Button variant="primary" onClick={handleCreateRestorePoint} disabled={processing}>
                {t("createRestorePoint")}
              </Button>
            )}
          </div>
        ) : (
          <Table className="max-h-96">
            <TableHeader>
              <TableRow>
                <TableHead>{t("colName")}</TableHead>
                <TableHead>{isPt ? "Criado em" : "Created"}</TableHead>
                <TableHead className="w-32 text-center">{t("colActions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRestorePoints.map((rp) => (
                <TableRow key={rp.SequenceNumber}>
                  <TableCell className="font-medium">{rp.Description}</TableCell>
                  <TableCell>{formatCreation(rp.CreationTime)}</TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="outline"
                      className="p-2! gap-2"
                      onClick={() => handleRestore(rp)}
                      disabled={processing}
                      title={t("btnRestore")}
                    >
                      <RotateCcw size={16} />
                      {t("btnRestore")}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <p className="text-center text-agb-text-muted mt-4">{t("systemRestoreNotice")}</p>
      </div>
      <Modal
        open={modalState.isOpen}
        onClose={() =>
          !processing && setModalState({ isOpen: false, type: null, restorePoint: null })
        }
      >
        {modalState.type === "restore" && modalState.restorePoint && (
          <div className="bg-agb-card border border-agb-border rounded-2xl p-4 shadow-xl max-w-lg w-full mx-4 pb-0">
            <h3 className="text-lg font-medium text-agb-text">{t("restoreSystemTitle")}</h3>

            <div className="p-4 pr-0">
              <p className="text-agb-text-secondary mb-4">
                {t("restoreSystemConfirm")}{" "}
                <span className="font-bold">"{modalState.restorePoint.Description}"?</span>{" "}
                {t("restoreSystemWarning")}
              </p>
              <div className="flex justify-end gap-3">
                <Button
                  variant="secondary"
                  onClick={() =>
                    !processing && setModalState({ isOpen: false, type: null, restorePoint: null })
                  }
                  disabled={processing}
                >
                  {t("cancel")}
                </Button>
                <Button variant="primary" onClick={executeRestore} disabled={processing}>
                  {processing ? <Loader2 size={16} className="animate-spin" /> : t("btnRestore")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
      <Modal open={customModalOpen} onClose={() => !processing && setCustomModalOpen(false)}>
        <div className="bg-agb-card border border-agb-border rounded-2xl p-4 shadow-xl max-w-lg w-full mx-4 pb-0">
          <h3 className="text-lg font-medium text-agb-text">
            {t("createCustomRestorePointTitle")}
          </h3>

          <div className="p-4 space-y-4">
            <Input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={t("enterRestorePointName")}
              disabled={processing}
            />
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => !processing && setCustomModalOpen(false)}
                disabled={processing}
              >
                {t("cancel")}
              </Button>
              <Button
                variant="primary"
                onClick={handleCustomRestorePoint}
                disabled={processing || !customName.trim()}
              >
                {processing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : language === "pt" ? (
                  "Criar"
                ) : (
                  "Create"
                )}
              </Button>
            </div>
            <p className="text-xs text-center text-agb-text-muted">{t("loadingSystemDataDesc")}</p>
          </div>
        </div>
      </Modal>
      <Modal open={confirmDeleteAll} onClose={() => !processing && setConfirmDeleteAll(false)}>
        <div className="bg-agb-card border border-agb-border rounded-2xl p-4 shadow-xl max-w-lg w-full mx-4 pb-0">
          <h3 className="text-lg font-medium text-agb-text">{t("deleteAllRestorePointsTitle")}</h3>
          <div className="p-4 pr-0">
            <p className="text-agb-text-secondary mb-4">{t("deleteAllRestorePointsConfirm")}</p>
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => !processing && setConfirmDeleteAll(false)}
                disabled={processing}
              >
                {t("cancel")}
              </Button>
              <Button variant="danger" onClick={handleDeleteAll} disabled={processing}>
                {processing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  `${language === "pt" ? "Excluir Todos" : "Delete All"} (${restorePoints.length})`
                )}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </>
  )
}

function AppliedTweaksTab() {
  const { t, language } = useLanguageStore()
  const [tweaks, setTweaks] = useState<Tweak[]>([])
  const [toggleStates, setToggleStates] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [undoingTweak, setUndoingTweak] = useState<string | null>(null)
  const [confirmUndoAll, setConfirmUndoAll] = useState(false)
  const [showWhyNotReversible, setShowWhyNotReversible] = useState(false)
  const [appliedByAgb, setAppliedByAgb] = useState<string[]>([])
  const setNeedsRestart = useRestartStore((state) => state.setNeedsRestart)

  const loadData = async () => {
    setLoading(true)
    try {
      const [fetchedTweaks, savedStates, applied] = await Promise.all([
        invoke({ channel: "tweaks:fetch" }),
        invoke({ channel: "tweak-states:load" }),
        invoke({ channel: "tweak:applied-by-agb" }),
      ])
      setAppliedByAgb(applied)
      setTweaks(fetchedTweaks)
      if (savedStates) {
        setToggleStates(JSON.parse(savedStates))
      }
    } catch (error) {
      toast.error(
        language === "pt"
          ? "Falha ao carregar ajustes aplicados."
          : "Failed to load applied tweaks.",
      )
      log.error("Failed to load applied tweaks:", error)
    } finally {
      setLoading(false)
    }
  }

  const loadOnOpen = useEffectEvent(loadData)
  useEffect(() => {
    loadOnOpen()
  }, [])

  const appliedTweaks = tweaks.filter((t) => toggleStates[t.name])

  // What Windows already had this way before AGB is listed, but "undo all" leaves it alone.
  const appliedTweakFiltered = appliedTweaks.filter(
    (t) => t.reversible !== false && appliedByAgb.includes(t.name),
  )

  const handleUndo = async (tweak: Tweak) => {
    toast.dismiss()
    setUndoingTweak(tweak.name)
    setProcessing(true)
    const tweakTitle = translateTweakTitle(tweak.name, tweak.title || tweak.name, language)
    const loadingToastId = toast.loading(
      `${language === "pt" ? "Desfazendo ajuste" : "Undoing tweak"}: ${tweakTitle}`,
    )
    try {
      const result = await invoke({ channel: "tweak:unapply", payload: tweak.name })
      if (result.cancelled) {
        toast.dismiss(loadingToastId)
        return
      }
      if (!result.success) throw new Error(result.error)
      if (tweak.restart) setNeedsRestart(true)
      toast.update(loadingToastId, {
        render: `${language === "pt" ? "Ajuste desfeito" : "Undid tweak"}: ${tweakTitle}${result.warning ? `. ${translateTweakMessage(result.warning, language)}` : ""}`,
        type: result.warning ? "warning" : "success",
        isLoading: false,
        closeButton: true,
        autoClose: result.warning ? false : 3000,
      })
      await loadData()
    } catch (error: any) {
      log.error(`Error undoing tweak ${tweak.name}:`, error)
      toast.update(loadingToastId, {
        render: `${language === "pt" ? "Falha ao desfazer ajuste" : "Failed to undo tweak"}: ${tweakTitle}. ${translateTweakMessage(error.message, language)}`,
        type: "error",
        isLoading: false,
        closeButton: true,
        autoClose: false,
      })
    } finally {
      setProcessing(false)
      setUndoingTweak(null)
    }
  }

  const handleUndoAll = async () => {
    setConfirmUndoAll(false)
    const reversibleNames = appliedTweakFiltered.map((t) => t.name)
    if (reversibleNames.length === 0) return

    setProcessing(true)
    const toastId = toast.loading(
      language === "pt"
        ? `Desfazendo ${reversibleNames.length} ajuste(s)...`
        : `Undoing ${reversibleNames.length} tweak(s)...`,
    )
    try {
      const outcomes: Record<string, TweakOutcome> =
        (await invoke({ channel: "tweak:unapply-batch", payload: reversibleNames })) || {}
      const undone = reversibleNames.filter((name) => outcomes[name]?.success)
      const failures = reversibleNames
        .filter((name) => !outcomes[name]?.success)
        .map((name) => {
          const title = translateTweakTitle(
            name,
            tweaks.find((tweak) => tweak.name === name)?.title || name,
            language,
          )
          return outcomes[name]?.error
            ? `${title} (${translateTweakMessage(outcomes[name].error, language)})`
            : title
        })
      const warnings = Object.values(outcomes)
        .flatMap(({ warning }) => (warning ? ` ${translateTweakMessage(warning, language)}` : []))
        .join("")
      const successCount = undone.length
      const failCount = failures.length
      if (needsRestart(undone, tweaks)) setNeedsRestart(true)
      await loadData()
      toast.update(toastId, {
        render:
          failCount > 0
            ? language === "pt"
              ? `${successCount} ajuste(s) desfeito(s). Falharam ${failCount}: ${failures.join("; ")}.${warnings}`
              : `${successCount} tweak(s) undone. Failed ${failCount}: ${failures.join("; ")}.${warnings}`
            : language === "pt"
              ? `Todos os ${successCount} ajustes foram desfeitos com sucesso!${warnings}`
              : `All ${successCount} tweaks undone successfully!${warnings}`,
        type: failCount > 0 || warnings ? "warning" : "success",
        isLoading: false,
        closeButton: true,
        autoClose: failCount > 0 || warnings ? false : 4000,
      })
    } catch (error: any) {
      log.error("Error undoing all tweaks:", error)
      toast.update(toastId, {
        render:
          language === "pt"
            ? `Falha ao desfazer ajustes: ${error?.message || error}`
            : `Failed to undo tweaks: ${error?.message || error}`,
        type: "error",
        isLoading: false,
        autoClose: 4000,
      })
    } finally {
      setProcessing(false)
    }
  }

  return (
    <>
      <div className="h-full max-w-full space-y-4">
        <div className="flex flex-col @2xl:flex-row items-start @2xl:items-center justify-between gap-4">
          <div>
            <p className="text-agb-text-secondary text-sm">
              {language === "pt"
                ? `${appliedTweaks.length} ajuste(s) atualmente aplicado(s)`
                : `${appliedTweaks.length} tweak${appliedTweaks.length !== 1 ? "s" : ""} currently applied`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 justify-end">
            <Button
              variant="secondary"
              onClick={loadData}
              className="flex items-center gap-2"
              disabled={loading || processing}
            >
              <RotateCw size={16} /> {t("refresh")}
            </Button>
            <Button
              variant="danger"
              onClick={() => setConfirmUndoAll(true)}
              disabled={loading || processing || appliedTweakFiltered.length === 0}
              className="flex items-center gap-2"
            >
              <Undo2 size={16} /> {t("undoAllTweaks")}
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-96">
            <Loader2 size={32} className="text-agb-primary animate-spin" />
          </div>
        ) : appliedTweaks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center bg-agb-card border border-agb-border rounded-lg">
            <div className="p-4 bg-agb-accent rounded-full mb-4">
              <Wrench size={28} className="text-agb-text" />
            </div>
            <h3 className="text-lg font-medium mb-2 text-agb-text">{t("noAppliedTweaks")}</h3>
            <p className="text-agb-text-secondary max-w-sm mb-4">{t("noAppliedTweaksDesc")}</p>
          </div>
        ) : (
          <Table className="max-h-[calc(100vh-270px)] min-h-[350px]">
            <TableHeader className="sticky top-0 bg-agb-card z-10 shadow-xs">
              <TableRow>
                <TableHead>{t("tweak")}</TableHead>
                <TableHead className="w-32 text-center">{t("colActions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appliedTweaks.map((tweak) => (
                <TableRow key={tweak.name}>
                  <TableCell>
                    <p className="font-medium">
                      {translateTweakTitle(tweak.name, tweak.title || tweak.name, language)}
                    </p>
                    <p className="text-xs text-agb-text-secondary mt-0.5">
                      {translateTweakDesc(tweak.name, tweak.description || "", language)}
                    </p>
                  </TableCell>
                  <TableCell className="text-center">
                    {tweak.reversible !== false ? (
                      <Button
                        variant="outline"
                        className="p-2! gap-2"
                        onClick={() => handleUndo(tweak)}
                        disabled={processing}
                        title={t("undo")}
                      >
                        {undoingTweak === tweak.name ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Undo2 size={16} />
                        )}
                        {t("undo")}
                      </Button>
                    ) : (
                      <span className="text-agb-text-secondary text-xs">{t("notReversible")}</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={() => setShowWhyNotReversible(true)}
            className="flex items-center gap-2"
          >
            <HelpCircle size={16} /> {t("whyNotReversible")}
          </Button>
        </div>
        {appliedTweaks.length > 0 && (
          <p className="text-center text-amber-400 text-sm">{t("undoWarningFootnote")}</p>
        )}
      </div>
      <Modal open={confirmUndoAll} onClose={() => !processing && setConfirmUndoAll(false)}>
        <div className="bg-agb-card border border-agb-border rounded-2xl p-4 shadow-xl max-w-lg w-full mx-4 pb-0">
          <h3 className="text-lg font-medium text-agb-text">{t("confirmUndoAllTitle")}</h3>
          <div className="p-4 pr-0">
            <p className="text-agb-text-secondary mb-4">
              {language === "pt"
                ? `Tem certeza de que deseja desfazer os ${appliedTweakFiltered.length} ajustes que o AGB aplicou? Isso executará o script de reversão de cada um e poderá exigir reinicialização.`
                : `Are you sure you want to undo the ${appliedTweakFiltered.length} tweak${appliedTweakFiltered.length !== 1 ? "s" : ""} applied by AGB? This will run the unapply script for each tweak and may require a restart.`}
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => !processing && setConfirmUndoAll(false)}
                disabled={processing}
              >
                {t("cancel")}
              </Button>
              <Button variant="danger" onClick={handleUndoAll} disabled={processing}>
                {processing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  `${language === "pt" ? "Desfazer Todos" : "Undo All"} (${appliedTweakFiltered.length})`
                )}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
      <Modal open={showWhyNotReversible} onClose={() => setShowWhyNotReversible(false)}>
        <div className="bg-agb-card border border-agb-border rounded-2xl p-4 shadow-xl max-w-lg w-full mx-4">
          <h3 className="text-lg font-medium text-agb-text mb-4">{t("whyNotReversible")}</h3>
          <div className="text-agb-text-secondary text-sm leading-6 space-y-3">
            {language === "pt" ? (
              <>
                <p>
                  Alguns ajustes realizam modificações profundas no sistema que não podem ser
                  revertidas automaticamente pelo AGB via script. No entanto, a maioria pode ser
                  restaurada manualmente:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-2">
                  <li>
                    <strong className="text-agb-text">
                      Despoluir o Windows e Remover Aplicativos Xbox:
                    </strong>{" "}
                    os aplicativos removidos podem ser reinstalados pela Microsoft Store.
                  </li>
                </ul>
                <p>
                  Embora esses ajustes não possuam reversão automática por script, você sempre pode
                  criar um Ponto de Restauração antes de aplicá-los.
                </p>
                <p className="text-orange-400 text-xs">
                  Dica: Crie um ponto de restauração antes de aplicar ajustes não reversíveis para
                  ter segurança total.
                </p>
              </>
            ) : (
              <>
                <p>
                  Some tweaks make changes that can't be automatically reversed by AGB. However,
                  most of these changes can still be undone manually:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-2">
                  <li>
                    <strong className="text-agb-text">
                      Debloat Windows and Remove Gaming Apps:
                    </strong>{" "}
                    removed apps can be reinstalled from the Microsoft Store.
                  </li>
                </ul>
                <p>
                  While these tweaks don't have an automatic undo button, you can always create a
                  restore point before applying them.
                </p>
                <p className="text-orange-400 text-xs">
                  Tip: Create a restore point before applying non-reversible tweaks so you have an
                  easy fallback option.
                </p>
              </>
            )}
          </div>
          <div className="flex justify-end mt-6">
            <Button variant="primary" onClick={() => setShowWhyNotReversible(false)}>
              {language === "pt" ? "Entendido" : "Got it"}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}

export default function RestorePointManager() {
  const { t } = useLanguageStore()
  const [activeTab, setActiveTab] = useState<"restore" | "history">("restore")

  return (
    <RootDiv>
      <div className="max-w-full space-y-4 pb-12">
        <div className="flex gap-1.5 bg-agb-card border border-agb-border rounded-xl p-1.5 w-fit">
          <button
            onClick={() => setActiveTab("restore")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer active:scale-95 ${
              activeTab === "restore"
                ? "bg-agb-primary text-white shadow-md shadow-agb-primary/20"
                : "text-agb-text-secondary hover:text-agb-text hover:bg-agb-accent/30"
            }`}
          >
            <span className="flex items-center gap-2">
              <Shield size={16} />
              {t("tabRestorePoints")}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer active:scale-95 ${
              activeTab === "history"
                ? "bg-agb-primary text-white shadow-md shadow-agb-primary/20"
                : "text-agb-text-secondary hover:text-agb-text hover:bg-agb-accent/30"
            }`}
          >
            <span className="flex items-center gap-2">
              <Wrench size={16} />
              {t("tabRevertTweaks")}
            </span>
          </button>
        </div>

        {activeTab === "restore" ? <RestorePointsTab /> : <AppliedTweaksTab />}
      </div>
    </RootDiv>
  )
}
