---
type: api-global
id: api-errors
owners: []
status: draft
version: 1
---

# Error Handling

## Error Response Format
<!-- Example:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Name is required",
    "details": [
      { "field": "name", "message": "Required field" }
    ]
  }
}
```
-->

## Standard Error Codes
<!-- Example:
| HTTP | Code | Description |
|------|------|-------------|
| 400 | VALIDATION_ERROR | Invalid request body |
| 401 | UNAUTHORIZED | Missing or invalid token |
| 403 | FORBIDDEN | Insufficient permissions |
| 404 | NOT_FOUND | Resource does not exist |
| 409 | CONFLICT | Duplicate or state conflict |
| 429 | RATE_LIMITED | Too many requests |
| 500 | INTERNAL_ERROR | Unexpected server error |
-->

## Retry Policy
<!-- Which errors are retryable? -->
<!-- Example:
- 429: retry after Retry-After header
- 500: retry with exponential backoff (max 3 attempts)
- 4xx (other): do not retry
-->
