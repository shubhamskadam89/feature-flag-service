import { useEffect, useState } from "react";
import { cn } from "../../lib/utils";

const BUCKETS = 100;

/**
 * Cell i holds bucket (37i + 11) mod 100. 37 is coprime with 100, so every
 * bucket appears exactly once, but neighbours get far-apart buckets: the lit
 * cells scatter across the grid the way hashed users do.
 */
const CELL_BUCKETS = Array.from({ length: BUCKETS }, (_, i) => (i * 37 + 11) % BUCKETS);

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The core idea in one picture: every user hashes into one of 100 buckets,
 * and a rollout of N% turns on buckets 0..N-1. Same user, same bucket, every
 * time. On mount the buckets light up in order, like a rollout ramping.
 */
export function AudienceGrid({ rollout, flagKey }: { rollout: number; flagKey: string }) {
  const [shown, setShown] = useState(prefersReducedMotion);

  useEffect(() => {
    if (shown) return;
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, [shown]);

  return (
    <div
      role="img"
      aria-label={`${BUCKETS} rollout buckets, ${rollout} of them receive ${flagKey}`}
      className="grid grid-cols-20 gap-1"
    >
      {CELL_BUCKETS.map((bucket) => {
        const on = bucket < rollout;
        return (
          <span
            key={bucket}
            data-bucket={bucket}
            data-on={on}
            style={on ? { transitionDelay: `${300 + bucket * 90}ms` } : undefined}
            className={cn(
              "aspect-square rounded-sm transition-all duration-500 motion-reduce:transition-none",
              on && shown ? "scale-100 bg-highlight" : "scale-75 bg-foreground/15",
            )}
          />
        );
      })}
    </div>
  );
}
