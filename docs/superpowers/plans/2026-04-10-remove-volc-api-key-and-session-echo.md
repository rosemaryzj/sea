# Remove Unused volc.api_key And Stop Echoing Session API Key Implementation Plan
> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the dead `volc.api_key` backend config and stop returning the session API key to the frontend while preserving login/session behavior.

**Architecture:** Keep the current server-side session model unchanged for provider calls, but narrow the public surface: config only retains `base_url`, and `/api/v1/auth/session` returns authentication state only. Update backend and frontend tests to lock the new contract before implementation.

**Tech Stack:** Go, Gin, YAML config, React/Vite, Vitest, systemd deployment

---
