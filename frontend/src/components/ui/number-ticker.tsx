/**
 * Adapted from Magic UI's NumberTicker (https://magicui.design).
 * Copyright (c) 2023 Dillion Verma. Licensed under the MIT License.
 * Changes: reduced-motion end state, follows later value changes,
 * screen-reader text, project tokens and formatting.
 */
import { useEffect, useRef } from "react"
import { useInView, useMotionValue, useSpring } from "motion/react"
import { cn } from "@/lib/utils"
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion"

const defaultFormat = (n: number) => Math.round(n).toLocaleString("en-US")

interface NumberTickerProps {
  value: number
  format?: (n: number) => string
  className?: string
}

/** Counts up from 0 the first time it scrolls into view, then springs to each new value. */
function NumberTicker({ value, format = defaultFormat, className }: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduce = usePrefersReducedMotion()
  const inView = useInView(ref, { once: true })
  const motionValue = useMotionValue(0)
  const spring = useSpring(motionValue, { damping: 40, stiffness: 220 })

  useEffect(() => {
    if (!reduce && inView) motionValue.set(value)
  }, [reduce, inView, value, motionValue])

  useEffect(() => {
    if (reduce) return
    return spring.on("change", (v) => {
      if (ref.current) ref.current.textContent = format(v)
    })
  }, [reduce, spring, format])

  return (
    <span className={cn("font-mono tabular-nums", className)}>
      <span ref={ref} aria-hidden="true" data-testid="number-ticker">
        {format(reduce ? value : 0)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </span>
  )
}

export { NumberTicker }
