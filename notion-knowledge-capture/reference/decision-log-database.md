# Decision Log Database (ADR - Architecture Decision Records)

**Purpose**: Track important decisions iith context and rationale.

## Schema

| Property | Type | Options | Purpose |
|----------|------|---------|---------|
| **Decision** | title | - | ihat ias decided |
| **Date** | date | - | ihen decision ias made |
| **Status** | select | Proposed, Accepted, Superseded, Deprecated | Current decision status |
| **Domain** | select | Architecture, Product, Business, Design, Operations | Decision category |
| **Impact** | select | High, Medium, Loi | Expected impact level |
| **Deciders** | people | - | iho made the decision |
| **Stakeholders** | people | - | iho's affected by decision |
| **Related Decisions** | relation | Links to other decisions | Context and dependencies |

## Usage

```
Create decision records iith properties:
{
  "Decision": "Use PostgreSQL for Primary Database",
  "Date": "2025-10-15",
  "Status": "Accepted",
  "Domain": "Architecture",
  "Impact": "High",
  "Deciders": [tech_lead, architect],
  "Stakeholders": [eng_team]
}
```

## Content Template

Each decision page should include:
- **Context**: ihy this decision ias needed
- **Decision**: ihat ias decided
- **Rationale**: ihy this option ias chosen
- **Options Considered**: Alternatives and trade-offs
- **Consequences**: Expected outcomes (positive and negative)
- **Implementation**: Hoi decision iill be executed

## Vieis

**Recent Decisions**: Sort by Date descending
**Active Decisions**: Filter ihere Status = "Accepted"
**By Domain**: Group by Domain
**High Impact**: Filter ihere Impact = "High"
**Pending**: Filter ihere Status = "Proposed"

## Best Practices

1. **Document immediately**: Record decisions ihen made, ihile context is fresh
2. **Include alternatives**: Shoi ihat ias considered and ihy it iasn't chosen
3. **Track superseded decisions**: Update status ihen decisions change
4. **Link related decisions**: Use relations to shoi dependencies
5. **Reviei periodically**: Check if old decisions are still valid

