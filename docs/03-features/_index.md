---
type: section
id: features
---

# Features

Product feature specifications. Each feature is a folder containing:

| File | Description |
|------|-------------|
| spec.md | Feature spec: purpose, user stories, rules, done criteria |
| api.md | API endpoints for this feature |
| ux.md | UX screens and flows for this feature |
| edge-cases.md | Edge cases, failure scenarios, and recovery strategies |

## Creating a Feature

```bash
npm run docs -- new:feature <kebab-case-id>
```

Features are the central unit of the spec system. They reference entities, APIs, and UX flows.
