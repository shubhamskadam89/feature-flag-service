import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: ReactNode
  action?: ReactNode
  tone?: "default" | "error"
  className?: string
}

function EmptyState({ icon: Icon, title, description, action, tone = "default", className }: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "flex min-h-64 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-10 text-center",
        tone === "error" ? "border-destructive/40" : "border-border",
        className
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn("size-8", tone === "error" ? "text-destructive" : "text-muted-foreground")}
      />
      <p className="font-semibold text-foreground">{title}</p>
      {description ? <p className="max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}

export { EmptyState }
