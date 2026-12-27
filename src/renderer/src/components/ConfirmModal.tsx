import { AlertTriangle } from "lucide-react"
import Modal from "@/components/ui/modal"
import Button from "@/components/ui/button"
import useLanguageStore from "@/store/languageStore"

interface ConfirmModalProps {
  open: boolean
  title: string
  confirmLabel: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
  children: React.ReactNode
}

export default function ConfirmModal({
  open,
  title,
  confirmLabel,
  danger = false,
  busy = false,
  onConfirm,
  onClose,
  children,
}: ConfirmModalProps): React.ReactElement {
  const t = useLanguageStore((state) => state.t)
  const close = (): void => {
    if (!busy) onClose()
  }
  return (
    <Modal open={open} onClose={close} label={title}>
      <div className="bg-agb-card border border-agb-border rounded-2xl p-5 shadow-xl max-w-lg w-full max-h-[85vh] flex flex-col">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-agb-text mb-3">
          {danger && <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />}
          {title}
        </h2>
        <div className="text-sm text-agb-text-secondary leading-6 overflow-y-auto min-h-0 mb-5">
          {children}
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={close} disabled={busy}>
            {t("cancel")}
          </Button>
          <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
