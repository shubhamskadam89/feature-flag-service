import { useEffect, useRef, useState } from "react";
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
const ALL_DIMENSIONS = DIMENSIONS.map((d) => d.id);

/** The card ramps a release through these stages, then starts over. */
const HERO_STAGES = [5, BASELINE_ROLLOUT, 25, 50];
const HERO_STAGE_MS = 3200;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Eases from the value on screen to each new target. Jumps when motion is reduced. */
function useAnimatedNumber(target: number, still: boolean, duration = 1200) {
  const [value, setValue] = useState(still ? target : 0);
  const shown = useRef(value);

  useEffect(() => {
    if (still) return;
    const from = shown.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const next = Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3)));
      shown.current = next;
      setValue(next);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, still, duration]);

  return still ? target : value;
}

export function HeroSection() {
  const [still] = useState(prefersReducedMotion);
  const [stage, setStage] = useState(HERO_STAGES.indexOf(BASELINE_ROLLOUT));
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (still || paused) return;
    const id = window.setInterval(() => setStage((s) => (s + 1) % HERO_STAGES.length), HERO_STAGE_MS);
    return () => window.clearInterval(id);
  }, [still, paused]);

  const rollout = HERO_STAGES[stage];
  const state = computeRelease(ALL_DIMENSIONS, rollout);
  const exposure = useAnimatedNumber(state.exposure, still);

  return (
    <section id="top" className="surface-cream pt-16">
      <div className="mx-auto grid w-full max-w-6xl gap-14 px-5 py-20 sm:px-8 md:py-28 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div className="space-y-7">
          <Eyebrow>Open-source feature flags</Eyebrow>
          <h1 className="text-4xl leading-[1.02] md:text-6xl">
            Know what your release will affect.
          </h1>
          <p className="max-w-xl text-xl leading-relaxed text-muted-foreground">
            Turn a feature on for a few people first. See exactly who they are, widen it when
            you're sure, and switch it off in a second if you're not.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <ButtonLink to="/register" variant="solid">Try flags.dev</ButtonLink>
            <ButtonLink href={REPO_URL} variant="outline">
              View on GitHub
            </ButtonLink>
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            free · self-hosted · open source
          </p>
        </div>

        {/* Impact preview card. Hovering holds the current stage. */}
        <div
          className="surface-ink space-y-6 rounded-xl border border-border p-6 shadow-2xl sm:p-7"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="flex items-center justify-between">
            <MonoValue className="text-sm font-semibold">{FLAG_KEY}</MonoValue>
            <span className="label-mono flex items-center gap-2 font-bold text-highlight">
              <span aria-hidden className="relative flex size-2">
                {!still && <span className="absolute inline-flex size-full animate-ping rounded-full bg-highlight opacity-75" />}
                <span className="relative inline-flex size-2 rounded-full bg-highlight" />
              </span>
              live preview
            </span>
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
              <span aria-live="polite">
                <span className="font-bold text-highlight">{rollout}%</span> rollout
              </span>
              <span className="tabular">{formatFull(state.eligible)} eligible</span>
            </div>
            <AudienceGrid rollout={rollout} flagKey={FLAG_KEY} live={!still} />
            <p className="font-mono text-xs text-muted-foreground">
              each square is a slice of your users · the same people stay in, every time
            </p>
          </div>

          <div className="border-t border-border pt-6">
            <p className="tabular font-display text-6xl font-black leading-none tracking-tight text-highlight">
              {formatCompact(exposure)}
            </p>
            <p className="label-mono mt-2">people who'll see it</p>
          </div>

          <dl className="space-y-2 border-t border-border pt-4 font-mono text-xs">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Enterprise customers affected</dt>
              <dd className="tabular font-medium">{state.enterpriseExposure}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Rule conflicts</dt>
              <dd className="tabular font-medium text-conflict">{state.conflicts}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
