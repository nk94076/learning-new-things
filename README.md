# TrafficCloud — Phase 1

Independent learning SaaS for legitimate domain management and website security.

## Implemented
- Next.js responsive account UI, sign in and sign up
- PostgreSQL workspaces, members, domains and audit logs
- Bcrypt password hashing, HttpOnly signed session cookies
- Workspace-scoped domain create/list/read/archive/restore/delete APIs
- Domain overview and configuration status UI
- Docker Compose for Next.js + Postgres, bound to 127.0.0.1 on VPS

## Not yet implemented
DNS verification, Cloudflare API provisioning, SSL issuing, actual website hosting/upload, live traffic analytics, firewall integration, tracking pixels, API keys, team invitations, 2FA, email verification, rate limits and automated VPS deployment. Dashboard zeros are placeholders, **not live metrics**. The ad-review lab remains restricted to sandboxed content consistency evaluation, not detection evasion.

## Getting started locally

1. Copy `.env.example` to `.env`.
2. Set a strong `POSTGRES_PASSWORD` and 32+ character random `SESSION_SECRET` (never commit real values).
3. Run `docker compose up -d --build`.
4. Check `curl http://127.0.0.1:3000/api/health`.
5. Open `http://127.0.0.1:3000` locally or via SSH port forwarding.

Database schema is initialized on **first creation** of the `pgdata` volume. Do not remove that volume without a backup. Later changes need versioned migrations.

## Existing VPS / CloudPanel
CloudPanel has **not been verified as installed**. If present, retain its Nginx and configure a site-level reverse proxy to `127.0.0.1:3000` and SSL through CloudPanel. Do not replace an existing site without its backup. No SSH keys, credentials or GitHub Actions deployment secrets are configured yet.

## Development API
Public: `GET /api/health`, `POST /api/auth/register`, `POST /api/auth/login`.

Session-only: `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/domains`, `POST /api/domains`, `GET/PATCH/DELETE /api/domains/:id`.

Example: `POST /api/domains` with JSON `{"hostname":"example.org","label":"My site","method":"nameserver"}`. At this stage, creating a domain **only saves its record** and does not change DNS.

## Security limitations
This is an initial **development MVP**. Prior to public production, add CSRF/origin validation, login/signup throttling, email verification, audit logging improvements, backup/restore, migrations, security headers and complete role/invite workflows. No claim of verified production readiness.

## Test and build
`npm install && npm run lint && npm run build`. GitHub Actions runs these checks on pushes. Local package installation could not be completed in the current environment, so a clean CI run is required before deployment.
