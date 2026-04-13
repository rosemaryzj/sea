# Error Copy And Header Typography Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Beautify known Volcano error messages for users and unify header typography with the chatbox mode button style.

**Architecture:** Add a tiny frontend-only error normalization layer that maps known provider errors to concise Chinese copy before rendering failed task cards. Then tighten header typography by reusing the visual rhythm of the chatbox mode buttons through aligned font-size, weight, and letter-spacing tokens in the topbar CSS.

**Tech Stack:** React, TypeScript, Vitest, CSS

---

### Task 1: Known Error Copy Mapping

**Files:**
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/results/ResultMessage.test.tsx`

- [ ] **Step 1: Write the failing test**
- [ ] **Step 2: Run test to verify it fails**
- [ ] **Step 3: Add minimal known-error mapping for privacy/sensitive video rejection**
- [ ] **Step 4: Run test to verify it passes**

### Task 2: Header Typography Unification

**Files:**
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write/assert the topbar typography hooks that will be used for the unified style**
- [ ] **Step 2: Run test to verify it fails if needed**
- [ ] **Step 3: Apply minimal CSS changes so topbar trigger/filter text matches chatbox mode typography rhythm**
- [ ] **Step 4: Run targeted tests and build verification**
