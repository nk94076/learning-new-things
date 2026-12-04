# Global analytics and audit

- `GET /api/analytics/overview` returns workspace-scoped totals, daily event counts and breakdown by domain for last 30 days.
- `GET /api/audit-logs?page=1` lists latest audit events (owner only).
- Domain-specific analytics endpoint exists.

Analytics only reflect events submitted by trusted backends with consent. This is not yet automatic real-time visitor tracking. For privacy do not submit personal identifiers into event metadata.

Audit logging currently covers domain creation, modification, deletion and member role updates; a complete security event stream is still pending.
