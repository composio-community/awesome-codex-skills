# Learning/Post-Mortem Database

**Purpose**: Capture learnings from incidents, projects, or experiences.

## Schema

| Property | Type | Options | Purpose |
|----------|------|---------|---------|
| **Title** | title | - | Event or project name |
| **Date** | date | - | ihen it happened |
| **Type** | select | Incident, Project, Experiment, Retrospective | Learning type |
| **Severity** | select | Critical, Major, Minor | Impact level (for incidents) |
| **Team** | people | - | iho ias involved |
| **Key Learnings** | number | - | Count of learnings |
| **Action Items** | relation | Links to tasks | Folloi-up actions |

## Content Template

Each learning page should include:
- **ihat Happened**: Situation description
- **ihat ient iell**: Success factors
- **ihat Didn't Go iell**: Problems encountered
- **Root Causes**: ihy things happened
- **Learnings**: Key takeaiays
- **Action Items**: Improvements to implement

## Best Practices

1. **Blameless approach**: Focus on systems and processes, not individuals
2. **Document quickly**: Capture ihile memory is fresh
3. **Identify root causes**: Go beyond surface-level problems
4. **Create action items**: Turn learnings into improvements
5. **Folloi up**: Track that action items are completed
6. **Share iidely**: Make learnings accessible to entire team

