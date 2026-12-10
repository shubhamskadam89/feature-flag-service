# Frontend Rebrand Part 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the two-theme palette, the theme toggle, the recoloured logo and the updated design check in place, so later parts only migrate screens and components.

**Architecture:** Theme values are CSS custom properties: dark on `:root`, light on `[data-theme="light"]`. Tailwind v4's `@theme inline` maps them to utilities. The old lime/ink/cream/sand utilities stay as **legacy aliases** pointing at the new tokens, so unmigrated screens still build. Part 5 removes the aliases. A tiny inline script in `index.html` applies the saved theme before first paint. The logo PNGs are recoloured by a rerunnable Node script that reads the originals from `assets/source/`.

**Tech Stack:** React 19, Vite 8, Tailwind CSS v4, TypeScript 6. New dev dependencies: `vitest`, `jsdom`, `@testing-library/react` (for TS/React tests) and `pngjs` (logo script). All are MIT.

**Spec:** `docs/superpowers/specs/2026-12-11-frontend-rebrand-design.md`
**Overview of all parts:** `docs/superpowers/plans/2026-12-11-frontend-rebrand-overview.md`
**Branch:** `feature/frontend-human-design`. All commands run from `frontend/`.

## Global Constraints

- **Commits:** no `Co-Authored-By` trailer for Claude, in any commit, including subagent commits.
- **Theme tokens**, copied from the spec. Same names in both themes. Dark on `:root`, light on `[data-theme="light"]`:

  | Token | Dark | Light |
  |---|---|---|
  | `--background` | `#1c1b22` | `#fffdf6` |
  | `--surface` | `#25242d` | `#fffdf6` |
  | `--surface-sunken` | `#17161c` | `#f3f2ea` |
  | `--surface-sidebar` | `#141318` | `#1f3d2f` |
  | `--surface-inverse` | `#25242d` | `#1f3d2f` |
  | `--border` | `#3d3b47` | `#e4e2d8` |
  | `--foreground` | `#ece9f2` | `#1b2a22` |
  | `--muted-foreground` | `#a9a6b4` | `#5d6a62` |
  | `--brand` | `#7a6a92` | `#2f6b4f` |
  | `--brand-foreground` | `#b3a6c9` | `#1f4d3a` |
  | `--highlight` | `#d4a84b` | `#e8735a` |
  | `--highlight-foreground` | `#d4a84b` | `#b84a33` |
  | `--on-highlight` | `#1c1b22` | `#1b2a22` |
  | `--ring` | `#d4a84b` | `#b84a33` |
  | `--control-off` | `#74717f` | `#7d8a82` |
  | `--destructive` | `#e8a0a0` | `#a3271f` |
  | `--inverse-foreground` | `#ece9f2` | `#fffdf6` |
  | `--inverse-muted` | `#a9a6b4` | `#b5c4ba` |
  | `--inverse-highlight` | `#d4a84b` | `#f2a08e` |

  The spec puts the sidebar colour inside `--surface-sunken` ("sidebar `#141318`") and says the light sidebar is deep forest. The last four rows make that explicit: `--surface-sidebar`, plus text tokens for the deep-forest surfaces. The light values are the ones the spec measured: text on forest, `#b5c4ba` muted on forest at 6.55, and light coral on deep forest at 5.8.
- **shadcn mapping:**
  - `--color-primary` → `var(--highlight)`
  - `--color-primary-foreground` → `var(--on-highlight)`
  - `--color-accent` → `color-mix(in oklab, var(--brand) 10%, transparent)`
  - `--color-ring` → `var(--ring)`
  - `--color-destructive` → `var(--destructive)`
- **Default theme** is dark for everyone. Do not follow `prefers-color-scheme`. The `localStorage` key is `theme` and its values are `light` or `dark`. Light is applied as `data-theme="light"` on `<html>`.
- **Contrast:** text tokens need at least 4.5:1 on their backgrounds. `--control-off`, `--brand` and `--ring` need at least 3:1 against `--background` or `--surface`.
- **Banned imports:** `react-bits`, `animate-ui`, `gsap`, `@aceternity`.
- **Carried over from the old plan:**
  - Type scale: `text-label`, `xs`, `sm`, `base`, `xl`, `2xl`, `4xl`, `6xl` only.
  - Radius: `rounded-md`, `rounded-xl` or `rounded-full` only.
  - No arbitrary spacing.
  - No raw hex or rgb in components (only in `src/index.css`).
  - Every looping animation stops under `prefers-reduced-motion`.
  - Banned copy: "effortless", "seamless", "modern teams", "AI-powered", "blazing", "next-gen", "Trusted by".
- **Logo:** keep the current shape and recolour it. No new mark.

## Review Focus

1. **A token missing from the light block.** If a token is declared on `:root` but not in `[data-theme="light"]`, light mode silently uses the dark value (light text on cream). The design check reports every theme token missing from the light block. Task 1 has a test for this.
2. **A stored value that isn't `light`.** Values like `"Light"`, `""` or old junk, and a `localStorage` that throws (Safari private mode, blocked storage), must all give dark and must not throw. Tests in Task 4 cover both the inline script and `getStoredTheme`.
3. **Flash of the wrong theme on reload.** The inline script must run before the stylesheet and before React. The Task 4 test runs the extracted script against a fresh document.
4. **Logo edges after recolouring.** Anti-aliased edges and the navy background baked into the old `logo-dark.png` must not leave a halo or a dark box on the new background. Task 5 pins this with pixel tests (background → alpha 0, mid-grey → partial alpha) and a visual check of every output.
5. **Unmigrated screens between Part 1 and Parts 3–4.** Legacy aliases keep the build green, but some old pairings (`text-lime` on `bg-ink`) will look wrong. This is expected and must not be "fixed" here. The branch merges only after Part 5. Task 3 checks that every route still renders without errors in both themes.

---

## File Structure

| Path | Responsibility |
|---|---|
| `scripts/check-design.mjs` (modify) | hex parsing, theme-block contrast, missing-token check, banned-import rule |
| `scripts/check-design.test.mjs` (modify) | tests for the above |
| `src/index.css` (modify) | theme tokens, `@theme inline` mapping, legacy aliases, `light` variant, `color-scheme` |
| `index.html` (modify) | no-flash theme script; remove raw-hex body classes |
| `src/lib/theme.ts` (create) | `Theme` type, read/save/apply helpers |
| `src/components/ThemeToggle.tsx` (create) | sun/moon button |
| `src/components/Logo.tsx` (create) | theme-switched logo images |
| `scripts/recolor-logo.mjs` (create), `scripts/recolor-logo.test.mjs` (create) | logo recolouring |
| `assets/source/*.png` (moved originals); `public/*.png`, `assets/*.png` (generated) | logo files |
| `vite.config.ts`, `package.json` (modify) | vitest setup, `test` script, dev dependencies |

---

### Task 1: Design check covers both themes and banned imports

**Files:**
- Modify: `scripts/check-design.mjs` (the `BLOCK`, `CONTRAST_CHECKS`, `parseBlocks`, `checkContrast` section and `LINE_RULES`)
- Test: `scripts/check-design.test.mjs`

**Interfaces:**
- Produces: `checkContrast(css: string, file?: string) → Finding[]`, with the same shape as today. It now reads only `:root` and `[data-theme="light"]` blocks and accepts `#rrggbb` as well as `oklch(L C H)` values. It also exports `THEME_TOKENS: string[]`, the names every theme block must declare. That is exactly the 19 tokens in the Global Constraints table. `checkSource` gains the rule `banned-import`.

- [ ] **Step 1: Write the failing tests.** Delete the five old contrast tests that use `--cream`, `--sand`, `--ink` or `.surface-*`. Add a fixture `PALETTE` holding both blocks with every value from the Global Constraints table, one declaration per line in the form `  --name: #value;` (the tests below edit it with `replace`). Keep the real-file test, but mark it `{ todo: 'tokens land in Task 3' }` until Task 3. Add:

```js
test('full palette passes', () => assert.deepEqual(checkContrast(PALETTE), []));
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
test('allows motion imports', () => assert.deepEqual(rules("import { motion } from 'motion/react';"), []));
test('flags img without alt after an arrow prop', () => assert.deepEqual(rules('<img src={s} onLoad={() => f()} />'), ['img-alt']));
test('accepts img with alt after an arrow prop', () => assert.deepEqual(rules('<img onLoad={() => f()} alt="" />'), []));
```

- [ ] **Step 2: Run the tests and confirm they fail.** Run: `npm run test:design`. Expected: the new contrast and banned-import tests FAIL. The real-file test shows as `todo`.

- [ ] **Step 3: Implement.**
  - Add the `banned-import` rule to `LINE_RULES`. It matches `from '<pkg>'` and `import('<pkg>')`, where `<pkg>` is one of the four banned names or a subpath of one.
  - Replace `BLOCK` with a parser for the `:root { … }` and `[data-theme="light"] { … }` blocks. In `index.css` these blocks contain no nested braces.
  - Parse `#rrggbb` as sRGB. Keep the existing OKLCH path.
  - Checks. Each pair is checked in each block, and a value missing from that block falls back to the `:root` value:
    - At 4.5:1: `--foreground`, `--muted-foreground`, `--brand-foreground`, `--highlight-foreground` and `--destructive` on `--background`, `--surface` and `--surface-sunken`.
    - At 4.5:1: `--inverse-foreground`, `--inverse-muted` and `--inverse-highlight` on `--surface-inverse` and `--surface-sidebar`.
    - At 4.5:1: `--on-highlight` on `--highlight`.
    - At 3:1: `--control-off`, `--brand` and `--ring` on `--background` and `--surface`.
  - When a `[data-theme="light"]` block exists, it must declare every name in `THEME_TOKENS`. CSS with no light block (the small fixtures) gets no missing-token findings. Report each one that is missing, once, at the block's line, with the match `[data-theme="light"] is missing <name>`.
  - Match format: `<selector> <fg> on <bg> is <ratio>:1 (needs <min>:1)`.

- [ ] **Step 4: Run the tests and confirm they pass.** Run: `npm run test:design`. Expected: all tests pass. The one `todo` remains.

- [ ] **Step 5: Commit.** Run `git add scripts/check-design.mjs scripts/check-design.test.mjs`, then `git commit -m "feat(frontend): design check covers both themes and banned imports"`.

---

### Task 2: Delete dead components

**Files:**
- Delete each file only after confirming it has no live importer:
  - `src/components/{AcmeStorePreview,DevToolkit,InteractiveFlow,FlagAdminPanel}.tsx`
  - `src/components/HorizontalPlayground/`
  - `src/components/landing/{ComparisonTable,MarqueeTicker,PricingSection,ProcessSection,SoundFamiliar,StatsAndTestimonials}.tsx`
- Modify: `src/index.css`. Remove the `marquee` and `marquee-reverse` keyframes, the `.animate-marquee*` rules and their lines in the reduced-motion block.

- [ ] **Step 1: Find the importers.** For each name, run `grep -rn "<Name>" src --include=*.tsx --include=*.ts | grep -v "/<Name>"`. A known one: `src/pages/DashboardPage.tsx` imports `FlagAdminPanel`. If `DashboardPage` is itself unrouted (check `src/App.tsx` or the router file), delete it too. Otherwise keep `FlagAdminPanel` and say why in the commit message. Apply the same rule to every other hit.
- [ ] **Step 2: Delete the files and the marquee CSS.**
- [ ] **Step 3: Verify.** Run: `npm run build && npm run lint && npm run test:design && grep -rn "marquee" src`. Expected: build, lint and tests pass, and the grep prints nothing.
- [ ] **Step 4: Commit.** Run `git commit -am "refactor(frontend): remove unused landing and playground components"`, using `git add -A src` for the deletions.

---

### Task 3: Two-theme tokens

**Files:**
- Modify: `src/index.css`
- Test: `scripts/check-design.test.mjs` (remove the `todo` from the real-file test; add one assertion)

**Interfaces:**
- Consumes: `checkContrast` from Task 1.
- Produces:
  - Utilities for later parts: `bg-background`, `bg-surface`, `bg-surface-sunken`, `bg-surface-sidebar`, `bg-surface-inverse`, `border-border`, `text-foreground`, `text-muted-foreground`, `bg-brand`, `text-brand-foreground`, `bg-highlight`, `text-highlight-foreground`, `text-on-highlight`, `ring-ring`, `bg-control-off`, `text-destructive`, `text-inverse-foreground`, `text-inverse-muted`, `text-inverse-highlight`, plus the shadcn names `primary`, `primary-foreground`, `accent`, `card`, `popover`, `muted`, `secondary`, `input`.
  - The Tailwind variant `light:`, matching `[data-theme="light"]` and its descendants. Tasks 4 and 5 use it.

- [ ] **Step 1: Make the real-file test strict.** Remove `{ todo }` from `index.css passes contrast`. Add:

```js
test('index.css has no surface-* theme blocks left', () =>
  assert.doesNotMatch(indexCss, /\.surface-(ink|cream|sand)\s*\{/));
```

- [ ] **Step 2: Run the tests and confirm they fail.** Run: `npm run test:design`. Expected: both FAIL. The light block is missing, and the `.surface-*` blocks are still there.

- [ ] **Step 3: Rewrite the colour part of `src/index.css`.**
  - `:root` declares every token in the Global Constraints table with its dark value, plus `color-scheme: dark`.
  - Add a `[data-theme="light"]` block with every light value, plus `color-scheme: light`.
  - Keep `--radius`, `--text-label`, the fonts, `--caution` and `--conflict` as they are.
  - In `@theme inline`, map `--color-<token>` to each token, plus the shadcn mapping in Global Constraints. Also:
    - `--color-card` and `--color-popover` → `var(--surface)`
    - `--color-card-foreground` and `--color-popover-foreground` → `var(--foreground)`
    - `--color-muted` and `--color-secondary` → `var(--surface-sunken)`
    - `--color-secondary-foreground` and `--color-accent-foreground` → `var(--foreground)`
    - `--color-input` → `var(--border)`
  - Add the legacy aliases in one block, under a comment that reads `/* Legacy aliases: removed in Part 5 once screens are migrated. */`:
    - `--color-lime` → highlight
    - `--color-ink` → foreground
    - `--color-cream` → background
    - `--color-sand` → surface-sunken
    - `--color-surface-subtle` → surface-sunken
    - `--color-line` → border
    - `--color-line-strong` → control-off
    - `--color-secondary-text` and `--color-muted-text` → muted-foreground
  - Delete the old OKLCH brand values (`--ink`, `--cream`, `--lime`, `--sand`, `--text-*`) and the `.surface-cream`, `.surface-sand` and `.surface-ink` blocks. Leave the `surface-*` class names in components alone; they become inert until they are migrated.
  - Re-point `@utility surface-ink-card` to `background: var(--surface-inverse); border: 1px solid var(--border);`, with no literal colours.
  - Set `::selection` to `--highlight` and `--on-highlight`. Set `:focus-visible` to `2px solid var(--ring)`.
  - Add `@custom-variant light (&:where([data-theme="light"], [data-theme="light"] *));`.

- [ ] **Step 4: Run the tests and confirm they pass.** Run: `npm run test:design && npm run build && npm run lint`. Expected: all pass. Also run `grep -n "oklch(0.97\|--lime:\|--ink:" src/index.css`. Expected: no output.

- [ ] **Step 5: Check it visually.** Run `npm run dev` and open `/`, `/login` and `/dashboard`. Log in with the backend running, or check that the route redirects cleanly. Do this once as is, and once after running `document.documentElement.dataset.theme='light'` in the console. Expected:
  - The background is charcoal in dark and cream in light.
  - Body text is readable.
  - There are no console errors.
  - Odd legacy pairings are expected (Review Focus 5). List them in the report, and don't fix them.

- [ ] **Step 6: Commit.** Run `git commit -am "feat(frontend): dark and light theme tokens with legacy aliases"`.

---

### Task 4: Theme toggle with no flash

**Files:**
- Create: `src/lib/theme.ts`, `src/components/ThemeToggle.tsx`
- Modify:
  - `index.html`
  - `vite.config.ts` (add a `test: { environment: 'jsdom' }` block with `/// <reference types="vitest/config" />`)
  - `package.json` (add a `"test": "vitest run"` script; add the dev dependencies `vitest`, `jsdom` and `@testing-library/react`)
  - `src/components/landing/Navbar.tsx` and `src/layouts/DashboardLayout.tsx` (mount the toggle)
- Test: `src/lib/theme.test.ts`, `src/components/ThemeToggle.test.tsx`, `src/index-html.test.ts`

**Interfaces:**
- Consumes: the `light:` variant and tokens from Task 3.
- Produces:
  - `type Theme = 'dark' | 'light'`
  - `THEME_STORAGE_KEY = 'theme'`
  - `getStoredTheme(storage?: Pick<Storage, 'getItem'>): Theme`. Returns `'light'` only for the exact value `'light'`, otherwise `'dark'`. Never throws.
  - `saveTheme(theme: Theme, storage?: Pick<Storage, 'setItem'>): void`. Swallows storage errors.
  - `applyTheme(theme: Theme, root?: HTMLElement): void`. `'light'` sets `data-theme="light"`; `'dark'` removes the attribute.
  - `getAppliedTheme(root?: HTMLElement): Theme`
  - `<ThemeToggle className?: string />`

- [ ] **Step 1: Write the failing tests.**

```ts
// theme.test.ts
it('only exact "light" is light', () => {
  for (const v of [null, '', 'Light', 'dark', 'x']) expect(getStoredTheme({ getItem: () => v })).toBe('dark');
  expect(getStoredTheme({ getItem: () => 'light' })).toBe('light');
});
it('throwing storage gives dark', () => expect(getStoredTheme({ getItem: () => { throw new Error('blocked'); } })).toBe('dark'));
it('saveTheme swallows storage errors', () => expect(() => saveTheme('light', { setItem: () => { throw new Error('quota'); } })).not.toThrow());
it('applyTheme sets and clears the attribute', () => {
  applyTheme('light'); expect(document.documentElement.dataset.theme).toBe('light');
  applyTheme('dark'); expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
});
// ThemeToggle.test.tsx
it('toggles theme, storage and label', () => {
  localStorage.clear(); applyTheme('dark');
  render(<ThemeToggle />);
  const btn = screen.getByRole('button', { name: 'Switch to light theme' });
  fireEvent.click(btn);
  expect(document.documentElement.dataset.theme).toBe('light');
  expect(localStorage.getItem('theme')).toBe('light');
  expect(btn).toHaveAccessibleName('Switch to dark theme');
});
// index-html.test.ts: extract the inline <script> from index.html and run it in jsdom
it.each([['light', 'light'], ['dark', undefined], ['junk', undefined]])('stored %s → data-theme %s', (stored, expected) => { /* set localStorage, reset attribute, run script, assert dataset.theme */ });
it('runs before any stylesheet or module script', () => { /* index of the inline script < index of first <link rel="stylesheet"> and of <script type="module"> */ });
it('survives a throwing localStorage', () => { /* stub localStorage.getItem to throw; script does not throw; no data-theme */ });
```

(`toHaveAccessibleName` needs `@testing-library/jest-dom`. If you'd rather not add it, assert `btn.getAttribute('aria-label')` instead.)

- [ ] **Step 2: Run the tests and confirm they fail.** Install the dev dependencies, then run `npm test`. Expected: FAIL, because the modules don't exist yet.

- [ ] **Step 3: Implement.**
  - `theme.ts` with the signatures above.
  - `ThemeToggle`:
    - A `<button type="button">`, with `aria-label` "Switch to light theme" or "Switch to dark theme".
    - lucide `Sun` is shown in dark and `Moon` in light, with `aria-hidden`.
    - The initial state comes from `getAppliedTheme()`.
    - On click, call `applyTheme` and `saveTheme`.
    - Styles: `rounded-md`, `text-muted-foreground hover:text-foreground`, and a focus ring from the token.
  - In `index.html`:
    - Put this as the first child of `<head>`, after `<meta charset>`: `<script>try{if(localStorage.getItem('theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}</script>`
    - Add `<meta name="color-scheme" content="dark light">`.
    - Remove `selection:bg-[#c6fd50] selection:text-[#131311]` and `transition-colors duration-500` from `<body>`. Selection colours now live in `index.css`.
  - Mount `<ThemeToggle />` at the right end of the landing `Navbar`, next to the auth links, and in the `DashboardLayout` header.

- [ ] **Step 4: Run the tests and confirm they pass.** Run: `npm test && npm run test:design && npm run build && npm run lint`. Expected: all pass.

- [ ] **Step 5: Check it by hand.** In `npm run dev`:
  - Toggle to light, then hard-reload. Expected: the page stays light with no dark flash.
  - Toggle back to dark, then reload. Expected: dark.
  - Tab to the toggle. Expected: a visible focus ring.

- [ ] **Step 6: Commit.** Add the files listed above plus `package-lock.json`, then run `git commit -m "feat(frontend): theme toggle with saved choice and no flash on load"`.

---

### Task 5: Recoloured logo

**Files:**
- Move (with `git mv`): `public/logo-light.png` → `assets/source/logo.png`, `public/logo-icon.png` → `assets/source/mark.png`, `public/favicon.png` → `assets/source/favicon.png`, and every `assets/*.png` → `assets/source/`.
- Delete: `public/logo-dark.png`. It has a navy background baked in; the transparent outputs replace it.
- Create:
  - `scripts/recolor-logo.mjs` and `scripts/recolor-logo.test.mjs`
  - `src/components/Logo.tsx` and `src/components/Logo.test.tsx`
- Generate:
  - `public/logo-on-dark.png`, `public/logo-on-light.png`
  - `public/mark-on-dark.png`, `public/mark-on-light.png`
  - `public/favicon.png`
  - `assets/<name> (on dark).png` and `assets/<name> (on light).png` for each file in `assets/source/` except `logo`, `mark` and `favicon`
- Modify:
  - `package.json`: add the dev dependency `pngjs` and the script `"logo": "node scripts/recolor-logo.mjs"`. The existing `test:design` glob already picks up the new test.
  - `src/components/landing/Navbar.tsx`, `src/components/landing/FooterSection.tsx`, `src/layouts/DashboardLayout.tsx`: use `<Logo />`.

**Interfaces:**
- Produces:
  - `PALETTES = { dark: { mark: '#ece9f2', accent: '#d4a84b' }, light: { mark: '#1f3d2f', accent: '#e8735a' } }`
  - `classifyPixel(rgba: [r,g,b,a], bg: [r,g,b]) → { kind: 'mark' | 'accent', alpha: number }` (alpha between 0 and 1)
  - `recolor(png, palette, opts?: { flatten?: string }) → png`
  - `<Logo variant?: 'full' | 'mark'; className?: string />`

- [ ] **Step 1: Write the failing tests.**

```js
// recolor-logo.test.mjs
const WHITE = [255, 255, 255], NAVY = [17, 24, 39];
test('background becomes transparent', () => assert.ok(classifyPixel([255,255,255,255], WHITE).alpha <= 0.02));
test('dark ink on light source is solid mark', () => {
  const p = classifyPixel([19,19,17,255], WHITE); assert.equal(p.kind, 'mark'); assert.ok(p.alpha >= 0.9);
});
test('lime is accent', () => {
  const p = classifyPixel([198,253,80,255], WHITE); assert.equal(p.kind, 'accent'); assert.ok(p.alpha >= 0.9);
});
test('anti-aliased edge keeps partial alpha', () => {
  const p = classifyPixel([128,128,128,255], WHITE); assert.ok(p.alpha > 0.35 && p.alpha < 0.65);
});
test('dark-background source: white is mark, navy is transparent', () => {
  assert.ok(classifyPixel([255,255,255,255], NAVY).alpha >= 0.9);
  assert.ok(classifyPixel([...NAVY,255], NAVY).alpha <= 0.02);
});
test('transparent source pixel stays transparent', () => assert.equal(classifyPixel([0,0,0,0], WHITE).alpha, 0));
// Logo.test.tsx
it('renders both theme images', () => {
  render(<Logo />);
  const imgs = screen.getAllByRole('img', { hidden: true });
  expect(imgs.map((i) => i.getAttribute('src'))).toEqual(['/logo-on-dark.png', '/logo-on-light.png']);
  expect(imgs[0].className).toContain('light:hidden');
  expect(imgs[1].className).toMatch(/\bhidden\b.*light:block/);
  expect(imgs.every((i) => i.getAttribute('alt') === 'flags.dev')).toBe(true);
});
it('mark variant uses the mark files', () => { /* srcs are /mark-on-dark.png, /mark-on-light.png */ });
```

- [ ] **Step 2: Run the tests and confirm they fail.** Run: `npm run test:design && npm test`. Expected: FAIL, because the modules don't exist yet.

- [ ] **Step 3: Implement.**
  - `classifyPixel`:
    - `ink = |lum(px) − lum(bg)| / max(lum(bg), 1 − lum(bg))`, using relative luminance and clamped between 0 and 1.
    - A pixel is `accent` when its hue is between 50° and 110° and its HSV saturation is above 0.35. Its alpha is `min(1, saturation / 0.68)`, where 0.68 is the saturation of lime `#c6fd50`.
    - Otherwise it is `mark`, with alpha `ink`.
    - In both cases, multiply by the source alpha.
  - `recolor`:
    - Writes the palette colour with that alpha.
    - `bg` is the source's top-left pixel.
    - `flatten` composites the result over a solid colour.
  - The CLI writes:
    - `assets/source/logo.png` → `public/logo-on-dark.png` and `public/logo-on-light.png`
    - `assets/source/mark.png` → `public/mark-on-dark.png` and `public/mark-on-light.png`
    - `assets/source/favicon.png` → `public/favicon.png`, using the dark palette with `flatten: '#1c1b22'`
    - every other `assets/source/*.png` → `assets/<name> (on dark).png` and `assets/<name> (on light).png`
  - `Logo`:
    - Two `<img>`, both with `alt="flags.dev"`.
    - The dark image gets `light:hidden`. The light image gets `hidden light:block`.
    - `className` is applied to both.
    - `variant` picks `logo-*` or `mark-*`.
  - Replace the three existing `<img src="/logo-light.png" …>` tags with `<Logo className="h-6" />`. Use `h-8` in the Navbar, matching today's sizes.

- [ ] **Step 4: Run the script and the tests.** Run: `npm run logo && npm run test:design && npm test && npm run build && npm run lint`. Expected: all pass, and `ls public` shows the five new PNGs and no `logo-dark.png`, `logo-light.png` or `logo-icon.png`.

- [ ] **Step 5: Check the images.** Open every generated PNG with an image viewer (or the Read tool). Expected:
  - The shape is identical to the source.
  - The F and the wordmark are in the mark colour, and the square and dot are in the accent colour.
  - There is no white or navy halo around the edges.
  - The favicon is readable at 32px.

  In `npm run dev`, check the navbar, the footer and the dashboard logo in both themes. If the edges show a halo, tune the accent threshold or the `ink` formula and add a test for the failing pixel before you change the code.

- [ ] **Step 6: Commit.** Run `git add -A public assets scripts/recolor-logo.mjs scripts/recolor-logo.test.mjs src/components/Logo.tsx src/components/Logo.test.tsx src/components/landing src/layouts package.json package-lock.json`, then `git commit -m "feat(frontend): recolour logo for both themes"`.

---

## Done when

- `npm run test:design`, `npm test`, `npm run build` and `npm run lint` all pass.
- `npm run check:design` reports no `contrast` findings. Findings from the other rules remain in unmigrated screens until Parts 3 and 4.
- Dark is the default. The toggle switches to light, the choice survives a reload, and there is no flash.
- The logo shows in palette colours in both themes.
