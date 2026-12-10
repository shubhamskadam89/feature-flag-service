import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SRC = resolve(process.cwd(), 'src');
const css = readFileSync(join(SRC, 'index.css'), 'utf8');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return /\.tsx$/.test(name) && !/\.test\.tsx$/.test(name) ? [path] : [];
  });
}

/** True when index.css defines `name` as a plain class or a Tailwind @utility. */
function isDefined(name: string): boolean {
  const escaped = name.replace(/[-]/g, '\\-');
  return new RegExp(`(^|[\\s,}])\\.${escaped}\\s*[{,]|@utility\\s+${escaped}\\s*\\{`, 'm').test(css);
}

describe('index.css section surfaces', () => {
  it.each(['surface-cream', 'surface-sand', 'surface-ink', 'surface-ink-card'])('defines %s', (name) => {
    expect(isDefined(name)).toBe(true);
  });

  it('defines every surface-* class used in the .tsx sources', () => {
    const used = new Set<string>();
    for (const file of tsxFiles(SRC)) {
      // Class-like tokens only: not preceded by a word char, '-', '(' or ':' (so
      // bg-surface-sunken, var(--surface) and light:surface-x are not counted twice).
      for (const m of readFileSync(file, 'utf8').matchAll(/(?<![\w\-(:[])surface-[a-z]+(?:-[a-z]+)*/g)) {
        used.add(m[0]);
      }
    }
    expect(used.size).toBeGreaterThan(0);
    expect([...used].filter((name) => !isDefined(name))).toEqual([]);
  });

  it('re-scopes the theme tokens inside .surface-ink', () => {
    const body = css.match(/(?:\.|@utility\s+)surface-ink\s*\{([^}]*)\}/)?.[1] ?? '';
    for (const token of ['--foreground', '--muted-foreground', '--highlight', '--border', '--surface', '--surface-sunken']) {
      expect(body).toMatch(new RegExp(`${token}\\s*:`));
    }
  });
});
