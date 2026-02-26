---
type: agent-task
id: "{{id}}"
owners: []
status: draft
version: 1
---

# Agent Task: {{name}}

## Purpose
<!-- What does this automated task do? Why does it exist? -->

## Trigger
<!-- What starts this task? -->
<!-- Example:
- Cron schedule: every 6 hours
- Event: user.created webhook
- Manual: admin triggers via dashboard
-->

## Input
<!-- What data does the task need? -->
<!-- Example:
| Input | Source | Required |
|-------|--------|----------|
| user_id | Event payload | yes |
| template | Config | yes |
-->

## Steps
<!-- What does the task do, step by step? -->
<!-- Example:
1. Fetch user profile from database
2. Generate personalized onboarding content
3. Send welcome email via SendGrid
4. Update user.onboarding_status to "sent"
-->

## Output
<!-- What does the task produce? -->
<!-- Example:
- Email sent to user
- user.onboarding_status updated
- Event emitted: onboarding.email_sent
-->

## Error Handling
<!-- What happens when the task fails? -->
<!-- Example:
- Email send failure → retry 3x with backoff, then alert on-call
- User not found → log warning, skip
-->

## Monitoring
<!-- How do we know this task is healthy? -->
<!-- Example:
- Dashboard: task success/failure rate
- Alert: failure rate > 5% in 1 hour
-->
