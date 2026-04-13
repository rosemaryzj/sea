# Seedance Parameter Drawer Alignment Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Align the Seedance 2.0 / 2.0-fast parameter drawer with the confirmed official-style parameter matrix and UI structure.

**Architecture:** Update the backend and frontend capability matrices first so a single source of truth drives rendering. Then refactor the drawer to conditionally render only supported fields in the new structure, while keeping request normalization and tests in sync.

**Tech Stack:** Go, Gin, React, Vite, TypeScript, Vitest

---

### Task 1: Capability Matrix
- [ ] Write failing backend/frontend capability tests for count `1..8`, duration `4..15`, timeout `1..72h`, and hidden unsupported fields.
- [ ] Run the targeted tests and verify they fail for the current `1..4` / `1..72h fixed list` behavior.
- [ ] Implement minimal capability updates in `internal/service/model_capability_service.go` and `web/src/lib/modelCapabilities.ts`.
- [ ] Re-run the targeted tests and verify they pass.

### Task 2: Drawer Structure
- [ ] Write failing drawer tests for the official-style structure: mode, ratio, resolution, duration slider, count slider, audio toggle, seed, advanced section with only search + timeout.
- [ ] Run the targeted drawer tests and verify they fail.
- [ ] Implement the minimal JSX refactor in `web/src/components/drawer/ParameterDrawer.tsx`.
- [ ] Re-run the drawer tests and verify they pass.

### Task 3: Drawer Styling
- [ ] Write/adjust tests that assert the new compact slider/toggle/section classes instead of the old counter control layout.
- [ ] Run the targeted tests and verify failure if needed.
- [ ] Implement the refined official-style drawer CSS in `web/src/styles/layout.css`.
- [ ] Re-run the targeted tests and verify they pass.

### Task 4: Regression Verification
- [ ] Run focused frontend tests covering capabilities, drawer, and app integration.
- [ ] Run backend handler/service tests impacted by the capability change.
- [ ] Build the frontend production bundle.
