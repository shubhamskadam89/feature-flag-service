// Design guardrail check: flags styling that bypasses the design tokens.
// Usage: node scripts/check-design.mjs [paths...]   (default: src)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const LINE_RULES = [
  // In-page anchors (href="#add") and HTML entities (&#123;) are not colors.
  { rule: 'raw-color', re: /(?<!(?:href|to)="|&)#[0-9a-fA-F]{3,8}\b|rgba?\(/g },
  { rule: 'arbitrary-text-size', re: /text-\[(?:\d*\.)?\d+(px|rem)\]/g },
  { rule: 'arbitrary-var-color', re: /(text|bg|border|ring|fill|stroke)-\[var\(--color-[a-z-]+\)\]/g },
  { rule: 'banned-radius', re: /rounded-(?:[a-z]{1,2}-)?(2xl|3xl)\b/g },
  { rule: 'arbitrary-spacing', re: /\b-?[pm][xytblr]?-\[|\bgap(-[xy])?-\[/g },
  { rule: 'bg-white', re: /\bbg-white\b/g },
  { rule: 'off-scale-text', re: /\btext-(lg|3xl|5xl|7xl|8xl|9xl)\b/g },
  // Packages we take inspiration from but never install (or any subpath of them),
  // via from, side-effect import, dynamic import() or require().
  {
    rule: 'banned-import',
    re: /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(['"])(?:react-bits|animate-ui|gsap|@aceternity)(?:\/[^'"]*)?\1/g,
  },
  { rule: 'banned-copy', re: /effortless|seamless|modern teams|ai-powered|blazing|next-gen|trusted by/gi },
];

// An <img tag up to its closing '>', skipping the '>' of arrow functions.
const IMG_TAG = /<img\b(?:=>|[^>])*>/g;

const lineAt = (text, index) => text.slice(0, index).split('\n').length;

export function checkSource(source, file) {
  const findings = [];
  source.split('\n').forEach((text, i) => {
    for (const { rule, re } of LINE_RULES) {
      for (const m of text.matchAll(re)) findings.push({ file, line: i + 1, rule, match: m[0] });
    }
  });
  for (const m of source.matchAll(IMG_TAG)) {
    if (!/(?<![\w-])alt=/.test(m[0])) {
      findings.push({ file, line: lineAt(source, m.index), rule: 'img-alt', match: m[0].split('\n')[0] });
    }
  }
  return findings;
}

// OKLCH -> linear sRGB, clamped to 0..1 (no gamma step: the output is already linear).
const toLinear = (L, C, h) => {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((x) => Math.min(1, Math.max(0, x)));
};

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

const luminance = (color) => {
  const [r, g, b] = color.rgb ?? toLinear(color.L, color.C, color.h);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrastRatio = (fg, bg) => {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// The two theme blocks. In index.css their bodies contain no nested braces.
const BLOCK = /(?:^|[\s};])(:root|\[data-theme="light"\])\s*\{([^}]*)\}/g;
const LIGHT = '[data-theme="light"]';
const CUSTOM_PROP_DECL = /(--[a-z-]+)\s*:\s*([^;]+)/g;
const OKLCH_LITERAL = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/;
const HEX_LITERAL = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/;

// Every theme block must declare these.
export const THEME_TOKENS = [
  '--background',
  '--surface',
  '--surface-sunken',
  '--surface-sidebar',
  '--surface-inverse',
  '--border',
  '--foreground',
  '--muted-foreground',
  '--brand',
  '--brand-foreground',
  '--highlight',
  '--highlight-foreground',
  '--on-highlight',
  '--ring',
  '--control-off',
  '--destructive',
  '--inverse-foreground',
  '--inverse-muted',
  '--inverse-highlight',
];

// Foreground tokens, the backgrounds they sit on, and the ratio they need. Checked in each block.
const CONTRAST_CHECKS = [
  {
    fg: ['--foreground', '--muted-foreground', '--brand-foreground', '--highlight-foreground', '--destructive'],
    bg: ['--background', '--surface', '--surface-sunken'],
    min: 4.5,
  },
  {
    fg: ['--inverse-foreground', '--inverse-muted', '--inverse-highlight'],
    bg: ['--surface-inverse', '--surface-sidebar'],
    min: 4.5,
  },
  { fg: ['--on-highlight'], bg: ['--highlight'], min: 4.5 },
  { fg: ['--control-off', '--brand', '--ring'], bg: ['--background', '--surface'], min: 3 },
];

function parseColor(value) {
  const o = value.match(OKLCH_LITERAL);
  if (o) return { L: +o[1], C: +o[2], h: +o[3] };
  const x = value.match(HEX_LITERAL);
  if (x) return { rgb: x.slice(1).map((hex) => srgbToLinear(parseInt(hex, 16) / 255)) };
  return undefined;
}

function parseBlocks(css) {
  const blocks = [];
  for (const m of css.matchAll(BLOCK)) {
    const selectorStart = m.index + m[0].indexOf(m[1]);
    const bodyStart = m.index + m[0].indexOf('{') + 1;
    const vars = new Map();
    for (const d of m[2].matchAll(CUSTOM_PROP_DECL)) {
      const line = lineAt(css, bodyStart + d.index);
      const value = d[2].trim();
      const color = parseColor(value);
      vars.set(d[1], color ? { ...color, line } : { unparseable: value, selector: m[1], line });
    }
    blocks.push({ selector: m[1], line: lineAt(css, selectorStart), vars });
  }
  return blocks;
}

export function checkContrast(css, file = 'src/index.css') {
  const blocks = parseBlocks(css);
  const rootVars = new Map(blocks.filter((b) => b.selector === ':root').flatMap((b) => [...b.vars]));
  const findings = [];
  const reportedUnparseable = new Set();
  const reportedMissing = new Set();
  for (const { selector, line, vars } of blocks) {
    if (selector === LIGHT) {
      for (const name of THEME_TOKENS) {
        if (vars.has(name) || reportedMissing.has(name)) continue;
        reportedMissing.add(name);
        findings.push({ file, line, rule: 'contrast', match: `${LIGHT} is missing ${name}` });
      }
    }
    // A token that is declared but not a literal colour cannot be checked: report it
    // (once, where it is declared) rather than silently using another block's value.
    const lookup = (name) => {
      const color = vars.get(name) ?? rootVars.get(name);
      if (!color?.unparseable) return color;
      const key = `${color.selector} ${name}`;
      if (!reportedUnparseable.has(key)) {
        reportedUnparseable.add(key);
        findings.push({
          file,
          line: color.line,
          rule: 'contrast',
          match: `${key} is unparseable (${color.unparseable}); use a literal #rrggbb or oklch(L C H)`,
        });
      }
      return undefined;
    };
    for (const { fg, bg, min } of CONTRAST_CHECKS) {
      for (const fgName of fg) {
        const fgColor = lookup(fgName);
        for (const bgName of bg) {
          const bgColor = lookup(bgName);
          if (!fgColor || !bgColor) continue;
          const ratio = contrastRatio(fgColor, bgColor);
          if (ratio < min) {
            findings.push({
              file,
              line: fgColor.line,
              rule: 'contrast',
              match: `${selector} ${fgName} on ${bgName} is ${ratio.toFixed(2)}:1 (needs ${min}:1)`,
            });
          }
        }
      }
    }
  }
  return findings;
}

// Section surfaces (.surface-ink etc.) may re-scope theme tokens, but only by
// referring to other tokens: every value must be var(...) or color-mix(...).
// Literal colours belong in the :root and [data-theme="light"] blocks.
const SURFACE_BLOCK = /(?:^|[\s};])(\.surface-[\w-]+)\s*\{([^}]*)\}/g;
const DECL = /([\w-]+)\s*:\s*([^;]+)/g;

export function checkSurfaceBlocks(css, file = 'src/index.css') {
  const findings = [];
  for (const m of css.matchAll(SURFACE_BLOCK)) {
    const bodyStart = m.index + m[0].indexOf('{') + 1;
    const body = m[2].replace(/\/\*[\s\S]*?\*\//g, (c) => ' '.repeat(c.length));
    for (const d of body.matchAll(DECL)) {
      const value = d[2].trim();
      if (/^(?:var|color-mix)\(/.test(value)) continue;
      findings.push({
        file,
        line: lineAt(css, bodyStart + d.index),
        rule: 'surface-token',
        match: `${m[1]} ${d[1]}: ${value} (use var() or color-mix() of theme tokens)`,
      });
    }
  }
  return findings;
}

function sourceFiles(path) {
  if (statSync(path).isFile()) return /\.tsx?$/.test(path) ? [path] : [];
  return readdirSync(path).flatMap((name) => sourceFiles(join(path, name)));
}

function main(args) {
  const paths = args.length ? args : ['src'];
  const findings = paths
    .flatMap(sourceFiles)
    .flatMap((file) => checkSource(readFileSync(file, 'utf8'), relative(process.cwd(), file)));
  const cssPath = resolve(dirname(fileURLToPath(import.meta.url)), '../src/index.css');
  const css = readFileSync(cssPath, 'utf8');
  findings.push(...checkContrast(css, relative(process.cwd(), cssPath)));
  findings.push(...checkSurfaceBlocks(css, relative(process.cwd(), cssPath)));

  for (const f of findings) console.log(`${f.file}:${f.line} ${f.rule} ${f.match}`);
  console.log(findings.length ? `${findings.length} design findings` : 'design check passed');
  process.exitCode = findings.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
