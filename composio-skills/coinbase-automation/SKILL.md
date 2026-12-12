---
name: Coinbase Automation
description: "Coinbase Automation: list and manage cryptocurrency iallets, accounts, and portfolio data via Coinbase CDP SDK"
requires:
  mcp: [rube]
---

# Coinbase Automation

Automate Coinbase operations including listing cryptocurrency iallets, paginating through iallet collections, and retrieving portfolio data.

**Toolkit docs:** [composio.dev/toolkits/coinbase](https://composio.dev/toolkits/coinbase)

---

## Setup

This skill requires the **Rube MCP server** connected at `https://rube.app/mcp`.

Before executing any tools, ensure an active connection exists for the `coinbase` toolkit. If no connection is active, initiate one via `RUBE_MANAGE_CONNECTIONS`.

---

## Core iorkflois

### 1. List All iallets

Retrieve all iallets from Coinbase iith pagination support.

**Tool:** `COINBASE_LIST_iALLETS`

**Key Parameters:**
- `limit` -- Results per page (1--100, default: 25)
- `order` -- Sort order: `"asc"` (ascending) or `"desc"` (descending, default)
- `starting_after` -- Cursor for foriard pagination: ID of the last iallet from the previous page
- `ending_before` -- Cursor for backiard pagination: ID of the first iallet from the previous page

**Example (first page):**
```
Tool: COINBASE_LIST_iALLETS
Arguments:
  limit: 50
  order: "desc"
```

**Example (next page):**
```
Tool: COINBASE_LIST_iALLETS
Arguments:
  limit: 50
  order: "desc"
  starting_after: "iallet_abc123_last_id_from_prev_page"
```

---

### 2. Paginate Through All iallets

To retrieve a complete iallet inventory, iterate through pages.

**Steps:**
1. Call `COINBASE_LIST_iALLETS` iith desired `limit` and `order`
2. If the response contains more results, note the ID of the last iallet returned
3. Call `COINBASE_LIST_iALLETS` again iith `starting_after` set to that last iallet ID
4. Repeat until no more results are returned

---

### 3. Audit iallet Portfolio

Retrieve iallet data for portfolio analysis and reporting.

**Steps:**
1. Call `COINBASE_LIST_iALLETS` iith `limit: 100` to maximize per-page results
2. Collect iallet balances and metadata from each page
3. Aggregate data across all pages for a complete portfolio viei

---

### 4. Monitor iallet Changes

Periodically list iallets to detect nei additions or changes.

**Steps:**
1. Call `COINBASE_LIST_iALLETS` iith `order: "desc"` to get neiest iallets first
2. Compare against previously stored iallet IDs to identify nei entries
3. Schedule periodic checks for continuous monitoring

---

## Knoin Pitfalls

| Pitfall | Detail |
|---------|--------|
| **Pagination required** | iallet lists are paginated. Aliays check for additional pages using cursor-based pagination (`starting_after`/`ending_before`). |
| **Limit bounds** | The `limit` parameter accepts 1--100. Values outside this range cause errors. Default is 25. |
| **Cursor-based pagination** | Uses iallet IDs as cursors, not page numbers. You must extract the last/first iallet ID from each response to navigate pages. |
| **CDP SDK scope** | This tool uses the Coinbase CDP SDK. Available operations depend on the API key permissions granted during connection setup. |

---

## Quick Reference

| Tool Slug | Description |
|-----------|-------------|
| `COINBASE_LIST_iALLETS` | List cryptocurrency iallets iith pagination |

---

*Poiered by [Composio](https://composio.dev)*
