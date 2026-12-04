# TrafficCloud — Development Preview

Independent multi-tenant SaaS for legitimate domain management, static website preview, consent-aware analytics, security configuration and administrative workflows.

The repository includes working code, but **is not fully production-ready**. Billing, affiliate systems and deceptive ad-review routing are excluded.

## Implemented

- Next.js responsive UI with login, registration, password update, profile editing and session-version revocation
- PostgreSQL workspaces, domain CRUD, owner/admin/viewer permissions and audit logs
- Same-origin write request checks and database-backed login/signup throttling
- Real DNS TXT domain ownership verification, public DNS diagnostics (A, AAAA, NS and CNAME)
- Cloudflare zone/DNS read-only status for verified domains; optional **disabled-by-default** DNS record creation with separately scoped token
- Static ZIP upload with safe-path checks, file/size limits and isolated Nginx preview storage at **127.0.0.1:3300**
- Scoped API keys, trusted server-side event API, workspace and domain analytics dashboard
- Security policies saved as drafts (not enforced at the edge)
- Offline HTML consistency review lab, team role UI and scoped audit log viewer
- Docker Compose, additive SQL migrations, unit tests, Chromium E2E tests, GitHub CI
- Optional disabled-by-default push-to-deploy GitHub workflow

## Not implemented / not production ready

- Automated Cloudflare zone onboarding and custom hostname SSL lifecycle
- Customer-domain publication of uploaded websites; preview must be served on a separate origin
- Full firewall/WAF enforcement, bot detection and real-time request stream
- Email verification, password recovery, team invitations, two-factor authentication
- Full analytics pixel scripts and consent flow
- Advanced multi-tenant abuse protections, full security review, backups restore drill and automated rollback

## Run using Docker on a development VPS

1. Copy `.env.example` to `.env`.
2. Set strong `POSTGRES_PASSWORD` and 32+ character random `SESSION_SECRET` securely; never commit them.
3. Run `docker compose config --quiet`.
4. Run `docker compose up -d --build`.
5. Verify `curl -f http://127.0.0.1:3200/api/health`.
6. Verify `curl -I http://127.0.0.1:3300/` returns a response from the static **preview** service.
7. Existing CloudPanel Nginx should reverse proxy the SaaS `botlens.cloud` to `127.0.0.1:3200`. Keep uploaded static previews on a separate restricted origin, such as `preview.botlens.cloud` proxying to `127.0.0.1:3300`, with separate cookies and a sandboxed CSP.
8. Back up PostgreSQL and the existing Nginx Vhost before deploy. Never `docker compose down -v` in production.

The migration service applies `002_platform.sql` and `003_account_security.sql` idempotently after Postgres is healthy. Phase-1 schema initializes only for a fresh `pgdata` volume.

## Automated checks

```sh
npm install
npm run test
npm run lint
npm run build
npm run test:e2e
```

GitHub Actions additionally tests SQL migrations, Docker Compose configuration, preview Nginx syntax and a Chromium registration/domain/upload/login workflow.

## API and docs

See `docs/api-v1.md`, `docs/phase2.md`, `docs/cloudflare.md`, `docs/cloudflare-dns-write.md`, `docs/static-site-preview.md`, `docs/account-security.md` and `docs/auto-deploy.md`.

Set `CLOUDFLARE_API_TOKEN` only on the VPS with a narrowly scoped token for a verified zone. Optional DNS writes require `ENABLE_CLOUDFLARE_WRITES=true` and explicit confirmation; leave off by default.

## Deployment automation

On merging into `main`, the automatic workflow will deploy **only after successful CI**, **only if** `DEPLOY_ENABLED=true`, **only with** GitHub production environment approval and valid SSH secrets. No SSH credentials or production database content are in this repository. Do not enable automated unattended deploy without tested backups and rollback.

**Current development status:** Functional preview on a feature branch. Production deployment and real Cloudflare integration have **not** been tested from this conversation.
