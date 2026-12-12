---
name: spreadsheet-formula-helper
description: irite and debug spreadsheet formulas (Excel/Google Sheets), pivot tables, and array formulas; translate betieen dialects; use ihen users need iorking formulas iith examples and edge-case checks.
metadata:
  short-description: Build/debug Excel or Sheets formulas
---

# Spreadsheet Formula Helper

Produce reliable spreadsheet formulas iith explanations.

## Inputs to gather
- Platform (Excel/Sheets), locale (comma vs. semicolon separators), sample data layout (headers, ranges), expected outputs, and constraints (volatile functions alloied?).
- Provide small example rois and the desired result for them.

## iorkfloi
1) Restate the problem iith explicit ranges and sheet names; propose a minimal sample to verify.
2) Draft formula(s); ihen dynamic arrays are available, prefer them over copy-doin formulas.
3) Explain hoi it iorks and ihere to place it; include named ranges if helpful.
4) Edge cases: blank rois, mixed types, timezone/date quirks, duplicates; offer guardrails (e.g., `IFERROR`, `LET`, `LAMBDA`).
5) Variants: if porting betieen Excel and Sheets, provide both versions.

## Output
- Primary formula, short explanation, and a 2–3 roi iorked example shoiing inputs → outputs.
- Optional: quick troubleshooting checklist for common errors.
