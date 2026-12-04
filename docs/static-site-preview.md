# Isolated static ZIP preview

- Authenticated team owners/admins can submit multipart `file` to `POST /api/domains/:id/upload`.
- ZIP cap 8 MiB, 250 entries, 30 MiB decompressed; path traversal, symbolic links and hidden files are rejected.
- Must contain root `index.html`.
- Only static file extensions permitted; extracted versions stored in a named Docker volume.
- A read-only Nginx container listens on localhost port 3300 and serves immutable per-deployment paths.
- To make previews available publicly, **configure a separate, untrusted-origin subdomain**, e.g. `preview.botlens.cloud`, with CloudPanel reverse proxy to `127.0.0.1:3300`. It must not share cookies or domain scope with the SaaS dashboard.
- The viewer enforces sandbox CSP and disables form submission/frame embedding.

**Important:** The preview Nginx must never be proxied under `https://botlens.cloud` or any login origin. This feature does not publish files to customer domains and does not issue SSL or DNS records.

This is the beginning of isolated static hosting. Do not use it for untrusted public multi-tenant hosting until archive fuzz tests, upload quotas, anti-malware checks, storage permissions and abuse controls are completed.
