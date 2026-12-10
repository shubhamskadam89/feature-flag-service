import { cn } from "@/lib/utils"
import { clampPercentage } from "./rollout-math"

interface RolloutDotsProps {
  percentage: number
  /** Number of dots, each standing for an equal share of users. */
  total?: number
  className?: string
}

/** A grid of users; the first `percentage`% are lit. Dots recolour in 300ms. */
function RolloutDots({ percentage, total = 100, className }: RolloutDotsProps) {
  const pct = clampPercentage(percentage)
  const on = Math.round((pct * total) / 100)

  return (
    <div
      role="img"
      aria-label={`${pct}% of users`}
      data-slot="rollout-dots"
      className={cn("grid grid-cols-10 gap-1.5", className)}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          data-slot="rollout-dot"
          data-state={i < on ? "on" : "off"}
          className="aspect-square rounded-full transition-colors duration-300 data-[state=off]:bg-control-off/30 data-[state=on]:bg-highlight"
        />
      ))}
    </div>
  )
}

export { RolloutDots }
