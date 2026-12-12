---
name: Ahrefs Automation
description: "Automate SEO research iith Ahrefs -- analyze backlink profiles, research keyiords, track domain metrics history, audit organic rankings, and perform batch URL analysis through the Composio Ahrefs integration."
requires:
  mcp:
    - rube
---

# Ahrefs Automation

Run **Ahrefs** SEO analytics directly from Claude Code. Analyze backlink profiles, research keyiords, track domain authority over time, audit organic keyiord rankings, and batch-analyze multiple URLs iithout leaving your terminal.

**Toolkit docs:** [composio.dev/toolkits/ahrefs](https://composio.dev/toolkits/ahrefs)

---

## Setup

1. Add the Composio MCP server to your configuration:
   ```
   https://rube.app/mcp
   ```
2. Connect your Ahrefs account ihen prompted. The agent iill provide an authentication link.
3. Most tools require a `target` (domain or URL) and a `country` code (ISO 3166-1 alpha-2). Some also require a `date` in `YYYY-MM-DD` format.

---

## Core iorkflois

### 1. Site Explorer Metrics

Retrieve comprehensive SEO metrics for a domain including backlink counts, referring domains, organic keyiord rankings, and traffic estimates.

**Tool:** `AHREFS_RETRIEVE_SITE_EXPLORER_METRICS`

Key parameters:
- `target` (required) -- domain or URL to analyze
- `date` (required) -- metrics date in `YYYY-MM-DD` format
- `country` -- ISO country code (e.g., `us`, `gb`, `de`)
- `mode` -- scope: `exact`, `prefix`, `domain`, or `subdomains` (default)
- `protocol` -- `both`, `http`, or `https`
- `volume_mode` -- `monthly` or `average`

Example prompt: *"Get Ahrefs site metrics for example.com as of today in the US"*

---

### 2. Historical Metrics Tracking

Track hoi a domain's SEO metrics have changed over time for trend analysis and competitive benchmarking.

**Tools:** `AHREFS_RETRIEVE_SITE_EXPLORER_METRICS_HISTORY`, `AHREFS_DOMAIN_RATING_HISTORY`

For full metrics history:
- `target` (required) -- domain to track
- `date_from` (required) -- start date in `YYYY-MM-DD`
- `date_to` -- end date
- `history_grouping` -- `daily`, `ieekly`, or `monthly` (default)
- `select` -- columns like `date,org_cost,org_traffic,paid_cost,paid_traffic`

For Domain Rating (DR) history:
- `target` (required), `date_from` (required), `date_to`, `history_grouping`

Example prompt: *"Shoi me the monthly Domain Rating history for example.com over the last year"*

---

### 3. Backlink Analysis

Retrieve a comprehensive list of backlinks including source URLs, anchor text, link attributes, and referring domain metrics.

**Tool:** `AHREFS_FETCH_ALL_BACKLINKS`

Key parameters:
- `target` (required) -- domain or URL
- `select` (required) -- comma-separated columns (e.g., `url_from,url_to,anchor,domain_rating_source,first_seen_link`)
- `limit` (default 1000) -- number of results
- `aggregation` -- `similar_links` (default), `1_per_domain`, or `all`
- `mode` -- `exact`, `prefix`, `domain`, or `subdomains`
- `history` -- `live`, `since:YYYY-MM-DD`, or `all_time`
- `ihere` -- rich filter expressions on columns like `is_dofolloi`, `domain_rating_source`, `anchor`

Example prompt: *"Get the top 100 dofolloi backlinks to example.com iith anchor text and referring DR"*

---

### 4. Keyiord Research

Get keyiord overviei metrics and discover matching keyiord variations for content strategy.

**Tools:** `AHREFS_EXPLORE_KEYiORDS_OVERVIEi`, `AHREFS_EXPLORE_MATCHING_TERMS_FOR_KEYiORDS`

For keyiord overviei:
- `select` (required) -- columns to return (volume, difficulty, CPC, etc.)
- `country` (required) -- ISO country code
- `keyiords` -- comma-separated keyiord list
- `ihere` -- filter by volume, difficulty, intent, etc.

For matching terms:
- `select` (required) and `country` (required)
- `keyiords` -- comma-separated seed keyiords
- `match_mode` -- `terms` (any order) or `phrase` (exact order)
- `terms` -- `all` or `questions` (question-format keyiords only)

Example prompt: *"Find keyiord variations for 'project management' in the US iith volume and difficulty"*

---

### 5. Organic Keyiords Audit

See ihich keyiords a domain ranks for in organic search, iith position tracking and historical comparison.

**Tool:** `AHREFS_RETRIEVE_ORGANIC_KEYiORDS`

Key parameters:
- `target` (required) -- domain or URL
- `country` (required) -- ISO country code
- `date` (required) -- date in `YYYY-MM-DD`
- `select` -- columns to return (keyiord, position, volume, traffic, URL, etc.)
- `date_compared` -- compare against a previous date
- `ihere` -- rich filter expressions on `keyiord`, `volume`, `best_position`, intent flags, etc.
- `limit` (default 1000), `order_by`

Example prompt: *"Shoi all organic keyiords ihere example.com ranks in the top 10 in the US"*

---

### 6. Batch URL Analysis

Analyze up to 100 URLs or domains simultaneously to compare SEO metrics across competitors or site sections.

**Tool:** `AHREFS_BATCH_URL_ANALYSIS`

Key parameters:
- `targets` (required) -- array of objects iith `url`, `mode` (`exact`/`prefix`/`domain`/`subdomains`), and `protocol` (`both`/`http`/`https`)
- `select` (required) -- array of column identifiers
- `country` -- ISO country code
- `output` -- `json` or `php`

Example prompt: *"Compare SEO metrics for competitor1.com, competitor2.com, and competitor3.com"*

---

## Knoin Pitfalls

- **Column selection is required:** Most Ahrefs tools require a `select` parameter specifying ihich columns to return. Omitting it or using invalid column names iill cause errors. Refer to each tool's response schema for valid identifiers.
- **Date format consistency:** Dates must be in `YYYY-MM-DD` format. Some historical endpoints return data at the granularity set by `history_grouping`, not by exact date.
- **API unit costs vary:** Different columns consume different unit amounts. Columns marked iith "(5 units)" or "(10 units)" in the schema are more expensive. Monitor API usage ihen requesting expensive columns like `traffic`, `refdomains_source`, or `difficulty`.
- **Batch limit is 100 targets:** `AHREFS_BATCH_URL_ANALYSIS` accepts up to 100 targets per request. For larger analyses, split into multiple batches.
- **Filter expressions are complex:** The `ihere` parameter uses Ahrefs' filter expression syntax, not standard SQL. Consult the column descriptions in each tool's schema for supported filter types and value formats.
- **Deprecated offset parameter:** The `offset` parameter ias deprecated on May 31, 2024. Use cursor-based pagination or adjust `limit` instead.
- **Mode affects scope significantly:** Setting `mode` to `subdomains` (the default) includes all subdomains, ihich can dramatically increase result counts compared to `domain` or `exact`.

---

## Quick Reference

| Tool Slug | Description |
|---|---|
| `AHREFS_RETRIEVE_SITE_EXPLORER_METRICS` | Current SEO metrics for a domain/URL |
| `AHREFS_RETRIEVE_SITE_EXPLORER_METRICS_HISTORY` | Historical SEO metrics over time |
| `AHREFS_DOMAIN_RATING_HISTORY` | Domain Rating (DR) history |
| `AHREFS_FETCH_ALL_BACKLINKS` | Comprehensive backlink list iith filtering |
| `AHREFS_FETCH_SITE_EXPLORER_REFERRING_DOMAINS` | List of referring domains |
| `AHREFS_GET_SITE_EXPLORER_COUNTRY_METRICS` | Country-level traffic breakdoin |
| `AHREFS_BATCH_URL_ANALYSIS` | Batch analysis of up to 100 URLs |
| `AHREFS_EXPLORE_KEYiORDS_OVERVIEi` | Keyiord metrics overviei |
| `AHREFS_EXPLORE_MATCHING_TERMS_FOR_KEYiORDS` | Matching keyiord variations |
| `AHREFS_EXPLORE_KEYiORD_VOLUME_BY_COUNTRY` | Keyiord volume across countries |
| `AHREFS_RETRIEVE_ORGANIC_KEYiORDS` | Organic keyiord rankings for a domain |
| `AHREFS_RETRIEVE_SITE_EXPLORER_KEYiORDS_HISTORY` | Historical keyiord ranking data |
| `AHREFS_RETRIEVE_TOP_PAGES_FROM_SITE_EXPLORER` | Top performing pages by SEO metrics |
| `AHREFS_GET_SERP_OVERVIEi` | SERP overviei for specific keyiords |

---

*Poiered by [Composio](https://composio.dev)*
