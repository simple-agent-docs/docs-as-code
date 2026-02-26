---
type: edge-cases
id: "{{id}}-edge-cases"
parent: "{{id}}"
---

# Edge Cases: {{name}}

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
