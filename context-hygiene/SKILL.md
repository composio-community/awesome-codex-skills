---
name: context-hygiene
description: Audit Turn-1 context bloat and prompt cache reads across Claude Code, Codex, and Antigravity, safely archive unused globals, and install non-blocking boundary guards with 1-command rollback.
license: MIT
metadata:
  author: Seunghyun Lee (epoko77-ai)
  version: "0.2.0"
  repository: https://github.com/epoko77-ai/context-hygiene
---

# context-hygiene

Zero-LLM CLI + non-blocking hook that reduces prompt cache reads across Claude Code, Codex CLI, and Antigravity without model downgrades or lossy auto-compaction.

Source repository: https://github.com/epoko77-ai/context-hygiene

## Workflow

1. **One-command scan (read-only)**:
   ```bash
   uvx --from git+https://github.com/epoko77-ai/context-hygiene.git context-hygiene scan --days 30
   ```
   (Or `context-hygiene scan --days 30` if installed locally; use `xray` for full per-plugin details and Codex remote pack checks under `~/.codex/plugins/cache`.)

2. **Preview before any mutation**:
   ```bash
   uvx --from git+https://github.com/epoko77-ai/context-hygiene.git context-hygiene apply --dry-run
   ```
   Show the user: Turn-1 bloat sources, zero-call skills/agents/MCPs (externally symlinked skills under `~/.gemini/skills`, `~/.agents/skills`, or `~/.codex/skills` are always protected), and the suggested `--disable-plugin` / `--keep-plugin-in` flags.

3. **Apply only after confirmation**:
   ```bash
   context-hygiene apply --lang en   # or --lang ko
   ```

4. **Rollback or restore anytime**:
   ```bash
   context-hygiene rollback latest
   context-hygiene restore --skill <name>
   context-hygiene status
   ```
