import { cn } from "@/lib/utils"

interface RootDivProps {
  children: React.ReactNode
  className?: string
}

/** Scrollable area of a page, with the entrance animation shared by all of them. */
function RootDiv({ children, className }: RootDivProps): React.ReactElement {
  return (
    <div
      className={cn(
        "h-full overflow-x-hidden overflow-y-auto pr-2 pb-10 animate-in fade-in slide-in-from-bottom-8 duration-300 ease-out",
        className,
      )}
    >
      {children}
    </div>
  )
}

export default RootDiv
