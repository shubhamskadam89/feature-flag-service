import { useEffect, useState } from "react";
import {
  BASELINE_ROLLOUT,
  DIMENSIONS,
  FLAG_KEY,
  computeRelease,
  formatCompact,
  formatFull,
} from "../../lib/release-demo";
import { AudienceGrid } from "./AudienceGrid";
import { ButtonLink, Eyebrow, MonoValue } from "./primitives";

const REPO_URL = "https://github.com/shubhamskadam89/feature-flag-service";
const HERO_STATE = computeRelease(["country", "plan", "platform"], BASELINE_ROLLOUT);

/** Counts up once on mount to establish hierarchy — respects reduced motion. */
function useCountUp(target: number, duration = 2400) {
  const [value, setValue] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? target : 0
  );

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(target * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

export function HeroSection() {
  const exposure = useCountUp(HERO_STATE.exposure);

  return (
    <section id="top" className="surface-cream pt-16">
      <div className="mx-auto grid w-full max-w-6xl gap-14 px-5 py-20 sm:px-8 md:py-28 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div className="space-y-7">
          <Eyebrow>Feature flags for informed releases</Eyebrow>
          <h1 className="text-4xl leading-[1.02] md:text-6xl">
            Know what your release will affect.
          </h1>
          <p className="max-w-xl text-xl leading-relaxed text-muted-foreground">
            Define your audience, see the exposure your rollout creates, and understand how
            targeting or rollout changes affect it — before you make the change.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink to="/register" variant="solid">Try flags.dev</ButtonLink>
            <ButtonLink href={REPO_URL} variant="outline">
              View on GitHub
            </ButtonLink>
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            release → audience → projected exposure
          </p>
        </div>

        {/* Impact preview card */}
        <div className="surface-ink space-y-6 rounded-xl border border-border p-6 shadow-2xl sm:p-7">
          <div className="flex items-center justify-between">
            <MonoValue className="text-sm font-semibold">{FLAG_KEY}</MonoValue>
            <span className="label-mono font-bold text-highlight">impact preview</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {DIMENSIONS.map((d) => (
              <span
                key={d.id}
                className="rounded-full border border-border bg-surface px-3 py-1 font-mono text-xs text-muted-foreground"
              >
                {d.chip}
              </span>
            ))}
          </div>

          <div className="space-y-3">
            <div className="flex items-baseline justify-between font-mono text-xs text-muted-foreground">
              <span>{BASELINE_ROLLOUT}% rollout</span>
              <span className="tabular">{formatFull(HERO_STATE.eligible)} eligible</span>
            </div>
            <AudienceGrid rollout={BASELINE_ROLLOUT} flagKey={FLAG_KEY} />
            <p className="font-mono text-xs text-muted-foreground">
              each square is a bucket · a user always lands in the same one
            </p>
          </div>

          <div className="border-t border-border pt-6">
            <p className="font-display text-6xl font-black leading-none tracking-tight text-highlight">
              {formatCompact(exposure)}
            </p>
            <p className="label-mono mt-2">projected exposure</p>
          </div>

          <dl className="space-y-2 border-t border-border pt-4 font-mono text-xs">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Enterprise affected</dt>
              <dd className="tabular font-medium">{HERO_STATE.enterpriseExposure}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Rule conflicts</dt>
              <dd className="tabular font-medium text-conflict">{HERO_STATE.conflicts}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
