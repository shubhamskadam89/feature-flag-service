import { cn } from "@/lib/utils"

type Status = "on" | "off" | "partial"

const NAMES: Record<Status, string> = { on: "On", off: "Off", partial: "Partial rollout" }

interface StatusDotProps {
  status: Status
  /** Visible text beside the dot. Without it, the status name is read to screen readers only. */
  label?: string
  className?: string
}

function StatusDot({ status, label, className }: StatusDotProps) {
  return (
    <span data-slot="status-dot" className={cn("inline-flex items-center gap-2 text-sm", className)}>
      <span
        aria-hidden="true"
        data-status={status}
        className="size-2 shrink-0 rounded-full data-[status=off]:bg-control-off data-[status=on]:bg-brand data-[status=partial]:bg-caution"
      />
      {label ? <span>{label}</span> : <span className="sr-only">{NAMES[status]}</span>}
    </span>
  )
}

export { StatusDot }
export type { Status }
