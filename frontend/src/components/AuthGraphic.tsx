import React from 'react';
import { RolloutDots } from '@/components/ui/rollout-dots';
import { NumberTicker } from '@/components/ui/number-ticker';
import { StatusDot } from '@/components/ui/status-dot';

const percent = (n: number) => `${Math.round(n)}%`;

/** A still example of a percentage rollout: what the product does, without fake live data. */
export const AuthGraphic: React.FC = () => (
  <div className="surface-ink flex h-full flex-col justify-center gap-8 p-10 lg:p-16">
    <div className="space-y-2">
      <p className="label-mono">Example rollout</p>
      <p className="font-mono text-sm text-foreground">checkout-v2 · production</p>
    </div>

    <RolloutDots percentage={25} className="max-w-xs gap-2" />

    <div className="flex items-end gap-6">
      <div>
        <NumberTicker value={25} format={percent} className="font-display text-4xl font-black text-highlight" />
        <p className="mt-1 text-sm text-muted-foreground">of users see the new checkout</p>
      </div>
      <StatusDot status="partial" label="Ramping" className="mb-1 text-muted-foreground" />
    </div>

    <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
      The same users stay in the rollout as it grows, so nobody flips between versions.
    </p>
  </div>
);

export default AuthGraphic;
