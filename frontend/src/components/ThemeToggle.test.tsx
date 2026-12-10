import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { ThemeToggle } from './ThemeToggle';
import { applyTheme } from '../lib/theme';

describe('ThemeToggle', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    applyTheme('dark');
  });

  it('toggles theme, storage and label', async () => {
    localStorage.clear();
    applyTheme('dark');
    render(<ThemeToggle />);
    const btn = screen.getByRole('button', { name: 'Switch to light theme' });
    fireEvent.click(btn);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
    await waitFor(() => expect(btn.getAttribute('aria-label')).toBe('Switch to dark theme'));
  });

  it('keeps every mounted toggle in sync', async () => {
    localStorage.clear();
    applyTheme('dark');
    render(
      <>
        <ThemeToggle />
        <ThemeToggle />
      </>,
    );
    const [first, second] = screen.getAllByRole('button', { name: 'Switch to light theme' });
    fireEvent.click(first);
    await waitFor(() => expect(second.getAttribute('aria-label')).toBe('Switch to dark theme'));
    expect(first.getAttribute('aria-label')).toBe('Switch to dark theme');

    // The previously stale toggle now flips back to dark on its first click.
    fireEvent.click(second);
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    await waitFor(() => expect(first.getAttribute('aria-label')).toBe('Switch to light theme'));
  });
});
