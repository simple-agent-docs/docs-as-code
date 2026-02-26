---
type: api-global
id: api-conventions
owners: []
status: draft
version: 1
---

# API Conventions

## Base URL
<!-- Example: https://api.example.com/v1 -->

## Versioning
<!-- How do we version the API? -->
<!-- Example: URL path prefix /v1, /v2 -->

## Request Format
<!-- Example:
- Content-Type: application/json
- Accept: application/json
- Dates: ISO 8601 (UTC)
- IDs: UUID v4
-->

## Response Format
<!-- Example:
```json
{
  "data": { ... },
  "meta": { "request_id": "uuid" }
}
```
-->

## Pagination
<!-- Example:
- Cursor-based: ?cursor=abc&limit=20
- Response includes: next_cursor, has_more
-->

## Rate Limiting
<!-- Example:
- 1000 requests/minute per API key
- Headers: X-RateLimit-Limit, X-RateLimit-Remaining
-->

## Naming
<!-- Example:
- Endpoints: plural nouns (/users, /projects)
- Query params: snake_case
- JSON fields: snake_case
-->
