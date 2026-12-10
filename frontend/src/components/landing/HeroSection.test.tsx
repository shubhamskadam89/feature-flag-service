import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, cleanup, screen, act, fireEvent } from '@testing-library/react';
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

describe('HeroSection live card', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const lit = () =>
    [...screen.getByRole('img', { name: /rollout buckets/i }).querySelectorAll('[data-on="true"]')].length;

  it('ramps the rollout to the next stage and lights more buckets', () => {
    render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    );
    expect(lit()).toBe(15);
    act(() => vi.advanceTimersByTime(3200));
    expect(lit()).toBe(25);
    expect(screen.getByText('25%')).toBeTruthy();
  });

  it('holds the stage while the card is hovered', () => {
    render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    );
    const card = screen.getByRole('img', { name: /rollout buckets/i }).closest('.surface-ink') as HTMLElement;
    fireEvent.mouseEnter(card);
    act(() => vi.advanceTimersByTime(10_000));
    expect(lit()).toBe(15);
  });
});
