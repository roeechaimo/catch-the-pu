# Task Breakdown: `game-flow` ✅

---

| Field | Value |
| :---- | :---- |
| **Feature** | `game-flow` |
| **Document Type** | Atomic Task Breakdown |
| **Author** | Technical Lead |
| **Date** | 2026-10-10 |
| **Decomposes** | [`plan.md`](./plan.md) (roadmap) — must conform to [`design.md`](./design.md) and [`spec.md`](./spec.md) |
| **Process** | `.opencode/skills/task-breakdown/SKILL.md` |
| **Status** | Ready for assignment |

> **Rules of engagement**
>
> - A phase is **done** when every task in it has a passing Verification and `tsc --noEmit` is clean. Do not start a phase whose dependency isn't complete.
> - Every task is one concern, completable in a few hours, and verifiable by a concrete command or spec-tied acceptance check.
> - **Critical path** tasks block the feature. **Nice-to-have / stretch** tasks may be descoped without breaking any AC.
> - Requirement IDs in parentheses refer to `spec.md` (R-*, AC-*, NFR-*) and `design.md` (§).

## Critical path vs. nice-to-have

- **Critical path (must ship):** Phase A (bootstrap) → Phase B (machine + store, *including both exhaustiveness/dead-end proofs*) → Phase C (screens) → Phase D (timer + arbitration) → Phase F (E2E + QA gates + final AC pass). Phase E's *baseline* CSS animations are critical (AC-4), but the View Transitions enhancement is not.
- **Nice-to-have / stretch:** T-E4 (View Transitions API), actual asset-progress measurement on the loader (spec R-1.2 permits an indeterminate loop).

## Dependency order (summary)

```
A (scaffold) ─→ B (machine/store + proof tests) ─→ C (screens) ─→ D (timer/arbitration)
                                        │                            │
                                        └──────────→ E (animations) ←┘
                                                                     │
                                             F (E2E, audits, final AC verification)
```

---

## Phase A — Scaffolding (project bootstrap + RTL shell + routes)

> Goal: app boots at `/`, RTL is document-wide, and the `dispatch → transition → navigate` loop works end-to-end with placeholder screens. (Plan §3, Milestone A.)

### T-A1 — Bootstrap TanStack Start project with strict toolchain

- **Description:** Initialize the greenfield repo (plan §0): `package.json`, `tsconfig.json` (strict), `vite.config.ts` for TanStack Start + React + TailwindCSS. Add **dev-deps only**: `vitest`, `@playwright/test` (plus `happy-dom` for hook tests). Pin all versions in the first commit. Runtime dependencies must be exactly the locked stack — **zero new runtime deps** (design §6.2, plan §6.2). Satisfies NFR-7 (functional components / TECH_STACK compliance).
- **Verification:**
  - `npx tsc --noEmit` → clean.
  - `npx vitest run` → exits 0 (smoke test file may be empty/placeholder).
  - `npm run dev` → app boots at `/` without errors.
  - `node -e "const p=require('./package.json'); …"` → `dependencies` contains only locked-stack libs (no framer-motion, no gsap, no state-machine lib).

### T-A2 — Create the RTL document shell (`__root.tsx`)

- **Description:** Create `src/routes/__root.tsx`: HTML shell with `dir="rtl"` `lang="he"` **once at document level** (design §4.10), Tailwind import, Zustand provider context (vanilla store + React `useStore` binding, plan §2.5), install the router-adapter subscription + `syncFromRoute` history listener (stub until T-B11). Also create `src/styles/rtl/logical.css` documenting the physical `left/right/ml/mr` ban for this feature. Satisfies R-0.3, NFR-2.
- **Verification:**
  - Browser: `document.dir === 'rtl'` and `document.lang === 'he'` at `/`.
  - `npx tsc --noEmit` → clean.

### T-A3 — Create seven thin, screen-gated route files

- **Description:** Create `src/routes/index.tsx`, `info.tsx`, `levels.tsx`, `play.tsx`, `result.tsx`, `postgame.tsx`, `victory.tsx` per plan §1.2 / design §4.4. Each reads `screen` from the store and **gates rendering** (`if (screen !== expected) return <RedirectToLegal/>`), rendering only the matching (initially placeholder) screen component. No business logic, no `navigate()` calls — the FSM is the only navigation authority (design §3.1). `/play` hosts **both** `preGame` and `game` phases in one route; `/result` hosts the `postLevel` screen, `/postgame` the `postGame` screen, `/victory` the `victory` screen.
- **Verification:**
  - `npx tsc --noEmit` → clean.
  - Manually hitting `/levels` while the store says `screen='loading'` redirects to a legal screen.

### T-A4 — Create the store skeleton (FSM fields + `dispatch` shell)

- **Description:** Create `src/features/game-flow/store/game-flow.store.ts` with the `GameFlowState` FSM fields (`screen`, `phase`, `loadError`, `lastOutcome`, `currentLevel`, `strikesByLevel`, `round`) per plan §2.5, built via `zustand/vanilla` `createStore`. `dispatch` is a shell that runs a minimal transition lookup so routes compile; full logic lands in Phase B. Satisfies R-9.1.
- **Verification:** `npx tsc --noEmit` → clean; `npx vitest run` → 0 failures.

### T-A5 — Implement `InfoScreen` to prove the dispatch→transition→navigate loop

- **Description:** Create `src/features/game-flow/screens/InfoScreen.tsx`: short game description containing the **verbatim** instruction string (R-2.2) below/atop a primary **"התחל"** button (≥ 44×44 px, R-2.5) that **dispatches** `{ type: 'TAP_START' }` — never calls `navigate()`. Wire the minimal `info → levels` transition so the loop closes end-to-end. Build the Hebrew copy from a `buildRetryCopy(STRIKE_LIMIT)` helper (plan §6.7, risk #5) so code and copy cannot drift.
- **Verification:**
  - Unit test: rendered string **exactly equals** the R-2.2 verbatim text (character-for-character, Hebrew included).
  - Manual/`vitest`: clicking "התחל" dispatches `TAP_START` and the store's `screen` becomes `'levels'` (AC-2).
  - `npx tsc --noEmit` → clean.

---

## Phase B — Store + machine (the core, incl. non-negotiable proof tests)

> Goal: the entire design §4.4 transition table is executable, exhaustively typed, exhaustively unit-tested, and proven dead-end-free — **before any real UI is wired**. (Plan §3, Milestone B.)

### T-B1 — Define domain types and the 10-level `level-config.ts`

- **Description:** Create `src/features/game-flow/store/level-config.ts`: `LevelId`, `PieceCoord` (normalized 0–1), `LevelConfig` with `target` + `completionCondition: { type: 'collectAll'; target: number }` (per plan §2.1), `const STRIKE_LIMIT = 6` (shared by guard **and** Hebrew copy builder), and `LEVELS: readonly LevelConfig[]` with the **10 concrete levels** from spec §5.10 (targets 8/10/12/12/14/16/18/20/22/24; time limits 30 s for L1–L3, 20 s for L4–L10), plus helpers `getLevel(id)` and `isFinalLevel(id)` (level count derived **only** from `LEVELS.length`). Include a **deterministic** location generator that, given a level, yields exactly `target` normalized coords (a future level-content feature may supply richer layouts — the contract is "resolved once, at `startRound`", design §4.11).
- **Verification:**
  - Unit test: `LEVELS.length === 10`; each level's `target`/`timeLimitMs` matches spec §5.10; the generator returns exactly `target` coords per level; `isFinalLevel(10) === true`, `isFinalLevel(9) === false`; `getLevel` returns each level.
  - `npx tsc --noEmit` → clean.

### T-B2 — Define the `GameFlowEvent` discriminated union

- **Description:** Create `src/features/game-flow/machine/events.ts` with the exact `GameFlowEvent` union from plan §2.3 (`ASSETS_READY`, `LOAD_TIMEOUT`, `LOAD_RETRY`, `TAP_START`, `SELECT_LEVEL`, `INTRO_COMPLETE`, `ROUND_ENDED` **with snapshot payload** `remainingMs`/`collectedCount`, `RESULT_ACK`, `TAP_RESTART`, `TAP_EXIT`). Satisfies R-5.7, R-6.8 (snapshot frozen per design §4.5).
- **Verification:** `npx tsc --noEmit` → clean; a tiny type-level test (or `expectTypeOf` in Vitest) confirms `ROUND_ENDED` carries the payload.

### T-B3 — Implement pure guards in `guards.ts`

- **Description:** Create `src/features/game-flow/machine/guards.ts`: `isFinalLevel(levelId)`, `strikeLimitExceeded(strikes)` → `strikes > STRIKE_LIMIT` (resolved Q-2 / R-9.2 / design §4.9: 6 retries, the 7th failure ends the level attempts), `outcomeIs(outcome, want)`, and the `successWinsTie` policy hook (resolved Q-6 / R-5.8 — encoded **once** here so flipping it stays a one-line change, design §4.6). Named functions only — never inline booleans in the table (plan §2.4).
- **Verification:** `src/features/game-flow/machine/guards.test.ts`: `strikeLimitExceeded(6) === false`, `strikeLimitExceeded(7) === true`; `isFinalLevel(10) === true`, `isFinalLevel(9) === false` on the real 10-level config. `npx vitest run` → green.

### T-B4 — Implement the pure transition table (`transitions.ts`)

- **Description:** Create `src/features/game-flow/machine/transitions.ts`: the `TransitionTable` type (plan §2.4) and the full table implementing every row of design §4.4 — loading (ready/timeout/retry), info `TAP_START`, levels `SELECT_LEVEL` (guard: unlocked), preGame `INTRO_COMPLETE`, game `ROUND_ENDED` with **all four guard branches** (success-not-final → postLevel; success-final → victory; failure `strikes>6` → postGame; failure `strikes≤6` → postLevel + `INCREMENT_STRIKES`), postLevel `RESULT_ACK` → levels, postGame `TAP_RESTART`/`TAP_EXIT`, victory `TAP_RESTART`/`TAP_EXIT`. Declared with `satisfies TransitionTable`. Pure: returns `{ next, effects }` descriptors, no store/router access; illegal pairs → `{ next: null, effects: [] }` + dev `console.warn` (plan §4.1). Satisfies R-0.1, R-0.2, R-7.1–R-7.4, R-8.1a/b, R-8.2a/b, R-8.5–R-8.8.
- **Verification:** `npx tsc --noEmit` → clean; row-level unit checks (expanded exhaustively in T-B6).

### T-B5 — **[NON-NEGOTIABLE]** Compile-time exhaustiveness assertion

- **Description:** Implement the catch-all exhaustiveness assertion from plan §2.4 / §6.10: a helper type verifying every `(Screen, EventType)` pair is either present in the table or explicitly listed in an `AllowedIdlePairs` set (legal no-ops), ending in `type _AssertAll = AssertNever<MissingTransition>`. **Adding a Screen or an Event without updating the table must fail `tsc`.** This is the compile-time half of the dead-end guarantee (R-9.3 / AC-14); the runtime half is T-B7.
- **Verification:**
  - `npx tsc --noEmit` → clean with the assertion in place.
  - **Mutation check:** temporarily delete one table row (or add a dummy `Screen` member) → `tsc --noEmit` **must fail**; restore → clean again. Record this in the PR description.

### T-B6 — **[NON-NEGOTIABLE]** Exhaustive runtime expected-matrix test for the transition table

- **Description:** Write `src/features/game-flow/machine/transitions.test.ts` per plan §5.1: iterate **every** `Screen × EventType` pair and assert produced `next`/`effects` against an expected-matrix literal — a missing *or extra* row fails even if types were loosened (optional table entries can silently create dead-ends, plan §6.10). Cover all design §4.4 rows, illegal pairs → `next: null`, and all four `ROUND_ENDED` guard branches.
- **Verification:** `npx vitest run src/features/game-flow/machine/transitions.test.ts` → all pairs covered and green (assert matrix covers 8 screens × 10 events).

### T-B7 — **[NON-NEGOTIABLE]** Runtime dead-end audit test

- **Description:** Write the dead-end audit from plan §5.1 / §3-F: derive the reachable-screen graph from the transition table (start at `loading`, follow every `next !== null` edge, evaluating guard branches with permissive context so *both* sides of each guard are explored) and assert **every reachable screen has ≥ 1 outgoing row** (AC-14, R-9.3). This is the machine-checked half of "0 navigation dead-ends". Terminal screens (`postGame`, `victory`) each have two outgoing rows (`TAP_RESTART`, `TAP_EXIT`).
- **Verification:** `npx vitest run <dead-end audit>` → green; mutation check: point `victory → TAP_EXIT` at `null` → test **fails**; restore → green.

### T-B8 — Complete store actions (`dispatch`, `startRound`, `tick`, `settleRound`, `resetProgress`)

- **Description:** Finish `game-flow.store.ts` (plan §2.5, design §4.2, §4.6): `dispatch` runs `transition` → applies state patch → executes effects (**state first, navigation last**, plan §4.6 ordering rule); `startRound(levelId)` generates exactly `LEVELS[i].target` piece locations **once** and stores them on `round.pieceLocations` (continuity invariant source, R-4.6/R-5.4); `tick(deltaMs)` is a **no-op unless** `screen==='game' && phase==='playing' && round.status==='active'`; `settleRound(outcome)` implements the **write-once** five-step settlement (design §4.6 / plan §4.4); strike increment happens **only** on the `game → postLevel(failure)` transition (R-9.2, design §4.9); `resetProgress()` zeroes strikes + `currentLevel = 1` (R-8.4). Derived state (`strikeCount`, `isFinalLevel`, `Math.ceil(remainingMs/1000)`) is computed, never stored.
- **Verification:** `npx tsc --noEmit` clean; store unit tests (T-B9, T-B10) pass.

### T-B9 — Test `settleRound` write-once race and `tick` gating

- **Description:** In `src/features/game-flow/store/game-flow.store.test.ts` (plan §5.1): (a) call `settleRound('failure')` then `settleRound('success')` synchronously → outcome stays `'failure'`, exactly **one** `ROUND_ENDED` recorded, second is a warned no-op; (b) reverse order → `'success'` wins; (c) `tick` is a no-op outside `playing` (proves the intro can't burn countdown time, design §4.8); (d) strike increment fires exactly once per failed round; (e) `resetProgress` zeroes strikes and level. Satisfies R-5.6 / NFR-4 (exactly-one-outcome).
- **Verification:** `npx vitest run src/features/game-flow/store/game-flow.store.test.ts` → green.

### T-B10 — Test the continuity invariant at the data layer

- **Description:** Write `src/features/game-flow/store/continuity.test.ts` (plan §5.1): `startRound(id)` produces exactly `LEVELS[i].target` piece locations stored once on `round.pieceLocations`; reveal-index inputs on the pre-game side and render inputs on the game side resolve to the same coordinate. This is AC-5 proven at the data layer before any UI exists.
- **Verification:** `npx vitest run src/features/game-flow/store/continuity.test.ts` → green.

### T-B11 — Implement `router-adapter.ts` (navigate-on-change + history validation)

- **Description:** Create `src/features/game-flow/store/router-adapter.ts` (plan §2.6): subscribes to store `screen` changes and calls `router.navigate({ to, replace })` using the design §4.4 mapping — `replace: true` for `preGame/game → postLevel → levels` chains, `push` for entry screens; exposes `syncFromRoute(pathname)` redirecting illegal landings (e.g. `/play` while `screen` is not `preGame|game`, `/result` while `screen !== 'postLevel'`, `/postgame` while `screen !== 'postGame'`, `/victory` while `screen !== 'victory'` → `/levels`). It is the **only** module besides `routes/__root.tsx` importing `@tanstack/react-router` (plan §1.3). Satisfies risk #3 / NFR-1 (client-side only).
- **Verification:** `src/features/game-flow/store/router-adapter.test.ts` with a fake router: correct `to`/`replace` per screen change; `syncFromRoute('/play')` while `screen='levels'` redirects to `/levels`. `npx vitest run` → green.

**Phase B milestone:** table executable, exhaustively typed (T-B5), exhaustively tested (T-B6), proven dead-end-free (T-B7).

---

## Phase C — Per-screen components

> Goal: all 8 screens render with real Hebrew copy and correct RTL order, dispatching events only — never navigating. Build in flow order. (Plan §3, Milestone C. **Depends on Phase B.**)

### T-C1 — Implement `LoadingScreen`

- **Description:** `screens/LoadingScreen.tsx`: vertical order top→bottom = loader/progress → title **"תפוס את הקקי"** → dog-pooping image → trash-can image (R-1.1–R-1.5, AC-1); auto-dispatch `ASSETS_READY` on completion → Info (R-1.6); single timeout dispatching `LOAD_TIMEOUT` → visible error sub-state with **retry** button dispatching `LOAD_RETRY` — never an infinite loader (R-1.7, NFR-4). Indeterminate CSS-loop loader is acceptable (R-1.2); **no `Date.now()`/`window` reads during render** (SSR safety, plan §6.1 — start the timeout only in `useEffect` post-hydration).
- **Verification:**
  - Component test: DOM order loader → title → dog → trash (AC-1).
  - Test: `ASSETS_READY` dispatched on mount-complete; fake timers advance past timeout → error + retry visible; retry dispatches `LOAD_RETRY`.
  - `npx tsc --noEmit` → clean.

### T-C2 — Implement `LevelsScreen` + `LevelsRoadMap` + `YouAreHereMarker`

- **Description:** `screens/LevelsScreen.tsx` with `components/LevelsRoadMap.tsx` and `components/YouAreHereMarker.tsx`: a road with level numbers in ascending order (R-3.1, R-3.2); **"אתה כאן"** marker on `currentLevel`, level 1 on first entry, updating as progress advances (R-3.3, R-3.4, AC-3); **only the current level** is selectable and dispatches `SELECT_LEVEL` (R-3.5, R-3.6); completed vs locked levels visually distinguishable.
- **Verification:** Component tests: first render → marker on level 1 (AC-3); clicking current level dispatches `SELECT_LEVEL { levelId: currentLevel }`; clicking a future level dispatches **nothing**. `npx tsc --noEmit` clean.

### T-C3 — Implement `PlayField` + shared `PooPiece` + shared `TrashCan`

- **Description:** Create `components/PlayField.tsx` (position:relative container converting normalized 0–1 coords to px; exposes `getPixelRect`/`usePlayFieldMetrics` for the future gameplay feature, plan §4.5), `components/PooPiece.tsx` (absolute `left/top` percentages + `transform: translate(-50%,-50%)` centering — **documented exception** to the physical-`left` ban because it's direction-agnostic, plan §6.5), and `components/TrashCan.tsx` (single shared asset across Pre-game/Game/Post-Level, NFR-6). Exposes `children`/count slot for the collected-count display (R-5.2).
- **Verification:** Unit test: a `PieceCoord {x:0.5,y:0.5}` renders centered at 50%/50% of the container at both 375 px and 1280 px widths. `npx tsc --noEmit` clean.

### T-C4 — Implement `PreGameScreen` + `DogAnimation` orchestration

- **Description:** `screens/PreGameScreen.tsx` + `components/DogAnimation.tsx`: trash can at **bottom** (R-4.1); dog **walks in** and **poops** at `pieceLocations[i]` (reveal, not place — R-4.2, R-4.6); animation **runs to completion**, unskippable past location placement (R-4.3); on `animationend` show **"יאלה מתחילים"** (R-4.4), then a **single idempotent** `setTimeout(3000)` dispatching `INTRO_COMPLETE` → Game (R-4.5, resolved Q-4). Countdown must **not** start before `INTRO_COMPLETE` (design §4.8) — enforced by `tick`'s phase gate (T-B8). StrictMode-safe: clear-then-create (plan §6.4).
- **Verification:** Component tests with fake timers: `INTRO_COMPLETE` dispatched exactly once after text appears + 3000 ms; StrictMode double-mount → still once; text "יאלה מתחילים" present (AC-4). `npx tsc --noEmit` clean.

### T-C5 — Implement `GameScreen` HUD (container contract only)

- **Description:** `screens/GameScreen.tsx` + `components/CountdownTimer.tsx`: clock + countdown at **top** (R-5.3), trash can at **bottom** with live collected count starting at **"0"** (R-5.1, R-5.2, AC-6), renders the **same** `PooPiece` component from the same `round.pieceLocations` store field (R-5.4, AC-5). Play-field container + coordinate contract exposed for the gameplay feature — **no hit-testing, no drag physics, no scoring here** (risk #7, design scope boundary). Timer *hook* lands in Phase D; render `remainingMs` from the store for now.
- **Verification:** Component test: initial render → count `"0"`, `Math.ceil(remainingMs/1000)` seconds displayed; piece DOM elements' coordinates deep-match `round.pieceLocations`. `npx tsc --noEmit` clean.

### T-C6 — Implement `PostLevelScreen` (variant-driven)

- **Description:** `screens/PostLevelScreen.tsx`, single component with `variant: 'success' | 'failure'` from `lastOutcome`. Success: title **"הצלחת"** (R-6.1s) → clock with remaining time + **✓** next to it via flex row (logical auto-mirror, R-6.2s/R-6.3s) → collected count → trash can containing that same number (R-6.4s/R-6.5s). Failure: title **"נפסלת"** (R-6.1f) + **"x"** icon instead of ✓ (R-6.2f), identical otherwise (R-6.3f). Advance mechanism: a **single idempotent `setTimeout(3000)`** auto-dispatching `RESULT_ACK` after 3 s — **no user clicks, applied identically to both variants** (R-6.7, resolved Q-4). Reads only the frozen `resultSnapshot` (R-6.8). Satisfies AC-7, AC-8.
- **Verification:** Component tests (fake timers): success fixture → exact vertical order and `"הצלחת"` + ✓ (AC-7); failure fixture → `"נפסלת"` + x, same layout (AC-8); after 3000 ms `RESULT_ACK` dispatched exactly once; StrictMode double-mount → still once. `npx tsc --noEmit` clean.

### T-C7 — Implement `PostGameScreen` (loss) and `VictoryScreen` (win)

- **Description:** Two terminal screens sharing a presentational `TerminalScreen` layout (title → two buttons → poo face image, R-8.2/R-8.3/AC-12). `screens/PostGameScreen.tsx` = **loss**: title **"הפסדת"** + **sad** poo face (R-8.1a–R-8.4). `screens/VictoryScreen.tsx` = **win**: title **"ניצחת!"** + **happy** poo face (R-8.5–R-8.8, resolved Q-1/Q-3). Both expose buttons **"התחל מחדש"** → dispatch `TAP_RESTART` (R-8.2a) and **"סיים"** → dispatch `TAP_EXIT` (R-8.2b), both ≥ 44×44 px with accessible labels (NFR-5). Satisfies AC-10 (buttons), AC-11, AC-12.
- **Verification:** Component tests: DOM order title → buttons → face on both screens (AC-12); each button dispatches its event; loss shows sad face, win shows happy face with verbatim `"הפסדת"` / `"ניצחת!"` titles. `npx tsc --noEmit` clean.

**Phase C milestone:** all 8 screens (Loading, Info, Levels, Pre-Game, Game, Post-Level, Post-Game, Victory) render real Hebrew copy; `npx vitest run` + `npx tsc --noEmit` green.

---

## Phase D — Timer + round-end arbitration

> Goal: a round always resolves **exactly once** (R-5.6, NFR-4). (Plan §3, Milestone D.)

### T-D1 — Implement `useCountdown` hook

- **Description:** `hooks/useCountdown.ts` (plan §4.3): active only while `screen==='game' && phase==='playing'`; 250 ms `setInterval` → `tick(min(delta, remainingMs))`; **wall-clock correction on `visibilitychange → visible`** (single corrective `tick(elapsed)` — resolves background-tab throttling, risk #4); cleanup on unmount **and** on `phase` leaving `playing`; idempotent clear-then-create for StrictMode. No rAF (design §4.5). Satisfies R-5.3, R-5.6(a).
- **Verification:** `hooks/useCountdown.test.ts` (Vitest + happy-dom + fake timers): 250 ms cadence decrements the store; stops when phase flips to `roundEnd`; StrictMode double-invoke → **single** interval; simulated `visibilitychange` issues one corrective tick that can zero the timer. `npx vitest run` → green.

### T-D2 — Implement `useRoundEnd` arbitration funnel

- **Description:** `hooks/useRoundEnd.ts` (design §4.2/§4.6, plan §3-D): the **single** funnel watching (a) completion condition satisfied → `settleRound('success')` **checked first within the same effect pass**, (b) `remainingMs <= 0` → `settleRound('failure')` — encoding *success-wins-ties* deterministically (resolved Q-6 / R-5.8). Never navigates; never dispatches `ROUND_ENDED` directly (`settleRound` does that internally after winning the write-once race). Satisfies R-5.6, R-5.7.
- **Verification:** Unit test: both triggers firing in one pass → exactly one `settleRound` call, success wins; timer-only → failure; completion-only → success. `npx vitest run` → green.

### T-D3 — Wire settlement → `ROUND_ENDED` → navigation end-to-end

- **Description:** Connect GameScreen to `useCountdown` + `useRoundEnd`; verify `settleRound` internally dispatches `ROUND_ENDED` with the frozen snapshot, running T-B4's table (strike increment / final-level routing) and the T-B11 adapter navigation **after** all state patches (plan §4.6 ordering). Proves: round resolves exactly once, Post-Level mounts against settled state (no one-frame stale marker, plan §6.9).
- **Verification:** Store+hook integration test: simulate timer-zero → exactly one `ROUND_ENDED`, `screen==='postLevel'`, `resultSnapshot` frozen (later ticks don't change it); double-trigger race → single resolution (Milestone D). `npx vitest run` + `npx tsc --noEmit` → green.

---

## Phase E — Animations (compositor-only)

> Goal: pre-game sequence runs per design §4.8 with **zero JS animation loops**. (Plan §3, Milestone E.)

### T-E1 — Build the `DogAnimation` CSS keyframe timeline

- **Description:** CSS keyframe timeline in `components/DogAnimation.tsx`: entry via `transform: translate`, poop action via sprite/step keyframes; `will-change: transform` **only during the active window**, removed on `animationend` (memory hygiene). Animate **only `transform`/`opacity`** — never `top/left/width/height` (design §4.7 hard rules). No animation libraries (design §6.2). Satisfies R-4.2, AC-4.
- **Verification:** Component test: `animationend` on the dog element dispatches the show-text phase; `grep`/review confirms no animated `top/left/width/height` declarations; AC-4 visual check.

### T-E2 — Stagger `PooPiece` reveal via `animation-delay`

- **Description:** `PooPiece` reveal transition (`opacity`/`scale`) staggered purely by `animation-delay: calc(var(--i) * Xms)` — one CSS rule drives all pieces, **no per-piece JS timer** (design §4.7). Reveal index *i* corresponds to `pieceLocations[i]` (T-C4). Satisfies R-4.6, supports AC-5.
- **Verification:** Component test: piece *i* has `--i: i` and a computed nonzero delay; after animation, all pieces visible at their data coordinates. `npx vitest run` → green.

### T-E3 — Loading spinner keyframes + route cross-fade fallback

- **Description:** Indeterminate `@keyframes spin/pulse` loader in `LoadingScreen` (~0 JS, R-1.2); short CSS cross-fade on route mount as the transition fallback (NFR-1). All `transform`/`opacity` only.
- **Verification:** Loader animates (CSS computed style changes) with no JS per frame; visual pass at 375 px + 1280 px; `npx tsc --noEmit` clean.

### T-E4 — ~~View Transitions API route transitions~~ — **nice-to-have / stretch**

- **Description:** *(Optional — descoping breaks no AC.)* Enhance route transitions with the View Transitions API where supported, falling back to T-E3's cross-fade (design §4.7, plan §3-E). Guard behind feature detection; no JS animation framework.
- **Verification:** In a supporting browser, navigating Loading→Info shows a native transition; in a non-supporting browser the fallback plays; no console errors.

### T-E5 — Animation audit (Phase E gate)

- **Description:** Audit all feature CSS/animations (plan §3-E): only `transform`/`opacity` animated anywhere; `will-change` present only on the dog during its active window; zero animation libraries in `package.json` runtime deps. Also confirm `logical.css` contains the documented `PooPiece` `left/top` percentage exception (plan §6.5).
- **Verification:** Grep-based checklist over `src/` (no `animation:`/`transition:` on `top|left|width|height`); `npm ls` shows no motion libs; reviewer sign-off noted in PR.

---

## Phase F — Post-Level/terminal wiring + tests + QA gates

> Goal: all ACs demonstrable; ready for review against spec §7. (Plan §3, Milestone F.)

### T-F1 — Strike path end-to-end integration test

- **Description:** Integration test through store + machine: `game → ROUND_ENDED(failure) → strikes++` per failed round; when `strikes > 6` (STRIKE_LIMIT guard) the next failure routes to `postGame` (loss) instead of `postLevel` (design §4.9, R-8.1a, R-9.2, AC-10). Assert the intermediate failures ≤ 6 still route to `postLevel` and increment exactly once each.
- **Verification:** `npx vitest run` on the integration file → green: 7th failure → `postGame`; first 6 → `postLevel`. `npx tsc --noEmit` clean.

### T-F2 — Victory final-level path test

- **Description:** Integration test: `currentLevel = 10`, `ROUND_ENDED(success)` → routes directly to `victory` — **not** Levels (R-7.4, R-0.2b, resolved Q-1, AC-11); intermediate-level success → `postLevel` and `currentLevel` advances on exit (R-7.2).
- **Verification:** `npx vitest run` → green for both branches.

### T-F3 — Restart / exit semantics test

- **Description:** Store test for both terminal screens' buttons: `TAP_RESTART` → `resetProgress()` (strikes zeroed, `currentLevel = 1`, R-8.4) then Levels; `TAP_EXIT` → Info **without** resetting strikes/level (design §4.9). Applies identically to `postGame` (loss) and `victory` (win). Satisfies R-8.2a/b, AC-10.
- **Verification:** `npx vitest run` → green: restart clears state, exit preserves it.

### T-F4 — Playwright setup + happy-path E2E

- **Description:** Configure Playwright (plan §5.2) and write `e2e/flow-happy.spec.ts`: Loading → auto-Info → tap **"התחל"** → Levels (marker on 1) → tap level 1 → pre-game → game → success → Post-Level auto-advances (3 s) → Levels with marker on **2** (AC-1, AC-2, AC-3, AC-9). Include the dev-only `?test=1` timer override (1 s) per plan §5.2 — guarded, not a production feature.
- **Verification:** `npx playwright test e2e/flow-happy.spec.ts` → green at 375×667 and 1280×800.

### T-F5 — Continuity E2E (AC-5)

- **Description:** `e2e/continuity.spec.ts`: enter level 1 → after pre-game, capture `PooPiece` bounding boxes from the DOM → start round → assert Game-screen boxes match within **0.5 px** at 375×667 and 1280×800 (plan §5.2).
- **Verification:** `npx playwright test e2e/continuity.spec.ts` → green at both viewports.

### T-F6 — Dead-end E2E walkthrough (AC-14)

- **Description:** `e2e/dead-end.spec.ts`: table-driven walkthrough — for each screen, enumerate visible interactive elements and assert ≥1 yields a new legal screen; cover **both** Post-Level variants and **both** terminal screens (force success/failure and loss/win via the `?test=1` config + seeded `currentLevel`). Machine-level audit already exists (T-B7); this proves it in the browser including back-button behavior (`syncFromRoute`).
- **Verification:** `npx playwright test e2e/dead-end.spec.ts` → green; manual back-button probe into `/play` mid-round redirects to `/levels`.

### T-F7 — Strikes + final-level E2E

- **Description:** `e2e/strikes.spec.ts`: fail level 1 seven times with the 1 s timer override → **Post-Game (loss, "הפסדת", sad)** → tap **"התחל מחדש"** → Levels at level 1 → tap **"סיים"** → Info (AC-10). `e2e/final-level.spec.ts`: seed `currentLevel = 10`, succeed → **Victory ("ניצחת!", happy)** (AC-11).
- **Verification:** `npx playwright test e2e/strikes.spec.ts e2e/final-level.spec.ts` → green.

### T-F8 — RTL E2E + manual RTL QA (AC-13)

- **Description:** `e2e/rtl.spec.ts`: assert `document.dir === 'rtl'`; ✓/x sits on the expected side of the clock (flex auto-mirror); **no horizontal overflow** on any screen at 375 px. Manual pass at **375 px + 1440 px** with real Hebrew strings in situ (not placeholders) on all 8 screens, checking clipping/mirroring per design §4.10 (NFR-2, NFR-3, AC-13). Verify no physical `left/right/ml/mr` utilities in feature code (the `PooPiece` documented exception aside).
- **Verification:** `npx playwright test e2e/rtl.spec.ts` → green; manual QA checklist signed off in the PR.

### T-F9 — **Final verification against spec §7 acceptance criteria**

- **Description:** Walk **every** acceptance criterion AC-1 → AC-14 in spec §7 and demonstrate each with evidence (unit test name, E2E spec name, or screenshot/manual note). Confirm cross-cutting items: zero new runtime deps (design §6.2), `tsc --noEmit` clean, `vitest run` green, `playwright run` green, both non-negotiable proofs (T-B5 compile-time, T-B7 runtime) present and mutation-checked, and every resolved open question (Q-1…Q-6, spec §8) implemented as a constant/behavior — **no leftover provisional flags**.
- **Verification:** Completed AC-1…AC-14 checklist table committed to the PR description with a link/command per AC; all commands green:
  - `npx tsc --noEmit`
  - `npx vitest run`
  - `npx playwright test`

---

## Traceability matrix (quick reference)

| Plan phase | Tasks | Key ACs covered |
| :--------- | :---- | :-------------- |
| A — Scaffolding | T-A1…T-A5 | AC-2 (partial), NFR-2/7 |
| B — Store + machine | T-B1…T-B11 | AC-9 (logic), AC-14 (T-B7), AC-5 (T-B10 data layer), R-9.1/9.2/9.3 |
| C — Screens | T-C1…T-C7 | AC-1, AC-3, AC-4, AC-6, AC-7, AC-8, AC-11, AC-12 |
| D — Timer + arbitration | T-D1…T-D3 | R-5.6 / NFR-4 (exactly-one), AC-6 |
| E — Animations | T-E1…T-E5 *(T-E4 stretch)* | AC-4, AC-5 (visual), NFR-1 |
| F — Wiring + tests + QA | T-F1…T-F9 | AC-10, AC-11, AC-13, AC-14, **all ACs in T-F9** |

---

*End of task breakdown — feature `game-flow`. Non-negotiables: **T-B5** (compile-time exhaustiveness), **T-B6** (runtime matrix), **T-B7** (dead-end audit), **T-F9** (final spec §7 verification).*
