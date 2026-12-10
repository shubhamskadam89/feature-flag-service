import { useEffect, useState } from "react";
import { cn } from "../../lib/utils";

const BUCKETS = 100;
const PING_MS = 420;

/**
 * Cell i holds bucket (37i + 11) mod 100. 37 is coprime with 100, so every
 * bucket appears exactly once, but neighbours get far-apart buckets: the lit
 * cells scatter across the grid the way hashed users do.
 */
const CELL_BUCKETS = Array.from({ length: BUCKETS }, (_, i) => (i * 37 + 11) % BUCKETS);

/**
 * The core idea in one picture: every user hashes into one of 100 buckets,
 * and a rollout of N% turns on buckets 0..N-1. Same user, same bucket, every
 * time. When `live`, random cells flash as if a user just asked for the flag.
 */
export function AudienceGrid({
  rollout,
  flagKey,
  live = false,
}: {
  rollout: number;
  flagKey: string;
  live?: boolean;
}) {
  const [ping, setPing] = useState<number | null>(null);

  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => setPing(Math.floor(Math.random() * BUCKETS)), PING_MS);
    return () => window.clearInterval(id);
  }, [live]);

  return (
    <div
      role="img"
      aria-label={`${BUCKETS} rollout buckets, ${rollout} of them receive ${flagKey}`}
      className="grid grid-cols-20 gap-1"
    >
      {CELL_BUCKETS.map((bucket) => {
        const on = bucket < rollout;
        const pinged = live && ping === bucket;
        return (
          <span
            key={bucket}
            data-bucket={bucket}
            data-on={on}
            style={{ transitionDelay: pinged ? "0ms" : `${on ? bucket * 14 : (BUCKETS - bucket) * 4}ms` }}
            className={cn(
              "aspect-square rounded-sm transition-all duration-500 motion-reduce:transition-none",
              on ? "scale-100 bg-highlight" : "scale-75 bg-foreground/15",
              pinged && (on ? "scale-125 ring-2 ring-highlight/60" : "scale-100 bg-foreground/50"),
            )}
          />
        );
      })}
    </div>
  );
}
