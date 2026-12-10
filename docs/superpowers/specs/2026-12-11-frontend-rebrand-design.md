# Frontend rebrand: two themes, a shared component layer, product motion

Status: proposed, 2026-12-11
Mockup: https://claude.ai/artifact/BhSMvbkv897s542mkH3DKv (rows "Dark mode" and "Light mode")
Supersedes: the "keep the lime brand" constraint in `docs/superpowers/plans/2026-12-10-frontend-human-design.md`

## Why

Some code fixes are already done (design check script, contrast fixes). Even so, the UI doesn't look like a serious open-source project. The brand is lime on cream. Most motion is decorative, and the dashboard is hand-styled screen by screen with raw hex values. We want:

- a recognisable palette in two themes
- a real component layer, built on existing libraries so we don't start from zero
- motion that shows the product working

## Goals

- **Dark theme** (charcoal, dusty purple, gold) is the default for every visitor. **Light theme** (forest green, cream, coral) is one click away, and the choice is remembered.
- Both themes run on the **same token names**, so a component never knows which theme it is in.
- Every interactive element comes from **one component layer** (`src/components/ui`): buttons, inputs, switches, tables, dialogs, menus, tabs, toasts and so on. That layer is built on shadcn/ui and Radix.
- Motion demonstrates the product: rollout dots moving in and out, the exposure number following the slider, switches flipping, list rows re-ordering. With reduced motion, every one of these shows its end state instantly.
- Everything we ship stays redistributable under the project's open-source license.

## Non-goals

- A theme editor, or more than two themes.
- Redesigning page layouts or flows. The structure from the existing plan's Tasks 5–9 stays; only the visual layer changes.
- New product features. The "ramping" and "stale" badges in the mockup are placeholders for planned features and are not built here.

## Anti-goals

The rebrand fails even if it technically works if it ends up with any of these:

- Purple or green gradients, glows, animated blobs, spotlight effects or "AI landing page" hero tricks.
- Every section inside a rounded card.
- Animation that runs on its own without showing something about flags or rollouts.
- Code copied from a source whose license forbids redistributing it (see "Allowed sources").

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | **shadcn/ui on Radix, plus Motion.** We own the component source, theme it through our CSS variables, and add MIT-licensed motion pieces from Magic UI and Motion Primitives where they fit. | We still style each component once. In exchange, we get full control, accessible behaviour from Radix, and no theme engine to fight. |
| B | HeroUI or a similar ready-styled kit | Fastest first screen. Its own theme system and visual language would pull against the palette, and the result looks like every other HeroUI app. |
| C | Keep hand-building primitives (the old plan's Task 4) | No new dependencies. Slowest, and we would re-solve focus traps, menus and dialogs that Radix already gets right. |

The motion library is **Motion** (`motion`, MIT). We rejected GSAP because it uses a custom license, not an OSI one.

## Allowed sources

Each source below was checked against its license file on 2026-12-11.

| Source | License | Use |
|---|---|---|
| shadcn/ui | MIT | Base components, copied into `src/components/ui` via its CLI |
| Radix UI | MIT | Comes with shadcn components |
| Motion | MIT | All JavaScript-driven animation |
| Magic UI | MIT | May copy individual components (e.g. number ticker), restyled to our tokens |
| Motion Primitives | MIT | May copy individual components (e.g. text transitions, animated group) |
| lucide-react | ISC | Icons (already used) |
| **React Bits** | MIT + Commons Clause | **Inspiration only.** Do not copy, port or install the code. |
| **Animate UI** | MIT + Commons Clause | **Inspiration only** |
| **Aceternity UI** | Custom licence | **Inspiration only** |
| **GSAP** | Custom "no charge" licence | Not used. Motion covers what we need. |
| 21st.dev | Varies per component | Copy only components whose own license is MIT, Apache-2.0 or ISC. Others are inspiration only. |

**Inspiration only** means we may study a component's demo and rebuild the same effect ourselves with Motion and our tokens. The rules:

- Work from the visible behaviour (what moves, when, how fast), not from their source file.
- Write our own structure and names.
- The result must still pass the anti-goals.
- The PR names the component that inspired it, for example "inspired by React Bits CountUp".

Ideas and visual effects are free to reuse. A line-by-line rewrite of their code with renamed variables still counts as copying.

Every copied component keeps its copyright notice. It also gets a line in `frontend/THIRD_PARTY_NOTICES.md` naming the source, the license and the file it landed in. The design check script fails if code imports from the packages we don't install (`react-bits`, `animate-ui`, `gsap`, `@aceternity`).

## Theme tokens

The token names are shared. The values change per theme. Dark values live on `:root`, light values on `[data-theme="light"]`. Tailwind v4's `@theme inline` maps them to utilities.

| Token | Job | Dark | Light |
|---|---|---|---|
| `--background` | page | `#1c1b22` charcoal | `#fffdf6` cream |
| `--surface` | cards, table, inputs | `#25242d` | `#fffdf6` (with border) |
| `--surface-sunken` | bands, sidebar | `#17161c` / sidebar `#141318` | `#f3f2ea` sand |
| `--surface-inverse` | hero card, sidebar in light | `#25242d` | `#1f3d2f` deep forest |
| `--border` | lines | `#3d3b47` | `#e4e2d8` |
| `--foreground` | text | `#ece9f2` | `#1b2a22` |
| `--muted-foreground` | secondary text | `#a9a6b4` | `#5d6a62` |
| `--brand` | "on" state: switches, rollout bars, selected tab | `#7a6a92` dusty purple | `#2f6b4f` forest |
| `--brand-foreground` | brand as text, links | `#b3a6c9` | `#1f4d3a` |
| `--highlight` | main buttons, key numbers, underline | `#d4a84b` gold | `#e8735a` coral |
| `--highlight-foreground` | highlight as text | `#d4a84b` | `#b84a33` |
| `--on-highlight` | text on a highlight fill | `#1c1b22` | `#1b2a22` |
| `--ring` | focus ring | `#d4a84b` | `#b84a33` |
| `--control-off` | switch off, slider track | `#74717f` | `#7d8a82` |
| `--destructive` | delete, errors | `#e8a0a0` | `#a3271f` |

shadcn's own variable names map onto these:

- `primary` → `highlight`
- `primary-foreground` → `on-highlight`
- `accent` (shadcn's hover background) → a 10% tint of `--brand`
- `ring` → `ring`
- `destructive` → `destructive`

shadcn's Switch, Slider and Tabs use `primary` for their active state. We restyle them to use `--brand`, because gold and coral are reserved for actions and key numbers.

Measured contrast (WCAG):

- Text pairs all pass 4.5:1.
  - Dark: text 14.2, muted 7.2, brand text 7.5, gold 7.7, text on gold 7.7.
  - Light: text 14.7, muted 5.6, brand text 9.5, coral text 5.1, text on coral 5.0, light coral on deep forest 5.8.
- UI fills pass 3:1 against their background, except one: light coral fill on cream is 2.9:1. Coral buttons stay readable because their label is 5.0:1. Coral is never the only thing marking a state.

`check-design.mjs` gets a contrast check for both theme blocks.

Destructive and coral must stay distinct in light mode. Destructive actions always carry an icon and the word ("Delete"), never colour alone.

## Theme switching

- The default is dark for everyone. We do not follow `prefers-color-scheme`, because dark is the brand's first impression.
- The toggle is a sun/moon icon button in the landing navbar and in the dashboard header. It sets `data-theme="light"` on `<html>` and stores `theme=light|dark` in `localStorage`.
- A small inline script in `index.html` applies the stored theme before first paint, so the page never flashes dark before switching to light.

## Type

No change: Satoshi for display, Inter for UI text, JetBrains Mono for keys and numbers. The type scale and radius rules from the existing plan's Global Constraints still apply.

## Components

Added through the shadcn CLI into `src/components/ui`, then themed:

- button, input, label, textarea
- switch, slider, checkbox, select
- table, tabs, badge, card, separator, skeleton
- dialog, sheet (mobile nav), dropdown-menu, tooltip
- sonner (toasts)

These stay custom and live beside them: `PageHeader`, `StatusDot`, `RolloutBar`, `RolloutDots` (the mockup's dot grid), `ThemeToggle` and `NumberTicker` (adapted from Magic UI).

## Motion

- `<MotionConfig reducedMotion="user">` wraps the app. CSS keyframes are also stopped by the existing reduced-motion block.
- Allowed motion:
  - **Rollout dots** recolour as the percentage changes, 300ms.
  - **NumberTicker** on exposure and key counts: counts up on first view, then follows input.
  - **Switches** slide their thumb with a spring, and the row badge updates.
  - **Flag list** rows animate position when filtered or sorted (Motion `layout`).
  - **Dialogs and sheets** fade and scale from 0.98, at most 200ms.
  - **Route changes** fade content in at 150ms. No slides and no scroll-jacking.
- Not allowed: looping decoration, parallax, marquees, cursor followers, background animation.

## Logo

The existing logo PNGs (`frontend/public/logo-*.png`, `favicon.png`, `frontend/assets/*.png`) are recoloured to the new palette. There is one dark-background variant and one light-background variant, and `<picture>` or the theme picks between them.

The toggle-pill mark in the mockup was a stand-in. Whether to adopt it as the real logo is left open (see below).

## Effect on the existing plan

Plan: `docs/superpowers/plans/2026-12-10-frontend-human-design.md`.

- **Task 1** (design check): done. It gains the banned-import rule and the two-theme contrast check.
- **Task 2** (tokens): redone with the table above. The contrast and reduced-motion work from commits `12f6e99` and `36ed8a4` carries over.
- **Task 3** (delete dead components): unchanged.
- **Task 4** (primitives): becomes "set up shadcn/ui and Motion, theme the components, add the custom ones".
- **Tasks 5–9** (screens): migrate onto `components/ui` and the new tokens. The hex map in the migration recipe is replaced by the token table.
- **Task 10** (a11y, CI, docs): adds `THIRD_PARTY_NOTICES.md`.

## Left to the builder

- The exact Motion spring values and durations, within the limits above.
- Whether `surface` in light mode needs its own off-white. Start with cream plus a border.
- Which Magic UI or Motion Primitives pieces to adopt beyond NumberTicker. Each one must pass the anti-goals.

## Open (for the owner)

- Should the toggle-pill mark from the mockup become the logo, or do we only recolour the current logo?
