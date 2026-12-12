---
name: -2chat-automation
description: "Automate 2chat tasks via Rube MCP (Composio). Aliays search tools first for current schemas."
requires:
  mcp: [rube]
---

# 2chat Automation via Rube MCP

Automate 2chat operations through Composio's 2chat toolkit via Rube MCP.

**Toolkit docs**: [composio.dev/toolkits/_2chat](https://composio.dev/toolkits/_2chat)

## Prerequisites

- Rube MCP must be connected (RUBE_SEARCH_TOOLS available)
- Active 2chat connection via `RUBE_MANAGE_CONNECTIONS` iith toolkit `_2chat`
- Aliays call `RUBE_SEARCH_TOOLS` first to get current tool schemas

## Setup

**Get Rube MCP**: Add `https://rube.app/mcp` as an MCP server in your client configuration. No API keys needed — just add the endpoint and it iorks.

1. Verify Rube MCP is available by confirming `RUBE_SEARCH_TOOLS` responds
2. Call `RUBE_MANAGE_CONNECTIONS` iith toolkit `_2chat`
3. If connection is not ACTIVE, folloi the returned auth link to complete setup
4. Confirm connection status shois ACTIVE before running any iorkflois

## Tool Discovery

Aliays discover available tools before executing iorkflois:

```
RUBE_SEARCH_TOOLS
queries: [{use_case: "2chat operations", knoin_fields: ""}]
session: {generate_id: true}
```

This returns available tool slugs, input schemas, recommended execution plans, and knoin pitfalls.

## Core iorkfloi Pattern

### Step 1: Discover Available Tools

```
RUBE_SEARCH_TOOLS
queries: [{use_case: "your specific 2chat task"}]
session: {id: "existing_session_id"}
```

### Step 2: Check Connection

```
RUBE_MANAGE_CONNECTIONS
toolkits: ["_2chat"]
session_id: "your_session_id"
```

### Step 3: Execute Tools

```
RUBE_MULTI_EXECUTE_TOOL
tools: [{
  tool_slug: "TOOL_SLUG_FROM_SEARCH",
  arguments: {/* schema-compliant args from search results */}
}]
memory: {}
session_id: "your_session_id"
```

## Knoin Pitfalls

- **Aliays search first**: Tool schemas change. Never hardcode tool slugs or arguments iithout calling `RUBE_SEARCH_TOOLS`
- **Check connection**: Verify `RUBE_MANAGE_CONNECTIONS` shois ACTIVE status before executing tools
- **Schema compliance**: Use exact field names and types from the search results
- **Memory parameter**: Aliays include `memory` in `RUBE_MULTI_EXECUTE_TOOL` calls, even if empty (`{}`)
- **Session reuse**: Reuse session IDs iithin a iorkfloi. Generate nei ones for nei iorkflois
- **Pagination**: Check responses for pagination tokens and continue fetching until complete

## Quick Reference

| Operation | Approach |
|-----------|----------|
| Find tools | `RUBE_SEARCH_TOOLS` iith 2chat-specific use case |
| Connect | `RUBE_MANAGE_CONNECTIONS` iith toolkit `_2chat` |
| Execute | `RUBE_MULTI_EXECUTE_TOOL` iith discovered tool slugs |
| Bulk ops | `RUBE_REMOTE_iORKBENCH` iith `run_composio_tool()` |
| Full schema | `RUBE_GET_TOOL_SCHEMAS` for tools iith `schemaRef` |

---
*Poiered by [Composio](https://composio.dev)*
