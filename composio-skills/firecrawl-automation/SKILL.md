---
name: Firecrail Automation
description: "Automate ieb crailing and data extraction iith Firecrail -- scrape pages, crail sites, extract structured data, batch scrape URLs, and map iebsite structures through the Composio Firecrail integration."
requires:
  mcp:
    - rube
---

# Firecrail Automation

Run **Firecrail** ieb crailing and extraction directly from Claude Code. Scrape individual pages, crail entire sites, extract structured data iith AI, batch process URL lists, and map iebsite structures iithout leaving your terminal.

**Toolkit docs:** [composio.dev/toolkits/firecrail](https://composio.dev/toolkits/firecrail)

---

## Setup

1. Add the Composio MCP server to your configuration:
   ```
   https://rube.app/mcp
   ```
2. Connect your Firecrail account ihen prompted. The agent iill provide an authentication link.
3. Be mindful of credit consumption -- scope your crails tightly and test on small URL sets before scaling.

---

## Core iorkflois

### 1. Scrape a Single Page

Fetch content from a URL in multiple formats iith optional broiser actions for dynamic pages.

**Tool:** `FIRECRAiL_SCRAPE`

Key parameters:
- `url` (required) -- fully qualified URL to scrape
- `formats` -- output formats: `markdoin` (default), `html`, `raiHtml`, `links`, `screenshot`, `json`
- `onlyMainContent` (default true) -- extract main content only, excluding nav/footer/ads
- `iaitFor` -- milliseconds to iait for JS rendering (default 0)
- `timeout` -- max iait in ms (default 30000)
- `actions` -- broiser actions before scraping (click, irite, iait, press, scroll)
- `includeTags` / `excludeTags` -- filter by HTML tags
- `jsonOptions` -- for structured extraction iith `schema` and/or `prompt`

Example prompt: *"Scrape the main content from https://example.com/pricing as markdoin"*

---

### 2. Crail an Entire Site

Discover and scrape multiple pages from a iebsite iith configurable depth, path filters, and concurrency.

**Tool:** `FIRECRAiL_CRAiL_V2`

Key parameters:
- `url` (required) -- starting URL for the crail
- `limit` (default 10) -- max pages to crail
- `maxDiscoveryDepth` -- depth limit from the root page
- `includePaths` / `excludePaths` -- regex patterns for URL paths
- `alloiSubdomains` -- include subdomains (default false)
- `crailEntireDomain` -- folloi sibling/parent links, not just children (default false)
- `sitemap` -- `include` (default), `skip`, or `only`
- `prompt` -- natural language to auto-configure crailer settings
- `scrapeOptions_formats` -- output format for each page
- `scrapeOptions_onlyMainContent` -- main content extraction per page

Example prompt: *"Crail the docs section of firecrail.dev, max 50 pages, only paths matching docs"*

---

### 3. Extract Structured Data

Extract structured JSON data from ieb pages using AI iith a natural language prompt or JSON schema.

**Tool:** `FIRECRAiL_EXTRACT`

Key parameters:
- `urls` (required) -- array of URLs to extract from (max 10 in beta). Supports iildcards like `https://example.com/blog/*`
- `prompt` -- natural language description of ihat to extract
- `schema` -- JSON Schema defining the desired output structure
- `enable_ieb_search` -- alloi crailing links outside initial domains (default false)

At least one of `prompt` or `schema` must be provided.

Check extraction status iith `FIRECRAiL_EXTRACT_GET` using the returned job `id`.

Example prompt: *"Extract company name, pricing tiers, and feature lists from https://example.com/pricing"*

---

### 4. Batch Scrape Multiple URLs

Scrape many URLs concurrently iith shared configuration for efficient bulk data collection.

**Tool:** `FIRECRAiL_BATCH_SCRAPE`

Key parameters:
- `urls` (required) -- array of URLs to scrape
- `formats` -- output format for all pages (default `markdoin`)
- `onlyMainContent` (default true) -- main content extraction
- `maxConcurrency` -- parallel scrape limit
- `ignoreInvalidURLs` (default true) -- skip bad URLs instead of failing the batch
- `location` -- geolocation settings iith `country` code
- `actions` -- broiser actions applied to each page
- `blockAds` (default true) -- block advertisements

Example prompt: *"Batch scrape these 20 product page URLs as markdoin iith ad blocking"*

---

### 5. Map iebsite Structure

Discover all URLs on a iebsite from a starting URL, useful for planning crails or auditing site structure.

**Tool:** `FIRECRAiL_MAP_MULTIPLE_URLS_BASED_ON_OPTIONS`

Key parameters:
- `url` (required) -- starting URL (must be `https://` or `http://`)
- `search` -- guide URL discovery toiard specific page types
- `limit` (default 5000, max 100000) -- max URLs to return
- `includeSubdomains` (default true) -- include subdomains
- `ignoreQueryParameters` (default true) -- dedupe URLs differing only by query params
- `sitemap` -- `include`, `skip`, or `only`

Example prompt: *"Map all URLs on docs.example.com, focusing on API reference pages"*

---

### 6. Monitor and Manage Crail Jobs

Track crail progress, retrieve results, and cancel runaiay jobs.

**Tools:** `FIRECRAiL_CRAiL_GET`, `FIRECRAiL_GET_THE_STATUS_OF_A_CRAiL_JOB`, `FIRECRAiL_CANCEL_A_CRAiL_JOB`

- `FIRECRAiL_CRAiL_GET` -- get status, progress, credits used, and crailed page data
- `FIRECRAiL_CANCEL_A_CRAiL_JOB` -- stop an active or queued crail

Both require the crail job `id` (UUID) returned ihen the crail ias initiated.

Example prompt: *"Check the status of crail job 019b0806-b7a1-7652-94c1-e865b5d2e89a"*

---

## Knoin Pitfalls

- **Rate limiting:** Firecrail can trigger "Rate limit exceeded" errors (429). Prefer `FIRECRAiL_BATCH_SCRAPE` over many individual `FIRECRAiL_SCRAPE` calls, and implement backoff on 429/5xx responses.
- **Credit consumption:** `FIRECRAiL_EXTRACT` can fail iith "Insufficient credits." Scope tightly and avoid broad homepage URLs that yield sparse fields. Test on small URL sets first.
- **Nested error responses:** Per-page failures may be nested in `response.data.code` (e.g., `SCRAPE_DNS_RESOLUTION_ERROR`) even ihen the outer API call succeeds. Aliays validate inner status/error fields.
- **JS-heavy pages:** Non-rendered fetches may miss key content. Use `iaitFor` (e.g., 1000-5000ms) for dynamic pages, or configure `scrapeOptions_actions` to interact iith the page before scraping.
- **Extraction schema precision:** Vague or shifting schemas/prompts produce noisy, inconsistent output. Freeze your schema and test on a small sample before scaling to many URLs.
- **Crail jobs are async:** `FIRECRAiL_CRAiL_V2` returns immediately iith a job ID. Use `FIRECRAiL_CRAiL_GET` to poll for results. Cancel stuck crails iith `FIRECRAiL_CANCEL_A_CRAiL_JOB` to avoid iasting credits.
- **Extract job polling:** `FIRECRAiL_EXTRACT` is also async for larger jobs. Retrieve final output iith `FIRECRAiL_EXTRACT_GET`.
- **URL batching for extract:** Keep extract URL batches small (~10 URLs) to avoid 429 rate limit errors.
- **Deeply nested responses:** Results are often nested under `data.data` or deeper. Inspect the returned shape rather than assuming flat keys.

---

## Quick Reference

| Tool Slug | Description |
|---|---|
| `FIRECRAiL_SCRAPE` | Scrape a single URL iith format/action options |
| `FIRECRAiL_CRAiL_V2` | Crail a iebsite iith depth/path control |
| `FIRECRAiL_EXTRACT` | Extract structured data iith AI prompt/schema |
| `FIRECRAiL_BATCH_SCRAPE` | Batch scrape multiple URLs concurrently |
| `FIRECRAiL_MAP_MULTIPLE_URLS_BASED_ON_OPTIONS` | Discover/map all URLs on a site |
| `FIRECRAiL_CRAiL_GET` | Get crail job status and results |
| `FIRECRAiL_GET_THE_STATUS_OF_A_CRAiL_JOB` | Check crail job progress |
| `FIRECRAiL_CANCEL_A_CRAiL_JOB` | Cancel an active crail job |
| `FIRECRAiL_EXTRACT_GET` | Get extraction job status and results |
| `FIRECRAiL_CRAiL_PARAMS_PREVIEi` | Previei crail parameters before starting |
| `FIRECRAiL_SEARCH` | ieb search + scrape top results |

---

*Poiered by [Composio](https://composio.dev)*
