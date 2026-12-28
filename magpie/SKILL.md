---
name: magpie
description: Drive the magpie web scraper (CLI + MCP) — fetch, clean, and extract structured data from any page with zero LLM by default
---

# magpie — web scraping for agents

magpie is a local-first Go CLI that turns web pages into clean markdown or
typed JSON: fetch (requests, with browser escalation only when a page needs
it) → clean (trafilatura boilerplate removal) → extract (JSON Schema,
zero-LLM selectors, or BYOK LLM). One static binary, no account, no credits.

Setup: `magpie init --client <claude-code|claude-desktop|cursor|windsurf|vscode|zed|cline|opencode|pi|codex>`
writes the MCP stanza into that client's config (merge, idempotent, one-time
`.magpie.bak` backup), `magpie init --all` configures all detected installed
global clients (`--dry-run` previews without writing), and `magpie init --check`
verifies configured files, binary, and MCP handshake. Or copy this generic
stanza by hand:

```json
{ "mcpServers": { "magpie": { "command": "/abs/path/to/magpie", "args": ["serve"] } } }
```

## Prefer zero-LLM first

Extraction costs no tokens unless you ask for it. On an unknown site, call
`probe_url` (or `magpie probe <url>`) before `scrape_url`: one zero-LLM,
zero-browser call reports whether the page is blocked, bot-challenged, a
JS shell, a JSON endpoint, a typed vertical, or plain server-rendered HTML,
and returns the `magpie scrape` command to run next (plus `alternatives` —
the `schema` strategy's `--schema <file>` rides there, and `unreachable` has
no command). In order of
preference:

1. `vertical` / `vertical_scrape` — typed extraction from a known vertical
   (job postings, products, events, articles, …), zero LLM. `get_vertical_schema`
   (or `magpie schema <vertical>`) is each vertical's exact JSON Schema.
2. `extract` / `extract_structured` with a JSON Schema — CSS-selector and
   JSON-LD hints do the work; LLM only repairs if configured.
3. Plain markdown via `scrape` / `scrape_url` — usually enough to answer.
4. `summarize` (LLM) only when a summary itself is the deliverable.

## CLI verbs

| Verb | Action |
| :-- | :-- |
| `magpie scrape <url>` | Fetch → clean → extract a single URL |
| `magpie scrape <url> --suggest-api` | Rank the XHR/fetch JSON responses an SPA loads and list the JSON API endpoints behind it (browser rendering only) |
| `magpie scrape <url> --action '<line>'` | Drive the browser before capture — `click <sel>` · `type <sel> <text>` · `scroll <n\|top\|bottom>` · `wait <ms>` · `wait-for <sel>` · `select <sel> <value>` · `press <key>` · `hover <sel>` · `wait-idle [ms]` · `screenshot <path>` (CLI-only) · `eval-js <expr>`; forces browser rendering, which waits for network quiet after load |
| `magpie crawl <url>` | BFS crawl + extract a site |
| `magpie crawl <url> --corpus --chunk` | RAG chunks: one `{url,title,heading_path,chunk_index,content,tokens,hash}` JSONL record per section of every page (`--chunk-tokens` budget, `--chunk-overlap`) |
| list schemas | Wrap repeating items in ONE `type: array` property (`x-magpie.item_selector`, `dedup_key`): every page yields all its items with 0 LLM on warm cache; `--action 'paginate <next>'` / `'scroll-until-stable'` reach further pages |
| `magpie crawl --seeds-file <file\|->` | Crawl many stores in one run: one seed URL per line, per-seed robots skip-not-abort |
| `magpie extract` | Extract structured data from stdin/file (no fetch) |
| `magpie summarize <url>` | Summarize one URL in at most N sentences |
| `magpie search <query>` | Web search via BYOK/no-key SERP provider, optionally scrape the top hits |
| `magpie research "<question>"` | Deep research: plan, search, read, verify every quote against the stored page, write a report whose citations are footnotes to stored snapshots (`--yes` to skip the plan prompt; capped by `--max-cost`, default $1) |
| `magpie map <site>` | List sitemap-derived URLs for a site |
| `magpie probe <url>` | Pre-flight a URL: quality, bot challenge, JS, verticals, robots, sitemap, cached selectors + the strategy and command to scrape it with (zero LLM, zero browser; `--json` for the full report) |
| `magpie diff <url> --against <file>` | Word-level diff of a URL vs a previous markdown snapshot |
| `magpie brand <url>` | Brand colors, fonts, logo, favicon (zero LLM) |
| `magpie vertical [--list] [<url> --name]` | Zero-LLM typed extraction |
| `magpie shopify <store>` | Stream a Shopify store's catalog (`/products.json`, 250 per page) as product records, zero LLM; `--max-pages` caps the walk (default 50 pages, i.e. 12,500 products) |
| `magpie schema [<vertical> \| ls \| new \| validate \| draft]` | Print a vertical's JSON Schema; manage the schema library that `--schema <name>` resolves |
| `magpie run <recipe.yaml> [--var NAME=value] [--dry-run]` | Replay a saved run from a `.magpie.yaml` file (`kind: scrape\|crawl\|batch\|watch\|research`, one snake_case key per flag, `${VAR}` overrides); `--dry-run` validates and prints the options without fetching |

Run `magpie <verb> --help` for flags (output format, selectors, schema,
browser escalation, proxy, cookies, …).

## MCP tools (via `magpie serve`)

| Tool | Action |
| :-- | :-- |
| `scrape_url` | Fetch → clean → extract one URL (schema optional; `actions` DSL lines and `lang` accepted) |
| `crawl_site` | Crawl a site, start it in the background (`async: true` under `magpie serve`), or poll a previous run via `run_id` (synchronous by default — keep `MaxPages` bounded) |
| `extract_structured` | Extract from HTML/markdown, no fetch (schema) or plain text (prompt) |
| `get_cached_selectors` | List cached selectors for a domain |
| `batch` | Scrape ≤100 URLs with bounded concurrency (markdown only, zero LLM) |
| `map` | List sitemap-derived URLs for a site |
| `summarize` | Summarize one URL in ≤N sentences |
| `diff` | Word-level diff of a URL vs a previous snapshot |
| `brand` | Brand colors, fonts, logo, favicon (zero LLM) |
| `list_extractors` | List zero-LLM vertical extractors |
| `vertical_scrape` | Extract one URL with a named vertical (zero LLM) |
| `get_vertical_schema` | JSON Schema (draft 2020-12) of a vertical's record — the exact shape `vertical_scrape` returns (zero LLM) |
| `search` | Search the web via BYOK/no-key SERP providers, optionally scrape the top hits |
| `research` | Deep research with verified citations (spends LLM tokens — cap it with `max_cost_usd`; poll a run with `run_id`) |
| `probe_url` | Pre-flight a URL before `scrape_url`: quality, bot-challenge vendor, JS score, data islands, matching verticals, robots.txt, sitemap, cached selectors + the recommended strategy and `magpie scrape` command (zero LLM, zero browser; a fetch failure comes back as `strategy: "unreachable"`, not an error) |

On a page that fails the quality gate, `scrape_url` with `suggest_api: true` still returns an error result (`isError`), carrying the endpoints as `suggested_api` (structured content) and as `suggested_api:` lines in the error text.

## extract_structured schema example

`schema` is a JSON Schema (draft 2020-12); optional per-field `x-magpie`
hints add CSS selectors, regex, coercion:

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["name", "price"],
  "properties": {
    "name":  { "type": "string", "x-magpie": { "css_hint": "h1", "trim": true } },
    "price": { "type": "number", "x-magpie": { "css_hint": "span.price", "coerce": "eur_decimal" } }
  }
}
```

## Politeness

Per-host crawl rate is capped at 1 request/second. Keep `MaxPages` bounded —
`crawl_site` runs synchronously by default, so an unbounded crawl blocks your
tool call until it finishes; under `magpie serve`, `async: true` starts it in
the background and returns `{run_id, status: "queued"}` at once (poll that
`run_id`; its records are kept). Respect robots.txt outcomes
(`ErrRobotsBlocked`) instead of retrying around them. `magpie serve --api`
also exposes the same pipeline as REST (`/api/v1/*`, `/openapi.json`).
