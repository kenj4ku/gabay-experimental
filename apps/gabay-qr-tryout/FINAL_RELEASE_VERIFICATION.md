# GABAY finalization — published and verified

Public URL: https://gabay-qr-tryout.onrender.com/

Application commit: 355359c79e4a1fceb0ad28f149207290a00f6cae. Render deployment dep-dcbueg5g1s2s73apamug became live December 8, 2026 at approximately 19:18 Asia/Taipei. Final verification completed before the 20:00 Taiwan target. Existing service, database, private environment settings and accounts were retained.

## Focused changes

1. Guest projection now returns approved-guest navigation buildings and only the guest's own account/pass, campus presence and campus sessions. It excludes faculty, rooms, schedules, consultations, other people's presence/sessions, scanner grants, scan logs and location details. Pending guest remains restricted to its own approval/profile data. Existing non-guest role permissions are unchanged.
2. No campus field-validation record was found in the project/review documents. Route copy now consistently says mapped pedestrian paths and identifies distances and walking times as estimates. The existing graph and calculations were preserved.
3. Selected rooms use a neutral black/white outline, Selected marker and aria-pressed state independent of status colors. Room buttons, floor plan and selected details agree.
4. Existing desktop/mobile navigation uses Overview, Find places, Rooms & schedules, Faculty, My account & QR, Location scanner and Administration only where permitted. Routes and pending-action interfaces remain. Removed a duplicate header clock, extra sign-out controls and the repeated global room-status notice; retained contextual status/time explanations and About.

## Pass/fail results

| Check | Result / evidence |
|---|---|
| TypeScript, tests, build | PASS — npm.cmd run lint, npm.cmd test (27 passed), npm.cmd run build; Render build also completed its configured gated checks |
| Deployment / database health | PASS — same Render service live on commit 355359c; health returns ok:true, persistence:postgres |
| Signed-out restrictions | PASS — welcome shown for protected direct entry; state/events and anonymous action/scan requests return 401; anonymous session probe has no application data; trial endpoint returns 404 and public/sample buttons are absent |
| Guest direct APIs and menus | PASS — active and pending guest credential sessions checked against /api/state?role=admin and /api/auth/session; responses remain scoped regardless of the query; forbidden mutations rejected |
| Existing authorized accounts | PASS — student, faculty, admin, approved guest and pending guest sign-in/menu/logout checks on the deployed app |
| Selection / navigation | PASS — desktop 1440 px, 360 px and 390 px: one floor marker/aria-pressed selection, matching room button and detail, neutral outline, role groups, mobile drawer keyboard navigation and no page-wide overflow |
| Presentation tour | PASS — sign-in, building selection, mapped Administration→CSD directions, CSD floor plans, ECB 201 schedule, Roberto faculty detail and department consultation hours on the live app; no new screenshots |
| Guest creation and approval | PASS — actual fictional registration, pending restriction, admin UI approval, approved guest pass image, scoped response and logout. Interrupted automated attempts also created fictional verification guests; all three are approved and retained, with no deletion/reset |
| Cross-session QR | PASS — two isolated authenticated sessions on HTTPS with real Postgres, simulated authorized QR submissions: Roberto / ECB 201 entry 2026-12-08T11:20:29.783Z, classroom check-in 11:20:30.134Z, exit 11:20:31.563Z. Observer updated without refresh; exit closed classroom use |
| Postflight preservation | PASS — clock restored to live (null override), Juan's pre-existing active campus session retained, Roberto outside with no active room session |
| Bounded map gestures | Prior automated evidence reused: gesture controller unchanged in final pass. User separately reports the physical gestures feel right |

Structured evidence: FINAL_LOCAL_EVIDENCE.json, FINAL_LIVE_EVIDENCE.json, FINAL_LIVE_QR_EVIDENCE.json, FINAL_LIVE_GUEST_APPROVAL_EVIDENCE.json and FINAL_LIVE_POSTFLIGHT.json. Previous detailed gesture evidence is in BOUNDED_MAP_EVIDENCE.json and BOUNDED_TOUCH_SELECTION_EVIDENCE.json. Checks used Chrome 158.0.8127.108; viewport checks are simulations, not device certifications.

## Remaining limitations

- User-reported physical results: bounded map gestures feel right; Samsung A12 guardhouse entry/exit passed with immediate faculty updates. Map-test device details and Samsung OS/browser versions remain unconfirmed. Physical classroom scanning remains untested.
- Only CSD has interactive indoor plans. Guard House has no walking-graph connection; use Administration→CSD for recording. Routes and timing remain estimates.
- Guardhouse, office/classroom operators and schedule/room management still share the existing admin role; no new delegated roles were introduced.
- Free-host sleep/database expiry and the existing Vite configuration/large-chunk warnings remain as documented in REQUIREMENTS_DRAFT.md.
- Refresh old tabs and sign in once after the legacy password-free session format retirement. An early test waiting on full document load timed out; normal in-app navigation completed and the live workflow passed. No application regression requiring a revert remained.

No dataset reset or destructive migration occurred. Verification added scan history and three fictional guest accounts. Secrets stayed out of browser code, Git and reports. RECORDING_CHECKLIST.md is the current concise rehearsal sequence.

Navigation followed the relevant Modern Web Guidance principle, “Use aria-current=\"page\" to identify the current page,” while retaining the existing working dialog and route behavior rather than replacing the navigation system.
