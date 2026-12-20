---
name: alphasift
description: "Multi-market read-only stock screening and paper track-record evaluation skill (CN, US, HK, JP, KR, TW, IN). Use when screening equities with auditable YAML factor strategies (dual_low, us_momentum_quality, global_value, volume_breakout), diagnosing a single ticker, replaying candlestick patterns, or handing a zero-token shortlist to downstream research agents via alphasift CLI or STDIO MCP."
---

# AlphaSift — Multi-Market Stock Screening & Empirical Track-Record Skill

Screen, score, and diversify equities across 7 markets (`cn`, `us`, `hk`, `jp`, `kr`, `tw`, `in`) with deterministic YAML factor strategies and optional code-enforced red-flag AI review. Research and screening only — no automated order execution.

## When to Use

- Screen a full market (`5,000+` stocks) down to a sector-diversified Top-K shortlist with zero LLM API keys (`--no-llm`).
- Run 3D single-ticker diagnostics (`alphasift check`) covering quote, 20-day K-line structure, overhead supply, and strategy filter checks.
- Replay candlestick patterns with walk-forward `next_open` + HAC / BH-FDR testing (`alphasift patterns replay`).
- Connect as a zero-dependency STDIO MCP server (`uvx alphasift mcp`, 15 read-only tools) or save/evaluate paper `T+5 / T+10 / T+20` runs.

## Setup

```bash
pip install alphasift
# or zero-install via uvx:
uvx alphasift quickstart
# or register STDIO MCP in Codex:
codex mcp add alphasift -- uvx alphasift mcp
```

## Common Commands

```bash
# List available YAML strategies and supported markets
alphasift strategies
alphasift markets --json

# Zero-key deterministic screening
alphasift screen us_momentum_quality --market us --no-llm --max-output 5
alphasift screen dual_low --market cn --no-llm --max-output 5
alphasift screen global_value --market hk --no-llm --max-output 5

# Single-ticker diagnosis & local interactive workbench
alphasift check 600519 --market cn --json
alphasift ui
```

## References

- Source repository: https://github.com/ZhuLinsen/alphasift
- Live public `next_open` T+N track-record dashboard: https://alphasift.zhulinsen.tech/
- Full bilingual `SKILL.md`: https://github.com/ZhuLinsen/alphasift/blob/main/SKILL.md
