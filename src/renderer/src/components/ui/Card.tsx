import { cn } from "@/lib/utils"

/** With onClick, the whole card works as a button, from the keyboard too. */
function Card({
  children,
  className,
  onClick,
  ...props
}: React.HTMLAttributes<HTMLDivElement>): React.ReactElement {
  const clickable = onClick && {
    onClick,
    role: "button",
    tabIndex: 0,
    onKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " "))
        return
      event.preventDefault()
      event.currentTarget.click()
    },
  }
  return (
    <div
      className={cn(
        "bg-agb-card border border-agb-border rounded-xl hover:border-agb-primary transition group",
        className,
      )}
      {...clickable}
      {...props}
    >
      {children}
    </div>
  )
}

export default Card
