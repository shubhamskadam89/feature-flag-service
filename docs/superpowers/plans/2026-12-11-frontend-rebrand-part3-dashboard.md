# Frontend Rebrand Part 3: Dashboard Implementation Plan

> Executed inline by a single agent (limited token budget). One commit per task.

**Goal:** Move every dashboard screen onto `src/components/ui` and the theme tokens, so both themes work and `npm run check:design` passes on each migrated file.

**Spec:** `docs/superpowers/specs/2026-12-11-frontend-rebrand-design.md` (Components, Motion). Builds on Part 2 (`…-part2-components.md`).

## Global Constraints

- No hex, `bg-white`, arbitrary `var()` colours, or `dark:` in migrated files; tokens only. `node scripts/check-design.mjs <file>` must pass for each migrated file.
- Interactive elements come from `components/ui` (Button, Input, Label, Switch, Dialog, Table, Badge, DropdownMenu, Select, Tabs, Sheet for mobile nav).
- Flag list rows animate position with Motion `layout`. Dialogs keep the 200ms fade and 0.98 scale from Part 2. Route content fades in over 150ms. No slides.
- Behaviour, API calls and routes do not change. Existing tests stay green.

## Review Focus

- The flag toggle must stay optimistic and keyboard-operable (Switch is a real `role="switch"`).
- Dialogs must still close on success and keep the error message visible on failure.
- The mobile sidebar must be reachable (Sheet) and close when you navigate.
- Light theme: text on `--surface-sidebar` (forest) must use the inverse tokens.
- Reduced motion: route fade and row layout show their end state instantly.

---

- [ ] **Task 1: Shell.** `layouts/DashboardLayout.tsx` (sidebar on `surface-ink`, Sheet on mobile, DropdownMenu for the user menu, 150ms route fade with Motion keyed on pathname).
- [ ] **Task 2: Auth.** `pages/LoginPage.tsx`, `pages/RegisterPage.tsx`, `components/AuthGraphic.tsx` (Card, Input, Label, Button; the graphic uses RolloutDots).
- [ ] **Task 3: Projects.** `pages/projects/ProjectListPage.tsx`, `ProjectSettingsPage.tsx` (PageHeader, Card, Dialog).
- [ ] **Task 4: Environments.** `pages/environments/EnvironmentListPage.tsx` (Table, Dialog, Badge, copy-key toast).
- [ ] **Task 5: Flags.** `pages/flags/FeatureFlagListPage.tsx` (Switch, StatusDot, RolloutBar, Motion `layout` rows, Dialog).
- [ ] **Task 6: Evaluation tester.** `components/evaluation/*`.
- [ ] **Task 7: Audit log.** `pages/audit/AuditLogListPage.tsx` (Table, Badge, Select filters).

Each task: migrate, run `npm test`, `npm run lint`, `npm run build`, `check:design` on the touched files, commit.
