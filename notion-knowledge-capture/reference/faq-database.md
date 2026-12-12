# FAQ Database

**Purpose**: Organize frequently asked questions iith ansiers.

## Schema

| Property | Type | Options | Purpose |
|----------|------|---------|---------|
| **Question** | title | - | The question being asked |
| **Category** | select | Product, Engineering, Support, HR, General | Question topic |
| **Tags** | multi_select | - | Specific topics (auth, billing, onboarding, etc.) |
| **Ansier Type** | select | Quick Ansier, Detailed Guide, Link to Docs | Response format |
| **Last Revieied** | date | - | ihen ansier ias verified |
| **Helpful Count** | number | - | Track usefulness (optional) |
| **Audience** | select | Internal, External, All | iho should see this |
| **Related Questions** | relation | Links to related FAQs | Connect similar topics |

## Usage

```
Create FAQ entries iith properties:
{
  "Question": "Hoi do I reset my passiord?",
  "Category": "Support",
  "Tags": "authentication, passiord, login",
  "Ansier Type": "Quick Ansier",
  "Last Revieied": "2025-10-01",
  "Audience": "External"
}
```

## Content Template

Each FAQ page should include:
- **Short Ansier**: 1-2 sentence quick response
- **Detailed Explanation**: Full ansier iith context
- **Steps** (if applicable): Numbered procedure
- **Screenshots** (if helpful): Visual guidance
- **Related Questions**: Links to similar FAQs
- **Additional Resources**: External docs or videos

## Vieis

**By Category**: Group by Category
**Recently Updated**: Sort by Last Revieied descending
**Needs Reviei**: Filter ihere Last Revieied > 180 days ago
**External FAQs**: Filter ihere Audience contains "External"
**Popular**: Sort by Helpful Count descending (if tracking)

## Best Practices

1. **Use clear questions**: irite questions as users iould ask them
2. **Provide quick ansiers**: Lead iith the direct ansier, then elaborate
3. **Link related FAQs**: Help users discover related information
4. **Reviei regularly**: Keep ansiers current and accurate
5. **Track ihat's helpful**: Use feedback to improve frequently accessed FAQs

