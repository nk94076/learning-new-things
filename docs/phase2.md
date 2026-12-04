# Phase 2+ development snapshot — implementation and limitations

## Implemented in this branch
- CSRF origin checking on session-protected write endpoints (requires HTTPS and host match)
- Persistent, coarse IP-window rate limits for login/signup; additional abuse controls needed before public production
- Domain DNS TXT ownership challenge (hashed server-side, real public DNS query)
- Workspace-scoped draft security policies (not enforced at edge)
- Workspace-scoped analytics aggregation endpoint (does not collect live traffic)
- Team member listing and owner-only role adjustment (invitation flow not ready)
- Scoped API key creation/revocation with hash-at-rest (not enabled as API authentication yet)
- Deployment manifest validation and draft record (not ZIP upload or web serving)
- Offline, sandbox-style content consistency check (no Google-like identity mimicry)
- Additive, idempotent database migration and CI tests

## Not yet complete
Cloudflare account OAuth/token management and authorized DNS edits; SSL automation; DNS monitoring scheduler; isolated static hosting and archive extraction; HTTP WAF enforcement; consent-based tracking beacon; real-time logs; email invitations/password reset; TOTP; key-based v1 auth; UI for every new backend route; backups/restore drill; automated CD and live browser tests.

## Deployment caution
Before deploying to botlens.cloud:
1. Backup PostgreSQL volume and existing CloudPanel/Nginx vhosts.
2. Confirm .env SESSION_SECRET (32+ chars) and correct database password.
3. Pull the branch only after CI succeeds.
4. Run docker compose up -d --build. The migration service applies db/migrations/002_platform.sql to the EXISTING database before web begins.
5. Check docker compose ps and /api/health.
6. Protect registration with IP allowlist or staging auth until hardened.

The site remains a development MVP. No claim of fully implemented 10 phases or production readiness.
