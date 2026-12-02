# GABAY Campus Map

GABAY is a campus navigation prototype for Bicol University Polangui Campus. The current map, directory, walking directions, and floor-plan schematics use data bundled with the app. Some floor-plan regions are placeholders awaiting campus verification. The prototype runs without a Gemini API key.

## Run locally

Use Node.js 24.22.2 or a newer Node.js 24 release. Node.js 24.22.2 and npm 12.2.3 were used to test this setup. If you use nvm, `nvm install` and `nvm use` select the version in `.nvmrc`.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:3000`). The server listens locally by default. For a hosted preview that requires network access, explicitly run `npm run dev -- --host 0.0.0.0`.

Use `npm ci` for a fresh setup using the versions in `package-lock.json`. After intentionally changing dependencies, run `npm install` and review the manifest and lockfile together.

## Check and build

```sh
npm run lint
npm run build
npm run preview
```

`lint` runs TypeScript checking with `tsc --noEmit`. The production build goes into `dist/`, and `preview` serves that build locally. GitHub Actions runs installation, type checking, and build checks for pushes to `develop` and pull requests targeting it.

## Campus data status

Walking routes are illustrative. Building entrances, physical pathways, and floor plans need institutional or on-site verification before the map can be used for campus wayfinding. Three Lounge shapes share one destination and route to the same access point in the prototype. The correct access point for each Lounge still needs to be confirmed.

## Classroom pilot

Search for Computer Studies Department, open its building view, and select **1F West Wing A** on the first floor. **Demo Room 101** is synthetic and its schematic association needs campus verification. Its schedule is unconfigured and its availability is unknown. Run the room data checks with `node --test tests/rooms.test.mjs`.
