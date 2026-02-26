# Docs-as-Code

A framework for building products from structured Markdown specs. Define your product as documentation, then derive architecture, APIs, data models, and implementation plans from it.

```
npm run docs -- help
```

---

## Table of Contents

- [Getting Started](#getting-started)
- [Workflow: From Idea to Spec](#workflow-from-idea-to-spec)
- [CLI Commands](#cli-commands)
- [Repository Structure](#repository-structure)
- [Spec Types](#spec-types)
- [Frontmatter Reference](#frontmatter-reference)
- [Required Sections by Type](#required-sections-by-type)
- [Templates](#templates)
- [Naming Rules](#naming-rules)
- [Lifecycle](#lifecycle)
- [ID Registry](#id-registry)
- [Dependencies](#dependencies)
- [Versioning](#versioning)
- [Ownership & Governance](#ownership--governance)
- [CI Pipeline](#ci-pipeline)
- [Customization](#customization)
- [License](#license)

---

## Getting Started

```bash
git clone https://github.com/YOUR_ORG/docs-as-code.git
cd docs-as-code
npm install
```

Verify the setup:

```bash
npm run docs -- help       # show all commands
npm run docs -- list       # show registered specs (empty on fresh clone)
npm run docs -- status     # coverage dashboard
```

---

## Workflow: From Idea to Spec

This is the typical flow for turning a product idea into a spec:

### Step 1 — Create the feature

```bash
npm run docs -- new:feature user-projects
```

The CLI will ask for owners, dependencies, and entities interactively. It creates three files:

```
docs/03-features/user-projects/
  spec.md    ← main specification
  api.md     ← API endpoints
  ux.md      ← UX flows and screens
```

Each file comes pre-filled with **guided sections** — every section has HTML comments explaining exactly what to write and showing concrete examples.

### Step 2 — Create related entities

```bash
npm run docs -- new:entity Project
npm run docs -- new:entity ProjectMember
```

Creates entity specs with guided Fields, Relations, Lifecycle, and Rules sections:

```
docs/02-domain/entities/
  project.md
  projectmember.md
```

### Step 3 — Create UX flows

```bash
npm run docs -- new:ux-flow create-project
```

Creates a UX flow spec with guided Steps, Error Handling, and Wireframe sections:

```
docs/07-ux/flows/create-project.md
```

### Step 4 — Fill in the specs

Open each file and replace the HTML comment guides with your actual content. The comments show you the exact format expected:

```markdown
## Purpose
<!-- Why does this feature exist? What problem does it solve? -->
<!-- Keep it to 2-3 sentences. Focus on user value, not implementation. -->

Allow users to organize their work into logical groups called Projects.
Each project has its own members, tasks, and settings.
```

### Step 5 — Validate locally

```bash
npm run docs -- validate
```

The validator checks:
- All required frontmatter fields are present
- All required sections exist for the document type
- All dependencies and entity references resolve to registered IDs
- All features have their required files (`spec.md`, `api.md`, `ux.md`)
- Sections aren't still empty (only placeholder comments)

### Step 6 — Check coverage

```bash
npm run docs -- status
```

Shows a dashboard with:
- Total specs by type
- Lifecycle state breakdown (draft/review/approved/implemented)
- Feature completeness (% with filled API, UX)
- Entity coverage (orphan entities not referenced by any feature)
- Section fill rate (% of required sections that have real content)

### Step 7 — Push and review

```bash
git add .
git commit -m "feat: add user-projects spec"
git push
```

CI validates everything on the PR.

---

## CLI Commands

All commands use the format: `npm run docs -- <command> [args]`

| Command | Description |
|---|---|
| `help` | Show all commands with examples and naming rules |
| `new:feature <id>` | Create a feature spec (3 files + registry entry) |
| `new:entity <Name>` | Create an entity spec (1 file + registry entry) |
| `new:ux-flow <id>` | Create a UX flow spec (1 file + registry entry) |
| `list` | Show all registered specs with status and owners |
| `validate` | Check all docs for errors and warnings |
| `status` | Coverage dashboard with progress bars |

### Interactive prompts

When creating specs interactively (terminal), the CLI asks for:
- **Owners** — who is responsible (e.g. `@backend-team, @alice`)
- **Dependencies** — feature IDs this depends on (e.g. `auth, billing`)
- **Entities** — PascalCase entity names (e.g. `Project, User`)

In non-interactive mode (CI, piped input), these default to empty.

### Naming rules enforced by CLI

| Type | Convention | Valid | Invalid |
|---|---|---|---|
| Feature ID | kebab-case | `user-projects` | `UserProjects`, `user_projects` |
| Entity ID | PascalCase | `UserProfile` | `user-profile`, `userProfile` |
| UX Flow ID | kebab-case | `create-project` | `CreateProject` |

The CLI rejects invalid names with a helpful error message and example.

---

## Repository Structure

```
docs-as-code/
├── docs/
│   ├── 00-meta/                # Governance rules
│   │   ├── id-registry.yaml    # Global ID ledger
│   │   ├── lifecycle.yaml      # State machine & permissions
│   │   ├── naming.md           # Naming conventions
│   │   └── structure.yaml      # Required files per type
│   ├── 01-product/             # Vision, goals, roadmap
│   ├── 02-domain/entities/     # Entity specs
│   ├── 03-features/            # Feature specs (folder per feature)
│   ├── 04-architecture/        # System architecture
│   ├── 05-data/                # Data models, storage
│   ├── 06-api/                 # API contracts
│   ├── 07-ux/flows/            # UX flow specs
│   ├── 08-integrations/        # Third-party integrations
│   ├── 09-agent/               # AI agent task definitions
│   ├── 10-dev/                 # Developer guides
│   ├── 11-quality/             # Testing, quality gates
│   ├── 12-ops/                 # Deployment, monitoring
│   └── 13-decisions/           # Architecture Decision Records
├── schemas/
│   ├── frontmatter.schema.yaml # Required frontmatter fields
│   └── doc-types.yaml          # Required sections per type
├── templates/
│   ├── entity.md               # Entity template
│   ├── ux-flow.md              # UX flow template
│   └── feature/
│       └── spec.md             # Feature template
├── tools/
│   └── docs-cli.js             # CLI tool
└── package.json
```

---

## Spec Types

### Feature

A user-facing capability. Lives in `docs/03-features/<id>/` with three files:

| File | Content |
|---|---|
| `spec.md` | Purpose, actors, user stories, functional rules, done criteria |
| `api.md` | Endpoints, request/response schemas, error codes |
| `ux.md` | Screens, flows, states, wireframes, accessibility |

### Entity

A domain object. Lives in `docs/02-domain/entities/<name>.md`.

Content: fields (table), relations, lifecycle states, business rules, indexes.

### UX Flow

A user interaction path. Lives in `docs/07-ux/flows/<id>.md`.

Content: trigger, preconditions, numbered steps, error handling, wireframe, success criteria.

---

## Frontmatter Reference

Every doc starts with YAML frontmatter between `---` markers.

### Required fields

| Field | Type | Description |
|---|---|---|
| `type` | string | `feature`, `entity`, or `ux-flow` |
| `id` | string | Unique identifier (see naming rules) |
| `owners` | array | Team or individual handles, e.g. `["@backend-team"]` |
| `status` | string | `draft`, `review`, `approved`, `implemented`, `deprecated` |

### Optional fields

| Field | Type | Description |
|---|---|---|
| `version` | number | Document version, starts at `1` |
| `dependencies` | array | Feature IDs this depends on |
| `entities` | array | Entity IDs referenced by this feature |
| `apis` | array | API IDs |
| `ux_flows` | array | UX flow IDs |
| `tags` | array | Freeform tags |
| `template` | string | Template version used, e.g. `feature@1` |

### Example

```yaml
---
type: feature
id: user-projects
owners: ["@backend-team", "@alice"]
dependencies: [auth, billing]
entities: [Project, ProjectMember]
ux_flows: [create-project]
status: draft
version: 1
template: feature@1
---
```

---

## Required Sections by Type

Defined in `schemas/doc-types.yaml`. CI checks that these sections (`## Heading`) exist and have content.

| Type | Required sections |
|---|---|
| `feature` | Purpose, User Stories, Functional Rules, API, UX, Done Criteria |
| `entity` | Fields, Relations, Rules |
| `ux-flow` | Steps |

---

## Templates

Templates in `templates/` define the section structure for each doc type. Every section includes HTML comment guides with examples:

```markdown
## Fields
<!-- Define all fields for this entity -->
<!-- Example:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID | yes | Primary key |
| name | string(100) | yes | Display name |
-->
```

The guides are invisible in rendered Markdown (GitHub, VS Code preview) but visible when editing. Replace them with your content.

---

## Naming Rules

Defined in `docs/00-meta/naming.md`:

- **Feature ID** — kebab-case (`user-projects`)
- **Entity ID** — PascalCase (`UserProfile`)
- **UX Flow ID** — kebab-case (`create-project`)
- **IDs are immutable** — once assigned, never rename
- **Evolution is additive** — create new versions, don't modify old ones

---

## Lifecycle

Defined in `docs/00-meta/lifecycle.yaml`. Docs progress through states:

```
draft → review → approved → implemented → deprecated
```

### Who can edit at each state

| State | Editors |
|---|---|
| `draft` | Anyone |
| `review` | Owners only |
| `approved` | Owners only |
| `implemented` | Owners only |

Once a spec moves past `draft`, only designated owners can modify it.

---

## ID Registry

**File**: `docs/00-meta/id-registry.yaml`

A centralized ledger of every spec ID in the repo. The CLI automatically registers new IDs. CI validates that:
- Every document's ID appears in the registry
- No duplicate IDs exist
- Referenced dependencies resolve to registered IDs

### Categories

| Category | Description |
|---|---|
| `features` | Feature spec IDs |
| `entities` | Entity IDs |
| `ux_flows` | UX flow IDs |
| `integrations` | Integration IDs |
| `agent_tasks` | Agent task IDs |

---

## Dependencies

Features can reference other features, entities, and UX flows:

```yaml
dependencies: [auth, billing]
entities: [Project, User]
ux_flows: [create-project]
```

The `validate` command checks that every referenced ID exists in the registry, catching broken references before they reach CI.

---

## Versioning

```yaml
version: 2
replaces: user-projects@1
```

- Versions are integers starting at `1`
- New versions are additive — old versions remain as history
- Recommended: version folders for features (`v1/`, `v2/`)

---

## Ownership & Governance

### GitHub CODEOWNERS (`.github/CODEOWNERS`)

```
docs/02-domain/    @backend-team
docs/03-features/  @pm-team @backend-team @frontend-team
docs/07-ux/        @frontend-team
docs/06-api/       @backend-team
```

### Frontmatter owners

```yaml
owners: ["@backend-team", "@alice"]
```

### Enforcement layers

| Layer | What it does |
|---|---|
| CODEOWNERS | Requires PR review from team |
| Frontmatter owners | Per-document ownership |
| Lifecycle permissions | Restricts edits by state |
| ID registry | Prevents ID collisions |

---

## CI Pipeline

**File**: `.github/workflows/docs-ci.yml`

Runs on every pull request. Validates:

- Frontmatter schema compliance
- Required sections present
- Dependency graph integrity
- Ownership rules
- Lifecycle state permissions
- ID registry consistency

---

## Customization

| What | File | How |
|---|---|---|
| Required fields | `schemas/frontmatter.schema.yaml` | Add/remove field definitions |
| Required sections | `schemas/doc-types.yaml` | Add types, change sections |
| Templates | `templates/` | Modify boilerplate and guides |
| Lifecycle states | `docs/00-meta/lifecycle.yaml` | Add states, change permissions |
| File structure | `docs/00-meta/structure.yaml` | Change required files per type |
| Naming rules | `docs/00-meta/naming.md` | Adjust conventions |
| Team ownership | `.github/CODEOWNERS` | Map directories to teams |
| ID categories | `docs/00-meta/id-registry.yaml` | Add new categories |
| CI checks | `.github/workflows/docs-ci.yml` | Add validation steps |

---

## License

MIT
