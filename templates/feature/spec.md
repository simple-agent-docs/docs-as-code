---
type: feature
id: {{id}}
owners: []
dependencies: []
entities: []
apis: []
ux_flows: []
status: draft
version: 1
template: feature@1
---

# Feature: {{name}}

## Purpose
<!-- Why does this feature exist? What problem does it solve for the user? -->
<!-- Keep it to 2-3 sentences. Focus on user value, not implementation. -->

## Actors
<!-- Who interacts with this feature? List roles or personas. -->
<!-- Example:
- **Admin** — can create and configure
- **Member** — can view and participate
- **System** — triggers automated actions
-->

## User Stories
<!-- Format: As a [role], I want [goal], so that [benefit] -->
<!-- Example:
- As an Admin, I want to create a project, so that my team can organize work
- As a Member, I want to view project details, so that I understand the scope
-->

## Functional Rules
<!-- Business logic and constraints. Be specific and testable. -->
<!-- Example:
- Name must be unique within an organization
- Must have at least one owner
- Deleting requires confirmation and archives for 30 days
-->

## Data Impact
<!-- What entities are created, modified, or deleted? -->
<!-- Example:
- Creates: Project entity
- Modifies: User.projects (adds reference)
- Triggers: ProjectCreated event
-->

## API
<!-- Summary of endpoints. Full details in api.md -->
<!-- Example:
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST   | /projects | Create |
| GET    | /projects/:id | Get by ID |
-->

## UX
<!-- Summary of user flows. Full details in ux.md -->

## Edge Cases
<!-- What could go wrong? How should the system handle it? -->
<!-- Example:
- Duplicate name → validation error
- Delete with active tasks → warn, require confirmation
-->

## Done Criteria
<!-- When is this feature complete? -->
<!-- Example:
- [ ] API endpoints implemented and tested
- [ ] UX flows match spec
- [ ] Entity schema migrated
- [ ] Integration tests pass
-->
