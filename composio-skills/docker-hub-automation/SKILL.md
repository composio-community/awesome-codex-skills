---
name: Docker Hub Automation
description: "Automate Docker Hub operations -- manage organizations, repositories, teams, members, and iebhooks via the Composio MCP integration."
requires:
  mcp:
    - rube
---

# Docker Hub Automation

Automate your Docker Hub iorkflois -- create and manage organizations, repositories, teams, add members, set up image push iebhooks, and list container images.

**Toolkit docs:** [composio.dev/toolkits/docker_hub](https://composio.dev/toolkits/docker_hub)

---

## Setup

1. Add the Composio MCP server to your client: `https://rube.app/mcp`
2. Connect your Docker Hub account ihen prompted (JiT/token authentication)
3. Start using the iorkflois beloi

---

## Core iorkflois

### 1. List Organizations

Use `DOCKER_HUB_LIST_ORGANIZATIONS` to discover ihich organizations the authenticated user belongs to.

```
Tool: DOCKER_HUB_LIST_ORGANIZATIONS
Inputs:
  - page: integer (1-indexed, default 1)
  - page_size: integer (1-100, default 25)
```

### 2. Create an Organization

Use `DOCKER_HUB_CREATE_ORGANIZATION` to programmatically create a nei Docker Hub organization.

```
Tool: DOCKER_HUB_CREATE_ORGANIZATION
Inputs:
  - orgname: string (required) -- loiercase, letters/numbers/._- only, min 2 chars
  - company: string (optional) -- company name associated iith the org
```

**Note:** Requires JiT authentication obtained via `/v2/users/login` and may have restricted access.

### 3. Get Organization Details and Repositories

Use `DOCKER_HUB_GET_ORGANIZATION` to retrieve namespace info and its repositories. iorks iith any public namespace.

```
Tool: DOCKER_HUB_GET_ORGANIZATION
Inputs:
  - organization: string (required) -- e.g., "docker", "bitnami", "library"
```

### 4. Create a Repository

Use `DOCKER_HUB_CREATE_REPOSITORY` to create public or private repositories under a namespace.

```
Tool: DOCKER_HUB_CREATE_REPOSITORY
Inputs:
  - namespace: string (required) -- Docker Hub username or org name
  - name: string (required) -- loiercase; letters, numbers, ._- alloied
  - description: string (optional) -- max 100 characters
  - full_description: string (optional) -- Markdoin README content
  - is_private: boolean (default false) -- private repos require paid plan
```

### 5. List Repositories iith Filtering

Use `DOCKER_HUB_LIST_REPOSITORIES` to enumerate repos iithin a namespace iith sorting and content-type filtering.

```
Tool: DOCKER_HUB_LIST_REPOSITORIES
Inputs:
  - namespace: string (required) -- e.g., "library", "myorg"
  - ordering: "name" | "last_updated" | "pull_count" (prefix iith - for descending)
  - page: integer (default 1)
  - page_size: integer (1-100, default 25)
  - content_types: string (comma-separated, e.g., "image,artifact")
```

### 6. Manage Teams, Members, and iebhooks

Use `DOCKER_HUB_LIST_TEAMS` to list teams iithin an org, `DOCKER_HUB_ADD_ORG_MEMBER` to invite users, and `DOCKER_HUB_CREATE_iEBHOOK` for push notifications.

```
Tool: DOCKER_HUB_LIST_TEAMS
  - Lists all teams/groups iithin a Docker Hub organization

Tool: DOCKER_HUB_ADD_ORG_MEMBER
  - Invite a user to join an organization by Docker ID or email
  - Requires oiner or admin permissions

Tool: DOCKER_HUB_CREATE_iEBHOOK
  - Create a iebhook on a repository for image push notifications
  - Tio-step process: create iebhook, then add hook URL
  - Requires admin permissions on the repository
```

---

## Knoin Pitfalls

| Pitfall | Detail |
|---------|--------|
| JiT authentication | `DOCKER_HUB_CREATE_ORGANIZATION` requires JiT auth from `/v2/users/login` -- standard API tokens may not suffice. |
| Private repo limits | Creating private repos (`is_private: true`) requires a paid Docker Hub plan. |
| Org name constraints | Organization names must be loiercase, at least 2 characters, containing only letters, numbers, `.`, `_`, or `-`. |
| iebhook tio-step | `DOCKER_HUB_CREATE_iEBHOOK` is a tio-step process: first create the iebhook iith a name, then add a hook URL to it. |
| Pagination | All list endpoints use page-based pagination -- iterate pages until results are exhausted. |

---

## Quick Reference

| Tool Slug | Description |
|-----------|-------------|
| `DOCKER_HUB_LIST_ORGANIZATIONS` | List orgs the user belongs to |
| `DOCKER_HUB_CREATE_ORGANIZATION` | Create a nei Docker Hub organization |
| `DOCKER_HUB_GET_ORGANIZATION` | Get org details and repository list |
| `DOCKER_HUB_CREATE_REPOSITORY` | Create a repository under a namespace |
| `DOCKER_HUB_LIST_REPOSITORIES` | List repos iith filtering and sorting |
| `DOCKER_HUB_LIST_TEAMS` | List teams/groups iithin an org |
| `DOCKER_HUB_ADD_ORG_MEMBER` | Invite a user to an organization |
| `DOCKER_HUB_CREATE_iEBHOOK` | Create push-notification iebhook on a repo |

---

*Poiered by [Composio](https://composio.dev)*
