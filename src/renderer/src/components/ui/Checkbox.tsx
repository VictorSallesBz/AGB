import { Check, Minus } from "lucide-react"

interface CheckboxProps {
  /** Visible text. Use ariaLabel when the text is somewhere else. */
  label?: string
  ariaLabel?: string
  checked: boolean
  indeterminate?: boolean
  onChange?: (checked: boolean) => void
}

export default function Checkbox({
  label,
  ariaLabel,
  checked,
  indeterminate = false,
  onChange,
}: CheckboxProps): React.ReactElement {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none text-agb-text">
      <input
        type="checkbox"
        checked={checked}
        ref={(input) => {
          if (input) input.indeterminate = indeterminate
        }}
        onChange={(event) => onChange?.(event.target.checked)}
        className="peer sr-only"
        aria-label={ariaLabel}
      />
      <span
        className={`h-5 w-5 shrink-0 rounded-md border-2 flex items-center justify-center transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-agb-primary ${
          checked || indeterminate ? "bg-agb-primary border-agb-primary" : "border-agb-text-muted"
        }`}
      >
        {indeterminate ? (
          <Minus className="h-3.5 w-3.5 text-white" />
        ) : (
          checked && <Check className="h-3.5 w-3.5 text-white" />
        )}
      </span>
      {label && <span className="text-sm">{label}</span>}
    </label>
  )
}
