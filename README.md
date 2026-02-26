# Docs-as-Code

A framework for building products from structured Markdown specs. Define your product as documentation — with role-based ownership, a 7-phase lifecycle, and CLI tooling to keep everyone on track.

```
npm run docs -- help
```

---

## Table of Contents

- [Getting Started](#getting-started)
- [Workflow: From Idea to Spec](#workflow-from-idea-to-spec)
- [CLI Commands](#cli-commands)
- [Repository Structure](#repository-structure)
- [Feature Anatomy](#feature-anatomy)
- [Spec Types](#spec-types)
- [7-Phase Lifecycle](#7-phase-lifecycle)
- [Teams & Role-Based Ownership](#teams--role-based-ownership)
- [Frontmatter Reference](#frontmatter-reference)
- [Required Sections by Type](#required-sections-by-type)
- [Templates](#templates)
- [Naming Rules](#naming-rules)
- [ID Registry](#id-registry)
- [Dependencies](#dependencies)
- [Versioning](#versioning)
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
npm run docs -- list       # show registered specs
npm run docs -- status     # coverage dashboard
npm run docs -- teams      # show configured teams
```

---

## Workflow: From Idea to Spec

### Step 1 — Create the feature

```bash
npm run docs -- new:feature user-projects
```

The CLI asks for authors, reviewers, and approvers interactively (pulling from configured teams). It creates 7 files:

```
docs/03-features/user-projects/
  OWNERS.yaml     ← role assignments (auto-generated)
  spec.md         ← main specification
  api.md          ← API endpoints
  ux.md           ← UX flows and screens
  edge-cases.md   ← failure scenarios
  test-plan.md    ← test scenarios and acceptance criteria
  deploy.md       ← deployment plan
```

Each file comes pre-filled with **guided sections** — every section has HTML comments explaining exactly what to write, tagged by role (`[PM]`, `[Backend]`, `[Design]`, `[QA]`).

### Step 2 — Create related entities

```bash
npm run docs -- new:entity Project
npm run docs -- new:entity ProjectMember
```

Creates entity specs with guided Fields, Relations, Lifecycle, and Rules sections.

### Step 3 — Create UX flows

```bash
npm run docs -- new:ux-flow create-project
```

Creates a UX flow spec with guided Steps, Error Handling, and Wireframe sections.

### Step 4 — Fill in the specs by phase

Each feature follows a 7-phase pipeline. The system tells each person what to fill and when:

```bash
npm run docs -- my-tasks @alice        # see what YOU need to fill
npm run docs -- phase user-projects    # see current phase + progress
```

### Step 5 — Advance through phases

When a phase's deliverables are complete, advance to the next:

```bash
npm run docs -- phase user-projects next
```

The CLI checks gate criteria before allowing advancement.

### Step 6 — Validate

```bash
npm run docs -- validate
```

Checks frontmatter, required sections, dependency graph, file completeness, and OWNERS.yaml.

### Step 7 — Check coverage

```bash
npm run docs -- status
```

Shows a dashboard with phase pipeline, feature completeness, entity coverage, and section fill rate.

---

## CLI Commands

All commands use the format: `npm run docs -- <command> [args]`

### Scaffolding

| Command | Description |
|---|---|
| `new:feature <id>` | Create a feature (7 files + registry entry). Interactive team picker for roles. |
| `new:entity <Name>` | Create an entity spec (PascalCase) |
| `new:ux-flow <id>` | Create a UX flow spec (kebab-case) |

### Querying

| Command | Description |
|---|---|
| `list` | Show all registered specs with phase, status, and owners |
| `status` | Coverage dashboard with phase pipeline and progress bars |
| `phase <id>` | Show current phase with deliverable checklist |
| `phase <id> next` | Advance to next phase (checks gate criteria) |
| `phase <id> <phase>` | Jump to a specific phase |
| `my-tasks <@id>` | Show what a person or team needs to fill (phase-aware) |
| `teams` | Show configured teams and members |
| `roles <id>` | Show role assignment matrix for a feature |
| `validate` | Check all docs for errors and warnings |
| `help` | Show all commands with examples |

### Interactive prompts

When creating features interactively, the CLI shows a team picker:

```
  ? Authors (who writes this spec):
     ○  1  @pm-team Product Management [2]  author
     ○  2    @alice Alice Nguyen
     ○  3    @bob Bob Tran
     ○  4  @backend-team Backend Engineering [3]  author, reviewer
     ...
  ? Select: 1
```

After selecting roles, it optionally scaffolds linked entities and UX flows.

---

## Repository Structure

```
docs-as-code/
├── docs/
│   ├── 00-meta/                    # Governance rules
│   │   ├── id-registry.yaml        # Global ID ledger
│   │   ├── lifecycle.yaml          # State machine & permissions
│   │   ├── phases.yaml             # 7-phase lifecycle definition
│   │   ├── roles.yaml              # Role definitions (author/reviewer/approver)
│   │   ├── teams.yaml              # Team & member configuration
│   │   ├── structure.yaml          # Required files per type
│   │   ├── naming.md               # Naming conventions
│   │   └── quick-start.md          # Role-based quick start guide
│   ├── 01-overview/                # Vision, scope, stakeholders
│   ├── 02-domain/                  # Entity specs
│   ├── 03-features/                # Feature specs (folder per feature)
│   ├── 04-integrations/            # External service integrations
│   ├── 05-agent-tasks/             # Automated/AI agent task specs
│   ├── 06-api/                     # Global API conventions, auth, errors
│   ├── 07-ux/                      # UX flows and shared patterns
│   └── 08-glossary/                # Shared terminology
├── templates/
│   ├── entity.md                   # Entity template
│   ├── ux-flow.md                  # UX flow template
│   └── feature/                    # Feature templates
│       ├── spec.md
│       ├── OWNERS.yaml
│       ├── deploy.md
│       ├── edge-cases.md
│       └── test-plan.md
├── tools/
│   └── docs-cli.js                 # CLI tool (scaffolding, validation, dashboard)
└── package.json
```

---

## Feature Anatomy

Each feature lives in its own folder with 7 files. Every file is owned by specific roles:

```
docs/03-features/<feature-id>/
├── OWNERS.yaml       ← Role assignments (who writes, reviews, approves each file)
├── spec.md           ← Main spec: purpose, stories, rules      [PM]
├── api.md            ← API endpoints, auth, errors              [Backend]
├── ux.md             ← Screens, flows, states, accessibility    [Design]
├── edge-cases.md     ← Bad input, conflicts, failures, limits   [QA + Backend]
├── test-plan.md      ← Test scenarios, acceptance criteria      [QA]
└── deploy.md         ← Pre-deploy checklist, rollback, monitoring [Backend + DevOps]
```

---

## Spec Types

### Feature

A user-facing capability. Lives in `docs/03-features/<id>/` with 7 files.

| File | Owner | Content |
|---|---|---|
| `spec.md` | PM | Purpose, actors, user stories, functional rules, done criteria |
| `api.md` | Backend | Base path, authentication, endpoints, error codes |
| `ux.md` | Design | Screens, user flow, states, mobile/responsive, accessibility |
| `edge-cases.md` | QA + Backend | Bad input, conflicts, failures, permissions, limits |
| `test-plan.md` | QA | Scenarios, acceptance criteria, test data, environments |
| `deploy.md` | Backend + DevOps | Pre-deploy checklist, migrations, rollback, monitoring, rollout |
| `OWNERS.yaml` | Auto-generated | Role assignments at default, file, and section levels |

### Entity

A domain object. Lives in `docs/02-domain/entities/<name>.md`.

Content: fields (table), relations, lifecycle states, business rules, indexes.

### UX Flow

A user interaction path. Lives in `docs/07-ux/flows/<id>.md`.

Content: trigger, preconditions, numbered steps, error handling, wireframe, success criteria.

---

## 7-Phase Lifecycle

Every feature progresses through 7 phases. Each phase has specific deliverables that must be filled before advancing.

```
Plan → Design → Build → Test → Review → Document → Deploy
```

| Phase | Who leads | Deliverables |
|-------|-----------|-------------|
| **Plan** | PM | spec.md: Purpose, Actors, User Stories, Functional Rules |
| **Design** | Design + Backend | ux.md: Screens, User Flow, States / spec.md: Data Impact |
| **Build** | Backend | api.md: Endpoints, Authentication, Error Codes |
| **Test** | QA + Backend | edge-cases.md: all sections / test-plan.md: Scenarios, Acceptance Criteria |
| **Review** | Reviewers + Approvers | Review all files (no new content required) |
| **Document** | PM | spec.md: Done Criteria |
| **Deploy** | Backend + Tech Lead | deploy.md: Pre-deploy Checklist, Rollback Plan, Monitoring |

### Phase gate enforcement

The CLI checks that all deliverables for the current phase are filled before allowing `phase <id> next`:

```bash
$ npm run docs -- phase my-feature next
  ✖ Cannot advance from Plan — deliverables incomplete:
    ✗ spec.md → Purpose (empty)
    ✗ spec.md → User Stories (empty)
```

### Document status vs. phase

- **Phase** tracks where the feature is in the development pipeline (plan → deploy)
- **Status** tracks the document review state (draft → review → approved → implemented)

| Status | Who can edit |
|---|---|
| `draft` | Anyone |
| `review` | Authors only |
| `approved` | Authors + Approvers |
| `implemented` | Approvers only |

---

## Teams & Role-Based Ownership

### Teams configuration

Teams and members are defined in `docs/00-meta/teams.yaml`:

| Team | Default Role | Members |
|------|-------------|---------|
| @pm-team | author | @alice, @bob |
| @backend-team | author, reviewer | @charlie, @dave, @eve |
| @frontend-team | author, reviewer | @frank, @grace, @henry |
| @design-team | reviewer | @iris |
| @qa-team | reviewer | @jack |
| @tech-lead | approver | @kate |

### Three roles

| Role | Description | Permissions |
|------|-------------|-------------|
| **author** | Writes and maintains content | create, edit |
| **reviewer** | Reviews and provides feedback | comment, request-changes, approve |
| **approver** | Final sign-off authority | comment, approve, change-status |

### OWNERS.yaml per feature

Each feature has an `OWNERS.yaml` that assigns roles at three levels of specificity:

```yaml
defaults:                         # Feature-wide defaults
  author: ["@pm-team"]
  reviewer: ["@backend-team", "@design-team", "@qa-team"]
  approver: ["@tech-lead"]

files:                            # File-level overrides
  api.md:
    author: ["@backend-team"]
  ux.md:
    author: ["@design-team"]

sections:                         # Section-level overrides (highest specificity)
  spec.md:
    Data Impact:
      author: ["@backend-team"]
```

Resolution order: section-level > file-level > defaults.

### Phase-aware task assignment

```bash
$ npm run docs -- my-tasks @alice

  Tasks for @alice Alice Nguyen

  my-feature [Plan]
    author  spec.md → ## Purpose ← empty
    author  spec.md → ## User Stories ← empty
    author  spec.md → ## Functional Rules ← empty
```

---

## Frontmatter Reference

Every doc starts with YAML frontmatter between `---` markers.

### Required fields

| Field | Type | Description |
|---|---|---|
| `type` | string | `feature`, `entity`, `ux-flow`, `api`, `edge-cases`, `test-plan`, `deploy`, `ux` |
| `id` | string | Unique identifier (see naming rules) |
| `status` | string | `draft`, `review`, `approved`, `implemented` |

### Optional fields

| Field | Type | Description |
|---|---|---|
| `phase` | string | Current lifecycle phase (features only) |
| `version` | number | Document version, starts at `1` |
| `dependencies` | array | Feature IDs this depends on |
| `entities` | array | Entity IDs referenced by this feature |
| `apis` | array | API IDs |
| `ux_flows` | array | UX flow IDs |
| `parent` | string | Parent feature ID (for sub-docs like api.md) |
| `template` | string | Template version used, e.g. `feature@2` |

### Example

```yaml
---
type: feature
id: user-projects
phase: plan
dependencies: []
entities: ["Project", "ProjectMember"]
apis: []
ux_flows: ["create-project"]
status: draft
version: 1
template: feature@2
---
```

---

## Required Sections by Type

The `validate` command checks that these sections exist and have content (not just placeholder comments).

| Type | Required sections |
|---|---|
| `feature` | Purpose, User Stories, Functional Rules, API, UX, Done Criteria |
| `entity` | Fields, Relations, Rules |
| `ux-flow` | Steps |

---

## Templates

Templates in `templates/` define the section structure for each doc type. Every section includes HTML comments tagged by role with concrete examples:

```markdown
## Purpose
<!-- [PM] Why does this feature exist? What user problem does it solve?
     Write 2-3 sentences. Focus on user value.
     Example: "Users currently can't track their login history.
     This feature lets them see when and where they signed in." -->
```

The `[PM]`, `[Backend]`, `[Design]`, `[QA]` tags tell each person which sections are theirs.

---

## Naming Rules

| Type | Convention | Valid | Invalid |
|---|---|---|---|
| Feature ID | kebab-case | `user-projects` | `UserProjects`, `user_projects` |
| Entity ID | PascalCase | `UserProfile` | `user-profile`, `userProfile` |
| UX Flow ID | kebab-case | `create-project` | `CreateProject` |

IDs are immutable — once assigned, never rename.

---

## ID Registry

**File**: `docs/00-meta/id-registry.yaml`

A centralized ledger of every spec ID. The CLI automatically registers new IDs when scaffolding. The `validate` command checks that:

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

Features can declare dependencies on other features:

```yaml
dependencies: ["auth", "billing"]
```

The `validate` command checks that every referenced ID exists in the registry.

---

## Versioning

```yaml
version: 2
template: feature@2
```

- Versions are integers starting at `1`
- `template` tracks which template version was used to scaffold the feature

---

## CI Pipeline

Recommended CI configuration (`.github/workflows/docs-ci.yml`) to run on every pull request:

```bash
npm run docs -- validate
```

Validates:
- Frontmatter schema compliance
- Required sections present
- Dependency graph integrity
- Feature file completeness (all 7 files)
- OWNERS.yaml role assignments
- ID registry consistency

---

## Customization

| What | File | How |
|---|---|---|
| 7-phase lifecycle | `docs/00-meta/phases.yaml` | Add/modify phases and deliverables |
| Role definitions | `docs/00-meta/roles.yaml` | Change role permissions |
| Teams & members | `docs/00-meta/teams.yaml` | Add teams, assign members |
| Required files | `docs/00-meta/structure.yaml` | Change required files per type |
| Lifecycle states | `docs/00-meta/lifecycle.yaml` | Add states, change edit permissions |
| Naming rules | `docs/00-meta/naming.md` | Adjust conventions |
| Templates | `templates/` | Modify boilerplate and guided comments |
| ID categories | `docs/00-meta/id-registry.yaml` | Add new categories |

---

## License

MIT
