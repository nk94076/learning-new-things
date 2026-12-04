# Production deployment checklist

**Not deployed by writing GitHub source files.** Existing CloudPanel-managed Nginx forwards to `127.0.0.1:3200` on the supplied VPS.

1. Review code and CI on feature branch. Do not merge if tests fail.
2. Protect open registration; restrict access to authorized tester IPs until email verification and account abuse controls exist.
3. Verify `.env` has `SESSION_SECRET` with at least 32 random characters; do not commit it.
4. Confirm Docker Compose local binding `127.0.0.1:3200:3000`.
5. Snapshot VPS and database. Do not remove `pgdata` volume.
6. For migration, `docker compose up -d --build` will run additive SQL migration before web startup.
7. Check `docker compose ps`, `curl -f http://127.0.0.1:3200/api/health`, and the HTTPS endpoint.
8. Test registration, login, logout, domain creation, DNS verification, team role enforcement, audit logs, API key scope and analytics event ingestion.
9. Enable a separate, least-privilege SSH deploy key for the manual GitHub workflow; store known_hosts fingerprint as a GitHub secret after verifying it independently.
10. Optionally enable automated pushes later, after tested rollback and backups.

## Required GitHub repository configuration for manual deploy
- Secret `VPS_SSH_PRIVATE_KEY`: restricted deploy key only, not personal root password
- Secret `VPS_SSH_KNOWN_HOSTS`: trusted verified host key
- Secret `VPS_HOST`: VPS hostname/IP
- Secret `VPS_USER`: dedicated deploy account with access to /opt/trafficcloud and docker
- Variable `DEPLOY_ENABLED`: `true`
- Production environment approval protection recommended

The workflow is triggered manually and does not run on ordinary pushes.

## Important limitations
Cloudflare DNS automation, SSL lifecycle monitoring, isolated static HTML serving, WAF edge enforcement, tracking JavaScript, password reset, TOTP, full RBAC UI and comprehensive end-to-end tests remain incomplete. 
