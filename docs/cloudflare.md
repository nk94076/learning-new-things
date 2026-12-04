# Cloudflare read-only integration

Uses official API v4:
- `GET /zones?name=example.com`
- `GET /zones/{zone_id}/dns_records`

Reference: https://developers.cloudflare.com/api/resources/zones/methods/list/ and https://developers.cloudflare.com/api/resources/dns/subresources/records/methods/list/

## Server environment (never put secrets in git)
`CLOUDFLARE_API_TOKEN`: dedicated read-only token scoped to one verified zone with Zone Read and DNS Read permissions.

After adding the secret to the VPS `.env`, recreate the web container.

The endpoint `GET /api/domains/:id/cloudflare` requires a signed-in workspace member and successfully verified DNS TXT ownership. It returns a zone summary and record types/names only, not DNS record content.

This integration **does not create zones, change DNS records, issue certificates or activate proxying**. Future write capability needs an explicit permissions and rollback design.
