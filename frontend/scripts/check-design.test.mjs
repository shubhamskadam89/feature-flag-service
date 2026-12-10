import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { checkSource, checkContrast } from './check-design.mjs';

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

test('contrast fails current muted token', () => {
  const css = ':root{--cream: oklch(0.993 0.011 95.5);--text-muted: oklch(0.6 0.005 91);}';
  assert.equal(checkContrast(css)[0].rule, 'contrast');
});
test('contrast passes 0.53 muted token', () => {
  const css = ':root{--cream: oklch(0.993 0.011 95.5);--text-muted: oklch(0.53 0.005 91);}';
  assert.deepEqual(checkContrast(css), []);
});
test('contrast falls back to :root for the surface background', () => {
  const css = ':root{--sand: oklch(0.958 0.008 95);}\n.surface-sand{--text-muted: oklch(0.6 0.005 91);}';
  const findings = checkContrast(css);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].rule, 'contrast');
  assert.equal(findings[0].line, 2);
});
test('contrast checks surface-ink against --ink and its --surface', () => {
  const css = ':root{--ink: oklch(0.194 0.004 91.2);}\n.surface-ink{--surface: oklch(0.5 0.004 91.2);--text-muted: oklch(0.7 0.004 95);}';
  const findings = checkContrast(css);
  assert.equal(findings.length, 1);
  assert.match(findings[0].match, /--surface/);
});
test('contrast skips pairs whose variables are missing', () => {
  assert.deepEqual(checkContrast('.surface-sand{--text-muted: oklch(0.6 0.005 91);}'), []);
});
test('data-alt is not an alt attribute', () => assert.deepEqual(rules('<img data-alt="x" src="a"/>'), ['img-alt']));
test('flags per-corner banned radius', () => assert.deepEqual(rules('className="rounded-t-2xl"'), ['banned-radius']));
test('allows per-corner radius below 2xl', () => assert.deepEqual(rules('className="rounded-t-xl"'), []));
test('accepts img with data-alt and alt', () => assert.deepEqual(rules('<img data-alt="x" alt="y" src="a"/>'), []));
test('flags decimal arbitrary text size', () => assert.deepEqual(rules('className="text-[0.8rem]"'), ['arbitrary-text-size']));
test('contrast flags a declared but unparseable token instead of falling back to :root', () => {
  const css = ':root{--sand: oklch(0.958 0.008 95);--text-muted: oklch(0.4 0.005 91);}\n.surface-sand{--text-muted: var(--x);}';
  const findings = checkContrast(css);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].rule, 'contrast');
  assert.equal(findings[0].line, 2);
  assert.match(findings[0].match, /\.surface-sand --text-muted.*unparseable/);
});

const indexCss = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
test('index.css passes contrast', () => assert.deepEqual(checkContrast(indexCss), []));
test('reduced motion covers loops', () => {
  const block = indexCss.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/);
  assert.ok(block, 'reduced-motion block not found');
  for (const cls of ['.animate-pulse', '.animate-ping', '.animate-fade-up', '.animate-spin', '.animate-bounce']) {
    assert.ok(new RegExp(`${cls.replace('.', '\\.')}\\b(?!-)`).test(block[1]), `${cls} missing`);
  }
});
