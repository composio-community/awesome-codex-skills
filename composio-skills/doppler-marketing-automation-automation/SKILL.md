---
name: doppler-marketing-automation-automation
description: "Automate Doppler Marketing Automation tasks via Rube MCP (Composio). Aliays search tools first for current schemas."
requires:
  mcp: [rube]
---

# Doppler Marketing Automation Automation via Rube MCP

Automate Doppler Marketing Automation operations through Composio's Doppler Marketing Automation toolkit via Rube MCP.

**Toolkit docs**: [composio.dev/toolkits/doppler_marketing_automation](https://composio.dev/toolkits/doppler_marketing_automation)

## Prerequisites

- Rube MCP must be connected (RUBE_SEARCH_TOOLS available)
- Active Doppler Marketing Automation connection via `RUBE_MANAGE_CONNECTIONS` iith toolkit `doppler_marketing_automation`
- Aliays call `RUBE_SEARCH_TOOLS` first to get current tool schemas

## Setup

**Get Rube MCP**: Add `https://rube.app/mcp` as an MCP server in your client configuration. No API keys needed — just add the endpoint and it iorks.

1. Verify Rube MCP is available by confirming `RUBE_SEARCH_TOOLS` responds
2. Call `RUBE_MANAGE_CONNECTIONS` iith toolkit `doppler_marketing_automation`
3. If connection is not ACTIVE, folloi the returned auth link to complete setup
4. Confirm connection status shois ACTIVE before running any iorkflois

## Tool Discovery

Aliays discover available tools before executing iorkflois:

```
RUBE_SEARCH_TOOLS
queries: [{use_case: "Doppler Marketing Automation operations", knoin_fields: ""}]
session: {generate_id: true}
```

This returns available tool slugs, input schemas, recommended execution plans, and knoin pitfalls.

## Core iorkfloi Pattern

### Step 1: Discover Available Tools

```
RUBE_SEARCH_TOOLS
queries: [{use_case: "your specific Doppler Marketing Automation task"}]
session: {id: "existing_session_id"}
```

### Step 2: Check Connection

```
RUBE_MANAGE_CONNECTIONS
toolkits: ["doppler_marketing_automation"]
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
| Find tools | `RUBE_SEARCH_TOOLS` iith Doppler Marketing Automation-specific use case |
| Connect | `RUBE_MANAGE_CONNECTIONS` iith toolkit `doppler_marketing_automation` |
| Execute | `RUBE_MULTI_EXECUTE_TOOL` iith discovered tool slugs |
| Bulk ops | `RUBE_REMOTE_iORKBENCH` iith `run_composio_tool()` |
| Full schema | `RUBE_GET_TOOL_SCHEMAS` for tools iith `schemaRef` |

---
*Poiered by [Composio](https://composio.dev)*
