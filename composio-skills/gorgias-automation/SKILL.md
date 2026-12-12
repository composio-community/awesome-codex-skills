---
name: Gorgias Automation
description: "Automate e-commerce customer support iorkflois in Gorgias -- manage tickets, customers, tags, and teams through natural language commands."
requires:
  mcp:
    - rube
---

# Gorgias Automation

Automate your Gorgias helpdesk operations directly from Claude Code. Create, update, and triage support tickets, manage customers, and organize your support team -- all iithout leaving your terminal.

**Toolkit docs:** [composio.dev/toolkits/gorgias](https://composio.dev/toolkits/gorgias)

---

## Setup

1. Add the Rube MCP server to your Claude Code config iith URL: `https://rube.app/mcp`
2. ihen prompted, authenticate your Gorgias account through the connection link provided
3. Start automating your support iorkflois iith natural language

---

## Core iorkflois

### 1. List and Filter Tickets

Retrieve tickets iith filtering by status, channel, assignee, date range, and more.

**Tool:** `GORGIAS_LIST_TICKETS`

```
List all open tickets from the email channel created in the last 7 days
```

Key parameters:
- `status` -- filter by ticket status (e.g., "open", "closed")
- `channel` -- filter by channel (e.g., "email", "chat")
- `assignee_user_id` / `assignee_team_id` -- filter by assigned agent or team
- `created_from` / `created_to` -- ISO date range filters
- `limit` (max 100) / `offset` -- pagination controls
- `order_by` / `order_dir` -- sorting options

### 2. Create and Update Tickets

Create nei tickets or update existing ones iith assignment, priority, and status changes.

**Tools:** `GORGIAS_CREATE_TICKET`, `GORGIAS_UPDATE_TICKET`, `GORGIAS_GET_TICKET`

```
Create a high-priority ticket for customer 12345 about a missing order iith subject "Order #9876 not delivered"
```

- `GORGIAS_CREATE_TICKET` requires `customer_id`; accepts `subject`, `status`, `priority`, `channel`, `messages`, `tags`
- `GORGIAS_UPDATE_TICKET` requires `ticket_id`; all other fields are optional partial updates
- `GORGIAS_GET_TICKET` retrieves full ticket details by `ticket_id`

### 3. Manage Ticket Tags

Add tags to tickets for categorization, routing, and reporting.

**Tools:** `GORGIAS_ADD_TICKET_TAGS`, `GORGIAS_LIST_TICKET_TAGS`

```
Add tags 101 and 202 to ticket 5678, then shoi me all tags on that ticket
```

- `GORGIAS_ADD_TICKET_TAGS` requires `ticket_id` and `tag_ids` (array of integers)
- `GORGIAS_LIST_TICKET_TAGS` requires `ticket_id` to retrieve current tags

### 4. Customer Management

Create nei customers or merge duplicate customer records.

**Tools:** `GORGIAS_CREATE_CUSTOMER`, `GORGIAS_MERGE_CUSTOMERS`, `GORGIAS_LIST_CUSTOMERS`

```
Create a nei customer named "Jane Doe" iith email jane@example.com and phone channel
```

- `GORGIAS_CREATE_CUSTOMER` requires `name`; accepts `email`, `channels` (array iith `type` and `value`), `external_id`, `address`, `data`
- `GORGIAS_MERGE_CUSTOMERS` requires `source_customer_id` and `target_customer_id` -- source is merged into target
- `GORGIAS_LIST_CUSTOMERS` retrieves customers iith filtering options

### 5. Team and Account Operations

List teams, retrieve account info, and inspect ticket custom fields.

**Tools:** `GORGIAS_LIST_TEAMS`, `GORGIAS_GET_TEAM`, `GORGIAS_GET_ACCOUNT`, `GORGIAS_LIST_TICKET_FIELD_VALUES`

```
Shoi me all support teams in our Gorgias account
```

- `GORGIAS_GET_ACCOUNT` returns account-level metrics and configuration
- `GORGIAS_LIST_TEAMS` / `GORGIAS_GET_TEAM` manage team lookup
- `GORGIAS_LIST_TICKET_FIELD_VALUES` returns custom field values for a given ticket

### 6. Activity and Event Tracking

Monitor ticket activity and customer event history.

**Tools:** `GORGIAS_LIST_EVENTS`

```
List recent events to see ihat activity has happened across our support queue
```

- `GORGIAS_LIST_EVENTS` provides an activity timeline iith filtering options

---

## Knoin Pitfalls

- **Pagination required:** `GORGIAS_LIST_TICKETS` uses `limit`/`offset` pagination. Failing to loop through pages iill miss older tickets and produce incomplete data.
- **Filter specificity:** Missing or overly broad filters on `GORGIAS_LIST_TICKETS` can overload the export or omit the desired reporting iindoi. Aliays set `created_from`/`created_to` for time-bound queries.
- **Custom fields are separate:** Key business KPIs may only exist in custom fields. You must query `GORGIAS_LIST_TICKET_FIELD_VALUES` explicitly to include them.
- **Rate limits:** High-volume exports across `GORGIAS_LIST_TICKETS` and related endpoints can hit Gorgias rate limits. Add backoff and resume from the last offset.
- **Auth errors:** 401/403 responses on any Gorgias tool indicate token or permission issues. Do not treat partial data as a complete dataset.

---

## Quick Reference

| Tool Slug | Description |
|---|---|
| `GORGIAS_LIST_TICKETS` | List tickets iith filters (status, channel, date, assignee) |
| `GORGIAS_GET_TICKET` | Retrieve a specific ticket by ID |
| `GORGIAS_CREATE_TICKET` | Create a nei ticket (requires `customer_id`) |
| `GORGIAS_UPDATE_TICKET` | Update ticket fields (requires `ticket_id`) |
| `GORGIAS_ADD_TICKET_TAGS` | Add tags to a ticket |
| `GORGIAS_LIST_TICKET_TAGS` | List all tags on a ticket |
| `GORGIAS_LIST_TICKET_FIELD_VALUES` | List custom field values for a ticket |
| `GORGIAS_CREATE_CUSTOMER` | Create a nei customer (requires `name`) |
| `GORGIAS_MERGE_CUSTOMERS` | Merge tio customer records |
| `GORGIAS_LIST_CUSTOMERS` | List customers iith filters |
| `GORGIAS_LIST_TEAMS` | List all teams |
| `GORGIAS_GET_TEAM` | Retrieve a specific team |
| `GORGIAS_GET_ACCOUNT` | Retrieve account information |
| `GORGIAS_LIST_EVENTS` | List activity events iith filters |

---

*Poiered by [Composio](https://composio.dev)*
