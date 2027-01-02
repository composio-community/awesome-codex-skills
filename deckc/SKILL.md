---
name: deckc
description: Compile plain Markdown (.md) or declarative YAML into 100% native editable PowerPoint (.pptx) presentations in ~6–9 ms using the deckc Rust CLI or built-in stdio MCP server, with deterministic layout linting (overflow, overlap, WCAG contrast + fix_hint), 5 multi-theme templates, 1-image full-deck QA preview grids, and lossless .pptx inspect/patch/diff. Use when creating, linting, inspecting, patching, or diffing slide decks without Chromium, Node, Python, Pandoc, or LibreOffice.
---

# deckc — Pure-Rust Markdown & YAML to Native `.pptx` Compiler

Compile plain **Markdown (`.md`)** or declarative **YAML** into **100% native editable `.pptx`** files in ~6–9 ms with deterministic layout linting, 5 industry templates across 3 themes, single-image full-deck visual QA grids, and a built-in stdio MCP server — zero Chromium, Node, Python, Pandoc, or LibreOffice required.

## Prerequisites & Installation

Check whether `deckc` is already available:

```bash
command -v deckc && deckc --version
```

If `deckc` is not installed, ask the user before installing. Supported installation methods:

- **Homebrew (macOS arm64 / Linux x86_64):**
  ```bash
  brew install longint2/tap/deckc
  ```
- **Prebuilt binary (macOS arm64 / Linux x86_64 / Windows x86_64):** download from [longint2/deckc releases](https://github.com/longint2/deckc/releases/latest).
- **From source (Rust 1.88+):**
  ```bash
  git clone https://github.com/longint2/deckc.git
  cd deckc && cargo build --release --locked
  ```

> **Note:** `v0.6.x` binaries and the Homebrew formula (`longint2/tap/deckc`) include the full command set: `schema`, `templates`, `init --template`, `from-md`, `to-md`, `watch` (live-reload SVG preview studio), `check` (YAML/Markdown), `build` (YAML/Markdown + native OOXML speaker notes), `inspect`, `patch`, `diff`, and built-in stdio MCP server (`deckc mcp --root <dir>`, 8 tools).

## Core Workflow: Creating a New Deck

Choose either **Markdown (fastest for existing docs/outlines)** or **YAML (fine-grained layout control)**, and always follow **Author -> Check -> Fix -> Build + Preview**:

### Option A: Direct from Plain Markdown (`.md`)

`deckc check` and `deckc build` accept `.md` files directly (Marp-style `---` slide breaks or automatic heading splits, optional YAML frontmatter, `###` multi-column cards, GFM tables, images, and fenced `chart` / `flow` blocks):

```bash
deckc check slides.md --json
deckc build slides.md -o slides.pptx --preview grid.png --strict

# Or convert .md into editable deckc YAML for fine-grained adjustments:
deckc from-md slides.md -o deck.yaml

# Live-reload browser preview studio (SVGs + real-time linter + speaker notes + 1-click .pptx):
deckc watch slides.md --port 4173
```

Add native PowerPoint speaker notes with `<!-- notes: ... -->` in Markdown or `notes: "..."` on any YAML slide.

### Option B: Declarative YAML & Built-in Industry Templates

1. **Load the compact (<800-token) IR reference** (or scaffold from one of 6 built-in templates):
   ```bash
   deckc schema
   deckc templates
   # Starter template (demo, arch, launch, earnings, defense, weekly):
   deckc init deck.yaml --template arch
   ```

2. **Write `deck.yaml`** using orthogonal layout primitives:
   - **Aspect ratios:** `"16:9"` (960x540 pt, default) or `"4:3"` (720x540 pt)
   - **Themes:** `"obsidian-dark"` (default), `"swiss-light"`, `"editorial"`
   - **Slide layouts:** `"hero"`, `"stack"`, or `{ type: "grid" | "row" | "col", cols: 2, gap: 20 }`
   - **Nodes:** `heading`, `text`, `bullets`, `stat`, `card`, `table`, `chart` (`bar` | `hbar` | `line`), `flow`, `image`, plus nested `row` / `col` / `grid` containers
   - Keep copy concise (prefer short bullets, stats, tables, and charts over paragraphs) to stay within slide density and legibility budgets.

3. **Run deterministic layout linting:**
   ```bash
   deckc check deck.yaml --json
   ```
   Inspect every entry in `diagnostics`:
   - **Errors (must fix until `errors == 0`):**
     - `E001_TEXT_OVERFLOW`: text overflows its container or slide bounds
     - `E002_ELEMENT_OVERLAP`: leaf bounding boxes collide
     - `E003_LOW_CONTRAST`: WCAG 2.1 contrast ratio below 4.5:1
     - `E004_INVALID_CHART`: empty or mismatched chart series
     - `E005_MISSING_IMAGE`: missing local PNG/JPEG asset
   - **Warnings (review and resolve when practical):**
     - `W001_DENSITY_TOO_HIGH`: slide coverage exceeds 62%
     - `W002_VISUAL_IMBALANCE`: content centroid skewed across the slide
     - `W003_FONT_TOO_SMALL`: text smaller than `12pt`

   Apply the exact `node_path`, `measured`, and `fix_hint` suggestions from the JSON output, then re-run `deckc check deck.yaml --json` until `errors == 0`.

4. **Compile native editable `.pptx` + 1-image QA grid:**
   ```bash
   deckc build deck.yaml -o out.pptx --preview grid.png --strict
   ```
   - `--strict` aborts the build if any lint errors remain.
   - `--preview grid.png` renders the entire deck into a single composite PNG so you can visually audit layout, hierarchy, and alignment at 1-image token cost.

5. **Visual QA:** Inspect `grid.png` (if your harness supports image viewing), refine `deck.yaml` if spacing or emphasis can be improved, and re-run `check` + `build`.

## Working with Existing `.pptx` Files

- **Reverse-summarize any `.pptx` into compact text or JSON:**
  ```bash
  deckc inspect presentation.pptx --json
  ```
  Returns slide dimensions, extracted color palette, per-slide shape/table/image counts, and text content.

- **Losslessly patch text in an existing `.pptx` (`v0.3.0+`):**
  Preserves slide masters, layouts, styles, and embedded media. Create a YAML ops file:
  ```yaml
  replace:
    - slide: 1
      find: "Q3 Roadmap"
      to: "Q4 Roadmap"
    - find: "Draft"
      to: "Final"
  ```
  Apply to a **new** output path so the original file is preserved:
  ```bash
  deckc patch presentation.pptx --ops patch.yaml -o presentation-updated.pptx --json
  ```
  Check `unmatched_rules` in the JSON report to confirm every intended replacement matched.

- **Reverse-compile any `.pptx` back into editable `deckc` Markdown (`v0.6.0+`):**
  ```bash
  deckc to-md presentation.pptx -o slides.md
  ```
  Extracts headings, bullets, GFM tables, and native speaker notes (`<!-- notes: ... -->`).

- **Structured slide-by-slide diff (`v0.3.0+`):**
  ```bash
  deckc diff presentation.pptx presentation-updated.pptx --json
  ```

## Safety & Operational Guidelines

- **100% local and offline:** `deckc` performs no network calls and never uploads slide content or assets.
- **Non-destructive outputs:** Always write compiled or patched decks to explicit paths (`-o out.pptx`) and avoid overwriting an existing user `.pptx` without explicit confirmation.
- **Asset hygiene:** Only reference local PNG/JPEG image paths inside the active project directory.
