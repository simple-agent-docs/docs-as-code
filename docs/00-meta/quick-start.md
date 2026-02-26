# Quick Start — by Role

## The 7-Phase Lifecycle

Every feature goes through 7 phases. The system tracks where each feature is and shows you only what's relevant to YOUR phase.

```
Plan → Design → Build → Test → Review → Document → Deploy
```

| Phase | Who leads | What to fill |
|-------|-----------|-------------|
| 1. Plan | PM | spec.md: Purpose, Actors, User Stories, Rules |
| 2. Design | Design + Backend | ux.md: Screens, Flows, States + Data Impact |
| 3. Build | Backend + Frontend | api.md: Endpoints, Auth, Errors |
| 4. Test | QA + Backend | edge-cases.md + test-plan.md |
| 5. Review | Reviewers + Approvers | Review all files |
| 6. Document | PM | spec.md: Done Criteria |
| 7. Deploy | Backend + Tech Lead | deploy.md: Checklist, Rollback, Monitoring |

**Check current phase:**
```
npm run docs -- phase user-login
```

**Advance to next phase (when deliverables are complete):**
```
npm run docs -- phase user-login next
```

---

## For Product Managers (PM)

**Your phase:** Plan (phase 1) + Document (phase 6)

**Your files:** `spec.md` in each feature folder.

**Your sections** (look for `[PM]` tags):
- **Purpose** — Why does this feature exist?
- **Actors** — Who uses it?
- **User Stories** — What do users want? (As a [who], I want [what], so that [why])
- **Functional Rules** — What are the business rules?
- **Done Criteria** — When is this feature complete?

**How to see your tasks:**
```
npm run docs -- my-tasks @alice
```

**How to edit:**
1. Open the file in any text editor (VS Code, even GitHub web editor)
2. Find your `[PM]` sections
3. Replace the `<!-- comment -->` with real content
4. Save, commit, push (or ask a dev to help with git)

**You can skip:** `api.md`, `edge-cases.md`, `test-plan.md`, `deploy.md` — these are for engineering.

---

## For Designers

**Your phase:** Design (phase 2)

**Your files:** `ux.md` in each feature folder.

**Your sections** (look for `[Design]` tags):
- **Screens** — What does the user see? (You can link to Figma here)
- **User Flow** — Step by step, what happens?
- **States** — Empty, loading, error, success — what does each look like?
- **Mobile / Responsive** — How does it change on small screens?
- **Accessibility** — Can everyone use it?

**How to see your tasks:**
```
npm run docs -- my-tasks @iris
```

**Tips:**
- You don't need to write code. Just describe what the user sees.
- Link to Figma/sketch files: `[Login screen](https://figma.com/...)`
- Tasks only appear when the feature reaches the Design phase.

**You can skip:** `api.md`, `edge-cases.md`, `test-plan.md`, `deploy.md`.

---

## For QA

**Your phase:** Test (phase 4)

**Your files:** `edge-cases.md` + `test-plan.md` in each feature folder.

**Your sections** (look for `[QA]` tags):
- **Bad Input** — What wrong things can users type?
- **Limits** — What are the max/min boundaries?
- **Scenarios** — What test cases should we run?
- **Acceptance Criteria** — How do we know it's done?

**How to see your tasks:**
```
npm run docs -- my-tasks @jack
```

---

## For Backend / DevOps

**Your phases:** Build (3), Test (4), Deploy (7)

**Your files:** `api.md`, `edge-cases.md`, `deploy.md`

Key deliverables per phase:
- **Build:** API endpoints, authentication, error codes
- **Test:** Edge cases (conflicts, failures, permissions)
- **Deploy:** Pre-deploy checklist, rollback plan, monitoring

---

## Common Commands

| What you want to do | Command |
|---------------------|---------|
| See your tasks | `npm run docs -- my-tasks @your-id` |
| Check feature phase | `npm run docs -- phase feature-id` |
| Advance phase | `npm run docs -- phase feature-id next` |
| See all features | `npm run docs -- list` |
| See all teams | `npm run docs -- teams` |
| See pipeline overview | `npm run docs -- status` |
| Check for problems | `npm run docs -- validate` |
| Get help | `npm run docs -- help` |

## File Structure

Each feature lives in its own folder with 7 files:

```
docs/03-features/user-login/
├── OWNERS.yaml     ← who is responsible (auto-generated)
├── spec.md         ← main spec (PM writes most of this)
├── api.md          ← API details (Backend)
├── ux.md           ← UX details (Design)
├── edge-cases.md   ← what can go wrong (QA + Backend)
├── test-plan.md    ← how to test (QA)
└── deploy.md       ← deployment plan (Backend + DevOps)
```

## Need Help with Git?

If you're not comfortable with git, you have options:
1. **Edit on GitHub** — click the pencil icon on any file
2. **Ask a dev** — they can commit your changes for you
3. **Use VS Code** — the Source Control tab has buttons (no terminal needed)
