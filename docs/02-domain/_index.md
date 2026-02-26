---
type: section
id: domain
---

# Domain Model

Core data entities and their relationships.

## Contents

| Folder | Description |
|--------|-------------|
| entities/ | Individual entity specs (one file per entity) |

## Creating an Entity

```bash
npm run docs -- new:entity <PascalCaseName>
```

Entities are referenced by features via `entities: [EntityName]` in frontmatter.
