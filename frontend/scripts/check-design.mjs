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

const luminance = ({ L, C, h }) => {
  const [r, g, b] = toLinear(L, C, h);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrastRatio = (fg, bg) => {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const BLOCK = /(?:^|[\s};])(:root|\.surface-(?:cream|sand|ink))\s*\{([^}]*)\}/g;
const CUSTOM_PROP_DECL = /(--[a-z-]+)\s*:\s*([^;]+)/g;
const OKLCH_LITERAL = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/;

// Text tokens and the background tokens each block must contrast with.
const CONTRAST_CHECKS = {
  ':root': { fg: ['--text-muted', '--text-secondary', '--muted-foreground'], bg: ['--cream'] },
  '.surface-cream': { fg: ['--text-muted', '--text-secondary', '--muted-foreground'], bg: ['--cream'] },
  '.surface-sand': { fg: ['--text-muted', '--text-secondary', '--muted-foreground'], bg: ['--sand'] },
  '.surface-ink': { fg: ['--text-muted', '--text-secondary'], bg: ['--ink', '--surface'] },
};

const MIN_RATIO = 4.5;

function parseBlocks(css) {
  const blocks = [];
  for (const m of css.matchAll(BLOCK)) {
    const bodyStart = m.index + m[0].indexOf('{') + 1;
    const vars = new Map();
    for (const d of m[2].matchAll(CUSTOM_PROP_DECL)) {
      const line = lineAt(css, bodyStart + d.index);
      const value = d[2].trim();
      const o = value.match(OKLCH_LITERAL);
      vars.set(d[1], o ? { L: +o[1], C: +o[2], h: +o[3], line } : { unparseable: value, selector: m[1], line });
    }
    blocks.push({ selector: m[1], vars });
  }
  return blocks;
}

export function checkContrast(css, file = 'src/index.css') {
  const blocks = parseBlocks(css);
  const rootVars = new Map(blocks.filter((b) => b.selector === ':root').flatMap((b) => [...b.vars]));
  const findings = [];
  const reportedUnparseable = new Set();
  for (const { selector, vars } of blocks) {
    // A token that is declared but not a literal oklch(L C H) cannot be checked: report it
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
          match: `${key} is unparseable (${color.unparseable}); use a literal oklch(L C H)`,
        });
      }
      return undefined;
    };
    const { fg, bg } = CONTRAST_CHECKS[selector];
    for (const fgName of fg) {
      const fgColor = lookup(fgName);
      for (const bgName of bg) {
        const bgColor = lookup(bgName);
        if (!fgColor || !bgColor) continue;
        const ratio = contrastRatio(fgColor, bgColor);
        if (ratio < MIN_RATIO) {
          findings.push({
            file,
            line: fgColor.line,
            rule: 'contrast',
            match: `${selector} ${fgName} on ${bgName} is ${ratio.toFixed(2)}:1 (needs ${MIN_RATIO}:1)`,
          });
        }
      }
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
  findings.push(...checkContrast(readFileSync(cssPath, 'utf8'), relative(process.cwd(), cssPath)));

  for (const f of findings) console.log(`${f.file}:${f.line} ${f.rule} ${f.match}`);
  console.log(findings.length ? `${findings.length} design findings` : 'design check passed');
  process.exitCode = findings.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
