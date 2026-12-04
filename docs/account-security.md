# Account security and domain diagnostics

- GET/PATCH /api/profile: view/update display name (owner user profile)
- PUT /api/profile: verify current password, change to 12+ character password, increment session_version and revoke earlier signed sessions
- GET /api/domains/:id/dns-status: authenticated read-only A/AAAA/NS/CNAME DNS diagnostics

Database migration `003_account_security.sql` adds session_version and an index.

These features are guarded by same-origin requests and rate limiting, but **email verification, MFA, password reset, recovery and security penetration testing are still pending**.
