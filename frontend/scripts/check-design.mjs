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
      const literal = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/i;
      if (/^(?:var|color-mix)\(/.test(value) && !literal.test(value)) continue;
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

// ─── State colours on the inverse panel ─────────────────────────────
// .surface-ink re-scopes tokens with var() and color-mix(), so its colours are
// resolved here (in OKLab, as the browser does) for each theme, then the state
// colours are checked as text on the panel and on its re-scoped inner panels.

const hexToLinear = (hex) => [1, 3, 5].map((i) => srgbToLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
const linearToOklab = ([r, g, b]) => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
// An OKLab triple expressed as the { L, C, h } that luminance() understands.
const oklabColor = ([L, a, b]) => ({ L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180) / Math.PI });
const colorToOklab = (c) => {
  const C = c.C, h = (c.h * Math.PI) / 180;
  return [c.L, C * Math.cos(h), C * Math.sin(h)];
};

// Split on commas that are not inside parentheses.
const topLevelArgs = (text) => {
  const args = [];
  let depth = 0, start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')') depth--;
    else if (text[i] === ',' && depth === 0) {
      args.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  args.push(text.slice(start).trim());
  return args;
};

const NAMED = { white: [1, 0, 0], black: [0, 0, 0] };

// Resolve a colour expression to OKLab. lookup(name) returns the OKLab of a token.
function resolveExpr(expr, lookup) {
  const v = expr.trim();
  if (NAMED[v]) return NAMED[v];
  const hex = v.match(HEX_LITERAL);
  if (hex) return linearToOklab(hexToLinear(v));
  const o = v.match(OKLCH_LITERAL);
  if (o) return colorToOklab({ L: +o[1], C: +o[2], h: +o[3] });
  const ref = v.match(/^var\(\s*(--[\w-]+)\s*\)$/);
  if (ref) return lookup(ref[1]);
  const mix = v.match(/^color-mix\(\s*in oklab\s*,([\s\S]*)\)$/);
  if (mix) {
    const parts = topLevelArgs(mix[1]).map((arg) => {
      const pm = arg.match(/^([\s\S]*?)\s+([\d.]+)%$/);
      return pm ? { expr: pm[1], pct: +pm[2] / 100 } : { expr: arg, pct: undefined };
    });
    if (parts.length !== 2) throw new Error(`cannot resolve ${v}`);
    let [p, q] = [parts[0].pct, parts[1].pct];
    if (p === undefined && q === undefined) [p, q] = [0.5, 0.5];
    else if (p === undefined) p = 1 - q;
    else if (q === undefined) q = 1 - p;
    const [A, B] = parts.map((part) => resolveExpr(part.expr, lookup));
    return A.map((x, i) => (x * p + B[i] * q) / (p + q));
  }
  throw new Error(`cannot resolve ${v}`);
}

function rawBlocks(css, selectorRe) {
  const decls = new Map();
  for (const m of css.matchAll(selectorRe)) {
    for (const d of m[2].replace(/\/\*[\s\S]*?\*\//g, '').matchAll(CUSTOM_PROP_DECL)) decls.set(d[1], d[2].trim());
  }
  return decls;
}

// Every text colour a component can read inside .surface-ink, including the
// legacy --color-* aliases (computed on :root, so they must be re-scoped).
const INK_STATE_FG = [
  '--conflict', '--caution',
  '--foreground', '--muted-foreground', '--highlight',
  '--color-foreground', '--color-secondary-text', '--color-muted-text',
  '--color-lime', '--color-conflict', '--color-caution', '--color-cream',
];
const INK_BG = ['--surface-inverse', '--surface', '--surface-sunken'];

/** Contrast of each state colour on each inverse-panel background, per theme. */
export function inverseStateRatios(css, fgTokens = INK_STATE_FG) {
  const root = rawBlocks(css, /(?:^|[\s};])(:root)\s*\{([^}]*)\}/g);
  const light = rawBlocks(css, /(?:^|[\s};])(\[data-theme="light"\])\s*\{([^}]*)\}/g);
  const ink = rawBlocks(css, /(?:^|[\s};])(\.surface-ink)\s*\{([^}]*)\}/g);
  const ratios = [];
  for (const [theme, themeDecls] of [[':root', root], [LIGHT, new Map([...root, ...light])]]) {
    // Element-scoped resolution: a token's own declaration may not refer to itself.
    const scope = (decls, parent) => {
      const cache = new Map();
      const resolving = new Set();
      const lookup = (name) => {
        if (!decls.has(name)) return parent(name);
        if (cache.has(name)) return cache.get(name);
        if (resolving.has(name)) throw new Error(`cycle: ${name} refers to itself`);
        resolving.add(name);
        const value = resolveExpr(decls.get(name), lookup);
        resolving.delete(name);
        cache.set(name, value);
        return value;
      };
      return lookup;
    };
    const themeLookup = scope(themeDecls, (name) => {
      throw new Error(`${name} is not declared`);
    });
    const inkLookup = scope(ink, themeLookup);
    for (const fg of fgTokens) {
      for (const bg of INK_BG) {
        try {
          const ratio = contrastRatio(oklabColor(inkLookup(fg)), oklabColor(inkLookup(bg)));
          ratios.push({ theme, fg, bg, ratio });
        } catch (error) {
          ratios.push({ theme, fg, bg, error: error.message });
        }
      }
    }
  }
  return ratios;
}

export function checkInverseStateContrast(css, file = 'src/index.css', fgTokens = INK_STATE_FG) {
  const line = lineAt(css, Math.max(0, css.search(/\.surface-ink\s*\{/)));
  return inverseStateRatios(css, fgTokens)
    .filter((r) => r.error || r.ratio < 4.5)
    .map((r) => ({
      file,
      line,
      rule: 'contrast',
      match: r.error
        ? `${r.theme} .surface-ink ${r.fg} on ${r.bg}: ${r.error}`
        : `${r.theme} .surface-ink ${r.fg} on ${r.bg} is ${r.ratio.toFixed(2)}:1 (needs 4.5:1)`,
    }));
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
  findings.push(...checkInverseStateContrast(css, relative(process.cwd(), cssPath)));

  for (const f of findings) console.log(`${f.file}:${f.line} ${f.rule} ${f.match}`);
  console.log(findings.length ? `${findings.length} design findings` : 'design check passed');
  process.exitCode = findings.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
