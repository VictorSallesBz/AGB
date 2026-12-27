import { useEffect, useEffectEvent, useRef } from "react"
import { createPortal } from "react-dom"

interface ModalProps {
  open: boolean
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
  /** Name read by screen readers. Defaults to the first heading inside. */
  label?: string
  children: React.ReactNode
}

const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function Modal({
  open,
  onClose,
  onOpenChange,
  label,
  children,
}: ModalProps): React.ReactElement | null {
  const panel = useRef<HTMLDivElement>(null)
  const close = useEffectEvent(() => {
    onClose?.()
    onOpenChange?.(false)
  })

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const element = panel.current
    if (element && !element.contains(document.activeElement)) element.focus()

    const handleKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") close()
      if (event.key !== "Tab" || !element) return
      const items = [...element.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (items.length === 0) return event.preventDefault()
      const first = items[0]
      const last = items[items.length - 1]
      const current = document.activeElement
      const outside = !element.contains(current) || current === element
      if (event.shiftKey && (current === first || outside)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (current === last || !element.contains(current))) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener("keydown", handleKey)
    return () => {
      window.removeEventListener("keydown", handleKey)
      previous?.focus?.()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div
      onMouseDown={(event) => {
        // Only a click that starts on the backdrop: selecting text and releasing outside is not one.
        if (event.target === event.currentTarget) {
          onClose?.()
          onOpenChange?.(false)
        }
      }}
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/60 p-4 animate-in fade-in duration-150"
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className="m-auto flex max-w-full justify-center outline-none animate-in zoom-in-95 duration-150"
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
