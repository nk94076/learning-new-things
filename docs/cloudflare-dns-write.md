# Optional Cloudflare DNS creation

This implementation is disabled by default. To enable, configure `CLOUDFLARE_API_TOKEN` (scoped to the authorized zone, with Zone Read and DNS Write), and `ENABLE_CLOUDFLARE_WRITES=true` in the VPS secret environment, then recreate the web container.

Dashboard-session endpoint: `POST /api/domains/:id/dns-records`.

JSON example:
```json
{"name":"test","type":"TXT","content":"hello","confirm":true}
```

Valid types: A, AAAA, CNAME, TXT. Creates a **new subdomain record only**, not an apex record; Cloudflare changes are not currently editable/deletable from this API. Requests require verified DNS TXT domain ownership, team owner/admin, same-origin browser request and explicit confirmation.

Cloudflare docs:
- https://developers.cloudflare.com/api/resources/dns/subresources/records/methods/create/
- https://developers.cloudflare.com/api/resources/dns/subresources/records/methods/list/

The current repo does **not** auto-create Cloudflare zones, manage account authorization or issue SSL certificates. Do not turn on writes without testing in a dedicated, noncritical zone.
