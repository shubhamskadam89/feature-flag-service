import { cn } from "@/lib/utils"
import { clampPercentage } from "./rollout-math"

interface RolloutBarProps {
  percentage: number
  className?: string
  "aria-label"?: string
}

function RolloutBar({ percentage, className, "aria-label": label = "Rollout" }: RolloutBarProps) {
  const pct = clampPercentage(percentage)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      data-slot="rollout-bar"
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-control-off/30", className)}
    >
      <div
        data-slot="rollout-bar-fill"
        className="h-full rounded-full bg-highlight transition-[width] duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export { RolloutBar }
