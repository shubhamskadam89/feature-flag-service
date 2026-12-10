import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeToggle } from './ThemeToggle';
import { applyTheme } from '../lib/theme';

describe('ThemeToggle', () => {
  it('toggles theme, storage and label', () => {
    localStorage.clear();
    applyTheme('dark');
    render(<ThemeToggle />);
    const btn = screen.getByRole('button', { name: 'Switch to light theme' });
    fireEvent.click(btn);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
    expect(btn.getAttribute('aria-label')).toBe('Switch to dark theme');
  });
});
