# Frontend Rebrand: Overview of the Parts

**Spec:** `docs/superpowers/specs/2026-12-11-frontend-rebrand-design.md` (approved 2026-12-11)
**Supersedes:** `docs/superpowers/plans/2026-12-10-frontend-human-design.md`. Its Tasks 1–2 are done (commits `3ea2e3b`..`36ed8a4`) and carry over. The rest of that plan is replaced by the parts below.
**Branch:** `feature/frontend-human-design`

The rebrand ships in five parts. Each part leaves the app building, linting and running. Each part gets its own plan file. A part's plan is written only after the previous part lands, because it depends on the names that part actually produced.

| Part | Plan file | What it delivers |
|---|---|---|
| 1. Foundation | `2026-12-11-frontend-rebrand-part1-foundation.md` | Design check: hex parsing, both theme blocks, banned imports. Dead components deleted. Dark and light tokens in `index.css`, with legacy aliases so unmigrated screens still render. Theme toggle, saved choice, and no flash on load. Logo recoloured, with a `Logo` component that swaps by theme. |
| 2. Component layer | `…-part2-components.md` | shadcn/ui init and the component list from the spec, themed to the tokens. Switch, Slider and Tabs use `--brand`. `motion` with `<MotionConfig reducedMotion="user">`. Custom `PageHeader`, `StatusDot`, `RolloutBar`, `RolloutDots`, `NumberTicker`. `THIRD_PARTY_NOTICES.md`. |
| 3. Dashboard | `…-part3-dashboard.md` | Shell and auth, projects and environments, flags, the evaluation tester and the audit log move onto `components/ui` and tokens. Flag rows use Motion `layout`. Dialogs use the 200ms fade and scale. Route fade at 150ms. |
| 4. Landing | `…-part4-landing.md` | Landing sections move onto tokens. Hero uses `RolloutDots` and `NumberTicker`. Honest copy: decorative hero image gets `alt=""`, the Java SDK is labelled "planned" with a link to issue #112, the simulator intro is rewritten. |
| 5. Gate and docs | `…-part5-gate.md` | `eslint-plugin-jsx-a11y`. Legacy token aliases removed. `check:design` passes on all of `src` and runs in CI. Visual direction doc updated. |

Rules for every part:

- Commits carry no `Co-Authored-By` trailer for Claude. This applies to subagents too.
- Everything copied from another project follows the spec's "Allowed sources" table and gets a line in `frontend/THIRD_PARTY_NOTICES.md`. That file is created in Part 2.
