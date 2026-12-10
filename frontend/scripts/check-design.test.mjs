import { test } from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { checkSource, checkContrast, checkSurfaceBlocks, checkInverseStateContrast, inverseStateRatios, THEME_TOKENS } from './check-design.mjs';

const rules = (src) => checkSource(src, 'x.tsx').map(f => f.rule);

test('flags raw hex', () => assert.deepEqual(rules('<p className="text-[#131311]">'), ['raw-color']));
test('flags hex inside template literal', () => assert.deepEqual(rules('style={{ background: `linear-gradient(#c6fd50 ${p}%)` }}'), ['raw-color']));
test('flags rgba()', () => assert.deepEqual(rules('style={{ color: "rgba(0,0,0,0.5)" }}'), ['raw-color']));
test('ignores in-page anchors that look like hex', () => assert.deepEqual(rules('<a href="#add">x</a><Link to="#bad">y</Link>'), []));
test('ignores numeric HTML entities', () => assert.deepEqual(rules('<div>&#123; x &#125;</div>'), []));
test('flags tiny px font', () => assert.deepEqual(rules('className="text-[9px]"'), ['arbitrary-text-size']));
test('flags var color', () => assert.deepEqual(rules('className="text-[var(--color-lime)]"'), ['arbitrary-var-color']));
test('flags rounded-2xl', () => assert.deepEqual(rules('className="rounded-2xl"'), ['banned-radius']));
test('flags arbitrary spacing', () => assert.deepEqual(rules('className="p-[10px] gap-[3px]"'), ['arbitrary-spacing', 'arbitrary-spacing']));
test('flags bg-white', () => assert.deepEqual(rules('className="bg-white"'), ['bg-white']));
test('flags off-scale text', () => assert.deepEqual(rules('className="text-lg"'), ['off-scale-text']));
test('flags multi-line img without alt', () => assert.deepEqual(rules('<img\n  src="a.png"\n/>'), ['img-alt']));
test('accepts img with empty alt', () => assert.deepEqual(rules('<img src="a.png" alt="" />'), []));
test('flags buzzword copy', () => assert.deepEqual(rules('<h1>Seamless releases</h1>'), ['banned-copy']));
test('passes clean tokens', () => assert.deepEqual(rules('className="text-muted-text bg-surface rounded-xl text-label px-4"'), []));

test('reports file, line and match', () => {
  const [f] = checkSource('const a = 1;\n<img\n  src="a.png"\n/>', 'src/A.tsx');
  assert.equal(f.file, 'src/A.tsx');
  assert.equal(f.line, 2);
  assert.match(f.match, /^<img/);
  const [g] = checkSource('ok\n  className="bg-white"', 'src/B.tsx');
  assert.deepEqual(g, { file: 'src/B.tsx', line: 2, rule: 'bg-white', match: 'bg-white' });
});

test('data-alt is not an alt attribute', () => assert.deepEqual(rules('<img data-alt="x" src="a"/>'), ['img-alt']));
test('flags per-corner banned radius', () => assert.deepEqual(rules('className="rounded-t-2xl"'), ['banned-radius']));
test('allows per-corner radius below 2xl', () => assert.deepEqual(rules('className="rounded-t-xl"'), []));
test('accepts img with data-alt and alt', () => assert.deepEqual(rules('<img data-alt="x" alt="y" src="a"/>'), []));
test('flags decimal arbitrary text size', () => assert.deepEqual(rules('className="text-[0.8rem]"'), ['arbitrary-text-size']));
const PALETTE = `:root {
  --background: #1c1b22;
  --surface: #25242d;
  --surface-sunken: #17161c;
  --surface-sidebar: #141318;
  --surface-inverse: #25242d;
  --border: #3d3b47;
  --foreground: #ece9f2;
  --muted-foreground: #a9a6b4;
  --brand: #7a6a92;
  --brand-foreground: #b3a6c9;
  --highlight: #d4a84b;
  --highlight-foreground: #d4a84b;
  --on-highlight: #1c1b22;
  --ring: #d4a84b;
  --control-off: #74717f;
  --destructive: #e8a0a0;
  --inverse-foreground: #ece9f2;
  --inverse-muted: #a9a6b4;
  --inverse-highlight: #d4a84b;
}

[data-theme="light"] {
  --background: #fffdf6;
  --surface: #fffdf6;
  --surface-sunken: #f3f2ea;
  --surface-sidebar: #1f3d2f;
  --surface-inverse: #1f3d2f;
  --border: #e4e2d8;
  --foreground: #1b2a22;
  --muted-foreground: #5d6a62;
  --brand: #2f6b4f;
  --brand-foreground: #1f4d3a;
  --highlight: #e8735a;
  --highlight-foreground: #b84a33;
  --on-highlight: #1b2a22;
  --ring: #b84a33;
  --control-off: #7d8a82;
  --destructive: #a3271f;
  --inverse-foreground: #fffdf6;
  --inverse-muted: #b5c4ba;
  --inverse-highlight: #f2a08e;
}
`;

test('full palette passes', () => assert.deepEqual(checkContrast(PALETTE), []));
test('exports exactly the 19 theme tokens', () =>
  assert.deepEqual(THEME_TOKENS, [
    '--background', '--surface', '--surface-sunken', '--surface-sidebar', '--surface-inverse', '--border',
    '--foreground', '--muted-foreground', '--brand', '--brand-foreground', '--highlight', '--highlight-foreground',
    '--on-highlight', '--ring', '--control-off', '--destructive', '--inverse-foreground', '--inverse-muted',
    '--inverse-highlight',
  ]));
test('light block falls back to :root for a missing token', () => {
  const f = checkContrast(':root{--background:#fffdf6;}\n[data-theme="light"]{--foreground:#f0f0f0;}');
  const hit = f.find((x) => /^\[data-theme="light"\] --foreground on --background /.test(x.match));
  assert.ok(hit);
  assert.equal(hit.line, 2);
});
test('no light block means no missing-token findings', () => {
  const f = checkContrast(':root{--background:#1c1b22;--foreground:#2a2930;}');
  assert.ok(!f.some((x) => /is missing/.test(x.match)));
});
test('parses hex tokens', () => {
  const f = checkContrast(':root{--background:#1c1b22;--foreground:#2a2930;}');
  assert.ok(f.some((x) => /:root --foreground on --background/.test(x.match)));
});
test('light block value is checked on its own', () => {
  const f = checkContrast(PALETTE.replace('--muted-foreground: #5d6a62', '--muted-foreground: #9aa39e'));
  assert.ok(f.length >= 1);
  assert.ok(f.every((x) => /^\[data-theme="light"\] --muted-foreground on /.test(x.match)));
  assert.ok(f.some((x) => /on --background/.test(x.match)));
});
test('light block missing a token is reported', () => {
  const f = checkContrast(PALETTE.replace(/\s*--brand: #2f6b4f;/, ''));
  assert.ok(f.some((x) => /\[data-theme="light"\] is missing --brand/.test(x.match)));
});
test('control-off uses the 3:1 bar', () => {
  const f = checkContrast(PALETTE.replace('--control-off: #74717f', '--control-off: #4a4754'));
  assert.ok(f.length >= 1);
  assert.ok(f.every((x) => /^:root --control-off on .*needs 3:1/.test(x.match)));
});
test('on-highlight is checked on highlight', () => {
  const f = checkContrast(PALETTE.replace('--on-highlight: #1c1b22', '--on-highlight: #8a7a50'));
  assert.ok(f.some((x) => /--on-highlight on --highlight/.test(x.match)));
});
test('unparseable theme token is reported', () => {
  const f = checkContrast(PALETTE.replace('--foreground: #ece9f2', '--foreground: var(--x)'));
  assert.ok(f.some((x) => /:root --foreground is unparseable/.test(x.match)));
});
test('flags banned imports', () => {
  assert.deepEqual(rules("import { gsap } from 'gsap';"), ['banned-import']);
  assert.deepEqual(rules('import X from "react-bits/text";'), ['banned-import']);
  assert.deepEqual(rules("import A from '@aceternity/ui';"), ['banned-import']);
  assert.deepEqual(rules("const m = await import('animate-ui');"), ['banned-import']);
});
test('flags side-effect and require imports', () => {
  assert.deepEqual(rules("import 'gsap';"), ['banned-import']);
  assert.deepEqual(rules("import 'animate-ui/styles.css';"), ['banned-import']);
  assert.deepEqual(rules("const g = require('gsap');"), ['banned-import']);
});
test('allows packages that only share a prefix', () => assert.deepEqual(rules("import x from 'gsap-trial';"), []));
test('allows motion imports', () => assert.deepEqual(rules("import { motion } from 'motion/react';"), []));
test('flags img without alt after an arrow prop', () => assert.deepEqual(rules('<img src={s} onLoad={() => f()} />'), ['img-alt']));
test('accepts img with alt after an arrow prop', () => assert.deepEqual(rules('<img onLoad={() => f()} alt="" />'), []));

const indexCss = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
test('index.css passes contrast', () => assert.deepEqual(checkContrast(indexCss), []));
test('index.css surface-* blocks only re-scope tokens via var()/color-mix()', () =>
  assert.deepEqual(checkSurfaceBlocks(indexCss), []));
test('surface blocks may override tokens with var() and color-mix()', () =>
  assert.deepEqual(
    checkSurfaceBlocks(`.surface-ink {
  background-color: var(--surface-inverse);
  /* comment: #fff is fine here */
  --foreground: var(--inverse-foreground);
  --border: color-mix(in oklab, var(--inverse-foreground) 14%, transparent);
}`),
    [],
  ));
test('surface blocks may not use literal colours', () => {
  const findings = checkSurfaceBlocks(`.surface-ink {
  --foreground: var(--inverse-foreground);
  --surface: oklch(0.235 0.004 91.2);
  color: #fffdf6;
}`);
  assert.deepEqual(findings.map((f) => [f.line, f.rule]), [[3, 'surface-token'], [4, 'surface-token']]);
  assert.match(findings[0].match, /^\.surface-ink --surface: oklch/);
});
test('reduced motion covers loops', () => {
  const block = indexCss.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/);
  assert.ok(block, 'reduced-motion block not found');
  for (const cls of ['.animate-pulse', '.animate-ping', '.animate-fade-up', '.animate-spin', '.animate-bounce']) {
    assert.ok(new RegExp(`${cls.replace('.', '\\.')}\\b(?!-)`).test(block[1]), `${cls} missing`);
  }
});

test('every raw var() used in components is declared in index.css', () => {
  const srcDir = fileURLToPath(new URL('../src', import.meta.url));
  const tsx = readdirSync(srcDir, { recursive: true })
    .filter((f) => f.endsWith('.tsx'))
    .map((f) => readFileSync(join(srcDir, f), 'utf8'));
  const used = new Set(tsx.flatMap((src) => [...src.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1])));
  const missing = [...used]
    .filter((name) => !name.startsWith('--color-'))
    // Radix sets --radix-* on its own elements at runtime.
    .filter((name) => !name.startsWith('--radix-'))
    .filter((name) => !new RegExp(`(?<![\\w-])${name}\\s*:`).test(indexCss))
    .sort();
  assert.deepEqual(missing, []);
});

// State colours (conflict, caution) as text on the inverse panel and its re-scoped panels.
test('index.css: every text token reaches 4.5:1 inside .surface-ink in both themes', () =>
  assert.deepEqual(checkInverseStateContrast(indexCss), []));
test('inverse state contrast reports the ratios it computed', () => {
  const ratios = inverseStateRatios(indexCss);
  assert.deepEqual(
    [...new Set(ratios.map((r) => r.theme))].sort(),
    [':root', '[data-theme="light"]'],
  );
  assert.equal(ratios.length, 2 * 5 * 3);
  for (const r of ratios) assert.ok(r.ratio >= 4.5, `${r.theme} ${r.fg} on ${r.bg} is ${r.ratio.toFixed(2)}`);
});
const STATE = ['--conflict', '--caution'];
const INK_FIXTURE = (conflict) => `:root {
  --conflict: oklch(0.7 0.16 22);
  --caution: oklch(0.78 0.14 74);
  --surface-inverse: #25242d;
  --inverse-foreground: #ece9f2;
}
[data-theme="light"] {
  --surface-inverse: #1f3d2f;
  --inverse-foreground: #fffdf6;
}
.surface-ink {
  --surface: color-mix(in oklab, var(--inverse-foreground) 6%, var(--surface-inverse));
  --surface-sunken: color-mix(in oklab, black 25%, var(--surface-inverse));
  ${conflict}
}`;
test('flags the global conflict token on the light inverse panel', () => {
  const findings = checkInverseStateContrast(INK_FIXTURE(''), 'f', STATE);
  assert.ok(findings.length > 0);
  assert.ok(findings.every((f) => f.rule === 'contrast' && /\[data-theme="light"\] \.surface-ink --conflict/.test(f.match)));
});
test('accepts a lightened conflict inside .surface-ink', () =>
  assert.deepEqual(checkInverseStateContrast(INK_FIXTURE('--conflict: color-mix(in oklab, oklch(0.7 0.16 22) 75%, white);'), 'f', STATE), []));
test('reports a self-referencing token instead of resolving it', () => {
  const findings = checkInverseStateContrast(INK_FIXTURE('--conflict: color-mix(in oklab, var(--conflict) 75%, white);'), 'f', STATE);
  assert.ok(findings.some((f) => /cycle/.test(f.match)));
});

test('flags a theme token that is not re-scoped inside .surface-ink', () => {
  const broken = indexCss.replace(/^\s*--muted-foreground: var\(--inverse-muted\);\n/m, '');
  assert.notEqual(broken, indexCss);
  const findings = checkInverseStateContrast(broken);
  assert.ok(findings.some((f) => /--muted-foreground/.test(f.match)));
});

test('index.css no longer declares the legacy colour aliases', () => {
  const legacy = /--(?:color-)?(?:lime|ink|cream|sand|surface-subtle|line|line-strong|secondary-text|muted-text)\s*:/;
  assert.equal(legacy.exec(indexCss), null);
});

test('checkSurfaceBlocks flags a literal colour inside color-mix()', () => {
  for (const lit of ['#fff', 'oklch(0.9 0 0)', 'rgb(1 2 3)', 'hsl(0 0% 50%)']) {
    const findings = checkSurfaceBlocks(`.surface-ink {\n  --border: color-mix(in oklab, ${lit} 10%, transparent);\n}`);
    assert.equal(findings.length, 1, lit);
  }
  assert.deepEqual(checkSurfaceBlocks('.surface-ink {\n  --border: color-mix(in oklab, white 10%, var(--x));\n}'), []);
});
