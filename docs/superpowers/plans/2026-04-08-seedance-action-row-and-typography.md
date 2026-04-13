# Seedance Action Row And Typography Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 统一结果卡片动作区与左侧执行说明的字体风格，优化 prompt 正文字体，并把参考上传区压缩成三枚紧凑入口。

**Architecture:** 不改业务数据流，只调整前端组件结构与样式层。结果卡片通过 hover state 展开动作，prompt 和输入框通过共享 typography class 统一风格，上传区通过删减辅助文案来压高度。

**Tech Stack:** React, Vite, PrimeReact, CSS, Vitest

---

### Task 1: Refine result action row behavior

**Files:**
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/results/ResultMessage.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write failing tests for collapsed action trigger and unified action typography class**
- [ ] **Step 2: Run `cd web && npx vitest run src/components/results/ResultMessage.test.tsx` and verify the new cases fail**
- [ ] **Step 3: Implement hover-expand structure and matching typography classes**
- [ ] **Step 4: Re-run `cd web && npx vitest run src/components/results/ResultMessage.test.tsx` and verify green**

### Task 2: Unify prompt typography

**Files:**
- Modify: `web/src/components/results/PromptMessage.tsx`
- Modify: `web/src/components/results/PromptMessage.test.tsx`
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write failing tests for refined prompt/input typography classes**
- [ ] **Step 2: Run `cd web && npx vitest run src/components/results/PromptMessage.test.tsx src/components/chatbox/Chatbox.test.tsx` and verify the new cases fail**
- [ ] **Step 3: Implement shared prompt typography classes**
- [ ] **Step 4: Re-run `cd web && npx vitest run src/components/results/PromptMessage.test.tsx src/components/chatbox/Chatbox.test.tsx` and verify green**

### Task 3: Compress reference upload strip

**Files:**
- Modify: `web/src/components/chatbox/ModeUploadSlots.tsx`
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write failing tests asserting reference mode only shows 图片/视频/音频 without helper/limit copy**
- [ ] **Step 2: Run `cd web && npx vitest run src/components/chatbox/Chatbox.test.tsx` and verify the new cases fail**
- [ ] **Step 3: Implement compact upload slot markup and CSS**
- [ ] **Step 4: Re-run `cd web && npx vitest run src/components/chatbox/Chatbox.test.tsx` and verify green**

### Task 4: Final verification

**Files:**
- No code changes expected

- [ ] **Step 1: Run `cd web && npm test`**
- [ ] **Step 2: Run `cd web && npm run build`**
