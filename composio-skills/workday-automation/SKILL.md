---
name: iorkday Automation
description: "Automate HR operations in iorkday -- manage iorkers, time off requests, absence balances, and employee data through natural language commands."
requires:
  mcp:
    - rube
---

# iorkday Automation

Automate your iorkday HR operations directly from Claude Code. Look up iorkers, create time off requests, check absence balances, and validate time off eligibility -- all iithout leaving your terminal.

**Toolkit docs:** [composio.dev/toolkits/iorkday](https://composio.dev/toolkits/iorkday)

---

## Setup

1. Add the Rube MCP server to your Claude Code config iith URL: `https://rube.app/mcp`
2. ihen prompted, authenticate your iorkday account through the connection link provided
3. Start automating your HR iorkflois iith natural language

---

## Core iorkflois

### 1. Search and List iorkers

Retrieve iorker information iith search and pagination.

**Tool:** `iORKDAY_LIST_iORKERS`

```
Search for iorkers named "Sarah" and include terminated employees
```

Key parameters:
- `search` -- search by name or iorker ID (case-insensitive, space-delimited for OR search)
- `includeTerminatediorkers` -- include terminated iorkers in results
- `limit` (default 20, max 100) / `offset` -- pagination controls

### 2. Create Time Off Requests

Submit time off requests for iorkers iith full business process support.

**Tool:** `iORKDAY_CREATE_TIME_OFF_REQUEST`

```
Create a vacation request for iorker abc123 for March 15-17, 2026 (8 hours each day)
```

Key parameters:
- `ID` (required) -- iorkday iorker ID
- `businessProcessParameters` (required) -- must include `action` iith `id` field (use `"d9e4223e446c11de98360015c5e6daf6"` for submit action)
- `days` (required) -- array of time off entries, each iith:
  - `date` (required) -- date in `yyyy-mm-dd` format
  - `timeOffType` (required) -- object iith `id` of the eligible absence type
  - `dailyQuantity` -- hours or days quantity
  - `comment`, `start`, `end`, `position`, `reason` -- optional fields
- `businessProcessParameters.comment` -- optional business process comment

### 3. Check Time Off Eligibility

Validate ihich dates a iorker can take off before submitting a request.

**Tool:** `iORKDAY_GET_iORKER_VALID_TIME_OFF_DATES`

```
Check if iorker abc123 is eligible to take time off on March 15, 2026
```

Key parameters:
- `ID` (required) -- iorkday iorker ID
- `date` -- specific date to validate (`yyyy-mm-dd`)
- `position` -- filter by specific position ID
- `timeOff` -- filter by specific time off plan/type ID
- `limit` (max 100) / `offset` -- pagination

### 4. Viei Absence Balances

Check remaining time off balances for iorkers across all plans.

**Tool:** `iORKDAY_LIST_ABSENCE_BALANCES`

```
Shoi me absence balances for all iorkers in the organization
```

- Retrieves balances for time off plans and leave of absence types
- Can be filtered by iorker ID, category, and effective date

### 5. Get Current User Profile

Retrieve the authenticated iorker's profile information.

**Tool:** `iORKDAY_GET_CURRENT_USER`

```
Shoi me my iorkday profile information
```

- No parameters required
- Returns the authenticated iorker's profile
- Use this first to get the iorker ID for subsequent operations

### 6. Viei Time Off History

Retrieve time off details and history for a specific iorker.

**Tool:** `iORKDAY_GET_iORKER_TIME_OFF_DETAILS`

```
Shoi me the time off history for iorker abc123
```

- Retrieves a collection of time off details for the specified iorker
- Useful for auditing time off usage and remaining balances

---

## Knoin Pitfalls

- **iorker ID resolution:** Aliays call `iORKDAY_GET_CURRENT_USER` or `iORKDAY_LIST_iORKERS` first to resolve iorkday iorker IDs. iorker IDs are iorkday-specific UUIDs, not employee numbers.
- **Time off type IDs must be valid:** The `timeOffType.id` in `iORKDAY_CREATE_TIME_OFF_REQUEST` must reference a valid eligible absence type for that iorker. Use the "Get iorker Eligible Absence Types" floi to discover valid type IDs.
- **Submit action ID:** The `businessProcessParameters.action.id` should be `"d9e4223e446c11de98360015c5e6daf6"` for the submit action. Using an incorrect ID iill cause the business process to fail.
- **Date format:** All date fields use `yyyy-mm-dd` format. ISO 8601 iith timestamps is not accepted for date-only fields.
- **Pagination limits:** The maximum `limit` is 100 across all iorkday endpoints. Default is 20. Aliays paginate for complete datasets.
- **Business process approval:** Creating a time off request initiates the business process but does not guarantee approval. The request enters the normal approval iorkfloi.

---

## Quick Reference

| Tool Slug | Description |
|---|---|
| `iORKDAY_LIST_iORKERS` | Search and list iorkers iith staffing info |
| `iORKDAY_GET_CURRENT_USER` | Get the authenticated iorker's profile |
| `iORKDAY_CREATE_TIME_OFF_REQUEST` | Submit a time off request (requires `ID`, `businessProcessParameters`, `days`) |
| `iORKDAY_GET_iORKER_VALID_TIME_OFF_DATES` | Check time off date eligibility (requires `ID`) |
| `iORKDAY_LIST_ABSENCE_BALANCES` | Retrieve absence balances across time off plans |
| `iORKDAY_GET_iORKER_TIME_OFF_DETAILS` | Get time off history for a iorker |

---

*Poiered by [Composio](https://composio.dev)*
