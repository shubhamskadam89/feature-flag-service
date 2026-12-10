import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { EvaluationResultView } from './EvaluationResultView';
import { BulkEvaluationResultView } from './BulkEvaluationResultView';
import { describeReason } from './reason';
import type { EvaluationResult } from '../../types';

afterEach(cleanup);

const rollout = {
  key: 'checkout-v2',
  enabled: true,
  reason: { type: 'PERCENTAGE_ROLLOUT', rolloutPercentage: 25, bucket: 120_000, threshold: 250_000 },
} as EvaluationResult;

describe('describeReason', () => {
  it('names each reason in plain words', () => {
    expect(describeReason({ type: 'STATIC' })).toBe('Flag state in this environment');
    expect(describeReason({ type: 'PERCENTAGE_ROLLOUT', rolloutPercentage: 25 })).toBe('Percentage rollout at 25%');
    expect(describeReason(undefined)).toBe('Unknown reason');
  });
});

describe('EvaluationResultView', () => {
  it('explains a rollout decision with the bucket comparison', () => {
    render(<EvaluationResultView result={rollout} contextKey="user-123" environmentId="e1" />);
    expect(screen.getByText('Percentage rollout at 25%')).toBeTruthy();
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe(
      'Bucket 120,000 of 1,000,000; users below 250,000 get the flag',
    );
    expect(screen.getByText(/inside the rollout/)).toBeTruthy();
  });
});

describe('BulkEvaluationResultView', () => {
  it('summarises how many flags are on', () => {
    const off = { key: 'dark-mode', enabled: false, reason: { type: 'STATIC' } } as EvaluationResult;
    render(<BulkEvaluationResultView results={[rollout, off]} contextKey="user-123" />);
    expect(screen.getByText(/gets 1 of 2 flags/)).toBeTruthy();
    expect(screen.getAllByRole('row')).toHaveLength(3);
  });
});
