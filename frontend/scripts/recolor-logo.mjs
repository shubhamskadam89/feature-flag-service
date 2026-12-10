// Recolours the flags.dev logo sources into the theme palettes.
// Usage: npm run logo   (reads assets/source/*.png, writes public/ and assets/)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';

export const PALETTES = {
  dark: { mark: '#ece9f2', accent: '#d4a84b' },
  light: { mark: '#1f3d2f', accent: '#e8735a' },
};

const LIME_SATURATION = 0.68; // HSV saturation of the source lime #c6fd50
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];

const clamp01 = (v) => Math.min(1, Math.max(0, v));

// Rec.709-weighted luma on the gamma-encoded values, 0..1. Anti-aliasing in the
// sources was composited in sRGB space, so this undoes it linearly: a 50% edge
// pixel of black ink on white reads as ink 0.5.
const luma = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

function hueSat([r, g, b]) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const s = max === 0 ? 0 : d / max;
  if (d === 0) return { h: 0, s };
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  return { h: h < 0 ? h + 360 : h, s };
}

export function classifyPixel([r, g, b, a], bg) {
  const srcAlpha = a / 255;
  const { h, s } = hueSat([r, g, b]);
  if (h >= 50 && h <= 110 && s > 0.35) {
    return { kind: 'accent', alpha: Math.min(1, s / LIME_SATURATION) * srcAlpha };
  }
  const lb = luma(bg);
  const ink = clamp01(Math.abs(luma([r, g, b]) - lb) / Math.max(lb, 1 - lb));
  return { kind: 'mark', alpha: ink * srcAlpha };
}

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// The source's background: its top-left pixel. A transparent top-left means the
// background is transparency itself, so ink is measured against the opposite of
// the artwork's average brightness (white behind dark ink, black behind light).
function backgroundOf(png) {
  const { data } = png;
  if (data[3] > 0) return [data[0], data[1], data[2]];
  let sum = 0;
  let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    sum += luma([data[i], data[i + 1], data[i + 2]]);
    n++;
  }
  return n === 0 || sum / n < 0.5 ? WHITE : BLACK;
}

export function recolor(png, palette, opts = {}) {
  const bg = backgroundOf(png);
  const colours = { mark: hexToRgb(palette.mark), accent: hexToRgb(palette.accent) };
  const flat = opts.flatten ? hexToRgb(opts.flatten) : null;
  const out = new PNG({ width: png.width, height: png.height });
  const { data } = png;
  const pixels = [];
  // Source ink is rarely pure black or white (the light sources use navy), so
  // mark alpha is normalised per image so the body of the mark is fully solid.
  // The reference is the median of the strong ink (>= 0.5), not the max: a few
  // near-black specks would otherwise set the max and leave the body at ~0.93.
  // Falls back to the max when an image has no strong ink.
  let maxInk = 0;
  const strong = [];
  for (let i = 0; i < data.length; i += 4) {
    const px = classifyPixel([data[i], data[i + 1], data[i + 2], data[i + 3]], bg);
    pixels.push(px);
    if (px.kind !== 'mark' || data[i + 3] === 0) continue;
    const ink = px.alpha / (data[i + 3] / 255);
    maxInk = Math.max(maxInk, ink);
    if (ink >= 0.5) strong.push(ink);
  }
  strong.sort((a, b) => a - b);
  const fullInk = strong.length ? strong[Math.floor((strong.length - 1) / 2)] : maxInk;
  for (let i = 0; i < data.length; i += 4) {
    const px = pixels[i / 4];
    const alpha = px.kind === 'mark' && fullInk > 0 ? Math.min(1, px.alpha / fullInk) : px.alpha;
    const c = colours[px.kind];
    if (flat) {
      for (let k = 0; k < 3; k++) out.data[i + k] = Math.round(c[k] * alpha + flat[k] * (1 - alpha));
      out.data[i + 3] = 255;
    } else {
      out.data.set(alpha > 0 ? c : BLACK, i);
      out.data[i + 3] = Math.round(alpha * 255);
    }
  }
  return out;
}

function run(root) {
  const sourceDir = join(root, 'assets', 'source');
  const read = (file) => PNG.sync.read(readFileSync(join(sourceDir, file)));
  const write = (path, png) => {
    writeFileSync(path, PNG.sync.write(png));
    console.log(`wrote ${path.slice(root.length + 1)}`);
  };
  const themed = (file, outFor) => {
    const src = read(file);
    for (const theme of ['dark', 'light']) write(outFor(theme), recolor(src, PALETTES[theme]));
  };

  themed('logo.png', (t) => join(root, 'public', `logo-on-${t}.png`));
  themed('mark.png', (t) => join(root, 'public', `mark-on-${t}.png`));
  write(join(root, 'public', 'favicon.png'), recolor(read('favicon.png'), PALETTES.dark, { flatten: '#1c1b22' }));

  const special = new Set(['logo.png', 'mark.png', 'favicon.png']);
  for (const file of readdirSync(sourceDir).sort()) {
    if (!file.endsWith('.png') || special.has(file)) continue;
    const name = basename(file, '.png');
    themed(file, (t) => join(root, 'assets', `${name} (on ${t}).png`));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  run(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
}
