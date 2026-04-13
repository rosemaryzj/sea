# Chatbox Composer Spacing And Type Scale Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nudge the bottom composer upward, increase input-area typography by 1.2px, and modestly enlarge prompt space without changing overall layout structure.

**Architecture:** Keep the React structure unchanged and apply the tweak through focused `layout.css` edits around the workspace composer and chatbox blocks. Use a targeted render test to lock the chatbox structure, then verify with full frontend build before packaging and redeploying.

**Tech Stack:** React, Vite, PrimeReact, CSS, Vitest, systemd deployment

---
