import { describe, it, expect } from 'vitest';
import { applyTheme, getStoredTheme, saveTheme } from './theme';

describe('theme', () => {
  it('only exact "light" is light', () => {
    for (const v of [null, '', 'Light', 'dark', 'x']) expect(getStoredTheme({ getItem: () => v })).toBe('dark');
    expect(getStoredTheme({ getItem: () => 'light' })).toBe('light');
  });

  it('throwing storage gives dark', () =>
    expect(getStoredTheme({ getItem: () => { throw new Error('blocked'); } })).toBe('dark'));

  it('saveTheme swallows storage errors', () =>
    expect(() => saveTheme('light', { setItem: () => { throw new Error('quota'); } })).not.toThrow());

  it('applyTheme sets and clears the attribute', () => {
    applyTheme('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    applyTheme('dark');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
});
