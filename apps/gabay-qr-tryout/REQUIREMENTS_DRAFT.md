# Hardware and software requirements — evidence-based draft

These are functional requirements and tested configurations, not invented minimum hardware specifications. No minimum RAM, processor speed or OS version has been established. The reviewed welcome, bounded maps and final focused pass are published at https://gabay-qr-tryout.onrender.com/ as revision 355359c.

## Ordinary signed-in users

| Requirement | Evidence / limit |
|---|---|
| Desktop, laptop or phone with a browser that can run this JavaScript application, render SVG maps, and use cookies and network requests | Local automated Chrome 158.0.8127.108 on the Windows workstation passed the recorded journeys. This is a tested version, not a claimed minimum browser version. The final deployed revision was also browser-tested at desktop, 360 and 390 px. No installation of a native GABAY app is required. |
| Valid active account, or guest registration followed by administrator approval for campus features | Credential sign-in tested for student, faculty and admin. Approved and pending guest views reviewed. Pending guest remains limited to its profile/approval state. Cookies preserve server sessions; old password-free sessions require a fresh sign-in once. |
| Internet connection to the hosted app and shared backend | Real Render Postgres was used even for local tests. Two isolated sessions received campus/room updates without manual refresh. No offline workflow is supported; connection/stale feedback does not mean an offline event was saved. |
| Suitable display and normal page scrolling | Tested current map build at 1440×1000, 360×800 and 390×844 CSS pixels; orientation swaps 1000×1440, 800×360 and 844×390. Earlier welcome checks also covered 360×568 and 390×844. These are viewport tests, not physical-phone certifications. Keyboard selection/fit and bounded zoom passed. |
| Camera permission is not required for browsing | Browsing and scanner operation are separate. Physical-phone keyboard/native browser zoom still need device checks. A previous local welcome check used 200% CSS zoom and reduced-height simulation, not a real phone keyboard. |

## Camera-scanner operators

- Currently require the private admin account and an enabled grant for the explicit station. Guardhouse, office and classroom are scanner purposes, not separate implemented account roles. A student/faculty account cannot operate a scanner.
- Need a camera usable by the browser, an HTTPS page (localhost is a development exception), explicit camera permission, usable lighting/focus and a legible fictional QR. HTTPS/permission requirements follow [MDN getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia). No camera resolution or performance minimum has been measured.
- Need connectivity to validate/save events. Keep success or unconfirmed/failure feedback visible. A static QR can be copied and records an event, not continuous physical presence.
- Browser-camera evidence from the earlier HTTPS tryout: generated video containing a real QR passed the app decoder, held-code duplicate prevention, rearm, denied permission, stopped-track cleanup and safe response retry. This was synthetic video on Windows Chrome, not a real camera.
- Current local two-session test used simulated QR API submissions with the existing shared database. Roberto / ECB 201 guardhouse entry → classroom check-in → campus exit updated the observer UI and closed the room-use session. Evidence: QR_REHEARSAL_EVIDENCE.json; it does not claim a physical-camera result.
- User-reported physical result: Samsung A12, guardhouse entry and exit passed with immediate observed faculty updates. OS version and browser/version not remembered; classroom camera check-in untested. This is a reported device result, not an independently observed compatibility certification.
- Remaining checks: collect Samsung A12 OS/browser details; physical classroom/office scans; invalid and repeated QR handling; allow/deny permission; camera choice/restart; portrait/landscape; phone keyboard and browser zoom; additional Android browsers and iOS/Safari if those devices will be used. Do not infer support for those untested platforms.

## Hosting and maintenance

| Component | Current observed setup / operational need |
|---|---|
| Application server | Existing Render GABAY staging web service, Node.js 24.22.2; Express serves API and built frontend from one origin. Keep health check, direct-link fallback, TLS and existing private environment variables. |
| Shared persistence | Dedicated existing Render Postgres 18 database. Preserve it and its records on redeploy; do not use browser storage or ephemeral web-service files for shared state. Same-region service uses the existing private database connection. No new service or database is proposed. |
| Build/runtime packages | Current local installed versions: React 19.3.1, Vite 8.4.1, Express 4.22.3, pg 8.23.1. Use the committed Bun lockfile for deployment installation; local observed versions describe this test environment, not an instruction to upgrade dependencies. Existing tsx is needed at runtime; retain the established build installation command. |
| Secrets | DATABASE_URL and private admin credential remain server-side. Reports and recordings contain no password or database URL. Preserve Render environment settings; no auth-provider change is proposed. |
| Free hosting | Render documents idle sleep after 15 minutes and about a minute to wake. Free Postgres expires 30 days after creation. Previously provisioned database expiry is January 7, 2027 about 03:35 Asia/Taipei; confirm/export before expiry. Quotas apply. See [Render free-service documentation](https://render.com/docs/free). No plan/cost change was made. |
| Verification | Local typecheck/build and 27 server tests passed. Final live checks passed for authenticated roles, scoped guest data, room selection, registration/approval/pass/logout, the presentation journey and two-session QR updates. Prior full gesture automation is reused because the gesture controller did not change in the final pass. |

## Scope limitations

The map provides graph-based approximate walking guidance, not verified real-world accessibility/safety instructions. Guardhouse has no walking graph route; Administration → CSD is the repeatable mapped scenario. Only CSD has interactive indoor plans; other buildings retain their identity and an unmapped notice. Centered zoom is 100–175%; Fit reveals edge locations. Guest API read scope is now restricted to permitted navigation and own account/pass/presence; pending guests retain their approval restriction. Multi-instance deployment/scaling and a wider physical-device matrix have not been tested.

## Finalization evidence update ? December 8, 2026

User-reported physical bounded map gestures feel right; the map-test device/browser details were not confirmed. Samsung A12 guardhouse entry/exit remains a separate user-reported pass, with OS/browser versions unknown. Physical classroom scanning remains untested. No new hardware minimum, browser compatibility floor, RAM, CPU or OS requirement is inferred. The final live QR check used two isolated browser sessions and real shared Postgres, with simulated authorized submissions; it does not add physical-camera evidence.
