# Catch the Pu · תפוס את הקקי

Catch the Pu is a Hebrew, right-to-left browser game. Race the countdown to clean up after the dog across 12 levels. Play with touch, a mouse, or a keyboard.

## How to play

1. Choose **התחל** (Start) and select the highlighted level on the map.
2. Watch where the dog leaves each piece. Once the countdown starts, drag the pieces into the trash can. With a keyboard, use Tab to focus a piece and Enter or Space to collect it.
3. Collect every piece before time runs out. Clear all 12 levels to win. Each level allows five attempts.

## Run locally

Use Node.js 24 and npm. From the repository root, install the locked dependencies and start the development server.

```sh
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Local gameplay needs no environment variables or Firebase credentials.

## Build and test

```sh
npm run typecheck
npm test
npm run build
```

Install Playwright's Chromium browser once, then run the end-to-end suite. Playwright starts the dev server on port 5173 or reuses one already running there.

```sh
npx playwright install chromium
npm run e2e
```

## Project layout

- [`src/routes/`](src/routes/) contains the TanStack route entry points.
- [`src/features/game-flow/`](src/features/game-flow/) contains the gameplay logic, screens, Hebrew copy, and artwork.
- [`src/styles/`](src/styles/) contains shared styles and RTL layout guidance.
- [`e2e/`](e2e/) contains browser tests for mobile and desktop layouts.
- [`features/game-flow/`](features/game-flow/) contains the gameplay specification and design history.

## Preview and deploy on Firebase Hosting

The scripts use a pinned Firebase CLI version. npm downloads it on first use.

Build and serve the production site locally with the Firebase Hosting emulator.

```sh
npm run preview
```

Open [http://localhost:5002](http://localhost:5002). The emulator uses a demo project and works without signing in. After editing the game, stop the emulator with Ctrl+C and rerun the command to rebuild.

To publish to the live `catch-the-poo` project, sign in with a Firebase account that has deploy access and run the deployment script. The script rebuilds the site and publishes Firebase Hosting only.

```sh
npm run firebase -- login
npm run deploy
```

See [TECH_STACK.md](TECH_STACK.md#build-and-hosting) for the build output and route fallback.

## Contributing

Start with [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) for gameplay rules and [TECH_STACK.md](TECH_STACK.md) for architecture and tooling. [AGENTS.md](AGENTS.md) covers repository conventions and verification.
