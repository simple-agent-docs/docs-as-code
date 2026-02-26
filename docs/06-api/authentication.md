---
type: api-global
id: api-authentication
owners: []
status: draft
version: 1
---

# Authentication

## Auth Method
<!-- Example: Bearer token (JWT) in Authorization header -->

## Token Lifecycle
<!-- Example:
1. User logs in via POST /auth/login
2. Server returns access_token (15min) + refresh_token (7d)
3. Client sends: Authorization: Bearer <access_token>
4. On expiry, client calls POST /auth/refresh
-->

## Scopes
<!-- Example:
| Scope | Description |
|-------|-------------|
| read:projects | View projects |
| write:projects | Create/update projects |
| admin | Full access |
-->

## Service-to-Service
<!-- How do internal services authenticate? -->
<!-- Example: API key via X-Service-Key header -->
