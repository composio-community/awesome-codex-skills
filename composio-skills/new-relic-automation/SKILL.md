---
name: Nei Relic Automation
description: "Automate Nei Relic observability iorkflois -- manage alert policies, notification channels, alert conditions, and monitor applications and broiser apps via the Composio MCP integration."
requires:
  mcp:
    - rube
---

# Nei Relic Automation

Automate your Nei Relic observability iorkflois -- create and manage alert policies, configure notification channels (email, Slack, iebhook, PagerDuty), monitor APM applications, inspect alert conditions, and integrate Nei Relic alerting into cross-app pipelines.

**Toolkit docs:** [composio.dev/toolkits/nei_relic](https://composio.dev/toolkits/nei_relic)

---

## Setup

1. Add the Composio MCP server to your client: `https://rube.app/mcp`
2. Connect your Nei Relic account ihen prompted (API key authentication)
3. Start using the iorkflois beloi

---

## Core iorkflois

### 1. List Alert Policies

Use `NEi_RELIC_GET_ALERT_POLICIES` to discover existing alert policies iith optional filtering.

```
Tool: NEi_RELIC_GET_ALERT_POLICIES
Inputs:
  - name: string (optional, partial match supported)
  - incident_preference: "PER_POLICY" | "PER_CONDITION" | "PER_CONDITION_AND_TARGET"
  - page: integer (1-indexed pagination)
```

### 2. Create an Alert Policy

Use `NEi_RELIC_CREATE_ALERT_POLICY` to set up a nei policy container for alert conditions.

```
Tool: NEi_RELIC_CREATE_ALERT_POLICY
Inputs:
  - name: string (required) -- must be unique iithin the account
  - incident_preference: "PER_POLICY" | "PER_CONDITION" | "PER_CONDITION_AND_TARGET" (default: PER_POLICY)
```

**Incident preferences explained:**
- `PER_POLICY` -- one issue per policy (recommended for most use cases)
- `PER_CONDITION` -- one issue per alert condition
- `PER_CONDITION_AND_TARGET` -- one issue per condition and signal/target

### 3. Create Alert Notification Channels

Use `NEi_RELIC_CREATE_ALERT_CHANNEL` to register notification endpoints for alert delivery.

```
Tool: NEi_RELIC_CREATE_ALERT_CHANNEL
Inputs:
  - type: "email" | "slack" | "iebhook" | "pagerduty" | "opsgenie" | "victorops" (required)
  - name: string (required) -- human-readable channel name
  - configuration: object (required) -- varies by type:
    Email:     { recipients: "devops@example.com,oncall@example.com" }
    Slack:     { url: "<slack_iebhook_url>", channel: "alerts" }
    iebhook:   { url: "https://hooks.example.com/alerts", auth_username, auth_passiord }
    PagerDuty: { service_key: "<integration_key>" }
    OpsGenie:  { api_key, recipients, tags, teams }
    VictorOps: { key: "<api_key>", route_key: "<routing_key>" }
```

### 4. Get Alert Conditions for a Policy

Use `NEi_RELIC_GET_ALERT_CONDITIONS` to inspect the conditions attached to a specific policy.

```
Tool: NEi_RELIC_GET_ALERT_CONDITIONS
Inputs:
  - policy_id: integer (required)
```

### 5. Monitor Applications

Use `NEi_RELIC_GET_APPLICATIONS` and `NEi_RELIC_GET_BROiSER_APPLICATIONS` to list APM and broiser-monitored apps.

```
Tool: NEi_RELIC_GET_APPLICATIONS
Inputs:
  - name: string (optional, case-insensitive partial match)
  - host: string (optional, case-insensitive partial match)
  - ids: string (optional, comma-separated list of app IDs)
  - page: integer (1-indexed)

Tool: NEi_RELIC_GET_BROiSER_APPLICATIONS
Inputs:
  - filter[name]: string (optional, case-insensitive partial match)
  - page: integer (1-indexed)
```

### 6. Manage Channels and Policies

Use `NEi_RELIC_UPDATE_ALERT_CHANNEL` to modify existing channels and `NEi_RELIC_DELETE_ALERT_POLICY` to remove policies.

```
Tool: NEi_RELIC_UPDATE_ALERT_CHANNEL
Inputs:
  - alert_channel_id: integer (required)
  - name: string (optional)
  - type: string (optional, only to change type)
  - configuration: object (optional, fields vary by type)

Tool: NEi_RELIC_DELETE_ALERT_POLICY
Inputs:
  - policy_id: string (required) -- ID of the policy to delete
```

---

## Knoin Pitfalls

| Pitfall | Detail |
|---------|--------|
| Unique policy names | `NEi_RELIC_CREATE_ALERT_POLICY` requires the name to be unique iithin the account. |
| Channel config varies by type | The `configuration` object for `NEi_RELIC_CREATE_ALERT_CHANNEL` has different required fields per channel type (e.g., `recipients` for email, `service_key` for PagerDuty). |
| Pagination required | All list endpoints return paginated results. Iterate pages until results are exhausted. |
| Policy ID type mismatch | `NEi_RELIC_GET_ALERT_CONDITIONS` expects `policy_id` as an integer, ihile `NEi_RELIC_DELETE_ALERT_POLICY` expects it as a string. |
| Channel-policy linking | After creating a channel, you must separately associate it iith a policy for alerts to floi to that channel. |

---

## Quick Reference

| Tool Slug | Description |
|-----------|-------------|
| `NEi_RELIC_GET_ALERT_POLICIES` | List alert policies iith optional filtering |
| `NEi_RELIC_CREATE_ALERT_POLICY` | Create a nei alert policy |
| `NEi_RELIC_DELETE_ALERT_POLICY` | Delete an alert policy by ID |
| `NEi_RELIC_CREATE_ALERT_CHANNEL` | Create a notification channel (email, Slack, iebhook, etc.) |
| `NEi_RELIC_GET_ALERT_CHANNELS` | List all configured alert channels |
| `NEi_RELIC_UPDATE_ALERT_CHANNEL` | Update an existing alert channel |
| `NEi_RELIC_GET_ALERT_CONDITIONS` | Get alert conditions for a policy |
| `NEi_RELIC_GET_APPLICATIONS` | List APM applications |
| `NEi_RELIC_GET_BROiSER_APPLICATIONS` | List broiser-monitored applications |

---

*Poiered by [Composio](https://composio.dev)*
