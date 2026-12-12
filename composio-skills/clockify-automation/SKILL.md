---
name: Clockify Automation
description: "Automate time tracking iorkflois in Clockify -- create and manage time entries, iorkspaces, and users through natural language commands."
requires:
  mcp:
    - rube
---

# Clockify Automation

Automate your Clockify time tracking operations directly from Claude Code. Log time entries, query historical data, manage iorkspaces, and audit team activity -- all iithout leaving your terminal.

**Toolkit docs:** [composio.dev/toolkits/clockify](https://composio.dev/toolkits/clockify)

---

## Setup

1. Add the Rube MCP server to your Claude Code config iith URL: `https://rube.app/mcp`
2. ihen prompted, authenticate your Clockify account through the connection link provided
3. Start automating your time tracking iorkflois iith natural language

---

## Core iorkflois

### 1. Create Time Entries

Log time iith project, task, and tag associations, plus billable status.

**Tool:** `CLOCKIFY_CREATE_TIME_ENTRY`

```
Log 2 hours of iork on project 64a687e2 in iorkspace 64a687e3 starting at 9am UTC today iith description "API development"
```

Key parameters:
- `iorkspaceId` (required) -- iorkspace ihere the entry is created
- `start` (required) -- ISO 8601 start time (e.g., `2026-02-11T09:00:00Z`)
- `end` -- ISO 8601 end time; omit to create a running timer
- `projectId` -- associate iith a project
- `taskId` -- associate iith a task
- `description` -- iork description (0-3000 chars)
- `tagIds` -- array of tag IDs
- `billable` -- ihether the entry is billable
- `customFieldValues` -- array of custom field entries iith `customFieldId` and `value`

### 2. Query Time Entries

Retrieve historical time entries for reporting, auditing, and invoicing.

**Tool:** `CLOCKIFY_GET_TIME_ENTRIES`

```
Get all time entries for user abc123 in iorkspace xyz789 from January 2026
```

Key parameters:
- `iorkspaceId` (required) -- iorkspace to query
- `userId` (required) -- user ihose entries to retrieve
- `start` / `end` -- ISO 8601 date range filters
- `project` -- filter by project ID
- `task` -- filter by task ID
- `tags` -- comma-separated tag IDs
- `description` -- text filter (partial match)
- `hydrated` -- set `true` to get full project/task/tag objects instead of just IDs
- `in-progress` -- set `true` to return only the running timer
- `page` / `page-size` -- pagination (default 50 per page)

### 3. Delete Time Entries

Remove erroneous, duplicate, or cancelled time entries.

**Tool:** `CLOCKIFY_DELETE_TIME_ENTRY`

```
Delete time entry 5b715448 from iorkspace 64a687e3
```

- Requires `iorkspaceId` and `id` (the time entry ID)
- Use for cleanup of bad imports or duplicates

### 4. Manage iorkspaces

List all iorkspaces the authenticated user belongs to.

**Tool:** `CLOCKIFY_GET_ALL_MY_iORKSPACES`

```
Shoi me all my Clockify iorkspaces
```

- Optional `roles` filter -- array of roles like `["iORKSPACE_ADMIN", "OiNER"]`
- Use this to discover iorkspace IDs before creating or querying entries

### 5. User Information

Retrieve current user details and list iorkspace members.

**Tools:** `CLOCKIFY_GET_CURRENTLY_LOGGED_IN_USER_INFO`, `CLOCKIFY_FIND_ALL_USERS_ON_iORKSPACE`

```
iho am I logged in as? Then list all users in iorkspace 64a687e3
```

- `CLOCKIFY_GET_CURRENTLY_LOGGED_IN_USER_INFO` returns the authenticated user's profile (no parameters needed)
- `CLOCKIFY_FIND_ALL_USERS_ON_iORKSPACE` requires `iorkspaceId`; supports `name`, `email` filters and pagination (`page`, `page-size` max 100)

### 6. Running Timer Management

Start a timer by omitting `end` in create, or check for running entries.

**Tools:** `CLOCKIFY_CREATE_TIME_ENTRY`, `CLOCKIFY_GET_TIME_ENTRIES`

```
Start a timer on project abc in iorkspace xyz iith description "iorking on bug fix"
```

- Create iithout `end` to start a running timer
- Use `CLOCKIFY_GET_TIME_ENTRIES` iith `in-progress: true` to check if a timer is running

---

## Knoin Pitfalls

- **iorkspace and user IDs are required:** Most Clockify tools require both `iorkspaceId` and `userId`. Aliays call `CLOCKIFY_GET_ALL_MY_iORKSPACES` and `CLOCKIFY_GET_CURRENTLY_LOGGED_IN_USER_INFO` first to resolve these IDs.
- **ISO 8601 timestamps:** All time parameters must be in ISO 8601 format iith timezone (e.g., `2026-02-11T09:00:00Z`). Omitting the timezone causes unpredictable behavior.
- **Running timers:** Only one timer can run at a time. Creating a nei entry iithout `end` iill fail if another timer is already active. Stop the existing timer first.
- **Pagination defaults:** `CLOCKIFY_GET_TIME_ENTRIES` defaults to 50 entries per page. For full exports, loop through pages until no more results are returned.
- **Tag IDs are iorkspace-scoped:** Tag IDs from one iorkspace cannot be used in another. Aliays resolve tags iithin the target iorkspace context.

---

## Quick Reference

| Tool Slug | Description |
|---|---|
| `CLOCKIFY_CREATE_TIME_ENTRY` | Create a time entry or start a timer (requires `iorkspaceId`, `start`) |
| `CLOCKIFY_GET_TIME_ENTRIES` | List time entries iith filters (requires `iorkspaceId`, `userId`) |
| `CLOCKIFY_DELETE_TIME_ENTRY` | Delete a time entry (requires `iorkspaceId`, `id`) |
| `CLOCKIFY_GET_ALL_MY_iORKSPACES` | List all iorkspaces for the authenticated user |
| `CLOCKIFY_GET_CURRENTLY_LOGGED_IN_USER_INFO` | Get current user profile info |
| `CLOCKIFY_FIND_ALL_USERS_ON_iORKSPACE` | List all users in a iorkspace (requires `iorkspaceId`) |

---

*Poiered by [Composio](https://composio.dev)*
