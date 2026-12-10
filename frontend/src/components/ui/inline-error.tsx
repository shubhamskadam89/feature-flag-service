import { XIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface InlineErrorProps {
  message: string
  onDismiss?: () => void
  className?: string
}

/** A dismissible error line for forms and pages. Announced to screen readers. */
function InlineError({ message, onDismiss, className }: InlineErrorProps) {
  return (
    <div
      role="alert"
      data-slot="inline-error"
      className={cn(
        "flex items-start justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive",
        className
      )}
    >
      <span>{message}</span>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss error"
          className="shrink-0 rounded-sm opacity-70 transition-opacity hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <XIcon className="size-4" />
        </button>
      ) : null}
    </div>
  )
}

export { InlineError }
