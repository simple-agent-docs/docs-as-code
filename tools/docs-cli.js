#!/usr/bin/env node
import fs from "fs";
import path from "path";
import readline from "readline";

const DOCS = "docs";
const REGISTRY = `${DOCS}/00-meta/id-registry.yaml`;
const LIFECYCLE_FILE = `${DOCS}/00-meta/lifecycle.yaml`;
const TEAMS_FILE = `${DOCS}/00-meta/teams.yaml`;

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

// ─── TEAMS ───

function readTeams() {
  if (!fs.existsSync(TEAMS_FILE)) return [];
  const data = fs.readFileSync(TEAMS_FILE, "utf8");
  const teams = [];
  let currentTeam = null;
  let inMembers = false;
  let currentMember = null;

  for (const line of data.split("\n")) {
    const indent = line.search(/\S/);
    if (indent < 0) continue;

    if (indent === 2 && line.trim().startsWith("- id:")) {
      const m = line.match(/id:\s+"?([^"]+)"?/);
      if (m) {
        currentTeam = { id: m[1], name: "", default_roles: [], members: [] };
        teams.push(currentTeam);
        inMembers = false;
        currentMember = null;
      }
      continue;
    }

    if (!currentTeam) continue;

    if (indent === 4 && /^\s+name:/.test(line)) {
      const m = line.match(/name:\s+"?([^"]+)"?/);
      if (m && !inMembers) currentTeam.name = m[1];
      else if (m && currentMember) currentMember.name = m[1];
      continue;
    }

    if (indent === 4 && /^\s+default_roles:/.test(line)) {
      const m = line.match(/\[([^\]]*)\]/);
      if (m) currentTeam.default_roles = m[1].split(",").map((s) => s.trim()).filter(Boolean);
      continue;
    }

    if (indent === 4 && /^\s+members:/.test(line)) {
      inMembers = true;
      continue;
    }

    if (inMembers && indent === 6 && line.trim().startsWith("- id:")) {
      const m = line.match(/id:\s+"?([^"]+)"?/);
      if (m) {
        currentMember = { id: m[1], name: "" };
        currentTeam.members.push(currentMember);
      }
      continue;
    }

    if (inMembers && indent === 8 && /^\s+name:/.test(line)) {
      const m = line.match(/name:\s+"?([^"]+)"?/);
      if (m && currentMember) currentMember.name = m[1];
      continue;
    }
  }
  return teams;
}

function buildPickerItems(teams) {
  const items = [];
  let num = 1;
  for (const t of teams) {
    items.push({ num: num++, id: t.id, label: t.name, type: "team", roles: t.default_roles, memberCount: t.members.length });
    for (const m of t.members) {
      items.push({ num: num++, id: m.id, label: m.name, type: "member", teamId: t.id });
    }
  }
  return items;
}

function renderPicker(items) {
  const lines = [];
  for (const item of items) {
    if (item.type === "team") {
      const roles = item.roles.length > 0 ? dimText(` (${item.roles.join(", ")})`) : "";
      const count = item.memberCount > 0 ? dimText(` [${item.memberCount}]`) : "";
      lines.push(`     ${C.dim}○${C.reset} ${C.bold}${item.num.toString().padStart(2)}${C.reset}  ${C.blue}${item.id}${C.reset} ${dimText(item.label)}${count}${roles}`);
    } else {
      lines.push(`     ${C.dim}○${C.reset} ${C.bold}${item.num.toString().padStart(2)}${C.reset}    ${item.id} ${dimText(item.label)}`);
    }
  }
  return lines.join("\n");
}

async function pickTeams(label) {
  const teams = readTeams();
  if (teams.length === 0 || !isTTY) return [];

  const items = buildPickerItems(teams);

  log(`  ${C.cyan}? ${label}${C.reset}`);
  log(`     ${dimText("Enter numbers separated by spaces. Teams or individuals. 'skip' for none")}`);
  log("");
  log(renderPicker(items));
  log("");

  const answer = await ask("Select:");
  if (!answer || answer === "skip") return [];

  const indices = answer.split(/[\s,]+/).map((s) => parseInt(s, 10)).filter((n) => n >= 1 && n <= items.length);
  const selected = [...new Set(indices)].map((n) => items[n - 1].id);
  return selected;
}

// ─── FEATURE ───

const PHASES = ["plan", "design", "build", "test", "review", "document", "deploy"];
const FEATURE_FILES = ["spec.md", "api.md", "ux.md", "edge-cases.md", "test-plan.md", "deploy.md"];

const FEATURE_SPEC = (id, name) => `---
type: feature
id: ${id}
phase: plan
dependencies: []
entities: []
apis: []
ux_flows: []
status: draft
version: 1
template: feature@2
---

# Feature: ${name}

<!-- ━━━ PRODUCT sections (PM fills these) ━━━ -->

## Purpose
<!-- [PM] Why does this feature exist? What user problem does it solve?
     Write 2-3 sentences. Focus on user value.
     Example: "Users currently can't track their login history.
     This feature lets them see when and where they signed in." -->

## Actors
<!-- [PM] Who uses this feature? List the people/roles involved.
     Example:
     - **End User** — logs in and views their account
     - **Admin** — can reset passwords and manage accounts -->

## User Stories
<!-- [PM] What do users want to achieve?
     Format: As a [who], I want [what], so that [why]
     Example:
     - As a User, I want to log in with email, so that I can access my account
     - As a User, I want to reset my password, so that I can recover access -->

## Functional Rules
<!-- [PM + Backend] What are the business rules?
     Write rules that anyone can understand and verify.
     Example:
     - Password must be at least 8 characters
     - Account locks after 5 failed attempts
     - Session expires after 30 minutes of inactivity -->

<!-- ━━━ TECHNICAL sections (Engineering fills these) ━━━ -->

## Data Impact
<!-- [Backend] What data changes when this feature is used?
     Example:
     - Creates: Session record
     - Updates: User.last_login timestamp
     - Logs: LoginAttempt event -->

## API
<!-- [Backend] Summary of endpoints. Full details in api.md -->

## UX
<!-- [Design + Frontend] Summary of screens and flows. Full details in ux.md -->

## Edge Cases
<!-- [QA + Backend] What can go wrong? Full details in edge-cases.md -->

<!-- ━━━ SHARED sections (Everyone) ━━━ -->

## Done Criteria
<!-- [All] When is this feature complete? Check off as you go.
     Example:
     - [ ] User stories are validated by PM
     - [ ] UX designs are approved
     - [ ] API endpoints implemented and tested
     - [ ] Edge cases documented and covered -->
`;

function fmtList(arr) {
  if (!arr || arr.length === 0) return "[]";
  return `[${arr.map((s) => `"${s}"`).join(", ")}]`;
}

const FEATURE_OWNERS = (id, roles = {}) => {
  const a = roles.author || [];
  const r = roles.reviewer || [];
  const p = roles.approver || [];
  return `# Role assignments for feature: ${id}
# Roles: author (writes), reviewer (reviews), approver (sign-off)
# Source of truth for who can do what. Inline <!-- @author: --> are quick references.

defaults:
  author: ${fmtList(a)}
  reviewer: ${fmtList(r)}
  approver: ${fmtList(p)}

files:
  spec.md:
    author: ${fmtList(a)}
  api.md:
    author: []
  ux.md:
    author: []
  edge-cases.md:
    author: []
  test-plan.md:
    author: []
  deploy.md:
    author: []

sections:
  spec.md:
    Purpose:
      author: ${fmtList(a)}
    User Stories:
      author: ${fmtList(a)}
    Functional Rules:
      author: ${fmtList(a)}
    Data Impact:
      author: ${fmtList(a)}
    Done Criteria:
      author: ${fmtList(a)}
`;
};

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

const FEATURE_EDGE_CASES = (id, name) => `---
type: edge-cases
id: ${id}-edge-cases
parent: ${id}
---

# Edge Cases: ${name}

<!-- This file is mainly for QA + Backend.
     Document what can go wrong and how the system should handle it.
     PM/Design: you can skip this file. -->

## Bad Input
<!-- [QA] What happens when users type something wrong?

     | What they typed | What should happen |
     |-----------------|-------------------|
     | Empty email | Show "Email is required" |
     | Wrong format | Show "Enter a valid email" |
     | Too long (>100) | Show "Too long" | -->

## Conflicts
<!-- [Backend] What if the system is in a weird state?

     | Situation | What should happen |
     |-----------|-------------------|
     | User edits something that was deleted | Show "Not found", go back |
     | Two people edit at the same time | Last save wins, warn the other | -->

## Failures
<!-- [Backend] What if something breaks?

     | What broke | What user sees | How to recover |
     |------------|---------------|----------------|
     | Server down | "Something went wrong" | Retry button |
     | Slow connection | Loading spinner | Auto-retry 3x | -->

## Permissions
<!-- [Backend + PM] What if someone tries to do something they can't?

     | Situation | What should happen |
     |-----------|-------------------|
     | Not logged in | Redirect to login page |
     | No permission | Show "You don't have access" | -->

## Limits
<!-- [QA + Backend] What are the boundaries?

     | What | Limit | What happens at limit |
     |------|-------|-----------------------|
     | List items | 10,000 | Show pagination |
     | File size | 50 MB | Show "File too large" | -->
`;

const FEATURE_UX = (id, name) => `---
type: ux
id: ${id}-ux
parent: ${id}
---

# UX: ${name}

<!-- This file is mainly for Design + Frontend.
     Describe what the user sees and how they interact with it. -->

## Screens
<!-- [Design] List the screens/pages for this feature.
     For each screen, describe: what the user sees, key elements, layout.
     You can link to Figma or paste screenshot URLs here.

     Example:
     ### Login Page
     - Email field (required)
     - Password field (required, show/hide toggle)
     - "Log in" button (primary)
     - "Forgot password?" link
     - "Sign up" link -->

## User Flow
<!-- [Design] Walk through the main flow step by step.
     Think of it like a storyboard — what happens first, then what?

     Example:
     1. User opens login page
     2. User types email and password
     3. User clicks "Log in"
     4. If success → redirect to dashboard
     5. If wrong password → show error below password field -->

## States
<!-- [Design] What does the screen look like in different situations?

     - **Default**: form with empty fields
     - **Loading**: button shows spinner, fields disabled
     - **Error**: red text below the field that failed
     - **Success**: redirect to next page -->

## Mobile / Responsive
<!-- [Design] How does the layout change on smaller screens?
     Example: Single column on mobile, centered card on desktop -->

## Accessibility
<!-- [Design + Frontend] Can everyone use this?
     - Can you navigate with keyboard only?
     - Do screen readers announce errors?
     - Are buttons and links labeled clearly? -->
`;

const FEATURE_TEST_PLAN = (id, name) => `---
type: test-plan
id: ${id}-test-plan
parent: ${id}
---

# Test Plan: ${name}

<!-- This file is for QA + Backend.
     Define HOW you will verify this feature works correctly. -->

## Scenarios
<!-- [QA] List the test scenarios. Think: "What should I try?"

     | # | Scenario | Steps | Expected Result |
     |---|----------|-------|-----------------|
     | 1 | Happy path login | Enter valid email + password, click Login | Redirect to dashboard |
     | 2 | Wrong password | Enter valid email + wrong password | Show "Invalid credentials" |
     | 3 | Empty fields | Click Login with no input | Show validation errors | -->

## Acceptance Criteria
<!-- [PM + QA] When can we say this feature is "done"?
     Write criteria anyone can verify — no code knowledge needed.

     - [ ] User can complete the main flow end-to-end
     - [ ] Error messages are clear and helpful
     - [ ] Works on mobile and desktop
     - [ ] Loading time < 2 seconds
     - [ ] Accessibility: keyboard navigable -->

## Test Data
<!-- [QA] What data do you need to test?

     | Data | Value | Purpose |
     |------|-------|---------|
     | Valid user | test@example.com / Pass123! | Happy path |
     | Locked account | locked@example.com | Test lockout flow |
     | New user | (register fresh) | Test first-time experience | -->

## Environments
<!-- [QA + Backend] Where should testing happen?

     - [ ] Local dev
     - [ ] Staging
     - [ ] Production (smoke test only) -->
`;

const FEATURE_DEPLOY = (id, name) => `---
type: deploy
id: ${id}-deploy
parent: ${id}
---

# Deploy: ${name}

<!-- This file is for Backend + DevOps + Tech Lead.
     PM/Design: you can skip this file. -->

## Pre-deploy Checklist
<!-- [Backend] What must be true before deploying?

     - [ ] All tests passing in CI
     - [ ] Code review approved
     - [ ] Database migrations tested on staging
     - [ ] Feature flag configured (if applicable)
     - [ ] Performance tested under expected load
     - [ ] Security review completed (if applicable) -->

## Migration Steps
<!-- [Backend] Does this feature require data changes?

     | Step | Action | Reversible? |
     |------|--------|-------------|
     | 1 | Run migration: add sessions table | Yes (drop table) |
     | 2 | Backfill existing user data | Yes (delete backfill) | -->

## Rollback Plan
<!-- [Backend] If something goes wrong, how do we undo it?

     1. Disable feature flag / revert deploy
     2. Run rollback migration (if applicable)
     3. Verify system is back to previous state
     4. Notify stakeholders -->

## Monitoring
<!-- [Backend + DevOps] How do we know it's working in production?

     | Metric | Expected | Alert Threshold |
     |--------|----------|-----------------|
     | Login success rate | > 99% | < 95% |
     | Response time (p95) | < 500ms | > 1000ms |
     | Error rate | < 0.1% | > 1% | -->

## Rollout Strategy
<!-- [PM + Backend] How do we release this?

     - [ ] Feature flag: start with 5% of users
     - [ ] Monitor for 24 hours
     - [ ] Expand to 25%, then 50%, then 100%
     - [ ] Remove feature flag after 1 week stable -->
`;

function updateFrontmatterField(filePath, field, values) {
  if (!fs.existsSync(filePath) || values.length === 0) return;
  let content = fs.readFileSync(filePath, "utf8");
  const formatted = `[${values.map((v) => `"${v}"`).join(", ")}]`;
  const regex = new RegExp(`^(${field}:\\s*).*$`, "m");
  if (regex.test(content)) {
    content = content.replace(regex, `$1${formatted}`);
  } else {
    content = content.replace(/^(---)$/m, `$1\n${field}: ${formatted}`);
  }
  fs.writeFileSync(filePath, content);
}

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

  const authors = await pickTeams("Authors (who writes this spec):", "author");
  const reviewers = await pickTeams("Reviewers (who reviews):", "reviewer");
  const approvers = await pickTeams("Approvers (who signs off):", "approver");

  log("");
  const name = cap(id);
  const base = `${DOCS}/03-features/${id}`;
  writeFile(`${base}/OWNERS.yaml`, FEATURE_OWNERS(id, { author: authors, reviewer: reviewers, approver: approvers }));
  writeFile(`${base}/spec.md`, FEATURE_SPEC(id, name));
  writeFile(`${base}/api.md`, FEATURE_API(id, name));
  writeFile(`${base}/ux.md`, FEATURE_UX(id, name));
  writeFile(`${base}/edge-cases.md`, FEATURE_EDGE_CASES(id, name));
  writeFile(`${base}/test-plan.md`, FEATURE_TEST_PLAN(id, name));
  writeFile(`${base}/deploy.md`, FEATURE_DEPLOY(id, name));
  updateRegistry("features", id);

  const createdEntities = [];
  const createdFlows = [];

  if (isTTY) {
    log("");
    heading("Related specs");
    log(`  ${dimText("Optionally scaffold linked entities and UX flows now.")}`);
    log(`  ${dimText("Press Enter to skip each step.")}`);
    log("");

    const entitiesRaw = await ask("Entities (PascalCase, space-separated, e.g. User Session):");
    if (entitiesRaw) {
      const names = entitiesRaw.split(/[\s,]+/).filter(Boolean);
      for (const eName of names) {
        if (eName[0] !== eName[0].toUpperCase()) {
          warn(`Skipping "${eName}" — entity must be PascalCase (e.g. UserProfile)`);
          continue;
        }
        const entityFile = `${DOCS}/02-domain/entities/${eName.toLowerCase()}.md`;
        if (fs.existsSync(entityFile)) {
          info(`Entity "${eName}" already exists — linking only`);
        } else {
          writeFile(entityFile, ENTITY_SPEC(eName));
          updateRegistry("entities", eName);
        }
        createdEntities.push(eName);
      }
    }

    const flowsRaw = await ask("UX flows (kebab-case, space-separated, e.g. login-form reset-password):");
    if (flowsRaw) {
      const flowIds = flowsRaw.split(/[\s,]+/).filter(Boolean);
      for (const fId of flowIds) {
        if (/[A-Z]/.test(fId)) {
          warn(`Skipping "${fId}" — flow ID must be kebab-case (e.g. login-form)`);
          continue;
        }
        const flowFile = `${DOCS}/07-ux/flows/${fId}.md`;
        if (fs.existsSync(flowFile)) {
          info(`UX flow "${fId}" already exists — linking only`);
        } else {
          writeFile(flowFile, UX_FLOW_SPEC(fId, cap(fId)));
          updateRegistry("ux_flows", fId);
        }
        createdFlows.push(fId);
      }
    }

    if (createdEntities.length > 0 || createdFlows.length > 0) {
      const specPath = `${base}/spec.md`;
      if (createdEntities.length > 0) updateFrontmatterField(specPath, "entities", createdEntities);
      if (createdFlows.length > 0) updateFrontmatterField(specPath, "ux_flows", createdFlows);
      ok("Linked related specs in frontmatter");
    }
  }

  log("");
  info("Created files:");
  log(`  ${C.bold}${base}/${C.reset}`);
  log(`    spec.md, api.md, ux.md, edge-cases.md, test-plan.md, deploy.md, OWNERS.yaml`);
  if (createdEntities.length > 0) {
    log(`  ${C.bold}${DOCS}/02-domain/entities/${C.reset}`);
    log(`    ${createdEntities.map((e) => e.toLowerCase() + ".md").join(", ")}`);
  }
  if (createdFlows.length > 0) {
    log(`  ${C.bold}${DOCS}/07-ux/flows/${C.reset}`);
    log(`    ${createdFlows.map((f) => f + ".md").join(", ")}`);
  }
  log("");
  info("Next steps:");
  log(`  ${dimText("$")} npm run docs -- my-tasks ${authors.length > 0 ? authors[0] : "@your-id"}  ${dimText("← see what to fill")}`);
  log(`  ${dimText("$")} npm run docs -- validate          ${dimText("← check completeness")}`);
  log("");
  closeRl();
}

// ─── ENTITY ───

const ENTITY_SPEC = (name) => `---
type: entity
id: ${name}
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
  writeFile(`${DOCS}/02-domain/entities/${name.toLowerCase()}.md`, ENTITY_SPEC(name));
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

const UX_FLOW_SPEC = (id, name) => `---
type: ux-flow
id: ${id}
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
  writeFile(`${DOCS}/07-ux/flows/${id}.md`, UX_FLOW_SPEC(id, cap(id)));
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

// ─── OWNERS ───

const VALID_ROLES = ["author", "reviewer", "approver"];

function parseOwners(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const data = fs.readFileSync(filePath, "utf8");
  const result = { defaults: {}, files: {}, sections: {} };
  let context = null; // "defaults" | "files" | "sections"
  let currentFile = null;
  let currentSection = null;

  for (const line of data.split("\n")) {
    if (line.startsWith("#") || !line.trim()) continue;

    if (/^defaults:/.test(line)) { context = "defaults"; currentFile = null; currentSection = null; continue; }
    if (/^files:/.test(line)) { context = "files"; currentFile = null; currentSection = null; continue; }
    if (/^sections:/.test(line)) { context = "sections"; currentFile = null; currentSection = null; continue; }

    const indent = line.search(/\S/);

    if (context === "defaults" && indent === 2) {
      const kv = line.trim().match(/^(\w+):\s*(.*)/);
      if (kv) result.defaults[kv[1]] = parseYamlArray(kv[2]);
    }

    if (context === "files") {
      if (indent === 2 && line.trim().endsWith(":")) {
        currentFile = line.trim().slice(0, -1);
        result.files[currentFile] = {};
      } else if (indent === 4 && currentFile) {
        const kv = line.trim().match(/^(\w+):\s*(.*)/);
        if (kv) result.files[currentFile][kv[1]] = parseYamlArray(kv[2]);
      }
    }

    if (context === "sections") {
      if (indent === 2 && line.trim().endsWith(":")) {
        currentFile = line.trim().slice(0, -1);
        result.sections[currentFile] = {};
        currentSection = null;
      } else if (indent === 4 && currentFile && line.trim().endsWith(":")) {
        currentSection = line.trim().slice(0, -1);
        result.sections[currentFile][currentSection] = {};
      } else if (indent === 6 && currentFile && currentSection) {
        const kv = line.trim().match(/^(\w+):\s*(.*)/);
        if (kv) result.sections[currentFile][currentSection][kv[1]] = parseYamlArray(kv[2]);
      }
    }
  }
  return result;
}

function parseYamlArray(str) {
  str = str.trim();
  if (str === "[]") return [];
  if (str.startsWith("[")) {
    return str.slice(1, -1).split(",").map((s) => s.trim().replace(/"/g, "")).filter(Boolean);
  }
  return [str];
}

function resolveRole(owners, file, section, role) {
  if (!owners) return [];
  if (section && owners.sections?.[file]?.[section]?.[role]?.length > 0) {
    return owners.sections[file][section][role];
  }
  if (owners.files?.[file]?.[role]?.length > 0) {
    return owners.files[file][role];
  }
  if (owners.defaults?.[role]?.length > 0) {
    return owners.defaults[role];
  }
  return [];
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
        let phaseStr = "";
        let rolesStr = "";
        if (doc && cat.key === "features") {
          const phase = readPhase(id) || "plan";
          const phaseColor = PHASE_COLORS[phase] || C.white;
          phaseStr = `${phaseColor}[${PHASE_LABELS[phase]}]${C.reset}`;

          const dir = path.dirname(doc.path);
          const ownersFile = parseOwners(path.join(dir, "OWNERS.yaml"));
          if (ownersFile) {
            const authors = ownersFile.defaults.author || [];
            const reviewers = ownersFile.defaults.reviewer || [];
            const approvers = ownersFile.defaults.approver || [];
            const parts = [];
            if (authors.length > 0) parts.push(`${C.green}A:${authors.join(",")}${C.reset}`);
            if (reviewers.length > 0) parts.push(`${C.blue}R:${reviewers.join(",")}${C.reset}`);
            if (approvers.length > 0) parts.push(`${C.magenta}P:${approvers.join(",")}${C.reset}`);
            if (parts.length > 0) rolesStr = ` ${dimText("[")}${parts.join(dimText(" | "))}${dimText("]")}`;
          }
        } else {
          const status = doc?.frontmatter?.status || "?";
          const statusColor = { draft: C.yellow, review: C.blue, approved: C.green, implemented: C.cyan }[status] || C.white;
          phaseStr = `${statusColor}[${status}]${C.reset}`;
        }
        log(`     ${(PHASE_COLORS[readPhase(id)] || C.yellow)}●${C.reset} ${id} ${phaseStr}${rolesStr}`);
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

  const requiredFm = ["type", "id"];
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
      if (!fm[field]) {
        docWarnings.push(`Missing frontmatter: ${field}`);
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
      for (const f of FEATURE_FILES) {
        if (!fs.existsSync(path.join(dir, f))) {
          docErrors.push(`Missing required file: ${f}`);
        }
      }

      const ownersPath = path.join(dir, "OWNERS.yaml");
      if (!fs.existsSync(ownersPath)) {
        docWarnings.push("Missing OWNERS.yaml (role assignments)");
      } else {
        const owners = parseOwners(ownersPath);
        if (owners) {
          const hasAnyAuthor = Object.values(owners.defaults).some((v) => v.length > 0)
            || Object.values(owners.files).some((f) => Object.values(f).some((v) => v.length > 0));
          if (!hasAnyAuthor) {
            docWarnings.push("OWNERS.yaml has no role assignments (all empty)");
          }
          for (const [file, roles] of Object.entries(owners.files)) {
            for (const role of Object.keys(roles)) {
              if (!VALID_ROLES.includes(role)) {
                docErrors.push(`OWNERS.yaml: invalid role "${role}" in files.${file} (valid: ${VALID_ROLES.join(", ")})`);
              }
            }
          }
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

  const phaseCounts = {};
  for (const fId of (registry.features || [])) {
    const p = readPhase(fId) || "plan";
    phaseCounts[p] = (phaseCounts[p] || 0) + 1;
  }

  log(`  ${C.bold}Phase pipeline${C.reset}  ${dimText("(Plan → Design → Build → Test → Review → Document → Deploy)")}`);
  for (const p of PHASES) {
    const count = phaseCounts[p] || 0;
    const color = PHASE_COLORS[p] || C.white;
    log(`  ${color}●${C.reset} ${PHASE_LABELS[p].padEnd(10)} ${count > 0 ? `${C.bold}${count}${C.reset}` : dimText("0")}  ${bar(count, featureCount, 15)}`);
  }
  log("");

  let featuresWithFilledApi = 0;
  let featuresWithFilledUx = 0;
  let featuresWithFilledEdge = 0;
  for (const f of features) {
    const dir = path.dirname(f.path);
    for (const [file, counter] of [["api.md", "api"], ["ux.md", "ux"], ["edge-cases.md", "edge"]]) {
      const filePath = path.join(dir, file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, "utf8").replace(/<!--[\s\S]*?-->/g, "");
        if (content.split("\n").filter((l) => l.trim() && !l.startsWith("#") && !l.startsWith("---")).length > 2) {
          if (counter === "api") featuresWithFilledApi++;
          else if (counter === "ux") featuresWithFilledUx++;
          else featuresWithFilledEdge++;
        }
      }
    }
  }

  log(`  ${C.bold}Feature completeness${C.reset}`);
  log(`  API defined:        ${bar(featuresWithFilledApi, featureCount)} ${pct(featuresWithFilledApi, featureCount)} (${featuresWithFilledApi}/${featureCount})`);
  log(`  UX defined:         ${bar(featuresWithFilledUx, featureCount)} ${pct(featuresWithFilledUx, featureCount)} (${featuresWithFilledUx}/${featureCount})`);
  log(`  Edge cases defined: ${bar(featuresWithFilledEdge, featureCount)} ${pct(featuresWithFilledEdge, featureCount)} (${featuresWithFilledEdge}/${featureCount})`);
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

// ─── ROLES ───

function cmdRoles(featureId) {
  if (!featureId) {
    err('Missing feature ID. Usage: docs roles <feature-id>');
    process.exit(1);
  }

  const ownersPath = `${DOCS}/03-features/${featureId}/OWNERS.yaml`;
  const owners = parseOwners(ownersPath);
  if (!owners) {
    err(`No OWNERS.yaml found for feature "${featureId}"`);
    process.exit(1);
  }

  heading(`Roles: ${featureId}`);
  log("");

  log(`  ${C.bold}Defaults${C.reset}`);
  for (const role of VALID_ROLES) {
    const people = owners.defaults[role] || [];
    const roleColor = { author: C.green, reviewer: C.blue, approver: C.magenta }[role];
    log(`  ${roleColor}${role}${C.reset}: ${people.length > 0 ? people.join(", ") : dimText("(none)")}`);
  }
  log("");

  const files = Object.keys(owners.files);
  if (files.length > 0) {
    log(`  ${C.bold}File overrides${C.reset}`);
    for (const file of files) {
      const roles = owners.files[file];
      const parts = [];
      for (const [role, people] of Object.entries(roles)) {
        if (people.length > 0) {
          const roleColor = { author: C.green, reviewer: C.blue, approver: C.magenta }[role] || C.white;
          parts.push(`${roleColor}${role}${C.reset}: ${people.join(", ")}`);
        }
      }
      if (parts.length > 0) {
        log(`  ${C.bold}${file}${C.reset} → ${parts.join(dimText(" | "))}`);
      }
    }
    log("");
  }

  const sectionFiles = Object.keys(owners.sections);
  if (sectionFiles.length > 0) {
    log(`  ${C.bold}Section overrides${C.reset}`);
    for (const file of sectionFiles) {
      const sections = owners.sections[file];
      for (const [section, roles] of Object.entries(sections)) {
        const parts = [];
        for (const [role, people] of Object.entries(roles)) {
          if (people.length > 0) {
            const roleColor = { author: C.green, reviewer: C.blue, approver: C.magenta }[role] || C.white;
            parts.push(`${roleColor}${role}${C.reset}: ${people.join(", ")}`);
          }
        }
        if (parts.length > 0) {
          log(`  ${C.bold}${file}${C.reset} → ${C.cyan}## ${section}${C.reset} → ${parts.join(dimText(" | "))}`);
        }
      }
    }
    log("");
  }

  log(`  ${C.bold}Resolved matrix${C.reset} ${dimText("(file × role, highest specificity wins)")}`);
  log("");
  const allFiles = FEATURE_FILES;
  log(`  ${"File".padEnd(20)} ${C.green}${"Author".padEnd(25)}${C.reset} ${C.blue}${"Reviewer".padEnd(25)}${C.reset} ${C.magenta}Approver${C.reset}`);
  log(`  ${"─".repeat(20)} ${"─".repeat(25)} ${"─".repeat(25)} ${"─".repeat(20)}`);
  for (const file of allFiles) {
    const author = resolveRole(owners, file, null, "author");
    const reviewer = resolveRole(owners, file, null, "reviewer");
    const approver = resolveRole(owners, file, null, "approver");
    log(`  ${file.padEnd(20)} ${(author.join(", ") || dimText("—")).padEnd(25)} ${(reviewer.join(", ") || dimText("—")).padEnd(25)} ${approver.join(", ") || dimText("—")}`);
  }
  log("");
}

// ─── MY TASKS ───

function cmdMyTasks(userId) {
  if (!userId) {
    err('Missing user or team ID. Usage: docs my-tasks <@id>');
    log(`  ${dimText('Example: npm run docs -- my-tasks @alice')}`);
    log(`  ${dimText('Example: npm run docs -- my-tasks @pm-team')}`);
    process.exit(1);
  }

  const teams = readTeams();
  const team = teams.find((t) => t.id === userId);
  const memberOf = teams.filter((t) => t.members.some((m) => m.id === userId));
  const matchIds = new Set([userId]);
  if (team) team.members.forEach((m) => matchIds.add(m.id));
  memberOf.forEach((t) => matchIds.add(t.id));

  const memberName = teams.flatMap((t) => t.members).find((m) => m.id === userId)?.name;
  const displayName = team?.name || memberName || userId;

  heading(`Tasks for ${userId} ${dimText(displayName)}`);
  log("");

  const docs = findAllDocs();
  const registry = readRegistry();
  const features = registry.features || [];
  let totalTasks = 0;

  for (const featureId of features) {
    const ownersPath = `${DOCS}/03-features/${featureId}/OWNERS.yaml`;
    const owners = parseOwners(ownersPath);
    if (!owners) continue;

    const featureDoc = docs.find((d) => d.frontmatter.id === featureId && d.frontmatter.type === "feature");
    const phase = readPhase(featureId) || "plan";
    const phaseLabel = PHASE_LABELS[phase] || phase;
    const phaseColor = PHASE_COLORS[phase] || C.white;
    const phaseDeliverables = PHASE_DELIVERABLES[phase] || {};

    const tasks = [];

    function isFileEmpty(filePath) {
      if (!fs.existsSync(filePath)) return true;
      let content = fs.readFileSync(filePath, "utf8");
      content = content.replace(/^---\n[\s\S]*?\n---/, "");
      content = content.replace(/<!--[\s\S]*?-->/g, "");
      return content.split("\n").filter((l) => l.trim() && !l.startsWith("#")).length <= 1;
    }

    function isSectionEmpty(filePath, section) {
      if (!fs.existsSync(filePath)) return null;
      const content = fs.readFileSync(filePath, "utf8");
      const secRegex = new RegExp(`## ${section}\\n([\\s\\S]*?)(?=\\n## |$)`);
      const match = content.match(secRegex);
      if (!match) return null;
      return !match[1].replace(/<!--[\s\S]*?-->/g, "").trim();
    }

    const phaseFiles = new Set(Object.keys(phaseDeliverables));
    const phaseSections = {};
    for (const [file, sections] of Object.entries(phaseDeliverables)) {
      phaseSections[file] = new Set(sections);
    }

    if (phase === "review") {
      for (const file of FEATURE_FILES) {
        const filePath = path.join(DOCS, "03-features", featureId, file);
        const empty = isFileEmpty(filePath);
        if (!empty) {
          const reviewerAssigned = resolveRole(owners, file, null, "reviewer");
          const approverAssigned = resolveRole(owners, file, null, "approver");
          if (reviewerAssigned.some((a) => matchIds.has(a))) {
            tasks.push({ file, role: "reviewer", action: "review", hint: "ready for review" });
          }
          if (approverAssigned.some((a) => matchIds.has(a))) {
            tasks.push({ file, role: "approver", action: "approve", hint: "waiting for sign-off" });
          }
        }
      }
    } else {
      for (const file of FEATURE_FILES) {
        if (!phaseFiles.has(file)) continue;
        const filePath = path.join(DOCS, "03-features", featureId, file);
        const empty = isFileEmpty(filePath);
        const authorAssigned = resolveRole(owners, file, null, "author");

        if (empty && authorAssigned.some((a) => matchIds.has(a))) {
          tasks.push({ file, role: "author", action: "write", hint: "needs your content" });
        }
      }

      for (const [file, sections] of Object.entries(phaseDeliverables)) {
        const filePath = path.join(DOCS, "03-features", featureId, file);
        for (const section of sections) {
          const sectionOwners = owners.sections?.[file]?.[section];
          if (sectionOwners) {
            for (const [role, people] of Object.entries(sectionOwners)) {
              if (role === "author" && people.some((p) => matchIds.has(p))) {
                const empty = isSectionEmpty(filePath, section);
                if (empty) {
                  tasks.push({ file, section, role: "author", action: "write", hint: "empty" });
                }
              }
            }
          } else {
            const authorAssigned = resolveRole(owners, file, null, "author");
            if (authorAssigned.some((a) => matchIds.has(a))) {
              const empty = isSectionEmpty(filePath, section);
              if (empty) {
                tasks.push({ file, section, role: "author", action: "write", hint: "empty" });
              }
            }
          }
        }
      }
    }

    if (tasks.length > 0) {
      log(`  ${C.bold}${featureId}${C.reset} ${phaseColor}[${phaseLabel}]${C.reset}`);
      for (const t of tasks) {
        const roleColor = { author: C.green, reviewer: C.blue, approver: C.magenta }[t.role];
        if (t.section) {
          log(`    ${roleColor}${t.role}${C.reset}  ${t.file} → ${C.cyan}## ${t.section}${C.reset} ${dimText(`← ${t.hint}`)}`);
        } else {
          log(`    ${roleColor}${t.role}${C.reset}  ${C.bold}${t.file}${C.reset} ${dimText(`← ${t.hint}`)}`);
        }
        totalTasks++;
      }
      log("");
    }
  }

  if (totalTasks === 0) {
    ok("No pending tasks! All assigned sections are filled.");
  } else {
    log(`  ${dimText(`${totalTasks} task(s) need attention`)}`);
  }
  log("");
}

// ─── PHASE ───

const PHASE_DELIVERABLES = {
  plan:     { "spec.md": ["Purpose", "Actors", "User Stories", "Functional Rules"] },
  design:   { "ux.md": ["Screens", "User Flow", "States"], "spec.md": ["Data Impact"] },
  build:    { "api.md": ["Endpoints", "Authentication", "Error Codes"] },
  test:     { "edge-cases.md": ["Bad Input", "Conflicts", "Failures", "Permissions", "Limits"], "test-plan.md": ["Scenarios", "Acceptance Criteria"] },
  review:   {},
  document: { "spec.md": ["Done Criteria"] },
  deploy:   { "deploy.md": ["Pre-deploy Checklist", "Rollback Plan", "Monitoring"] },
};

const PHASE_LABELS = {
  plan: "Plan", design: "Design", build: "Build", test: "Test",
  review: "Review", document: "Document", deploy: "Deploy",
};

const PHASE_COLORS = {
  plan: C.yellow, design: C.magenta, build: C.blue, test: C.cyan,
  review: C.green, document: C.white, deploy: C.green,
};

function readPhase(featureId) {
  const specPath = `${DOCS}/03-features/${featureId}/spec.md`;
  if (!fs.existsSync(specPath)) return null;
  const content = fs.readFileSync(specPath, "utf8");
  const match = content.match(/^phase:\s*(.+)$/m);
  return match ? match[1].trim() : "plan";
}

function writePhase(featureId, phase) {
  const specPath = `${DOCS}/03-features/${featureId}/spec.md`;
  let content = fs.readFileSync(specPath, "utf8");
  if (/^phase:/m.test(content)) {
    content = content.replace(/^phase:\s*.+$/m, `phase: ${phase}`);
  } else {
    content = content.replace(/^(status:\s*.+)$/m, `phase: ${phase}\n$1`);
  }
  fs.writeFileSync(specPath, content);
}

function checkPhaseGate(featureId, phase) {
  const deliverables = PHASE_DELIVERABLES[phase];
  if (!deliverables || Object.keys(deliverables).length === 0) return { pass: true, missing: [] };

  const base = `${DOCS}/03-features/${featureId}`;
  const missing = [];

  for (const [file, sections] of Object.entries(deliverables)) {
    const filePath = path.join(base, file);
    if (!fs.existsSync(filePath)) {
      missing.push({ file, section: null, reason: "file missing" });
      continue;
    }
    const content = fs.readFileSync(filePath, "utf8");
    for (const section of sections) {
      const secRegex = new RegExp(`## ${section}\\n([\\s\\S]*?)(?=\\n## |$)`);
      const match = content.match(secRegex);
      if (!match) {
        missing.push({ file, section, reason: "section missing" });
      } else {
        const body = match[1].replace(/<!--[\s\S]*?-->/g, "").trim();
        if (!body) {
          missing.push({ file, section, reason: "empty" });
        }
      }
    }
  }

  return { pass: missing.length === 0, missing };
}

function cmdPhase(featureId) {
  if (!featureId) {
    err('Usage: docs phase <feature-id> [next|<phase-name>]');
    log(`  ${dimText("Examples:")}`);
    log(`  ${dimText("$")} npm run docs -- phase user-login           ${dimText("← show current phase")}`);
    log(`  ${dimText("$")} npm run docs -- phase user-login next      ${dimText("← advance to next phase")}`);
    log(`  ${dimText("$")} npm run docs -- phase user-login design    ${dimText("← jump to specific phase")}`);
    process.exit(1);
  }

  const base = `${DOCS}/03-features/${featureId}`;
  if (!fs.existsSync(base)) {
    err(`Feature "${featureId}" not found`);
    process.exit(1);
  }

  const currentPhase = readPhase(featureId);
  const currentIdx = PHASES.indexOf(currentPhase);
  const target = process.argv[4];

  if (!target) {
    heading(`Phase: ${featureId}`);
    log("");

    for (let i = 0; i < PHASES.length; i++) {
      const p = PHASES[i];
      const label = PHASE_LABELS[p];
      const color = PHASE_COLORS[p];
      const isCurrent = i === currentIdx;
      const isDone = i < currentIdx;
      const isFuture = i > currentIdx;

      let icon = "○";
      if (isDone) icon = `${C.green}●${C.reset}`;
      else if (isCurrent) icon = `${color}◉${C.reset}`;

      let text = `${label}`;
      if (isCurrent) text = `${color}${C.bold}${label} ← current${C.reset}`;
      else if (isDone) text = `${C.green}${label}${C.reset}`;
      else text = `${dimText(label)}`;

      log(`  ${icon}  ${(i + 1).toString()}. ${text}`);

      if (isCurrent) {
        const gate = checkPhaseGate(featureId, p);
        const deliverables = PHASE_DELIVERABLES[p];
        if (deliverables && Object.keys(deliverables).length > 0) {
          for (const [file, sections] of Object.entries(deliverables)) {
            for (const section of sections) {
              const item = gate.missing.find((m) => m.file === file && m.section === section);
              if (item) {
                log(`       ${C.red}✗${C.reset} ${file} → ${section}`);
              } else {
                log(`       ${C.green}✔${C.reset} ${file} → ${section}`);
              }
            }
          }
        }
        if (gate.pass) {
          log(`       ${C.green}${C.bold}Ready to advance!${C.reset} ${dimText("Run: docs phase " + featureId + " next")}`);
        }
      }
    }
    log("");
    return;
  }

  let targetPhase;
  if (target === "next") {
    if (currentIdx >= PHASES.length - 1) {
      ok(`Feature "${featureId}" is already at the final phase (deploy)`);
      return;
    }
    targetPhase = PHASES[currentIdx + 1];
  } else {
    if (!PHASES.includes(target)) {
      err(`Unknown phase "${target}". Valid: ${PHASES.join(", ")}`);
      process.exit(1);
    }
    targetPhase = target;
  }

  const targetIdx = PHASES.indexOf(targetPhase);

  if (targetIdx <= currentIdx && target !== "next") {
    const confirm = `Moving ${C.bold}backward${C.reset} from ${PHASE_LABELS[currentPhase]} → ${PHASE_LABELS[targetPhase]}`;
    log(`  ${C.yellow}⚠${C.reset} ${confirm}`);
    writePhase(featureId, targetPhase);
    ok(`Phase set to: ${PHASE_LABELS[targetPhase]}`);
    log("");
    return;
  }

  const gate = checkPhaseGate(featureId, currentPhase);
  if (!gate.pass) {
    err(`Cannot advance from ${PHASE_LABELS[currentPhase]} — deliverables incomplete:`);
    for (const m of gate.missing) {
      log(`    ${C.red}✗${C.reset} ${m.file}${m.section ? ` → ${m.section}` : ""} ${dimText(`(${m.reason})`)}`);
    }
    log("");
    log(`  ${dimText("Fill the missing sections, then try again.")}`);
    log("");
    process.exit(1);
  }

  writePhase(featureId, targetPhase);
  const arrow = PHASES.slice(currentIdx, targetIdx + 1).map((p) => PHASE_LABELS[p]).join(" → ");
  ok(`${arrow}`);
  log("");

  const nextDeliverables = PHASE_DELIVERABLES[targetPhase];
  if (nextDeliverables && Object.keys(nextDeliverables).length > 0) {
    info(`${PHASE_LABELS[targetPhase]} phase deliverables:`);
    for (const [file, sections] of Object.entries(nextDeliverables)) {
      for (const section of sections) {
        log(`    ${dimText("○")} ${file} → ${section}`);
      }
    }
    log("");
  }
}

// ─── TEAMS ───

function cmdTeams() {
  const teams = readTeams();

  heading("Teams");
  log("");

  if (teams.length === 0) {
    warn(`No teams defined. Create ${C.bold}${TEAMS_FILE}${C.reset}`);
    log("");
    return;
  }

  log(`  ${dimText("Defined in")} ${C.bold}${TEAMS_FILE}${C.reset}`);
  log("");

  let totalMembers = 0;
  for (const t of teams) {
    const roles = t.default_roles.length > 0
      ? t.default_roles.map((r) => {
          const c = { author: C.green, reviewer: C.blue, approver: C.magenta }[r] || C.white;
          return `${c}${r}${C.reset}`;
        }).join(dimText(", "))
      : dimText("(no default roles)");
    const count = t.members.length > 0 ? dimText(` (${t.members.length})`) : "";
    log(`  ${C.blue}${C.bold}${t.id}${C.reset} ${dimText(t.name)}${count}  ${roles}`);

    for (const m of t.members) {
      log(`    ${C.dim}└${C.reset} ${m.id} ${dimText(m.name)}`);
    }
    if (t.members.length === 0) {
      log(`    ${dimText("  (no members)")}`);
    }
    log("");
    totalMembers += t.members.length;
  }

  log(`  ${dimText(`${teams.length} team(s), ${totalMembers} member(s)`)}`);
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
  log(`  ${C.green}new:feature ${C.dim}<id>${C.reset}      Create feature (7 files: spec, api, ux, edge-cases, test-plan, deploy)`);
  log(`  ${C.green}new:entity  ${C.dim}<Name>${C.reset}    Create an entity spec (PascalCase)`);
  log(`  ${C.green}new:ux-flow ${C.dim}<id>${C.reset}      Create a UX flow spec (kebab-case)`);
  log("");
  log(`  ${C.cyan}list${C.reset}                   Show all registered specs`);
  log(`  ${C.cyan}phase ${C.dim}<id> [next]${C.reset}      Show/advance feature phase (7-step lifecycle)`);
  log(`  ${C.cyan}my-tasks ${C.dim}<@id>${C.reset}        Show what you need to fill (phase-aware)`);
  log(`  ${C.cyan}teams${C.reset}                  Show configured teams`);
  log(`  ${C.cyan}roles ${C.dim}<id>${C.reset}             Show role assignments for a feature`);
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
  log(`  ${dimText("$")} npm run docs -- my-tasks @alice`);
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
  case "phase":
    cmdPhase(arg);
    break;
  case "my-tasks":
    cmdMyTasks(arg);
    break;
  case "teams":
    cmdTeams();
    break;
  case "roles":
    cmdRoles(arg);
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
