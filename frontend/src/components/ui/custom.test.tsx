import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { RolloutDots } from './rollout-dots';
import { RolloutBar } from './rollout-bar';
import { StatusDot } from './status-dot';
import { PageHeader } from './page-header';
import { NumberTicker } from './number-ticker';

afterEach(cleanup);

const onDots = (el: HTMLElement) => el.querySelectorAll('[data-state="on"]').length;

describe('RolloutDots', () => {
  it.each([
    [25, 25, '25% of users'],
    [140, 100, '100% of users'],
    [-5, 0, '0% of users'],
    [33.6, 34, '34% of users'],
    [Number.NaN, 0, '0% of users'],
  ])('percentage %s lights %s of 100 dots', (p, on, label) => {
    render(<RolloutDots percentage={p} />);
    const grid = screen.getByRole('img', { name: label });
    expect(grid.querySelectorAll('[data-slot="rollout-dot"]').length).toBe(100);
    expect(onDots(grid)).toBe(on);
  });

  it('scales to a custom total', () => {
    render(<RolloutDots percentage={50} total={40} />);
    expect(onDots(screen.getByRole('img'))).toBe(20);
  });
});

describe('RolloutBar', () => {
  it('clamps aria-valuenow to 0..100', () => {
    render(<RolloutBar percentage={120} />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
  });
});

describe('StatusDot', () => {
  it('exposes a visible label', () => {
    render(<StatusDot status="partial" label="25% rollout" />);
    expect(screen.getByText('25% rollout')).toBeTruthy();
  });
  it('falls back to a screen-reader status name', () => {
    render(<StatusDot status="off" />);
    expect(screen.getByText('Off')).toBeTruthy();
  });
});

describe('PageHeader', () => {
  it('renders the title as the page heading with actions', () => {
    render(<PageHeader title="Flags" description="All flags" actions={<button>New flag</button>} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Flags' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'New flag' })).toBeTruthy();
  });
});

describe('NumberTicker', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion: reduce'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    }));
    vi.stubGlobal('IntersectionObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() { return []; }
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows the final value at once under reduced motion and follows changes', () => {
    const { rerender } = render(<NumberTicker value={1250} />);
    expect(screen.getByTestId('number-ticker').textContent).toBe('1,250');
    rerender(<NumberTicker value={40} />);
    expect(screen.getByTestId('number-ticker').textContent).toBe('40');
  });

  it('always gives screen readers the final value', () => {
    render(<NumberTicker value={75} format={(n) => `${Math.round(n)}%`} />);
    expect(screen.getByText('75%', { selector: '.sr-only' })).toBeTruthy();
  });
});
