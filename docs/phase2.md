# Phase 2+ code delivered on feature branch

## Implemented for technical review
- Session-origin checks, persistent login/signup throttling
- DNS TXT ownership token generation and public DNS verification
- Domain security policies stored as drafts (NOT enforced)
- Domain analytics and trusted server-side events via scoped API keys
- Team membership listing and owner-only role assignment
- API key generation, listing and revocation; v1 domain read and event submission APIs
- Safe draft site deployment manifest (no HTML hosting yet)
- Offline HTML content consistency lab with workspace-specific history
- Additive PostgreSQL migration, automated unit tests and TypeScript/build CI
- Next.js dashboard integration for verification, firewall drafts, API keys, events, team and review lab
- Manual, opt-in GitHub deployment workflow requiring dedicated secrets, backups and confirmation

## Not complete / external dependencies
- Real Cloudflare zone provisioning and SSL renewal
- ZIP upload and isolated static website hosting
- Security rule enforcement at edge
- Automated click collection / consent UX
- Webhooks, password resets, email invites, 2FA
- Detailed logs, custom dashboards and admin control plane
- Complete integration and load testing, automatic rollout/rollback

## Safe deployment
Review CI, merge feature branch when approved. Deploy manually with backups, and verify migration service succeeded before HTTP testing. No claim of production readiness.
