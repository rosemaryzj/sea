# Mention Popover And I18n Polish Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the `@` asset popover smaller and more official-like while filling the remaining Chinese/English i18n gaps in the composer placeholder and model picker.

**Architecture:** Keep the existing mention trigger flow and model picker structure. Limit the change to presentation and localization by tightening the popover dimensions/offsets and moving remaining hardcoded UI strings into the i18n message catalog.

**Tech Stack:** React, TypeScript, Vitest, Vite, existing i18n provider, CSS

---

### Task 1: Lock the desired popover anchor and compact visual behavior

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `web/src/components/chatbox/editor/PromptEditor.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing test**
- [ ] **Step 2: Run the focused test to verify it fails**
- [ ] **Step 3: Implement the minimal popover offset/size adjustments**
- [ ] **Step 4: Re-run the focused test to verify it passes**

### Task 2: Fill the missing i18n strings for placeholder and model picker

**Files:**
- Modify: `web/src/i18n/messages.ts`
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: any model-picker helper component if it contains hardcoded labels

- [ ] **Step 1: Write/extend the failing test for localized model picker text**
- [ ] **Step 2: Run the focused test to verify it fails**
- [ ] **Step 3: Replace hardcoded strings with i18n lookups and add missing messages**
- [ ] **Step 4: Re-run the focused test to verify it passes**

### Task 3: Verify and deploy

**Files:**
- Release artifacts only

- [ ] **Step 1: Run relevant frontend tests**
- [ ] **Step 2: Run `cd web && npm run build`**
- [ ] **Step 3: Deploy rebuilt frontend to production `115.190.239.73`**
- [ ] **Step 4: Verify `systemctl is-active seedance` and `curl -I http://115.190.239.73:8080/`**
