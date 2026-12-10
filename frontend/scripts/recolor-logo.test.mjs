import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import { classifyPixel, recolor, PALETTES } from './recolor-logo.mjs';

const WHITE = [255, 255, 255], NAVY = [17, 24, 39];

test('background becomes transparent', () => assert.ok(classifyPixel([255, 255, 255, 255], WHITE).alpha <= 0.02));
test('dark ink on light source is solid mark', () => {
  const p = classifyPixel([19, 19, 17, 255], WHITE);
  assert.equal(p.kind, 'mark');
  assert.ok(p.alpha >= 0.9);
});
test('lime is accent', () => {
  const p = classifyPixel([198, 253, 80, 255], WHITE);
  assert.equal(p.kind, 'accent');
  assert.ok(p.alpha >= 0.9);
});
test('anti-aliased edge keeps partial alpha', () => {
  const p = classifyPixel([128, 128, 128, 255], WHITE);
  assert.ok(p.alpha > 0.35 && p.alpha < 0.65);
});
test('dark-background source: white is mark, navy is transparent', () => {
  assert.ok(classifyPixel([255, 255, 255, 255], NAVY).alpha >= 0.9);
  assert.ok(classifyPixel([...NAVY, 255], NAVY).alpha <= 0.02);
});
test('transparent source pixel stays transparent', () => assert.equal(classifyPixel([0, 0, 0, 0], WHITE).alpha, 0));

function png(pixels) {
  const p = new PNG({ width: pixels.length, height: 1 });
  pixels.forEach((px, i) => p.data.set(px, i * 4));
  return p;
}

test('recolor writes palette colours with the classified alpha', () => {
  const out = recolor(png([[255, 255, 255, 255], [19, 19, 17, 255], [198, 253, 80, 255]]), PALETTES.dark);
  assert.equal(out.data[3], 0);
  assert.deepEqual([...out.data.slice(4, 7)], [0xec, 0xe9, 0xf2]);
  assert.ok(out.data[7] >= 230);
  assert.deepEqual([...out.data.slice(8, 11)], [0xd4, 0xa8, 0x4b]);
});

test('transparent-background source treats transparency as the background', () => {
  const out = recolor(png([[0, 0, 0, 0], [19, 19, 17, 255]]), PALETTES.light);
  assert.equal(out.data[3], 0);
  assert.ok(out.data[7] >= 230);
});

test('flatten composites over a solid colour', () => {
  const out = recolor(png([[255, 255, 255, 255], [19, 19, 17, 255]]), PALETTES.dark, { flatten: '#1c1b22' });
  assert.deepEqual([...out.data.slice(0, 4)], [0x1c, 0x1b, 0x22, 255]);
  assert.equal(out.data[7], 255);
});

test('mark ink is normalised so the darkest source pixel is solid', () => {
  const out = recolor(png([[255, 255, 255, 255], [17, 24, 39, 255], [136, 140, 147, 255]]), PALETTES.dark);
  assert.equal(out.data[3], 0);
  assert.equal(out.data[7], 255);
  assert.ok(out.data[11] > 100 && out.data[11] < 155);
});

test('normalisation leaves accent alpha unchanged', () => {
  const out = recolor(png([[255, 255, 255, 255], [128, 128, 128, 255], [198, 253, 80, 255]]), PALETTES.dark);
  assert.equal(out.data[7], 255);
  assert.equal(out.data[11], 255);
});

test('a near-black speck does not stop the body of the mark being solid', () => {
  const body = Array.from({ length: 9 }, () => [17, 24, 39, 255]);
  const out = recolor(png([[255, 255, 255, 255], ...body, [0, 0, 0, 255]]), PALETTES.light);
  for (let i = 1; i <= 10; i++) assert.equal(out.data[i * 4 + 3], 255);
});
