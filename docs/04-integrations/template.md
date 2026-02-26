---
type: integration
id: "{{id}}"
owners: []
status: draft
version: 1
---

# Integration: {{name}}

## Overview
<!-- What external service/system does this integrate with? -->
<!-- Example: Stripe for payment processing -->

## Authentication
<!-- How do we authenticate with this service? -->
<!-- Example: API key stored in environment variable STRIPE_SECRET_KEY -->

## Data Flow
<!-- What data goes in and out? -->
<!-- Example:
- **Outbound**: Create customer, create subscription, process payment
- **Inbound**: Webhook for payment_succeeded, subscription_updated
-->

## Endpoints Used
<!-- Which API endpoints do we call? -->
<!-- Example:
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /v1/customers | Create customer |
| POST | /v1/subscriptions | Create subscription |
-->

## Error Handling
<!-- How do we handle failures? -->
<!-- Example:
- Network timeout → retry with exponential backoff (max 3 attempts)
- 429 rate limit → queue and retry after Retry-After header
- Webhook failure → dead-letter queue, alert on-call
-->

## Configuration
<!-- Required environment variables, feature flags, etc. -->
<!-- Example:
| Variable | Description | Required |
|----------|-------------|----------|
| STRIPE_SECRET_KEY | API secret key | yes |
| STRIPE_WEBHOOK_SECRET | Webhook signing secret | yes |
-->
