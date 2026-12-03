# Render staging handoff

Create a new Static Site after approval for publication and first deployment. Select the clean-history staging/groupmate-mvp-release branch of kenj4ku/gabay-experimental.

- Root directory: apps/gabay-mvp
- Build command: bun install --frozen-lockfile && bun run build
- Publish directory: dist
- Build environment: BUN_VERSION=1.4.5 and SKIP_INSTALL_DEPS=true
- Auto-Deploy: Off
- Backend and production secrets: none

The bundled credentials are intentionally public demo values for a browser-local role simulation. Use only synthetic data. Confirm Bun 1.4.5 and the approved commit SHA in the initial deploy logs. The existing GABAY service is separate.
