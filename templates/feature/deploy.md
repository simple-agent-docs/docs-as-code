---
type: deploy
id: "{{id}}-deploy"
parent: "{{id}}"
---

# Deploy: {{name}}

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
