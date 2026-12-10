import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HeroSection } from './HeroSection';
import { BASELINE_ROLLOUT } from '../../lib/release-demo';

describe('HeroSection impact-preview card', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  function renderHero() {
    return render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    );
  }

  it('no longer uses the earth photo', () => {
    const { container } = renderHero();
    expect(container.querySelector('img')).toBeNull();
  });

  it('draws one cell per rollout bucket and lights exactly the rollout share', () => {
    renderHero();
    const grid = screen.getByRole('img', { name: /100 rollout buckets/i });
    const cells = grid.querySelectorAll('[data-bucket]');
    expect(cells.length).toBe(100);
    const on = [...cells].filter((c) => c.getAttribute('data-on') === 'true');
    expect(on.length).toBe(BASELINE_ROLLOUT);
    for (const c of on) expect(Number(c.getAttribute('data-bucket'))).toBeLessThan(BASELINE_ROLLOUT);
  });

  it('gives every bucket exactly one cell, scattered rather than in order', () => {
    renderHero();
    const grid = screen.getByRole('img', { name: /100 rollout buckets/i });
    const buckets = [...grid.querySelectorAll('[data-bucket]')].map((c) => Number(c.getAttribute('data-bucket')));
    expect(new Set(buckets).size).toBe(100);
    expect(buckets.slice(0, BASELINE_ROLLOUT).every((b) => b < BASELINE_ROLLOUT)).toBe(false);
  });
});
