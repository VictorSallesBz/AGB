import { useState } from "react"
import { AlertTriangle } from "lucide-react"
import { toast } from "react-toastify"
import ConfirmModal from "@/components/ConfirmModal"
import Checkbox from "@/components/ui/Checkbox"
import { invoke } from "@/lib/electron"
import { translateTweakMessage } from "@/lib/tweakMessages"
import { needsRestart, summarize, type PlanResult, type TweakPlan } from "@/lib/tweakPlan"
import { tweakCaution } from "@/lib/tweakCautions"
import useRestartStore from "@/store/restartState"
import useSystemStore from "@/store/systemInfo"
import useLanguageStore, { translateTweakTitle, translateTweakWarning } from "@/store/languageStore"
import type { Tweak } from "@/types/index"

interface PlanModalProps {
  plan: TweakPlan | null
  tweaks: Tweak[]
  onClose: () => void
  /** Called after the changes, also when some of them failed. */
  onFinished: () => Promise<void> | void
}

/** Shows what is about to change, runs it and reports what really happened. */
export default function PlanModal({
  plan,
  tweaks,
  onClose,
  onFinished,
}: PlanModalProps): React.ReactElement {
  const language = useLanguageStore((state) => state.language)
  const setNeedsRestart = useRestartStore((state) => state.setNeedsRestart)
  const systemInfo = useSystemStore((state) => state.systemInfo)
  const [withRestorePoint, setWithRestorePoint] = useState(true)
  const [busy, setBusy] = useState(false)
  const isPt = language === "pt"

  const titleOf = (name: string): string =>
    translateTweakTitle(name, tweaks.find((tweak) => tweak.name === name)?.title ?? name, language)

  const describe = (title: string, { applied, reverted, failed, warnings }: PlanResult): string => {
    const parts = [
      isPt
        ? `${title}: ${applied.length} aplicado(s), ${reverted.length} desfeito(s).`
        : `${title}: ${applied.length} applied, ${reverted.length} reverted.`,
    ]
    if (failed.length > 0) {
      const list = failed.map((f) =>
        f.error
          ? `${titleOf(f.name)} (${translateTweakMessage(f.error, language)})`
          : titleOf(f.name),
      )
      parts.push(`${isPt ? "Falharam" : "Failed"} ${failed.length}: ${list.join("; ")}`)
    }
    parts.push(...warnings.map((warning) => translateTweakMessage(warning, language)))
    return parts.join(" ")
  }

  const run = async (): Promise<void> => {
    if (!plan || busy) return
    setBusy(true)
    const toastId = toast.loading(isPt ? `Aplicando: ${plan.title}…` : `Applying: ${plan.title}…`)
    const finish = (render: string, type: "success" | "warning" | "error"): void => {
      toast.update(toastId, {
        render,
        type,
        isLoading: false,
        closeButton: true,
        autoClose: type === "success" ? 5000 : false,
      })
    }
    try {
      if (withRestorePoint) {
        toast.update(toastId, {
          render: isPt ? "Criando ponto de restauração…" : "Creating a restore point…",
        })
        const point = await invoke({ channel: "create-agb-restore-point" })
        if (!point.success) {
          finish(
            isPt
              ? `Nada foi alterado: o ponto de restauração não pôde ser criado (${point.error ?? ""}). Desmarque a opção para continuar sem ele.`
              : `Nothing was changed: the restore point could not be created (${point.error ?? ""}). Clear the option to continue without it.`,
            "error",
          )
          return
        }
        toast.update(toastId, {
          render: isPt ? `Aplicando: ${plan.title}…` : `Applying: ${plan.title}…`,
        })
      }
      const reverted =
        plan.revert.length > 0
          ? await invoke({ channel: "tweak:unapply-batch", payload: plan.revert })
          : {}
      const applied =
        plan.apply.length > 0
          ? await invoke({ channel: "tweak:apply-batch", payload: plan.apply })
          : {}
      const result = summarize(applied, reverted)
      if (needsRestart([...result.applied, ...result.reverted], tweaks)) setNeedsRestart(true)
      const attention = result.failed.length > 0 || result.warnings.length > 0
      finish(describe(plan.title, result), attention ? "warning" : "success")
      onClose()
    } catch (error: any) {
      finish(`${isPt ? "Falha" : "Failed"}: ${error?.message ?? error}`, "error")
    } finally {
      await onFinished()
      setBusy(false)
    }
  }

  const list = (heading: string, names: string[], showWarnings: boolean): React.ReactNode =>
    names.length > 0 && (
      <section className="mb-3">
        <h3 className="font-medium text-agb-text">
          {heading} ({names.length})
        </h3>
        <ul className="list-disc pl-5">
          {names.map((name) => {
            const general = tweaks.find((tweak) => tweak.name === name)?.warning
            // What applies to this computer matters more than the general warning.
            const warning =
              tweakCaution(name, systemInfo, language)?.message ??
              (general && translateTweakWarning(name, general, language))
            return (
              <li key={name}>
                {titleOf(name)}
                {showWarnings && warning && (
                  <span className="flex items-start gap-1 text-xs leading-5 text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    {warning}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    )

  return (
    <ConfirmModal
      open={plan !== null}
      title={plan?.title ?? ""}
      confirmLabel={busy ? (isPt ? "Aplicando…" : "Applying…") : isPt ? "Confirmar" : "Confirm"}
      busy={busy}
      onConfirm={run}
      onClose={onClose}
    >
      {plan && (
        <>
          {list(isPt ? "Serão aplicados" : "Will be applied", plan.apply, true)}
          {list(isPt ? "Serão desfeitos" : "Will be reverted", plan.revert, false)}
          {list(isPt ? "Fora do perfil neste PC" : "Left out on this PC", plan.skipped ?? [], true)}
          {plan.apply.length + plan.revert.length === 0 ? (
            <p>{isPt ? "Não há nada para alterar." : "There is nothing to change."}</p>
          ) : (
            <Checkbox
              checked={withRestorePoint}
              onChange={setWithRestorePoint}
              label={
                isPt
                  ? "Criar um ponto de restauração antes (recomendado)"
                  : "Create a restore point first (recommended)"
              }
            />
          )}
        </>
      )}
    </ConfirmModal>
  )
}
