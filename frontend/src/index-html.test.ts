import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');

function inlineScript(): string {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const bootstrap = scripts.find((body) => body.includes("localStorage.getItem('theme')"));
  if (bootstrap === undefined) throw new Error('no inline theme bootstrap <script> in index.html');
  return bootstrap;
}

function runScript() {
  new Function(inlineScript())();
}

describe('index.html theme bootstrap', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it.each([
    ['light', 'light'],
    ['dark', undefined],
    ['junk', undefined],
  ])('stored %s → data-theme %s', (stored, expected) => {
    localStorage.setItem('theme', stored);
    document.documentElement.removeAttribute('data-theme');
    runScript();
    expect(document.documentElement.dataset.theme).toBe(expected);
  });

  it('runs before any stylesheet or module script', () => {
    const scriptAt = html.indexOf(`<script>${inlineScript()}</script>`);
    expect(scriptAt).toBeGreaterThan(-1);
    const stylesheetAt = html.search(/<link[^>]*rel="stylesheet"/);
    const moduleAt = html.indexOf('<script type="module"');
    expect(stylesheetAt).toBeGreaterThan(-1);
    expect(moduleAt).toBeGreaterThan(-1);
    expect(scriptAt).toBeLessThan(stylesheetAt);
    expect(scriptAt).toBeLessThan(moduleAt);
  });

  it('survives a throwing localStorage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    document.documentElement.removeAttribute('data-theme');
    expect(() => runScript()).not.toThrow();
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
});
