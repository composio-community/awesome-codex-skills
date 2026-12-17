---
name: mocktrap
description: Catch and block AI test-cheating before finishing a task (skipped tests, self-mocks, tautological assertions, weakened tests, and NODE_ENV test branches) using the local mocktrap Rust AST and mutation gate across Python, TypeScript/JS, Go, and Rust. Use before completing any bug fix, refactor, or PR to verify that green tests represent real fixes.
metadata:
  short-description: Stop AI agents from faking green tests
---

# mocktrap

## Overview

`mocktrap` is a single 7.9 MB local Rust binary (zero LLM calls, zero network syscalls) that scans `git diff` with Tree-sitter AST rules (`MT01`-`MT18`) and optional sandboxed mutation checking (`--mutate` / `MT19`) to ensure tests genuinely verify fixes rather than skipping, self-mocking, or weakening assertions.

Repository: https://github.com/realUdachnik/mocktrap

## Quick Install

```bash
curl -fsSL https://raw.githubusercontent.com/realUdachnik/mocktrap/main/install.sh | sh
mocktrap init --agent codex
```

## Workflow

1. Run the fast diff-scoped AST gate (<75 ms) before reporting a task complete:
   ```bash
   mocktrap check
   ```
2. For critical bug fixes or newly written tests, run the sandboxed mutation check to catch mock theater:
   ```bash
   mocktrap check --mutate
   ```
3. If `mocktrap` exits with code `2`, fix the reported root cause in production code rather than modifying or skipping the failing test, then re-run tests and `mocktrap check`.
