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

  it('uses a black scrim in dark and a 95% forest scrim in light', () => {
    const classes = card().scrim.className.split(/\s+/);
    expect(classes).toContain('bg-black/80');
    expect(classes).toContain('light:bg-surface-inverse/95');
    expect(classes).not.toContain('light:hidden');
  });
});
