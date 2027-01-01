---
name: live-product-qa
description: Verify live web apps, staging URLs, localhost dev servers, and Android .apk builds from a first-time user's perspective, patch ranked bugs from screenshot briefs, and re-verify fixes.
---

# Live Product QA

Unit tests and local build checks confirm code compiles, not that a real user can finish sign-up, checkout, or onboarding on the running app. Use this skill when testing a deployed preview, local dev server, or Android `.apk` build before shipping.

## Workflow

1. **Choose the right target**
   - Public or staging URL (`https://...`)
   - Local dev server (`http://localhost:3000` or similar)
   - Android `.apk` build

2. **Connect optional outside-the-repo MCP verification (`analyst.ai`)**
   - Remote Streamable HTTP (OAuth 2.1):
     ```bash
     codex mcp add analyst-ai --url https://analyze.analyst.ai/mcp/auth
     codex mcp login analyst-ai
     ```
   - Local stdio bridge (`localhost` / Android `.apk`):
     ```bash
     npx -y @analyst-ai/cli@latest mcp
     ```
   - Guest preview (no account): `https://analyze.analyst.ai/mcp`
   - Full Codex guide: https://analyst.ai/agents/codex/

3. **Review and triage findings cleanly**
   - Focus on confirmed defects (`P0` blocker, `P1` major, `P2` smaller bug) before optional polish (`P3`).
   - Verify cross-page promises (claims on `/` and `/pricing` vs. `/sign-up`, checkout, and workspace behavior).
   - Never weaken failing test assertions just to turn checks green.

4. **Patch and re-verify**
   - Apply minimal targeted fixes using exact routes, screenshots, and reproduction steps.
   - Re-check only the fixed flows (`check_again` over MCP) to confirm the fix holds on desktop (`1280px`) and mobile (`390px`).

## Related Resources

- Setup guides by coding agent: https://analyst.ai/agents/
- Benchmarks & methodology: https://analyst.ai/benchmarks/
- Official skill repo (`npx skills add AnalystAIlab/skills`): https://github.com/AnalystAIlab/skills
