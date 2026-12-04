# Push-to-deploy — opt-in only

The `Auto deploy after green main CI` workflow is installed but **disabled unless** GitHub repository variable `DEPLOY_ENABLED` is set to `true`.

It will run after successful CI on the `main` branch, compare the current remote revision to the tested SHA, back up the existing PostgreSQL database and rebuild containers on the VPS. If the remote branch has moved, it refuses to deploy an untested revision.

## One-time setup by the account owner

1. Create a dedicated limited SSH deployment user with access to the application directory and Docker, not a personal password.
2. In GitHub, set secrets: `VPS_SSH_PRIVATE_KEY`, `VPS_SSH_KNOWN_HOSTS`, `VPS_HOST`, `VPS_USER`.
3. Protect GitHub `production` environment with required approval.
4. Snapshot VPS, test database restore and verify `docker compose config`.
5. Turn on `DEPLOY_ENABLED=true` only when all mandatory checks pass.
6. Merge code into `main` after review and successful branch CI. Future `main` pushes then deploy automatically.

**No credentials have been configured in this repository by ChatGPT. No deployment action has been initiated.**

Rollback currently requires operator intervention. Add rollback automation and storage retention policy before running unattended public production deployment.
