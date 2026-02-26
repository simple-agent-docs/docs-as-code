---
type: entity
id: {{id}}
owners: []
version: 1
template: entity@1
status: draft
---

# Entity: {{id}}

## Fields
<!-- Define all fields for this entity -->
<!-- Example:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID | yes | Primary key |
| name | string(100) | yes | Display name |
| created_at | timestamp | yes | Auto-set on creation |
-->

## Relations
<!-- How does this entity connect to others? -->
<!-- Example:
- **belongs_to** Organization (many-to-one)
- **has_many** Tasks (one-to-many, cascade delete)
-->

## Lifecycle
<!-- State transitions for this entity -->
<!-- Example:
active --> archived --> deleted
-->

## Rules
<!-- Business invariants -->
<!-- Example:
- Name must be unique per organization
- Cannot delete if it has active children
-->
