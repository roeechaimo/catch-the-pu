# Technical stack

Catch the Pu is a single TanStack Start application configured as a static SPA. Gameplay, navigation, and session state run in the browser.

## Runtime and tooling

- **Node.js 24 and npm** for local development. Use `npm ci` to install the versions in [package-lock.json](package-lock.json).
- **React and TypeScript** for functional components and typed gameplay state. [tsconfig.json](tsconfig.json) enables strict checking and `noUncheckedIndexedAccess`.
- **TanStack Start, TanStack Router, and Vite** for file-based routing, the development server, and production builds. Edit route files in [`src/routes/`](src/routes/) and let TanStack regenerate `src/routeTree.gen.ts`.
- **Tailwind CSS and CSS** for layout, shared game styles, and component animation. See [the RTL stylesheet](src/styles/rtl/logical.css) for logical properties and why playfield positions use physical coordinates.
- **Vitest and happy-dom** for logic and component tests. **Playwright** covers browser flows in Chromium with mobile and desktop viewport profiles. See [README.md](README.md#build-and-test) for commands.

See [package.json](package.json) for declared dependencies and scripts. The lockfile records resolved versions.

## Gameplay architecture

| Area | Owner |
| --- | --- |
| Legal screen transitions and their effects | [Transition table and guards](src/features/game-flow/machine/) |
| In-memory session, active round, and settled result | [Zustand store](src/features/game-flow/store/game-flow.store.ts) |
| Level targets, time limits, attempt limit, and deterministic piece positions | [Level configuration](src/features/game-flow/store/level-config.ts) |
| Store-driven navigation, browser history, and route reconciliation | [Router adapter](src/features/game-flow/store/router-adapter.ts) and [root route](src/routes/__root.tsx) |
| Countdown and round settlement triggers | [Gameplay hooks](src/features/game-flow/hooks/) |
| Screen rendering, pointer and keyboard controls, and game art | [Screens](src/features/game-flow/screens/), [components](src/features/game-flow/components/), and [art](src/features/game-flow/art/) |

The root route creates a vanilla Zustand store and provides it through React context. Screens dispatch typed events. The store applies effects from the transition table, and the router adapter reflects the resulting screen in the URL. Pre-game and active play share `/play` and read the same piece coordinates from the round. The result screen reads the stored settlement snapshot.

## Build and hosting

[`vite.config.ts`](vite.config.ts) enables TanStack Start SPA mode. `npm run build` produces the static client files in `dist/client`. [`firebase.json`](firebase.json) serves that directory and rewrites unmatched paths to `/_shell.html` so the client router can reconcile the URL with session state.

The app uses Firebase Hosting for static delivery. The Firebase client SDK is listed in `package.json` and has no imports in the game source. Session state lives in memory, and local gameplay requires no backend or database.

`npm run preview` rebuilds the site and serves it with the Firebase Hosting emulator on port 5002. `npm run deploy` rebuilds and publishes Hosting to the `default` project alias in [`.firebaserc`](.firebaserc). Both use the pinned Firebase CLI version in `package.json`. See the [README](README.md#preview-and-deploy-on-firebase-hosting) for usage.
