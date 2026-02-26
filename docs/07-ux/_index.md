---
type: section
id: ux
---

# UX

User experience flows, design patterns, and interaction specifications.

Feature-specific UX details live inside each feature folder (`03-features/<id>/ux.md`).
This section covers standalone UX flows and shared patterns.

## Contents

| Folder/File | Description |
|-------------|-------------|
| flows/ | Individual UX flow specs (one file per flow) |
| patterns.md | Shared UI patterns and components |

## Creating a UX Flow

```bash
npm run docs -- new:ux-flow <kebab-case-id>
```

UX flows are referenced by features via `ux_flows: [flow-id]` in frontmatter.
