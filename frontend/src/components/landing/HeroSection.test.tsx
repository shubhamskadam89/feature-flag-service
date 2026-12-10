import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HeroSection } from './HeroSection';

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

  function card() {
    const { container } = render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    );
    const photo = container.querySelector('img[src$="earth-hero-card-bg.jpg"]') as HTMLImageElement;
    return { photo, scrim: photo.nextElementSibling as HTMLElement, panel: photo.parentElement as HTMLElement };
  }

  it('shows the earth photo in both themes', () => {
    const { photo, panel } = card();
    expect(photo.className.split(/\s+/)).not.toContain('light:hidden');
    expect(panel.className.split(/\s+/)).toContain('surface-ink');
  });

  it('uses a black scrim in dark and a forest gradient in light', () => {
    const classes = card().scrim.className.split(/\s+/);
    expect(classes).toContain('bg-black/80');
    for (const c of [
      'light:bg-transparent',
      'light:bg-linear-to-r',
      'light:from-surface-inverse/95',
      'light:via-surface-inverse/95',
      'light:via-60%',
      'light:to-surface-inverse/60',
    ]) {
      expect(classes).toContain(c);
    }
    expect(classes).not.toContain('light:hidden');
  });

  it('puts a light-theme backplate behind text over the lighter end of the gradient', () => {
    const { panel } = card();
    const byText = (re: RegExp) =>
      [...panel.querySelectorAll('span, dd')].find((el) => el.children.length === 0 && re.test(el.textContent ?? '')) as HTMLElement;
    const plated = [
      byText(/^impact preview$/),
      byText(/eligible$/),
      ...panel.querySelectorAll('dd'),
      ...[...panel.querySelectorAll('span')].filter((el) => /^(India|PRO plan|Android)$/.test(el.textContent ?? '')),
    ] as HTMLElement[];
    expect(plated.length).toBe(7);
    for (const el of plated) expect(el.className.split(/\s+/)).toContain('light:bg-surface-inverse/90');
  });
});
