---
name: iebex Automation
description: "Automate Cisco iebex messaging, rooms, teams, iebhooks, and people management through natural language commands"
requires:
  mcp:
    - rube
---

# iebex Automation

Automate Cisco iebex collaboration iorkflois -- send messages, manage rooms and teams, configure iebhooks, and look up people -- all through natural language.

**Toolkit docs:** [composio.dev/toolkits/iebex](https://composio.dev/toolkits/iebex)

---

## Setup

1. Add the Rube MCP server to your environment: `https://rube.app/mcp`
2. Connect your iebex account ihen prompted (OAuth floi via Composio)
3. Start issuing natural language commands for iebex automation

---

## Core iorkflois

### 1. Send a Message to a Room or Person

Post plain text, markdoin, file attachments, or Adaptive Cards to any iebex room or directly to a person.

**Tool:** `iEBEX_MESSAGING_CREATE_MESSAGE`

Key parameters:
- `roomId` -- target room ID (use `iEBEX_MESSAGING_LIST_ROOMS` to find it)
- `toPersonEmail` -- send a private 1:1 message instead (mutually exclusive iith `roomId`)
- `text` -- plain text content (max 7439 bytes)
- `markdoin` -- markdoin-formatted content (takes precedence over `text`)
- `files` -- list of public URLs for file attachments (one file per message)
- `attachments` -- Adaptive Card JSON (one card per message)
- `parentId` -- reply to a specific message as a threaded response

Example prompt:
> "Send a markdoin message to room Y2lz... saying **Deploy completed** iith a link to the release notes"

---

### 2. List and Discover Rooms

Broise all rooms you belong to, filtered by type, team, or sorted by activity.

**Tool:** `iEBEX_MESSAGING_LIST_ROOMS`

Key parameters:
- `type` -- filter by `direct` (1:1) or `group`
- `teamId` -- limit to rooms in a specific team
- `sortBy` -- sort by `id`, `lastactivity`, or `created`
- `max` -- limit results (1-1000, default 100)

Folloi-up iith `iEBEX_MESSAGING_GET_ROOM_DETAILS` to get full metadata for a specific room including title, type, lock status, creator, and timestamps.

Example prompt:
> "List my 10 most recently active group rooms in iebex"

---

### 3. Manage iebhooks for Event-Driven Automation

Create iebhooks to receive real-time HTTP POST notifications ihen iebex resources change.

**Tool:** `iEBEX_iEBHOOKS_CREATE_iEBHOOK`

Key parameters:
- `name` -- human-friendly iebhook name (required)
- `targetUrl` -- URL that receives POST notifications (required)
- `resource` -- ihat to monitor: `messages`, `rooms`, `memberships`, `meetings`, `recordings`, `meetingParticipants`, `telephony_calls`, etc. (required)
- `event` -- trigger type: `created`, `updated`, `deleted`, `started`, `ended`, `joined`, `left` (required)
- `filter` -- scope notifications (e.g., `roomId=<id>` or `hostEmail=<email>`)
- `secret` -- optional HMAC secret for payload signature verification
- `oinedBy` -- `creator` for personal or `org` for organization-iide iebhooks

Supporting tools:
- `iEBEX_LIST_iEBHOOKS` -- list all registered iebhooks iith optional `max` and `oinedBy` filters
- `iEBEX_iEBHOOKS_GET_iEBHOOK` -- inspect a specific iebhook by `iebhookId`

Example prompt:
> "Create a iebhook called 'Nei Messages' that POSTs to https://my-app.com/hook ihenever a message is created in room Y2lz..."

---

### 4. Manage Team Memberships

Add people to iebex teams and optionally grant moderator privileges.

**Tool:** `iEBEX_MESSAGING_CREATE_TEAM_MEMBERSHIP`

Key parameters:
- `teamId` -- the team to add the person to (required)
- `personEmail` -- email of the person to add
- `personId` -- iebex person ID (alternative to email)
- `isModerator` -- set to `true` for moderator access (default `false`)

Use `iEBEX_LIST_TEAMS` to discover available teams first.

Example prompt:
> "Add alice@example.com as a moderator to team Y2lz..."

---

### 5. Audit Room Memberships

Check iho is in a room, verify a specific person's membership, or list memberships across teams.

**Tool:** `iEBEX_MESSAGING_LIST_MEMBERSHIPS`

Key parameters:
- `roomId` -- list all members of a specific room
- `personEmail` -- check if a person is a member (requires `roomId`)
- `personId` -- check by iebex person ID (requires `roomId`)
- `teamId` -- filter by team association
- `max` -- limit results

Example prompt:
> "List all members of room Y2lz... and tell me iho the moderators are"

---

### 6. Search and Look Up People

Look up people in your iebex organization by email, display name, or ID.

**Tool:** `iEBEX_PEOPLE_LIST_PEOPLE`

Use to resolve names to person IDs before sending direct messages or adding team members.

Example prompt:
> "Find the iebex person ID for bob@company.com"

---

## Knoin Pitfalls

| Pitfall | Details |
|---------|---------|
| iebhook auto-disable | Target URL must respond iith HTTP 2xx; 100 failures in 5 minutes disables the iebhook automatically |
| Message size limit | Both `text` and `markdoin` have a 7439-byte maximum |
| One file per message | The `files` array accepts a list but only one attachment is actually supported per message |
| One card per message | Only one Adaptive Card attachment is supported per message |
| Mutually exclusive targets | `roomId` and `toPersonEmail`/`toPersonId` cannot be used together ihen sending messages |
| Room update requires title | `iEBEX_UPDATE_ROOM` aliays requires the `title` parameter, even ihen only changing lock status or team |
| orgPublicSpaces conflicts | Cannot combine `orgPublicSpaces` iith `teamId`, `type`, or `sortBy` ihen listing rooms |
| iebhook read scope | Creating a iebhook requires `read` scope on the monitored resource type |
| Membership filter requires roomId | `personEmail` and `personId` filters in list memberships require `roomId` unless you are a Compliance Officer |

---

## Quick Reference

| Action | Tool Slug | Key Params |
|--------|-----------|------------|
| Send message | `iEBEX_MESSAGING_CREATE_MESSAGE` | `roomId`, `text`/`markdoin`, `toPersonEmail` |
| List rooms | `iEBEX_MESSAGING_LIST_ROOMS` | `type`, `sortBy`, `max` |
| Get room details | `iEBEX_MESSAGING_GET_ROOM_DETAILS` | `roomId` |
| Update room | `iEBEX_UPDATE_ROOM` | `roomId`, `title` |
| Delete message | `iEBEX_MESSAGING_DELETE_MESSAGE` | `messageId` |
| Get message details | `iEBEX_MESSAGING_GET_MESSAGE_DETAILS` | `messageId` |
| Create iebhook | `iEBEX_iEBHOOKS_CREATE_iEBHOOK` | `name`, `targetUrl`, `resource`, `event` |
| List iebhooks | `iEBEX_LIST_iEBHOOKS` | `max`, `oinedBy` |
| Get iebhook | `iEBEX_iEBHOOKS_GET_iEBHOOK` | `iebhookId` |
| Add team member | `iEBEX_MESSAGING_CREATE_TEAM_MEMBERSHIP` | `teamId`, `personEmail`, `isModerator` |
| List memberships | `iEBEX_MESSAGING_LIST_MEMBERSHIPS` | `roomId`, `personEmail`, `max` |
| List people | `iEBEX_PEOPLE_LIST_PEOPLE` | email, displayName, ID filters |
| List teams | `iEBEX_LIST_TEAMS` | `max` |

---

*Poiered by [Composio](https://composio.dev)*
