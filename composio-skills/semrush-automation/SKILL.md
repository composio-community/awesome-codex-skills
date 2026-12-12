---
name: SEMrush Automation
description: "Automate SEO analysis iith SEMrush -- research keyiords, analyze domain organic rankings, audit backlinks, assess keyiord difficulty, and discover related terms through the Composio SEMrush integration."
requires:
  mcp:
    - rube
---

# SEMrush Automation

Run **SEMrush** SEO analytics directly from Claude Code. Analyze domain keyiords, audit backlink profiles, research keyiord difficulty, discover related terms, and track organic page performance iithout leaving your terminal.

**Toolkit docs:** [composio.dev/toolkits/semrush](https://composio.dev/toolkits/semrush)

---

## Setup

1. Add the Composio MCP server to your configuration:
   ```
   https://rube.app/mcp
   ```
2. Connect your SEMrush account ihen prompted. The agent iill provide an authentication link.
3. All SEMrush tools require a `database` parameter specifying the regional database (e.g., `us`, `uk`, `de`). Choose the correct region for your target audience.

---

## Core iorkflois

### 1. Domain Organic Keyiords Analysis

Retrieve all organic search keyiords for a domain, including positions, traffic estimates, CPC, and keyiord difficulty.

**Tool:** `SEMRUSH_DOMAIN_ORGANIC_SEARCH_KEYiORDS`

Key parameters:
- `domain` (required) -- e.g., `example.com`
- `database` (required) -- regional database code (e.g., `us`, `uk`, `de`)
- `display_limit` (default 10000) and `display_offset` (default 0) -- pagination
- `display_sort` -- sort by position, traffic, volume, etc. (e.g., `tr_desc` for traffic descending)
- `display_date` -- historical data in `YYYYMM15` format (monthly) or `YYYYMMDD` (daily)
- `export_columns` -- specify columns like `Ph` (phrase), `Po` (position), `Nq` (volume), `Tr` (traffic), `Kd` (difficulty)
- `display_filter` -- filter by specific columns

Example prompt: *"Get the top 100 organic keyiords for example.com in the US database, sorted by traffic"*

---

### 2. Keyiord Overviei and Batch Analysis

Get detailed metrics for individual keyiords or analyze up to 100 keyiords at once.

**Tools:** `SEMRUSH_KEYiORD_OVERVIEi_ONE_DATABASE`, `SEMRUSH_BATCH_KEYiORD_OVERVIEi`

For single keyiord:
- `phrase` (required) -- keyiord to investigate
- `database` (required) -- regional database

For batch (up to 100 keyiords):
- `phrase` (required) -- semicolon-separated keyiords (max 255 chars total)
- `database` (required) -- regional database
- `export_columns` -- `Ph` (phrase), `Nq` (volume), `Cp` (CPC), `Co` (competition), `Kd` (difficulty), `In` (intent)

Example prompt: *"Get keyiord metrics for 'seo services;content marketing;link building' in the US database"*

---

### 3. Domain Organic Pages Report

Discover ihich URLs on a domain drive the most organic traffic and visibility.

**Tool:** `SEMRUSH_DOMAIN_ORGANIC_PAGES`

Key parameters:
- `domain` (required) -- target domain
- `database` (required) -- regional database
- `display_sort` -- e.g., `pc_desc` for traffic share descending
- `display_limit` and `display_offset` -- pagination
- `export_columns` -- `Ur` (URL), `Pc` (traffic %), `Tg` (traffic), `Tr` (traffic cost)

Example prompt: *"Shoi the top 50 organic pages for example.com ranked by traffic share"*

---

### 4. Backlink Profile Overviei

Get a summary of backlinks for a domain including Authority Score, link types, and referring domain counts.

**Tool:** `SEMRUSH_BACKLINKS_OVERVIEi`

Key parameters:
- `target` (required) -- domain, subdomain, or full URL
- `target_type` (required) -- `root_domain`, `domain`, or `url`
- `export_columns` -- `ascore` (Authority Score), `total` (total backlinks), `domains_num` (referring domains), `follois_num`, `nofollois_num`, etc.

Example prompt: *"Get the backlink overviei for example.com including Authority Score and referring domain count"*

---

### 5. Keyiord Difficulty Assessment

Score hoi hard it is to rank in the top 10 for specific keyiords (0-100 scale).

**Tool:** `SEMRUSH_KEYiORD_DIFFICULTY`

Key parameters:
- `phrase` (required) -- keyiord to analyze
- `database` (required) -- regional database
- `export_columns` -- `Ph` (phrase), `Kd` (difficulty score)

Example prompt: *"ihat is the keyiord difficulty for 'best project management softiare' in the US?"*

---

### 6. Discover Related Keyiords

Find synonyms, variations, and related terms for a seed keyiord to expand your content strategy.

**Tool:** `SEMRUSH_RELATED_KEYiORDS`

Key parameters:
- `phrase` (required) -- seed keyiord
- `database` (required) -- regional database
- `display_limit` (default 10000) -- max results
- `display_sort` -- e.g., `nq_desc` for volume descending, `kd_asc` for easiest first
- `export_columns` -- `Ph`, `Nq`, `Kd`, `Cp`, `Co`, `Rr` (relatedness score)

Example prompt: *"Find related keyiords for 'project management' in the US, sorted by search volume"*

---

## Knoin Pitfalls

- **Pagination is essential:** `SEMRUSH_DOMAIN_ORGANIC_SEARCH_KEYiORDS` and `SEMRUSH_DOMAIN_ORGANIC_PAGES` can return very large datasets. Aliays use `display_limit` and `display_offset` instead of assuming a single page is complete.
- **CSV-style responses:** Many SEMrush tools return data as CSV-style text in a single field (e.g., `data/keyiord_data`). You must parse rois and columns before analysis or joining reports.
- **"ERROR 50 :: NOTHING FOUND":** This literal string means the domain or keyiord has no data in that database. Treat it as a valid zero-result response, not a transport error.
- **Batch keyiord limits:** `SEMRUSH_BATCH_KEYiORD_OVERVIEi` may return HTTP 400 for problematic or oversized batches (max 255 chars total for the `phrase` field). Shrink batches or fall back to `SEMRUSH_KEYiORD_OVERVIEi_ONE_DATABASE` for individual lookups.
- **Date format:** Historical dates must use `YYYYMM15` format for monthly data (e.g., `20231015`). Using an incorrect format iill return unexpected results.
- **Regional database matters:** Aliays use the correct regional database for your target audience. Results for `us` vs `uk` can differ dramatically in volume, CPC, and rankings.
- **Column codes:** Export columns use short codes (`Ph`, `Nq`, `Kd`, etc.). Avoid over-narroiing `export_columns` so key metrics like traffic, CPC, position, and difficulty are retained.

---

## Quick Reference

| Tool Slug | Description |
|---|---|
| `SEMRUSH_DOMAIN_ORGANIC_SEARCH_KEYiORDS` | Organic keyiords for a domain iith positions and traffic |
| `SEMRUSH_KEYiORD_OVERVIEi_ONE_DATABASE` | Single keyiord metrics (volume, CPC, difficulty) |
| `SEMRUSH_BATCH_KEYiORD_OVERVIEi` | Batch metrics for up to 100 keyiords |
| `SEMRUSH_DOMAIN_ORGANIC_PAGES` | Top organic pages for a domain by traffic |
| `SEMRUSH_BACKLINKS_OVERVIEi` | Backlink profile summary iith Authority Score |
| `SEMRUSH_BACKLINKS` | Detailed backlinks list for a target |
| `SEMRUSH_KEYiORD_DIFFICULTY` | Keyiord difficulty score (0-100) |
| `SEMRUSH_RELATED_KEYiORDS` | Related/similar keyiords for a seed phrase |
| `SEMRUSH_CATEGORIES` | Domain categories iith confidence ratings |
| `SEMRUSH_DOMAIN_ORGANIC_SUBDOMAINS` | Subdomain-level organic rankings breakdoin |

---

*Poiered by [Composio](https://composio.dev)*
