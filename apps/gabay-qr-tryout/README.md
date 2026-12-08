# GABAY

Campus navigation, schedule assignments, faculty information, and recorded QR events for Bicol University Polangui Campus.

## Local development

1. Use Node 24 and install the locked dependencies with Bun using `bun install --frozen-lockfile`.
2. Configure `.env.server.local` with the external Postgres `DATABASE_URL` and a private `GABAY_ADMIN_PASSWORD` of at least 16 characters. Keep that file out of Git.
3. Run `npm run dev:server` in one terminal and `npm run dev` in another. Vite forwards API requests to port 3001.
4. Open http://127.0.0.1:3000/. Authentication is required for campus features. Guest registration remains available and requires administrator approval for campus access and an active QR pass. Privileged scanner/admin access uses the server-provisioned account. Its default email is admin@demo.gabay.edu and its password is configured privately on the server.

## Checks

- `npm run lint` runs TypeScript.
- `npm test` checks server authorization and QR event rules.
- `npm run build` builds the frontend.
- `npm start` serves the built frontend and API together.

The server initializes its own GABAY tables in the configured database. Use a dedicated tryout database. It never imports browser-local account or scan records.

## Recorded events

Choose an authorized scanner station and an explicit check-in or check-out action. Guardhouse, office, and classroom sessions are separate. Classroom entry requires a current permitted assignment and recorded campus entry. Campus exit closes active office/classroom sessions. Static QR codes can be copied and provide a record of a scan event.

Schedule assignments and professor responses remain separate from recorded room use. An unanswered class becomes response-overdue 30 minutes after its start. A professor declining a class retains the assignment until administrator cancellation or the end of the scheduled window.

Camera decoding pauses after each decoded pass until the operator chooses **Scan another QR**. Browser-camera simulations and physical-phone results must be reported separately.

## Staging

The approved plan is a free Render web service with a separate free Postgres database in the GABAY research workspace. The free database expires 30 days after creation. Free web services sleep after idle periods and take time to wake. Free usage quotas apply.

Deploy from an isolated staging branch after shared-database and cross-session checks pass. Keep privileged credentials in server environment variables. Use the database's internal connection URL for the same-region Render service and its external URL for local development. Install development dependencies during the build because the server uses the existing tsx runtime.

Staging URL: https://gabay-qr-tryout.onrender.com/. Authentication is required. Password-free sample sessions are removed; guest responses are limited to permitted navigation and own records. Older sessions require a fresh credential sign-in once. See RECORDING_CHECKLIST.md for rehearsal steps and REQUIREMENTS_DRAFT.md for the tested environment. Physical camera coverage remains limited to the reported device/scenarios.
