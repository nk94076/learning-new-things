# Deploy TrafficCloud to botlens.cloud (CloudPanel / existing Nginx)

Target provided by project owner:
- Domain: `botlens.cloud`
- VPS IPv4: `187.127.149.83`
- Existing site user: `botlens`

**Status:** deployment instructions only. No VPS access was used and no DNS records or live site files have been modified.

## Readiness restrictions
The repository currently contains a Phase-1 **development** MVP, not a hardened public SaaS. Before allowing unauthenticated users to register, implement login/registration throttling, email verification, CSRF / origin checks on session-cookie protected mutations, backup/restore, and database migrations. Check that CI is green.

## 1. Preserve the existing site
In CloudPanel, document the current site type, document root, Nginx vhost, SSL configuration and any existing service. Back them up before altering the site. Do not delete the existing site or overwrite `/home/botlens` contents.

## 2. Prepare Docker
Use the OS vendor's supported Docker Engine + Compose installation guide. Verify:

```bash
docker --version
docker compose version
```

## 3. Check domain DNS
From your computer or VPS:
```bash
dig +short A botlens.cloud
dig +short A www.botlens.cloud
```
Check that the apex points to 187.127.149.83 (or an intentional reverse proxy/CDN). Avoid changing mail-related DNS records.

## 4. Install application in an isolated folder
Use an SSH account with appropriate permissions; do not send credentials through chat.

```bash
sudo mkdir -p /opt/trafficcloud
sudo chown "$USER":"$USER" /opt/trafficcloud
git clone https://github.com/nk94076/learning-new-things.git /opt/trafficcloud
cd /opt/trafficcloud
cp .env.example .env
```

Edit `.env`: set a unique, strong `POSTGRES_PASSWORD` and a random 32+ character `SESSION_SECRET` and keep it out of Git. Set `APP_BASE_URL=https://botlens.cloud`. Use URL-safe password characters or encode reserved URI characters if building a database URL.

## 5. Start privately and verify
```bash
docker compose up -d --build
curl --fail http://127.0.0.1:3000/api/health
docker compose ps
```
The Compose port mapping is bound to `127.0.0.1:3000`. PostgreSQL is not published outside Docker.

## 6. CloudPanel reverse proxy
If this VPS really uses CloudPanel, maintain CloudPanel-managed Nginx/SSL and configure the botlens.cloud site to proxy HTTP traffic to `http://127.0.0.1:3000`, preserving Host and forwarded headers. The exact UI and vhost syntax depend on the existing site type and must be checked before changing production config. **Do not install a second public server on ports 80/443**.

Test HTTPS, cookies, redirects, HTTP health, authentication, and access restrictions. Keep any existing application backed up until cutover works.

## 7. Deployment on future GitHub pushes
The existing GitHub Actions workflow is **CI only**. It builds and type-checks; it does not deploy to the VPS. Configure a narrowly scoped SSH deploy credential as a GitHub Actions secret, restrict the deployment workflow to the main branch and successful CI, and implement a tested backup/migration/rollback procedure before enabling CD.

## Current exclusions
Pricing, billing, affiliate operations and ad-review evasion are not included. DNS provisioning, SSL API integrations, live analytics and firewall are future development modules; no placeholder implies they are active.
