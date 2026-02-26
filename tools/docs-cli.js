#!/usr/bin/env node
import fs from "fs";
import path from "path";
import readline from "readline";

const DOCS = "docs";
const REGISTRY = `${DOCS}/00-meta/id-registry.yaml`;
const LIFECYCLE_FILE = `${DOCS}/00-meta/lifecycle.yaml`;

const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
  magenta: "\x1b[35m",
  white: "\x1b[37m",
};

function log(msg) { console.log(msg); }
function ok(msg) { log(`${C.green}  ✔ ${msg}${C.reset}`); }
function warn(msg) { log(`${C.yellow}  ⚠ ${msg}${C.reset}`); }
function err(msg) { log(`${C.red}  ✖ ${msg}${C.reset}`); }
function info(msg) { log(`${C.cyan}  ℹ ${msg}${C.reset}`); }
function heading(msg) { log(`\n${C.bold}${C.white}${msg}${C.reset}`); }
function dimText(msg) { return `${C.dim}${msg}${C.reset}`; }

function ensureDir(p) { fs.mkdirSync(p, { recursive: true }); }

function writeFile(file, content) {
  ensureDir(path.dirname(file));
  if (fs.existsSync(file)) {
    err(`File already exists: ${file}`);
    process.exit(1);
  }
  fs.writeFileSync(file, content);
  ok(`Created ${file}`);
}

function cap(s) {
  return s.replace(/(^|-)(\w)/g, (_, __, c) => " " + c.toUpperCase()).trim();
}

function readRegistry() {
  if (!fs.existsSync(REGISTRY)) return {};
  const data = fs.readFileSync(REGISTRY, "utf8");
  const result = {};
  let currentKey = null;
  for (const line of data.split("\n")) {
    const keyMatch = line.match(/^(\w+):\s*(\[\])?/);
    if (keyMatch) {
      currentKey = keyMatch[1];
      result[currentKey] = [];
      continue;
    }
    if (currentKey && line.trim().startsWith("- ")) {
      result[currentKey].push(line.trim().slice(2));
    }
  }
  return result;
}

function updateRegistry(type, id) {
  let data = "";
  if (fs.existsSync(REGISTRY)) data = fs.readFileSync(REGISTRY, "utf8");
  if (data.includes(`- ${id}`)) {
    err(`ID "${id}" already exists in registry`);
    process.exit(1);
  }
  const lines = data.split("\n");
  const idx = lines.findIndex((l) => l.startsWith(type + ":"));
  if (idx >= 0) {
    if (lines[idx].includes("[]")) {
      lines[idx] = `${type}:`;
    }
    lines.splice(idx + 1, 0, `  - ${id}`);
    fs.writeFileSync(REGISTRY, lines.join("\n"));
    ok(`Registered "${id}" in ${type}`);
  }
}

function parseFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;
  const fm = {};
  for (const line of match[1].split("\n")) {
    const kv = line.match(/^(\w[\w_]*)\s*:\s*(.*)/);
    if (kv) {
      let val = kv[2].trim();
      if (val.startsWith("[")) {
        val = val.slice(1, -1).split(",").map((s) => s.trim().replace(/"/g, "")).filter(Boolean);
      }
      fm[kv[1]] = val;
    }
  }
  return fm;
}

function findAllDocs() {
  const results = [];
  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory() && !entry.name.startsWith(".")) walk(full);
      else if (entry.name.endsWith(".md")) {
        const content = fs.readFileSync(full, "utf8");
        const fm = parseFrontmatter(content);
        if (fm && fm.type) {
          const sections = [...content.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
          results.push({ path: full, frontmatter: fm, sections, content });
        }
      }
    }
  }
  walk(DOCS);
  return results;
}

const isTTY = process.stdin.isTTY;
let rlInstance = null;

function getRl() {
  if (!rlInstance) {
    rlInstance = readline.createInterface({ input: process.stdin, output: process.stdout });
  }
  return rlInstance;
}

function closeRl() {
  if (rlInstance) { rlInstance.close(); rlInstance = null; }
}

function ask(question) {
  if (!isTTY) return Promise.resolve("");
  return new Promise((resolve) => {
    getRl().question(`${C.cyan}  ? ${question}${C.reset} `, (answer) => {
      resolve(answer.trim());
    });
  });
}

// ─── FEATURE ───

const FEATURE_SPEC = (id, name, owners, deps, entities) => `---
type: feature
id: ${id}
owners: [${owners.map((o) => `"${o}"`).join(", ")}]
dependencies: [${deps.join(", ")}]
entities: [${entities.join(", ")}]
apis: []
ux_flows: []
status: draft
version: 1
template: feature@1
---

# Feature: ${name}

## Purpose
<!-- Why does this feature exist? What problem does it solve? -->
<!-- Example: "Allow users to organize work into logical groups called Projects" -->

## Actors
<!-- Who interacts with this feature? List roles/personas -->
<!-- Example:
- **Admin** — can create and configure projects
- **Member** — can view and contribute to projects
-->

## User Stories
<!-- Format: As a [role], I want [goal], so that [benefit] -->
<!-- Example:
- As an Admin, I want to create a new project, so that my team can organize work
- As a Member, I want to view project details, so that I understand the scope
-->

## Functional Rules
<!-- Business logic and constraints that must be enforced -->
<!-- Example:
- Project name must be unique within an organization
- A project must have at least one owner
- Deleting a project requires confirmation and moves it to archive for 30 days
-->

## Data Impact
<!-- What entities are created, modified, or deleted by this feature? -->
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
| POST   | /projects | Create project |
| GET    | /projects/:id | Get project |
-->

## UX
<!-- Summary of user-facing flows. Full details in ux.md -->
<!-- Example:
- Create Project: form with name, description, members
- Project Dashboard: overview with stats and recent activity
-->

## Edge Cases
<!-- What could go wrong? How should the system handle it? -->
<!-- Example:
- Duplicate project name → show validation error
- Delete project with active tasks → warn user, require confirmation
-->

## Done Criteria
<!-- Checklist: when is this feature complete? -->
<!-- Example:
- [ ] API endpoints implemented and tested
- [ ] UX flows match spec
- [ ] Entity schema migrated
- [ ] Integration tests passing
- [ ] Documentation updated
-->
`;

const FEATURE_API = (id, name) => `---
type: api
id: ${id}-api
parent: ${id}
---

# API: ${name}

## Base Path
<!-- Example: /api/v1/projects -->

## Authentication
<!-- Example: Bearer token required, scopes: projects.read, projects.write -->

## Endpoints

### Create
<!-- Example:
**POST** \`/projects\`

Request:
\`\`\`json
{
  "name": "string (required, 3-100 chars)",
  "description": "string (optional, max 500 chars)"
}
\`\`\`

Response (201):
\`\`\`json
{
  "id": "uuid",
  "name": "string",
  "created_at": "ISO 8601"
}
\`\`\`

Errors:
| Code | Condition |
|------|-----------|
| 400  | Invalid input |
| 409  | Name already exists |
-->

### Read
<!-- GET endpoint details -->

### Update
<!-- PUT/PATCH endpoint details -->

### Delete
<!-- DELETE endpoint details -->

### List
<!-- GET list endpoint with pagination, filters -->

## Error Codes
<!-- Common error responses for this API group -->
`;

const FEATURE_UX = (id, name) => `---
type: ux
id: ${id}-ux
parent: ${id}
---

# UX: ${name}

## Screen: Main View
<!-- Describe the primary screen/page for this feature -->
<!-- Include: layout, key elements, states (empty/loading/populated/error) -->

## Flow: Primary Action
<!-- Step-by-step user flow for the main action -->
<!-- Example:
1. User clicks "New Project" button
2. Modal opens with form: name (required), description (optional)
3. User fills form and clicks "Create"
4. System validates input
   - Success → redirect to project page, show success toast
   - Error → show inline validation errors
-->

## States
<!-- Example:
- **Empty state**: "No projects yet. Create your first project."
- **Loading**: skeleton placeholder
- **Error**: "Failed to load projects. Try again." + retry button
-->

## Responsive Behavior
<!-- How does the UI adapt to mobile/tablet/desktop? -->

## Accessibility
<!-- Keyboard navigation, screen reader labels, ARIA attributes -->
`;

async function newFeature(id) {
  if (!id) {
    err('Missing feature ID. Usage: docs new:feature <id>');
    log(`  ${dimText('Example: npm run docs -- new:feature user-projects')}`);
    process.exit(1);
  }
  if (id !== id.toLowerCase() || id.includes(" ") || /[A-Z]/.test(id)) {
    err(`Feature ID must be kebab-case: "${id}"`);
    log(`  ${dimText('Example: user-projects, auth, billing-v2')}`);
    process.exit(1);
  }

  heading(`Creating feature: ${cap(id)}`);
  log("");

  const ownersRaw = await ask("Owners (comma-separated, e.g. @backend-team, @alice):");
  const owners = ownersRaw ? ownersRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];

  const depsRaw = await ask("Dependencies (comma-separated feature IDs, or empty):");
  const deps = depsRaw ? depsRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];

  const entitiesRaw = await ask("Entities (comma-separated PascalCase, or empty):");
  const entities = entitiesRaw ? entitiesRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];

  log("");
  const name = cap(id);
  const base = `${DOCS}/03-features/${id}`;
  writeFile(`${base}/spec.md`, FEATURE_SPEC(id, name, owners, deps, entities));
  writeFile(`${base}/api.md`, FEATURE_API(id, name));
  writeFile(`${base}/ux.md`, FEATURE_UX(id, name));
  updateRegistry("features", id);

  log("");
  info("Next steps:");
  log(`  1. Edit ${C.bold}${base}/spec.md${C.reset} — fill in Purpose, User Stories, Rules`);
  log(`  2. Edit ${C.bold}${base}/api.md${C.reset}  — define endpoints`);
  log(`  3. Edit ${C.bold}${base}/ux.md${C.reset}   — describe screens and flows`);
  log(`  4. Run  ${C.bold}npm run docs -- validate${C.reset} to check completeness`);
  log("");
  closeRl();
}

// ─── ENTITY ───

const ENTITY_SPEC = (name, owners) => `---
type: entity
id: ${name}
owners: [${owners.map((o) => `"${o}"`).join(", ")}]
version: 1
template: entity@1
status: draft
---

# Entity: ${name}

## Fields
<!-- Define all fields for this entity -->
<!-- Example:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID | yes | Primary key |
| name | string(100) | yes | Display name, unique per org |
| description | text | no | Optional description |
| owner_id | UUID (FK → User) | yes | Creator reference |
| created_at | timestamp | yes | Auto-set on creation |
| updated_at | timestamp | yes | Auto-set on update |
-->

## Relations
<!-- How does this entity connect to others? -->
<!-- Example:
- **belongs_to** Organization (many-to-one)
- **has_many** Tasks (one-to-many, cascade delete)
- **has_many** Members (many-to-many via ProjectMember)
-->

## Lifecycle
<!-- State transitions for this entity -->
<!-- Example:
\`\`\`
active --> archived --> deleted
         ↖ restore ↗
\`\`\`
- **active**: default state on creation
- **archived**: soft-delete, can be restored within 30 days
- **deleted**: permanent removal after 30 days
-->

## Rules
<!-- Business rules and invariants -->
<!-- Example:
- Name must be unique within the same organization
- Cannot delete if it has active child tasks
- Owner must be a member of the parent organization
- Updated_at must always be >= created_at
-->

## Indexes
<!-- Database indexes for performance -->
<!-- Example:
- UNIQUE(organization_id, name)
- INDEX(owner_id)
- INDEX(created_at DESC)
-->
`;

async function newEntity(name) {
  if (!name) {
    err('Missing entity name. Usage: docs new:entity <Name>');
    log(`  ${dimText('Example: npm run docs -- new:entity UserProfile')}`);
    process.exit(1);
  }
  if (name[0] !== name[0].toUpperCase() || name.includes("-")) {
    err(`Entity ID must be PascalCase: "${name}"`);
    log(`  ${dimText('Example: Project, UserProfile, BillingAccount')}`);
    process.exit(1);
  }

  heading(`Creating entity: ${name}`);
  log("");

  const ownersRaw = await ask("Owners (comma-separated, e.g. @backend-team):");
  const owners = ownersRaw ? ownersRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];

  log("");
  writeFile(`${DOCS}/02-domain/entities/${name.toLowerCase()}.md`, ENTITY_SPEC(name, owners));
  updateRegistry("entities", name);

  log("");
  info("Next steps:");
  log(`  1. Edit ${C.bold}${DOCS}/02-domain/entities/${name.toLowerCase()}.md${C.reset}`);
  log(`     — Define Fields, Relations, Lifecycle, Rules`);
  log(`  2. Reference this entity in a feature: ${C.bold}entities: [${name}]${C.reset}`);
  log(`  3. Run  ${C.bold}npm run docs -- validate${C.reset} to check completeness`);
  log("");
  closeRl();
}

// ─── UX FLOW ───

const UX_FLOW_SPEC = (id, name, owners) => `---
type: ux-flow
id: ${id}
owners: [${owners.map((o) => `"${o}"`).join(", ")}]
version: 1
status: draft
---

# UX Flow: ${name}

## Trigger
<!-- What initiates this flow? -->
<!-- Example: User clicks "Create Project" button on the Projects page -->

## Preconditions
<!-- What must be true before this flow starts? -->
<!-- Example:
- User is authenticated
- User has "projects.create" permission
-->

## Steps
<!-- Number each step. Include system responses. -->
<!-- Example:
1. User clicks "New Project" in the sidebar
2. System opens a modal dialog with:
   - Text field: Project Name (required, autofocused)
   - Text area: Description (optional)
   - Button: "Create" (primary) | "Cancel" (secondary)
3. User fills in "Project Name" and clicks "Create"
4. System validates:
   - Name length 3-100 characters
   - Name unique within organization
5. System creates project and redirects to project dashboard
6. System shows success toast: "Project created successfully"
-->

## Error Handling
<!-- What happens when things go wrong? -->
<!-- Example:
| Error | User sees | Recovery |
|-------|-----------|----------|
| Name too short | Inline error below field | Fix and retry |
| Name duplicate | Inline error: "Name taken" | Choose different name |
| Network error | Toast: "Connection lost" | Auto-retry or manual |
-->

## Wireframe
<!-- ASCII wireframe or link to design tool -->
<!-- Example:
\`\`\`
┌─────────────────────────────┐
│  Create New Project          │
├─────────────────────────────┤
│  Project Name *              │
│  ┌───────────────────────┐  │
│  │                       │  │
│  └───────────────────────┘  │
│  Description                 │
│  ┌───────────────────────┐  │
│  │                       │  │
│  │                       │  │
│  └───────────────────────┘  │
│                              │
│  [Cancel]        [Create]    │
└─────────────────────────────┘
\`\`\`
-->

## Success Criteria
<!-- How do we know this flow works correctly? -->
<!-- Example:
- [ ] Happy path completes in < 3 clicks
- [ ] All error states have clear recovery paths
- [ ] Keyboard-navigable end-to-end
- [ ] Works on mobile viewport (320px+)
-->
`;

async function newUxFlow(id) {
  if (!id) {
    err('Missing flow ID. Usage: docs new:ux-flow <id>');
    log(`  ${dimText('Example: npm run docs -- new:ux-flow create-project')}`);
    process.exit(1);
  }
  if (id !== id.toLowerCase() || /[A-Z]/.test(id)) {
    err(`UX flow ID must be kebab-case: "${id}"`);
    log(`  ${dimText('Example: create-project, login-flow, onboarding')}`);
    process.exit(1);
  }

  heading(`Creating UX flow: ${cap(id)}`);
  log("");

  const ownersRaw = await ask("Owners (comma-separated, e.g. @frontend-team):");
  const owners = ownersRaw ? ownersRaw.split(",").map((s) => s.trim()).filter(Boolean) : [];

  log("");
  writeFile(`${DOCS}/07-ux/flows/${id}.md`, UX_FLOW_SPEC(id, cap(id), owners));
  updateRegistry("ux_flows", id);

  log("");
  info("Next steps:");
  log(`  1. Edit ${C.bold}${DOCS}/07-ux/flows/${id}.md${C.reset}`);
  log(`     — Define Trigger, Steps, Error Handling`);
  log(`  2. Reference in a feature: ${C.bold}ux_flows: [${id}]${C.reset}`);
  log(`  3. Run  ${C.bold}npm run docs -- validate${C.reset} to check completeness`);
  log("");
  closeRl();
}

// ─── LIST ───

function cmdList() {
  const registry = readRegistry();
  const docs = findAllDocs();

  heading("Spec Registry");
  log("");

  const categories = [
    { key: "features", label: "Features", icon: "📦", color: C.blue },
    { key: "entities", label: "Entities", icon: "🧩", color: C.magenta },
    { key: "ux_flows", label: "UX Flows", icon: "🔀", color: C.cyan },
    { key: "integrations", label: "Integrations", icon: "🔌", color: C.yellow },
    { key: "agent_tasks", label: "Agent Tasks", icon: "🤖", color: C.green },
  ];

  let total = 0;

  for (const cat of categories) {
    const items = registry[cat.key] || [];
    log(`  ${cat.icon} ${cat.color}${C.bold}${cat.label}${C.reset} ${dimText(`(${items.length})`)}`);

    if (items.length === 0) {
      log(`     ${dimText("(none)")}`);
    } else {
      for (const id of items) {
        const doc = docs.find((d) => d.frontmatter.id === id);
        const status = doc?.frontmatter?.status || "?";
        const statusColor = {
          draft: C.yellow,
          review: C.blue,
          approved: C.green,
          implemented: C.cyan,
          deprecated: C.dim,
        }[status] || C.white;
        const owners = doc?.frontmatter?.owners;
        const ownerStr = Array.isArray(owners) && owners.length > 0
          ? dimText(` → ${owners.join(", ")}`)
          : "";
        log(`     ${statusColor}●${C.reset} ${id} ${statusColor}[${status}]${C.reset}${ownerStr}`);
      }
    }
    total += items.length;
    log("");
  }

  log(`  ${dimText(`Total: ${total} specs`)}`);
  log("");
}

// ─── VALIDATE ───

function cmdValidate() {
  heading("Validating docs");
  log("");

  const docs = findAllDocs();
  const registry = readRegistry();
  let errors = 0;
  let warnings = 0;

  const requiredFm = ["type", "id", "owners"];
  const requiredSections = {
    feature: ["Purpose", "User Stories", "Functional Rules", "API", "UX", "Done Criteria"],
    entity: ["Fields", "Relations", "Rules"],
    "ux-flow": ["Steps"],
  };

  const allIds = Object.values(registry).flat();

  for (const doc of docs) {
    const fm = doc.frontmatter;
    const docErrors = [];
    const docWarnings = [];

    for (const field of requiredFm) {
      if (!fm[field] || (Array.isArray(fm[field]) && fm[field].length === 0 && field === "owners")) {
        docWarnings.push(`Missing or empty frontmatter: ${field}`);
      }
    }

    if (!fm.status && fm.type === "feature") {
      docErrors.push('Missing required field: status');
    }

    const sections = requiredSections[fm.type];
    if (sections) {
      for (const sec of sections) {
        if (!doc.sections.includes(sec)) {
          docErrors.push(`Missing required section: ## ${sec}`);
        }
      }

      for (const sec of sections) {
        if (doc.sections.includes(sec)) {
          const secRegex = new RegExp(`## ${sec}\\n([\\s\\S]*?)(?=\\n## |$)`);
          const match = doc.content.match(secRegex);
          if (match) {
            const body = match[1].replace(/<!--[\s\S]*?-->/g, "").trim();
            if (!body) {
              docWarnings.push(`Section "## ${sec}" is empty (only has placeholder comments)`);
            }
          }
        }
      }
    }

    if (fm.dependencies && Array.isArray(fm.dependencies)) {
      for (const dep of fm.dependencies) {
        if (!allIds.includes(dep)) {
          docErrors.push(`Dependency "${dep}" not found in registry`);
        }
      }
    }

    if (fm.entities && Array.isArray(fm.entities)) {
      for (const ent of fm.entities) {
        if (!allIds.includes(ent)) {
          docErrors.push(`Entity "${ent}" not found in registry`);
        }
      }
    }

    if (fm.type === "feature") {
      const dir = path.dirname(doc.path);
      for (const f of ["spec.md", "api.md", "ux.md"]) {
        if (!fs.existsSync(path.join(dir, f))) {
          docErrors.push(`Missing required file: ${f}`);
        }
      }
    }

    if (docErrors.length > 0 || docWarnings.length > 0) {
      log(`  ${C.bold}${doc.path}${C.reset}`);
      for (const e of docErrors) { err(e); errors++; }
      for (const w of docWarnings) { warn(w); warnings++; }
      log("");
    }
  }

  const registeredIds = allIds;
  const docIds = docs.map((d) => d.frontmatter.id);
  for (const id of registeredIds) {
    if (!docIds.includes(id)) {
      err(`Registry ID "${id}" has no matching document`);
      errors++;
    }
  }

  heading("Results");
  log("");
  if (errors === 0 && warnings === 0) {
    ok(`All ${docs.length} docs passed validation`);
  } else {
    if (errors > 0) err(`${errors} error(s)`);
    if (warnings > 0) warn(`${warnings} warning(s)`);
    log(`  ${dimText(`Scanned ${docs.length} docs`)}`);
  }
  log("");

  if (errors > 0) process.exit(1);
}

// ─── STATUS ───

function cmdStatus() {
  const docs = findAllDocs();
  const registry = readRegistry();

  heading("Coverage Dashboard");
  log("");

  const features = docs.filter((d) => d.frontmatter.type === "feature");
  const entities = docs.filter((d) => d.frontmatter.type === "entity");
  const uxFlows = docs.filter((d) => d.frontmatter.type === "ux-flow");

  const featureCount = features.length;
  const entityCount = entities.length;
  const uxFlowCount = uxFlows.length;

  function pct(n, total) {
    if (total === 0) return dimText("n/a");
    const p = Math.round((n / total) * 100);
    const color = p >= 80 ? C.green : p >= 50 ? C.yellow : C.red;
    return `${color}${p}%${C.reset}`;
  }

  function bar(n, total, width = 20) {
    if (total === 0) return dimText("░".repeat(width));
    const filled = Math.round((n / total) * width);
    return `${C.green}${"█".repeat(filled)}${C.reset}${dimText("░".repeat(width - filled))}`;
  }

  log(`  ${C.bold}Specs${C.reset}`);
  log(`  Features:  ${C.bold}${featureCount}${C.reset}  |  Entities: ${C.bold}${entityCount}${C.reset}  |  UX Flows: ${C.bold}${uxFlowCount}${C.reset}`);
  log("");

  const statusCounts = {};
  for (const d of docs) {
    const s = d.frontmatter.status || "unknown";
    statusCounts[s] = (statusCounts[s] || 0) + 1;
  }

  log(`  ${C.bold}Lifecycle${C.reset}`);
  for (const [status, count] of Object.entries(statusCounts)) {
    const statusColor = {
      draft: C.yellow,
      review: C.blue,
      approved: C.green,
      implemented: C.cyan,
      deprecated: C.dim,
    }[status] || C.white;
    log(`  ${statusColor}●${C.reset} ${status}: ${count}  ${bar(count, docs.length, 15)}`);
  }
  log("");

  let featuresWithFilledApi = 0;
  let featuresWithFilledUx = 0;
  for (const f of features) {
    const dir = path.dirname(f.path);
    const apiPath = path.join(dir, "api.md");
    const uxPath = path.join(dir, "ux.md");
    if (fs.existsSync(apiPath)) {
      const content = fs.readFileSync(apiPath, "utf8").replace(/<!--[\s\S]*?-->/g, "");
      if (content.split("\n").filter((l) => l.trim() && !l.startsWith("#") && !l.startsWith("---")).length > 2) {
        featuresWithFilledApi++;
      }
    }
    if (fs.existsSync(uxPath)) {
      const content = fs.readFileSync(uxPath, "utf8").replace(/<!--[\s\S]*?-->/g, "");
      if (content.split("\n").filter((l) => l.trim() && !l.startsWith("#") && !l.startsWith("---")).length > 2) {
        featuresWithFilledUx++;
      }
    }
  }

  log(`  ${C.bold}Feature completeness${C.reset}`);
  log(`  API defined:  ${bar(featuresWithFilledApi, featureCount)} ${pct(featuresWithFilledApi, featureCount)} (${featuresWithFilledApi}/${featureCount})`);
  log(`  UX defined:   ${bar(featuresWithFilledUx, featureCount)} ${pct(featuresWithFilledUx, featureCount)} (${featuresWithFilledUx}/${featureCount})`);
  log("");

  const referencedEntities = new Set();
  for (const f of features) {
    const ents = f.frontmatter.entities;
    if (Array.isArray(ents)) ents.forEach((e) => referencedEntities.add(e));
  }
  const orphanEntities = entities.filter((e) => !referencedEntities.has(e.frontmatter.id));

  log(`  ${C.bold}Entity coverage${C.reset}`);
  log(`  Referenced:  ${bar(entityCount - orphanEntities.length, entityCount)} ${pct(entityCount - orphanEntities.length, entityCount)}`);
  if (orphanEntities.length > 0) {
    warn(`Orphan entities (not referenced by any feature):`);
    for (const e of orphanEntities) {
      log(`     - ${e.frontmatter.id}`);
    }
  }
  log("");

  let totalSections = 0;
  let filledSections = 0;
  const requiredSections = {
    feature: ["Purpose", "User Stories", "Functional Rules", "API", "UX", "Done Criteria"],
    entity: ["Fields", "Relations", "Rules"],
    "ux-flow": ["Steps"],
  };
  for (const d of docs) {
    const sections = requiredSections[d.frontmatter.type];
    if (!sections) continue;
    for (const sec of sections) {
      totalSections++;
      if (d.sections.includes(sec)) {
        const secRegex = new RegExp(`## ${sec}\\n([\\s\\S]*?)(?=\\n## |$)`);
        const match = d.content.match(secRegex);
        if (match) {
          const body = match[1].replace(/<!--[\s\S]*?-->/g, "").trim();
          if (body) filledSections++;
        }
      }
    }
  }

  log(`  ${C.bold}Section fill rate${C.reset}`);
  log(`  Filled:     ${bar(filledSections, totalSections)} ${pct(filledSections, totalSections)} (${filledSections}/${totalSections})`);
  log("");
}

// ─── HELP ───

function cmdHelp() {
  log("");
  log(`  ${C.bold}${C.white}docs-as-code CLI${C.reset}`);
  log(`  ${dimText("Scaffold, validate, and manage product specs")}`);
  log("");
  log(`  ${C.bold}Usage:${C.reset}  npm run docs -- <command> [args]`);
  log("");
  log(`  ${C.bold}Commands:${C.reset}`);
  log("");
  log(`  ${C.green}new:feature ${C.dim}<id>${C.reset}      Create a feature spec (spec.md + api.md + ux.md)`);
  log(`  ${C.green}new:entity  ${C.dim}<Name>${C.reset}    Create an entity spec (PascalCase)`);
  log(`  ${C.green}new:ux-flow ${C.dim}<id>${C.reset}      Create a UX flow spec (kebab-case)`);
  log("");
  log(`  ${C.cyan}list${C.reset}                   Show all registered specs`);
  log(`  ${C.cyan}validate${C.reset}               Check all docs for errors`);
  log(`  ${C.cyan}status${C.reset}                 Coverage dashboard`);
  log("");
  log(`  ${C.dim}help${C.reset}                   Show this help`);
  log("");
  log(`  ${C.bold}Examples:${C.reset}`);
  log("");
  log(`  ${dimText("$")} npm run docs -- new:feature user-projects`);
  log(`  ${dimText("$")} npm run docs -- new:entity  UserProfile`);
  log(`  ${dimText("$")} npm run docs -- new:ux-flow create-project`);
  log(`  ${dimText("$")} npm run docs -- list`);
  log(`  ${dimText("$")} npm run docs -- validate`);
  log(`  ${dimText("$")} npm run docs -- status`);
  log("");
  log(`  ${C.bold}Naming rules:${C.reset}`);
  log(`  Feature ID   → ${C.yellow}kebab-case${C.reset}   (e.g. user-projects)`);
  log(`  Entity ID    → ${C.yellow}PascalCase${C.reset}   (e.g. UserProfile)`);
  log(`  UX Flow ID   → ${C.yellow}kebab-case${C.reset}   (e.g. create-project)`);
  log("");
}

// ─── MAIN ───

const cmd = process.argv[2];
const arg = process.argv[3];

switch (cmd) {
  case "new:feature":
    await newFeature(arg);
    break;
  case "new:entity":
    await newEntity(arg);
    break;
  case "new:ux-flow":
    await newUxFlow(arg);
    break;
  case "list":
    cmdList();
    break;
  case "validate":
    cmdValidate();
    break;
  case "status":
    cmdStatus();
    break;
  case "help":
  case "--help":
  case "-h":
    cmdHelp();
    break;
  default:
    if (cmd) {
      err(`Unknown command: "${cmd}"`);
      log("");
    }
    cmdHelp();
    break;
}
