# Frontend Human-Design Pass Implementation Plan

> **Superseded 2026-12-11** by `2026-12-11-frontend-rebrand-overview.md` and its part plans. Tasks 1–2 here are done and carry over; do not execute the rest.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the frontend (landing and dashboard) follow its own design system (tokens, type scale, radius, motion, contrast, honest copy), and enforce that in CI so new AI-generated UI can't drift back.

**Architecture:** The identity in `frontend/src/index.css` (ink/cream/lime/sand, Satoshi/Inter/JetBrains Mono) and `docs/product/visual-direction.md` is kept. Components bypass it today, with about 800 raw hex values, about 260 arbitrary 7–11px font sizes and 64 `bg-white`. The first change is a dependency-free Node "design check" script, used as the acceptance test (the report's "UI Craft acceptance bar"). After that, the dead code is removed, a small `components/ui/` library is added, and one area at a time is migrated until the check passes for all of `src`. Finally, CI runs the check.

**Tech Stack:** React 19, Vite 8, Tailwind CSS v4 (`@theme inline` tokens), TypeScript 6, ESLint 10, `node:test` (no new test framework).

**Spec:** `docs/product/human-centered-ui-research.md` (the research report) and `docs/product/visual-direction.md` (the existing brand direction, which wins where the two conflict).

**Branch:** `feature/frontend-human-design`

## Global Constraints

- Keep the brand: ink `#131311`, cream `#fffdf6`, lime `#c6fd50`, sand `#f3f2ea`. Satoshi for display, Inter for body, JetBrains Mono for technical metadata. No new colors and no new fonts.
- Components must not contain raw hex/rgb colors. Use token utilities instead (`text-ink`, `bg-cream`, `bg-lime`, `bg-sand`, `text-secondary-text`, `text-muted-text`, `bg-surface`, `bg-surface-subtle`, `border-line`, `border-line-strong`, `text-caution`, `text-conflict`, `text-destructive`). Raw colors are allowed only in `src/index.css`.
- Write `text-lime` rather than `text-[var(--color-lime)]`. Arbitrary `[var(--color-*)]` values are banned when a utility exists.
- **Type scale, at most 8 sizes:** `text-label` (11px, new token), `text-xs` (12), `text-sm` (14), `text-base` (16), `text-xl` (20), `text-2xl` (24), `text-4xl` (36), `text-6xl` (60). Arbitrary `text-[Npx]` is banned. Long body paragraphs use `text-base`, with `text-sm` allowed in dense dashboard tables.
- **Radius:** `rounded-md` for controls, `rounded-xl` for cards and panels, `rounded-full` for pills and dots. `rounded-2xl` and `rounded-3xl` are banned.
- **Spacing:** only the Tailwind 4px scale. Arbitrary `p-[..]`, `m-[..]` and `gap-[..]` are banned.
- **Contrast:** every text token must be at least 4.5:1 on the surfaces it is used on. Lime is a fill or accent on light surfaces, never text on them (it's 1.13:1 on cream).
- **Motion:** every looping animation stops under `prefers-reduced-motion`. `animate-pulse` and `animate-ping` are used only for live-status dots and loading skeletons.
- **Copy:** don't claim anything the product doesn't ship. No "effortless", "seamless", "modern teams", "AI-powered", "blazing", "next-gen", "Trusted by", or invented stats or testimonials.

## Review Focus

1. **Surface-scoped tokens inside `.surface-ink` sections.** A component moved from `#8d8d8a` to `text-muted-text` must still be readable when rendered inside an ink section, because the variable is redefined there. This is pinned by the contrast check in Task 1, which covers both the light and ink blocks, and by the visual check step in Tasks 6–9.
2. **Removing `bg-white` on dashboard cards.** `bg-surface` is off-white (`oklch(0.99 …)`). Cards must still separate from the cream page, which needs `border-line` to be present. The design check flags `bg-white` (Task 1), and Task 6's visual check covers the page/card edge.
3. **Dynamic `style={{ background: linear-gradient(...#c6fd50...) }}` strings in TSX** (rollout sliders). The hex regex must catch hex values inside template strings too, so they move to `var(--lime)`. This is covered by the `flags hex inside template literal` test in Task 1.
4. **Users with reduced motion enabled.** The infinite pulse, ping and fade-up animations must stop. This is pinned by the CSS assertion test in Task 2.
5. **The hero image after alt changes.** Decorative images need `alt=""` and must not be announced as "Earth background". The design check's `img-alt` rule catches a missing alt (Task 1), and Task 9 sets it to an empty string on purpose.

---

## File Structure

| Path | Responsibility |
|---|---|
| `frontend/scripts/check-design.mjs` (create) | Design guardrail CLI plus exported pure functions `checkSource` and `checkContrast` |
| `frontend/scripts/check-design.test.mjs` (create) | `node:test` tests for the rules |
| `frontend/package.json` (modify) | `check:design` and `test:design` scripts, `eslint-plugin-jsx-a11y` |
| `frontend/src/index.css` (modify) | contrast fixes, `--text-label`, reduced-motion coverage |
| `frontend/index.html` (modify) | drop the Sedgwick Ave font |
| `frontend/src/components/ui/*.tsx` (create) | `Button`, `Card`, `Badge`, `Field`, `PageHeader`, `StatusDot`, `Skeleton` |
| `frontend/src/components/landing/primitives.tsx` (modify) | `Card` re-exports `ui/Card` |
| dashboard, auth and landing files (modify) | migrate to tokens and primitives |
| `.github/workflows/ci.yaml` (modify) | run `test:design` and `check:design` |
| `docs/product/visual-direction.md` (modify) | "Guardrails" section that points to the check |

---

### Task 1: Design check script (the acceptance test)

**Files:**
- Create: `frontend/scripts/check-design.mjs`, `frontend/scripts/check-design.test.mjs`
- Modify: `frontend/package.json` (scripts)

**Interfaces:**
- Produces:
  - `checkSource(source: string, file: string) -> Finding[]`, where `Finding = { file, line, rule, match }`
  - `checkContrast(css: string) -> Finding[]`
  - CLI: `node scripts/check-design.mjs [paths...]` checks all `.tsx`/`.ts` files under the given paths (default `src`) plus the contrast of `src/index.css`. It prints `file:line rule match` and exits 1 if there are any findings.
  - npm scripts: `"check:design": "node scripts/check-design.mjs"` and `"test:design": "node --test scripts/"`

Rules, with the ids the tests use:

| rule id | regex / condition |
|---|---|
| `raw-color` | `#[0-9a-fA-F]{3,8}\b` or `rgba?\(`, anywhere in the line, including template literals |
| `arbitrary-text-size` | `text-\[\d+(px\|rem)\]` |
| `arbitrary-var-color` | `(text\|bg\|border\|ring\|fill\|stroke)-\[var\(--color-[a-z-]+\)\]` |
| `banned-radius` | `rounded-(2xl\|3xl)\b` |
| `arbitrary-spacing` | `\b-?[pm][xytblr]?-\[` or `\bgap(-[xy])?-\[` |
| `bg-white` | `\bbg-white\b` |
| `off-scale-text` | `\btext-(lg\|3xl\|5xl\|7xl\|8xl\|9xl)\b` |
| `img-alt` | an `<img` tag whose attributes (up to the closing `>`, possibly multi-line) have no `alt=` |
| `banned-copy` | case-insensitive `effortless\|seamless\|modern teams\|ai-powered\|blazing\|next-gen\|trusted by` |
| `contrast` | `checkContrast`: in the `:root`/`.surface-cream` and `.surface-sand` blocks, `--text-muted`, `--text-secondary` and `--muted-foreground` must each be ≥ 4.5 against that block's background (`--cream` and `--sand` respectively). In `.surface-ink`, `--text-muted` and `--text-secondary` must be ≥ 4.5 against both `--ink` and that block's `--surface` |

- [ ] **Step 1: Write the failing tests** in `check-design.test.mjs`, one `test()` per rule:

```js
const rules = (src) => checkSource(src, 'x.tsx').map(f => f.rule);
test('flags raw hex', () => assert.deepEqual(rules('<p className="text-[#131311]">'), ['raw-color']));
test('flags hex inside template literal', () => assert.deepEqual(rules('style={{ background: `linear-gradient(#c6fd50 ${p}%)` }}'), ['raw-color']));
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
test('contrast fails current muted token', () => {
  const css = ':root{--cream: oklch(0.993 0.011 95.5);--text-muted: oklch(0.6 0.005 91);}';
  assert.equal(checkContrast(css)[0].rule, 'contrast');
});
test('contrast passes 0.53 muted token', () => {
  const css = ':root{--cream: oklch(0.993 0.011 95.5);--text-muted: oklch(0.53 0.005 91);}';
  assert.deepEqual(checkContrast(css), []);
});
```

- [ ] **Step 2: Run the tests and confirm they fail.** Run `cd frontend && node --test scripts/`. Expected: FAIL with `Cannot find module ... check-design.mjs`.

- [ ] **Step 3: Implement `check-design.mjs`.** Run the rules per line, except `img-alt`, which runs on the whole source and maps the match index to a line number. Write `checkContrast` with a regex over `--name: oklch(L C H)` declarations per selector block, and skip any pair whose variables aren't present in the block. Convert colors with OKLCH → linear sRGB (clamped 0..1), using no gamma step because the output is already linear:

```js
const toLinear = (L, C, h) => { const a = C*Math.cos(h*Math.PI/180), b = C*Math.sin(h*Math.PI/180);
  const l = (L+0.3963377774*a+0.2158037573*b)**3, m = (L-0.1055613458*a-0.0638541728*b)**3, s = (L-0.0894841775*a-1.2914855480*b)**3;
  return [4.0767416621*l-3.3077115913*m+0.2309699292*s, -1.2684380046*l+2.6097574011*m-0.3413193965*s, -0.0041960863*l-0.7034186147*m+1.7076147010*s].map(x => Math.min(1, Math.max(0, x))); };
// relative luminance = 0.2126 r + 0.7152 g + 0.0722 b; ratio = (Lmax+0.05)/(Lmin+0.05)
```

Only run the CLI when the script is the entry point (`import.meta.url === pathToFileURL(process.argv[1]).href`), so the tests can import it.

- [ ] **Step 4: Run the tests and confirm they pass.** Run `node --test scripts/`. Expected: all tests PASS.

- [ ] **Step 5: Run a baseline whole-tree check.** Run `npm run check:design | tail -1`. Expected: exit 1 with hundreds of findings, including `contrast`. Record the count in the commit body.

- [ ] **Step 6: Commit.** Message: `chore(frontend): add design guardrail check`.

---

### Task 2: Token fixes, reduced motion, and the font cleanup

**Files:**
- Modify: `frontend/src/index.css`, `frontend/index.html:9-13`, `frontend/scripts/check-design.test.mjs`

**Interfaces:**
- Produces: the `text-label` utility (`--text-label: 0.6875rem` in `@theme inline`, which `@utility label-mono` now uses), and the AA-compliant tokens.

- [ ] **Step 1: Write the failing tests.**
  - `index.css passes contrast`: `assert.deepEqual(checkContrast(readFileSync('src/index.css','utf8')), [])`.
  - `reduced motion covers loops`: assert that the `@media (prefers-reduced-motion: reduce)` block in `index.css` contains `.animate-pulse`, `.animate-ping` and `.animate-fade-up`.
- [ ] **Step 2: Run the tests and confirm they fail.** Run `node --test scripts/`. Expected: both FAIL. The contrast run reports `--text-muted` 3.87 on cream, 3.49 on sand, and 4.22 on the ink surface.
- [ ] **Step 3: Edit `index.css`.**
  - In `:root`, `.surface-cream` and `.surface-sand`, change `--text-muted` from `oklch(0.6 0.005 91)` to `oklch(0.53 0.005 91)`. That gives 5.18 on cream and 4.67 on sand.
  - Change `--muted-foreground` from `oklch(0.55 …)` to `oklch(0.53 0.005 91)`.
  - In `.surface-ink`, change `--text-muted` from `oklch(0.6 0.004 95)` to `oklch(0.65 0.004 95)`. That gives 5.16 on the ink surface.
  - Add `--text-label: 0.6875rem;` to `@theme inline`, and make `label-mono` use `font-size: var(--text-label)`.
  - Add `.animate-pulse, .animate-ping, .animate-fade-up { animation: none; }` to the reduced-motion block.
- [ ] **Step 4: Remove Sedgwick Ave** from the Google Fonts URL and the comment in `index.html`. visual-direction.md §3 lists it under "remove".
- [ ] **Step 5: Run the tests and the build, and confirm they pass.** Run `node --test scripts/ && npm run build`. Expected: PASS, and the build succeeds.
- [ ] **Step 6: Commit.** Message: `fix(frontend): AA contrast for muted text, label size token, reduced-motion coverage`.

---

### Task 3: Delete dead components ("subtraction first")

**Files:**
- Delete, after confirming each one has no importer: `src/components/{AcmeStorePreview,DevToolkit,InteractiveFlow,FlagAdminPanel}.tsx`, `src/components/HorizontalPlayground/` (the whole directory), and `src/components/landing/{ComparisonTable,MarqueeTicker,PricingSection,ProcessSection,SoundFamiliar,StatsAndTestimonials}.tsx`
- Modify: `src/index.css`, to remove the `marquee` keyframes and utilities once `MarqueeTicker` is gone

- [ ] **Step 1: Confirm each file is unreferenced.** For each file, run `grep -rn "<Name>\b" src --include=*.tsx | grep -v "<Name>.tsx"`. Expected: no output, or only references from other files in this delete list. Keep any file that a live file imports, and note it in the commit.
- [ ] **Step 2: Delete the files, and the marquee CSS.**
- [ ] **Step 3: Verify.** Run `npm run build && npm run lint`. Expected: both pass. Also check that the `--theme-*` variables have no remaining users with `grep -rn "theme-text\|theme-border" src`.
- [ ] **Step 4: Commit.** Message: `refactor(frontend): remove unused landing and playground components`.

---

### Task 4: Shared UI primitives

**Files:**
- Create: `src/components/ui/{Button,Card,Badge,Field,PageHeader,StatusDot,Skeleton,index}.ts(x)`
- Modify: `src/components/landing/primitives.tsx`, so that `Card` re-exports `ui/Card`

**Interfaces (produced, and used by Tasks 6–9):**
- `Button(props: ButtonHTMLAttributes & { variant?: 'primary'|'secondary'|'ghost'|'danger'; size?: 'sm'|'md' })`
  - primary is `bg-ink text-cream`, secondary is `bg-sand text-ink border-line`, ghost is transparent, danger is `bg-destructive text-destructive-foreground`
  - all variants: `rounded-md`, a visible `focus-visible` ring (the global lime outline), and `disabled:opacity-50`
- `Card({ className?, children, as?: 'div'|'section'|'article' })`: `bg-surface border border-line rounded-xl`
- `Badge({ tone?: 'neutral'|'lime'|'caution'|'conflict', children })`: `rounded-full text-label font-mono uppercase`. Every tone carries a text label, so state is never shown by color alone.
- `Field({ label: string, id: string, error?: string, ...InputHTMLAttributes })`: a `<label htmlFor>` and an `<input>` with `aria-invalid` and `aria-describedby` set when `error` is given
- `PageHeader({ title: string, description?: string, actions?: ReactNode })`: an `h1` plus a `text-sm text-secondary-text` description
- `StatusDot({ live?: boolean, label: string })`: a dot, `animate-pulse` only when `live`, with `sr-only` label text
- `Skeleton({ className? })`: `bg-surface-subtle rounded-md animate-pulse`, `aria-hidden`
- `index.ts`: barrel export of all the above

- [ ] **Step 1: Implement the components** using `cn` from `src/lib/utils.ts`, and only rule-compliant classes.
- [ ] **Step 2: Verify.** Run `node scripts/check-design.mjs src/components/ui src/components/landing/primitives.tsx && npm run build && npm run lint`. Expected: 0 findings, and the build and lint pass.
- [ ] **Step 3: Commit.** Message: `feat(frontend): add token-based ui primitives`.

---

### Migration recipe (applies to Tasks 5–8)

1. Run `node scripts/check-design.mjs <task paths>` and save the failing output. This is the red test.
2. Replace values using this mapping:
   - `#131311`, `#0c0c0d`, `#161618` → `ink`
   - `#1c1c1a`, `#1e1e1c`, `#1a1a17` (on ink surfaces) → `surface` / `surface-subtle`
   - `#fffdf6`, `#FAF8F5` → `cream`
   - `#f3f2ea` → `sand`
   - `#c6fd50`, `#d4fe00` → `lime`
   - `#8d8d8a` → `muted-text`
   - `#575755` → `secondary-text`
   - `#ffbf00` → `caution`
   - `#ff6b6b` → `conflict`, or `destructive` for delete actions
   - `bg-white` → `bg-surface`
   - inline styles → `var(--lime)`, `var(--line)`, and so on
   - any other hex → the nearest token
3. Replace font sizes:
   - `text-[7–11px]` → `text-label`
   - `text-[12px]` → `text-xs`
   - `text-lg` → `text-xl`
   - `text-3xl` → `text-2xl` or `text-4xl`, whichever matches the hierarchy level
   - `text-5xl` / `text-7xl` → `text-6xl`
   - `rounded-2xl`/`rounded-3xl` → `rounded-xl`
4. Replace ad-hoc buttons, cards, inputs, badges, skeletons and live dots with the `ui/` primitives. Replace the inline grid-background gradients with the existing `grid-lines` utility.
5. Remove any `hover:scale-*`/`hover:-translate-y-*` and any decorative `animate-*` that isn't a live status or loading state.
6. Run the check again and expect 0 findings. Then run `npm run build && npm run lint`, which must pass.
7. **Visual check.** Run `npm run dev` and look at each touched route at 375px and 1280px wide. Confirm that text is readable on cream, sand and ink, that cards separate from the page, and that focus rings are visible when tabbing.
8. Commit.

### Task 5: Dashboard shell and auth

**Files:** `src/layouts/DashboardLayout.tsx`, `src/pages/LoginPage.tsx`, `src/pages/RegisterPage.tsx`, `src/components/AuthGraphic.tsx`, `src/pages/DashboardPage.tsx`

- [ ] Follow the migration recipe. Login and Register use `Field` and `Button`. In the layout, the logo `alt` becomes `"flags.dev"`.
- [ ] Commit. Message: `refactor(frontend): migrate dashboard shell and auth pages to tokens`.

### Task 6: Projects and environments

**Files:** `src/pages/projects/ProjectListPage.tsx`, `src/pages/projects/ProjectSettingsPage.tsx`, `src/pages/environments/EnvironmentListPage.tsx`

- [ ] Follow the migration recipe. Each page uses `PageHeader`, `Card` and `Skeleton` for loading. Any of these pages that is still over 400 lines afterwards gets its list item and its create/edit form split into sibling files in the same folder (`ProjectCard.tsx`, `EnvironmentRow.tsx`, and so on).
- [ ] Commit. Message: `refactor(frontend): migrate project and environment pages`.

### Task 7: Flags, evaluation tester, and audit log

**Files:** `src/pages/flags/FeatureFlagListPage.tsx`, `src/components/evaluation/*.tsx`, `src/components/EvaluationTesterModal.tsx`, `src/pages/audit/AuditLogListPage.tsx`

- [ ] Follow the migration recipe. Flag on/off state uses `Badge tone="lime"` with the text "On", or `tone="neutral"` with "Off", so it isn't shown by color alone. Both list pages use `grid-lines` instead of the inline gradient.
- [ ] Commit. Message: `refactor(frontend): migrate flags, evaluation and audit pages`.

### Task 8: Landing page visuals

**Files:** everything in `src/components/landing/*.tsx` that remains after Task 3, plus `src/pages/LandingPage.tsx`

- [ ] Follow the migration recipe. In `ReleaseSimulator`, the `animate-ping` live indicator becomes `StatusDot live`.
- [ ] Commit. Message: `refactor(frontend): migrate landing sections to tokens`.

### Task 9: Landing copy and imagery honesty

**Files:** `src/components/landing/HeroSection.tsx`, `src/components/landing/DeveloperSection.tsx`, `src/pages/LandingPage.tsx`, and any section the `banned-copy` rule flags

- [ ] **Step 1: Run the copy and alt checks.** Run `node scripts/check-design.mjs src/components/landing src/pages/LandingPage.tsx`. Expected: 0 findings after Task 8. Then do a manual copy audit against the Global Constraints copy rule.
- [ ] **Step 2: Make the hero image decorative.** In HeroSection, change it to `alt=""` and add `aria-hidden="true"`.
- [ ] **Step 3: Label the Java SDK as planned.** The Java SDK doesn't exist yet (issues #112–#119). In DeveloperSection, change the "Java SDK" card label to "Java SDK · planned" and link it to `https://github.com/shubhamskadam89/feature-flag-service/issues/112`. The HTTP API stays the primary integration shown.
- [ ] **Step 4: Rewrite the simulator lead.** In LandingPage, replace "Interactive evaluation console. Simulate rollout target adjustments against current baseline settings to calculate exact context exposure change." with "Drag the rollout and see exactly which users move in or out, before you touch production."
- [ ] **Step 5: Verify.** Run `npm run build && npm run lint` and do the visual check of `/` at 375px and 1280px wide.
- [ ] **Step 6: Commit.** Message: `fix(frontend): honest landing copy and decorative hero image`.

---

### Task 10: Accessibility lint, whole-tree gate, and CI

**Files:** `frontend/package.json`, `frontend/eslint.config.js`, `.github/workflows/ci.yaml`, `docs/product/visual-direction.md`

- [ ] **Step 1: Install the accessibility plugin.** Run `npm i -D eslint-plugin-jsx-a11y --legacy-peer-deps`. The plugin's peer range stops at ESLint 9, and the project uses ESLint 10. Add `jsxA11y.flatConfigs.recommended` to the `extends` array.
- [ ] **Step 2: Run lint.**
  - If the plugin crashes under ESLint 10, uninstall it, keep the design check's `img-alt` rule as the accessibility gate, and say so in the PR description.
  - Otherwise, fix every `jsx-a11y/*` error, typically labels, `click-events-have-key-events` and `no-static-element-interactions`. Use `<button>` instead of a clickable `<div>`.
- [ ] **Step 3: Run the whole-tree gate.** Run `npm run test:design && npm run check:design && npm run build && npm run lint`. Expected: everything passes with 0 design findings.
- [ ] **Step 4: Add CI steps.** In `ci.yaml`'s frontend job, after "Run linter", add `npm run test:design` and `npm run check:design`, both with `working-directory: frontend`.
- [ ] **Step 5: Document the guardrails.** Add a "## Guardrails" section to `visual-direction.md`. It lists the Global Constraints above and points to `npm run check:design` as the enforcement.
- [ ] **Step 6: Commit.** Message: `ci(frontend): enforce design guardrails and a11y lint`.
