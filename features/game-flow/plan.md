# Implementation Plan: `game-flow` 🗺️

---

| Field | Value |
| :---- | :---- |
| **Feature** | `game-flow` |
| **Document Type** | Technical Implementation Plan (roadmap for the implementer) |
| **Author** | Senior Architect |
| **Date** | 2026-10-10 |
| **Implements** | [`design.md`](./design.md) (approved) — must not contradict it |
| **Source of Truth** | [`spec.md`](./spec.md) · `TECH_STACK.md` · `AGENTS.md` |
| **Status** | Ready for implementation |

> **Scope note:** This plan is the *how-to-build* roadmap. Where it adds detail beyond the design (type shapes, module contracts, ordering), the design still governs architectural decisions; where they appear to conflict, raise it rather than improvising.

---

## 0. Repo baseline (verified)

The repository is currently **greenfield**: there is **no `src/`, no `package.json`, no router, no test runner** — only docs (`AGENTS.md`, `TECH_STACK.md`, `PROJECT_CONTEXT.md`), `.opencode/`, `.cursor/`, and `features/`. Therefore **Phase A includes bootstrapping the TanStack Start project itself**, after which the layout matches design §4.1 exactly. All paths below are relative to the project root.

---

## 1. Architecture summary & module layout

### 1.1 Architectural stance (one paragraph)

A **hybrid FSM-over-routes** architecture: TanStack Start file-based routes own URLs, code-splitting, and SSR of the entry screens, but a **pure, exhaustively-typed transition function** layered over a **single root Zustand store** is the *only* authority on which screen is legal and the only caller of `navigate` (via an injected router adapter). Screens are thin functional subscribers that dispatch events; they never navigate. All game truth — screen, phase, strikes, round data, piece coordinates — lives in the store, which stays router-agnostic and unit-testable with zero runtime dependencies beyond the locked stack.

### 1.2 Module layout (mirrors design §4.1)

```
src/
├── routes/                          # TanStack Start file-based routes (thin gates)
│   ├── __root.tsx                   # HTML shell: dir="rtl" lang="he", store provider, FSM↔router sync
│   ├── index.tsx                    # → LoadingScreen (entry)
│   ├── info.tsx
│   ├── levels.tsx
│   ├── play.tsx                     # Pre-game + Game in ONE route (phase-gated)
│   ├── result.tsx                   # Post-Level (outcome) screen
│   ├── postgame.tsx                 # Loss terminal — "הפסדת"
│   └── victory.tsx                  # Win terminal — "ניצחת!"
├── features/game-flow/
│   ├── machine/
│   │   ├── events.ts                # GameFlowEvent discriminated union
│   │   ├── transitions.ts           # Pure transition table (`satisfies`-checked)
│   │   └── guards.ts                # isFinalLevel, attemptLimitReached, outcome guards
│   ├── store/
│   │   ├── game-flow.store.ts       # Single root Zustand store (create<T> + actions)
│   │   ├── level-config.ts          # Level contract — 12 levels (spec §5.10)
│   │   └── router-adapter.ts        # Subscribes store→router.navigate; history validation
│   ├── screens/
│   │   ├── LoadingScreen.tsx
│   │   ├── InfoScreen.tsx
│   │   ├── LevelsScreen.tsx
│   │   ├── PreGameScreen.tsx        # renders when phase='preGame' inside /play
│   │   ├── GameScreen.tsx           # renders when phase='game' inside /play
│   │   ├── PostLevelScreen.tsx      # variant prop: success | failure — "הצלחת"/"נפסלת"
│   │   ├── PostGameScreen.tsx       # loss terminal — "הפסדת", sad poo face
│   │   └── VictoryScreen.tsx        # win terminal — "ניצחת!", happy poo face
│   ├── components/
│   │   ├── TrashCan.tsx             # shared asset (NFR-6) — identical across screens
│   │   ├── CountdownTimer.tsx
│   │   ├── PooPiece.tsx             # shared Pre-game/Game — continuity by construction
│   │   ├── DogAnimation.tsx
│   │   ├── LevelsRoadMap.tsx
│   │   ├── YouAreHereMarker.tsx
│   │   └── PlayField.tsx            # normalized-coordinate container (0–1 → px)
│   └── hooks/
│       ├── useCountdown.ts          # 250 ms setInterval → store.tick
│       └── useRoundEnd.ts           # arbitration funnel (timer + completion → settleRound)
├── styles/
│   └── rtl/logical.css              # logical-property helpers/bans (if any custom CSS)
└── test/                            # unit tests co-located or under here (see §5)
```

### 1.3 Dependency direction (enforced)

```
routes/ → screens/ → components/ + hooks/ → store/ → machine/ → level-config
                \______________________________________^
router-adapter.ts is the ONLY module importing @tanstack/react-router besides routes/
```

`machine/` and `store/` never import from `screens/`, `routes/`, or the router. This keeps the FSM a pure function testable in plain Vitest with no DOM.

---

## 2. Data model & store shape

### 2.1 Core domain types (`store/level-config.ts`)

```ts
type LevelId = number;                       // 1-based

interface PieceCoord {                        // NORMALIZED 0–1 relative to play field
  readonly id: string;
  readonly x: number;                         // 0..1 of container width
  readonly y: number;                         // 0..1 of container height
}

interface LevelConfig {
  readonly id: LevelId;
  readonly timeLimitMs: number;               // spec §5.10: 30_000 for L1–3, 20_000 for L4–10, 16_000 for L11–12
  readonly target: number;                    // poo pieces to collect to pass (spec §5.10)
  readonly completionCondition: { readonly type: 'collectAll'; readonly target: number };
}

const MAX_ATTEMPTS_PER_LEVEL = 5;                       // shared by guard AND Hebrew copy builder (risk #5)
```

- Export `LEVELS: readonly LevelConfig[]` with the **12 levels fixed by spec §5.10** (targets 8/10/12/12/14/16/18/20/22/24/24/26; times 30s for L1–3, 20s for L4–10, 16s for L11–12) and helpers `getLevel(id)`, `isFinalLevel(id)` — level count derived **only** from `LEVELS.length` (12).
- `completionCondition` (`collectAll`) is consumed by the round-end watcher (Phase D: success when `collectedCount` reaches `target`). `startRound` generates exactly `target` normalized `pieceLocations`.
- Representative level-config snippet (values from spec §5.10):

  ```ts
  const LEVELS = [
    { id: 1,  timeLimitMs: 30_000, target: 8,  completionCondition: { type: 'collectAll', target: 8  } },
    { id: 2,  timeLimitMs: 30_000, target: 10, completionCondition: { type: 'collectAll', target: 10 } },
    { id: 3,  timeLimitMs: 30_000, target: 12, completionCondition: { type: 'collectAll', target: 12 } },
    { id: 4,  timeLimitMs: 20_000, target: 12, completionCondition: { type: 'collectAll', target: 12 } },
    /* … 5–10 (14/16/18/20/22/24 at 20 s) … */
    { id: 11, timeLimitMs: 16_000, target: 24, completionCondition: { type: 'collectAll', target: 24 } },
    { id: 12, timeLimitMs: 16_000, target: 26, completionCondition: { type: 'collectAll', target: 26 } },
  ] satisfies readonly LevelConfig[];
  ```

### 2.2 FSM screen & phase

```ts
type Screen = 'loading' | 'info' | 'levels' | 'preGame' | 'game' | 'postLevel' | 'postGame' | 'victory';
type Phase  = 'idle' | 'playing' | 'roundEnd' | 'transitioning';
type Outcome = 'success' | 'failure';
```

Route↔screen mapping is fixed by design §4.4: `/`=loading, `/info`, `/levels`, `/play`={preGame,game}, `/result`=postLevel, `/postgame`=postGame (loss), `/victory`=victory (win).

### 2.3 Event discriminated union (`machine/events.ts`)

```ts
type GameFlowEvent =
  | { readonly type: 'ASSETS_READY' }
  | { readonly type: 'LOAD_TIMEOUT' }
  | { readonly type: 'LOAD_RETRY' }
  | { readonly type: 'TAP_START' }                                  // Info "התחל"
  | { readonly type: 'SELECT_LEVEL'; readonly levelId: LevelId }
  | { readonly type: 'INTRO_COMPLETE' }                             // pre-game → game
  | { readonly type: 'ROUND_ENDED'; readonly outcome: Outcome; readonly remainingMs: number; readonly collectedCount: number }
  | { readonly type: 'RESULT_ACK' }                                 // auto-timer only (3 s, Q-4 — no clicks)
  | { readonly type: 'TAP_RESTART' }
  | { readonly type: 'TAP_EXIT' };
```

`ROUND_ENDED` carries a **snapshot payload** (`remainingMs`, `collectedCount`) at settlement so the Post-Level screen renders frozen values (design §4.5, step 4).

### 2.4 Transition-table type (exhaustiveness by construction — `machine/transitions.ts`)

```ts
interface TransitionContext {
  readonly currentLevel: LevelId;
  readonly strikesForCurrent: number;    // derived: strikesByLevel[currentLevel] ?? 0
  readonly isFinal: boolean;
}

interface TransitionResult {
  readonly next: Screen | null;          // null = no-op (e.g. LOAD_TIMEOUT while already in error sub-state)
  readonly effects: readonly GameFlowEvent-EFFECT[];   // typed side-effect descriptors, see §4.1
}

type TransitionTable = {
  readonly [S in Screen]: {
    readonly [E in GameFlowEvent['type']]?:
      (ev: Extract<GameFlowEvent, { type: E }>, ctx: TransitionContext) => TransitionResult;
  };
};
```

Key enforcement points:

- The table object is declared with `satisfies TransitionTable`.
- A **catch-all exhaustiveness assertion** compiles the *full* product: `type _AssertAll = AssertNever<MissingTransition>` — concretely, a helper type that verifies every `(Screen, EventType)` pair is either present in the table or explicitly listed in an `AllowedIdlePairs` set (the legal no-ops, e.g. `RESULT_ACK` outside `postLevel`). **Adding a Screen or an Event without updating the table must fail `tsc`.**
- Guards live in `guards.ts` as pure functions taking `(state, ev)` → boolean, referenced by name inside table entries — never inline boolean expressions — so the tie-break policy (success-wins) and `MAX_ATTEMPTS_PER_LEVEL` boundary are one-line changes.

### 2.5 Root Zustand store (`store/game-flow.store.ts`)

```ts
interface GameFlowState {
  // FSM
  screen: Screen;
  phase: Phase;
  loadError: boolean;                      // loading sub-state (R-1.7)
  lastOutcome: Outcome | null;

  // Progress
  currentLevel: LevelId;
  strikesByLevel: Record<LevelId, number>;

  // Active round (null outside preGame/game/postLevel)
  round: {
    levelId: LevelId;
    pieceLocations: readonly PieceCoord[];  // ← continuity invariant source
    collectedCount: number;
    remainingMs: number;
    status: 'preGame' | 'active' | 'settled';
    outcome: Outcome | null;                // write-once
    resultSnapshot: { remainingMs: number; collectedCount: number } | null;
  } | null;

  // Actions (the only mutators)
  dispatch(ev: GameFlowEvent): void;
  startRound(levelId: LevelId): void;
  tick(deltaMs: number): void;
  collectPiece(pieceId: string): void;
  settleRound(outcome: Outcome): void;      // write-once funnel
  resetProgress(): void;
  syncFromRoute(pathname: string): void;    // back-button/deep-link validation (risk #3)
}
```

Design rules to hold during implementation:

- **Derived, never stored:** `strikeCount`, `isFinalLevel`, displayed seconds (`Math.ceil(remainingMs/1000)`).
- **Narrow selectors everywhere:** `useGameFlow(s => s.round?.collectedCount)` — no whole-store subscriptions in components.
- **`tick()` is gated:** no-op unless `screen === 'game' && phase === 'playing' && round?.status === 'active'` — this is what guarantees the countdown never burns time during the unskippable intro (design §4.8).
- Store is created via vanilla `createStore` from `zustand/vanilla`, with a React binding (`useStore`) provided once in `__root.tsx` — this lets unit tests drive the store without React.

### 2.6 Router adapter (`store/router-adapter.ts`)

- Subscribes to the store; on `screen` change, calls `router.navigate({ to, replace })` using the §4.4 mapping. `replace: true` for `game → postLevel → levels/postGame/victory` chains to avoid history spam; `push` for entry screens.
- Exposes `syncFromRoute(pathname)`: if the URL targets `/play` while `screen` is neither `preGame` nor `game`, or `/result` while `screen !== 'postLevel'`, or `/postgame` while `screen !== 'postGame'`, or `/victory` while `screen !== 'victory'`, redirect to `/levels`. Restore `/result` if a settled result is still active.
- This module is the **only** place (besides `routes/__root.tsx`) that touches the router — the store stays router-agnostic.

---

## 3. Implementation order / phases

> Rule: a phase is "done" when its files exist, its tests pass, and `tsc --noEmit` is clean. Do not start a phase whose dependency isn't complete.

### Phase A — Scaffolding (project bootstrap + RTL shell + routes)

| File | Responsibility |
| :--- | :------------- |
| `package.json`, `tsconfig.json`, `vite.config.ts` | Initialize TanStack Start + TypeScript strict + TailwindCSS. Dev-deps only: `vitest`, `@playwright/test`. **Zero new runtime deps** (design §6.2). |
| `src/routes/__root.tsx` | HTML shell with `dir="rtl"` `lang="he"` **once at document level**; Tailwind import; mounts the Zustand provider context + installs the router adapter + `syncFromRoute` history listener. |
| `src/routes/index.tsx`, `info.tsx`, `levels.tsx`, `play.tsx`, `result.tsx`, `postgame.tsx`, `victory.tsx` | One thin file each: reads `screen` from store, **gates rendering** (`if (screen !== expected) return <RedirectToLegal/>`), renders the matching screen component. No business logic, no `navigate()` calls. |
| `src/styles/rtl/logical.css` | Any non-Tailwind logical-property helpers; document the `left/right/ml/mr` ban. |
| `src/features/game-flow/store/game-flow.store.ts` (initial slice) | Store skeleton with FSM fields + `dispatch` shell so routes compile. |
| `src/features/game-flow/screens/InfoScreen.tsx` (first real screen) | Verbatim Hebrew string (R-2.2) + "התחל" button dispatching `TAP_START`; proves the dispatch→transition→navigate loop end-to-end. |

**Milestone A:** app boots at `/`, RTL is document-wide, clicking "התחל" on Info reaches Levels via FSM (even with placeholder screens).

### Phase B — Store + machine (the core)

| File | Responsibility |
| :--- | :------------- |
| `src/features/game-flow/machine/events.ts` | `GameFlowEvent` union (§2.3). |
| `src/features/game-flow/machine/guards.ts` | `isFinalLevel`, `attemptLimitReached(strikes)` (`> MAX_ATTEMPTS_PER_LEVEL`), `successWinsTie` policy hook. |
| `src/features/game-flow/machine/transitions.ts` | Full transition table per design §4.4 + exhaustiveness assertion (§2.4). Side effects expressed as descriptors executed by `dispatch`. |
| `src/features/game-flow/store/game-flow.store.ts` | Complete all actions: `dispatch` runs table → applies state + effects; `startRound` generates/copies `pieceLocations` from `level-config`; `resetProgress`; strike increment **only** on the `game → postLevel(failure)` transition; `settleRound` write-once. |
| `src/features/game-flow/store/level-config.ts` | 12 concrete levels per spec §5.10 (targets + time limits) with a deterministic location generator producing exactly `target` normalized coords. |
| `src/features/game-flow/store/router-adapter.ts` | Navigate-on-screen-change + `syncFromRoute`. |
| Tests: `src/features/game-flow/machine/transitions.test.ts`, `.../store/game-flow.store.test.ts` | See §5. |

**Milestone B:** the entire §4.4 transition table is executable and exhaustively unit-tested; `dispatch` is the sole mutation entry.

### Phase C — Per-screen components

Build in flow order; each screen is presentational + store-subscribing (dispatch only, never navigate):

| File | Notes |
| :--- | :---- |
| `screens/LoadingScreen.tsx` | Vertical order: loader (progress from image decoding) → "תפוס את הקקי" → dog image → trash-can image; auto-dispatch `ASSETS_READY`; `LOAD_TIMEOUT` error + retry (R-1.7) via a single timeout. |
| `screens/InfoScreen.tsx` | ✅ done in Phase A (verify verbatim string). |
| `screens/LevelsScreen.tsx` + `components/LevelsRoadMap.tsx`, `components/YouAreHereMarker.tsx` | Road with ascending numbers, marker on `currentLevel`, only current level dispatches `SELECT_LEVEL`. |
| `screens/PreGameScreen.tsx` + `components/DogAnimation.tsx`, `PlayField.tsx`, `PooPiece.tsx`, `TrashCan.tsx` | Trash can at bottom; dog **walks in** via keyframes and **poops** at `pieceLocations[i]` (mounts each `PooPiece` during the dog’s crouch); dog timeline completion → "יאלה מתחילים" → single `setTimeout(3000)` → dispatch `INTRO_COMPLETE` (Q-4). |
| `screens/GameScreen.tsx` + `components/CountdownTimer.tsx` | Clock+timer at top, `TrashCan` at bottom with live count, renders the same piece artwork at the coordinates from the store. Draggable piece buttons capture mouse or touch input, and a release over the bin collects the piece. The custom cursor stays on screen throughout play. Enter or Space collects the focused piece. RoundYard keeps the same field bounds across both phases. |
| `screens/PostLevelScreen.tsx` | Single component, `variant: 'success' \| 'failure'` from `lastOutcome`; vertical order: title ("הצלחת"/"נפסלת") → clock + ✓/x (flex, logical order) → collected count → trash can with number; **auto-dispatch `RESULT_ACK` after 3 s** (Q-4 — no clicks, both variants). |
| `screens/PostGameScreen.tsx` | Loss terminal. Order: title **"הפסדת"** → **sad** poo face → two buttons (R-8.2–R-8.4); "התחל מחדש" → `TAP_RESTART`, "סיים" → `TAP_EXIT`. |
| `screens/VictoryScreen.tsx` | Win terminal. Same layout/buttons as Post-Game but title **"ניצחת!"** and **happy** poo face (R-8.5–R-8.8); may share a `TerminalScreen` presentational component. |

**Milestone C:** all screens (incl. both terminal screens) render with real Hebrew copy and correct RTL order (AC-13 pass at mobile + desktop widths).

### Phase D — Timer + arbitration

| File | Responsibility |
| :--- | :------------- |
| `hooks/useCountdown.ts` | Mounted only by `GameScreen` while `phase === 'playing'`; 250 ms `setInterval` → `tick(deltaMs)`; clears on unmount and on `phase → roundEnd`; **wall-clock correction** on `visibilitychange` (compute elapsed real time, dispatch a single `tick(elapsed)` — resolves risk #4, prevents background-tab stall). Idempotent start/stop for StrictMode. |
| `hooks/useRoundEnd.ts` | The single funnel: watches (a) `remainingMs <= 0` → `settleRound('failure')`, (b) completion condition satisfied → `settleRound('success')`. Never navigates; never dispatches `ROUND_ENDED` directly — `settleRound` does that internally after winning the write-once race. |
| `store/game-flow.store.ts` (`settleRound`) | Guard: if `round.outcome !== null \|\| round.status === 'settled'` → no-op (+ `console.warn` in dev). Else: freeze `resultSnapshot`, set outcome, `phase = 'roundEnd'`, dispatch `ROUND_ENDED`. |

**Milestone D:** a round always resolves exactly once; unit test proves the double-fire race is neutralized.

### Phase E — Animations (compositor-only)

| File | Responsibility |
| :--- | :------------- |
| `components/DogAnimation.tsx` | Web Animations transforms move the dog along the ordered piece coordinates. Timed callbacks mount pieces during the crouches, and CSS animates each new piece. |
| `components/PooPiece.tsx` | `opacity`/`scale` reveal transition, staggered purely by `animation-delay: calc(var(--i) * Xms)`. |
| `screens/LoadingScreen.tsx` | Indeterminate `@keyframes spin/pulse` loader. |
| Route transitions | View Transitions API where supported; fallback short CSS cross-fade on mount. No JS animation library. |
| `styles/rtl/logical.css` | Audit: only `transform`/`opacity` animated anywhere; no `top/left/width/height`. |

**Milestone E:** pre-game sequence runs per design §4.8 with zero JS animation loops; AC-4/AC-5 visual pass.

### Phase F — Post-Level/terminal wiring + tests + QA gates

| Task | Files |
| :--- | :---- |
| Strike path end-to-end: `ROUND_ENDED(failure)` increments strikes and opens Post-Level; `RESULT_ACK` routes to Post-Game if strikes reach 5. | verify in `transitions.ts` + integration test |
| Victory path: success on level 12 → Post-Level → `RESULT_ACK` → Victory (R-7.4) | same |
| Restart/exit semantics on both terminal screens: `resetProgress()` on restart only; "סיים" keeps state (design §4.9) | store test |
| Full E2E suite | `e2e/game-flow.spec.ts` (see §5) |
| Dead-end audit | Script/table-driven test asserting every `(screen, event)` legal row reaches a screen with ≥1 outgoing row (AC-14) |
| RTL QA | Manual pass at 375 px + 1440 px with real Hebrew strings (AC-13) |

**Milestone F:** all ACs demonstrable; ready for review against spec §7.

---

## 4. Key algorithms & contracts

### 4.1 Transition function signature

```ts
function transition(
  state: Readonly<Pick<GameFlowState, 'screen' | 'phase' | 'currentLevel' | 'strikesByLevel' | 'lastOutcome'>>,
  ev: GameFlowEvent
): TransitionResult
```

- **Pure**: no store access, no router, no side effects — returns `{ next, effects }` descriptors (`START_ROUND`, `INCREMENT_STRIKES`, `RESET_PROGRESS`, `START_TIMER`, `NAVIGATE`).
- `store.dispatch(ev)` = run `transition` → apply `next`/state patch → execute `effects` (effects are the only impure step, executed by the store, which *does* hold the router adapter reference indirectly).
- Illegal pairs return `{ next: null, effects: [] }` and `console.warn` in dev — never throw in production (a stray event must not white-screen the game).

### 4.2 Guards (pure, named, in `guards.ts`)

| Guard | Signature | Rule |
| :--- | :-------- | :--- |
| `isFinalLevel` | `(levelId) => boolean` | `levelId === LEVELS.length` |
| `attemptLimitReached` | `(strikes: number) => boolean` | `strikes >= MAX_ATTEMPTS_PER_LEVEL` (five attempts total, resolved Q-2) |
| `outcomeIs` | `(o: Outcome, want: Outcome) => boolean` | used by table rows |
| `successWinsTie` | policy hook | Encoded once; both `useRoundEnd` watchers consult `settleRound`'s write-once guard, so a "tie" resolves to whichever wins the race — to honor *success wins ties* deterministically, `useRoundEnd` checks the **completion condition first** within the same effect pass before the timer branch. |

### 4.3 `useCountdown`

```ts
useCountdown(): void   // no return value; drives store only
```

- Contract: active **only** while `screen === 'game' && phase === 'playing'`. The 250 ms interval passes the actual elapsed time to `tick(deltaMs)`.
- On each interval, visibility change, and pickup, sample `performance.now()` and apply the elapsed delta. At zero the normal expiry path settles the round.
- Display seconds = `Math.ceil(remainingMs / 1000)` in a selector — no extra state.
- Cleanup on unmount AND on `phase` leaving `playing`; idempotent so StrictMode double-mount doesn't double-intervals.

### 4.4 Write-once settlement (`settleRound`)

Invariants, enforced in this order inside the action:

1. `round == null` → no-op.
2. `round.outcome !== null || round.status === 'settled'` → **no-op** (first writer wins; dev warning logs the dropped duplicate).
3. Freeze `resultSnapshot = { remainingMs, collectedCount }` **before** any further ticks.
4. Set `outcome`, `status = 'settled'`, `phase = 'roundEnd'` (this stops `useCountdown` and disables gameplay input — subsequent triggers become structurally impossible).
5. Only *then* dispatch `ROUND_ENDED` with the snapshot, which runs the transition table and performs strike increment / final-level routing.

Everything (timer-zero, completion condition, pickup input) funnels through step 2 — no component or hook may call `dispatch({type:'ROUND_ENDED'})` directly.

### 4.5 Normalized-coordinate rendering (`PlayField` + `PooPiece`)

- `PlayField` is a `position: relative` container; each `PooPiece` is absolutely positioned with:

  `left: x * 100%`, `top: y * 100%`, `transform: translate(-50%, -50%)` (centering is a transform — compositor-safe, and direction-agnostic: percentages inside a `dir="rtl"` container still resolve against the box, and since we use `translate` for centering rather than `margin`, RTL mirroring cannot shift the piece).

- **Generation:** `startRound(levelId)` produces exactly `LEVELS[i].target` piece locations **once** and stores them in `round.pieceLocations` (a deterministic seeded generator, or static arrays supplied by a content feature — the contract is "resolved once, at `startRound`, never recomputed").
- **Reveal vs. place:** `PreGameScreen`'s only job is *revealing* piece *i* when the dog crouches at location *i*. Placement is always the data. `GameScreen` uses the shared artwork and positioning helper for its draggable buttons (AC-5).
- Contract for gameplay feature: `PlayField` exposes `getPixelRect(coord, containerSize)` (or a `usePlayFieldMetrics()` hook) so hit-testing uses the same normalization math.

### 4.6 Effect execution ordering

When a transition produces multiple effects (e.g. `ROUND_ENDED` → `INCREMENT_STRIKES` + `NAVIGATE`), the store applies **state mutations first, navigation last** — so the destination route always mounts against settled state (avoids one-frame flicker of a stale marker/strikes).

---

## 5. Testing strategy

### 5.1 Vitest unit tests (no DOM for machine/store)

| File | Coverage |
| :--- | :------- |
| `machine/transitions.test.ts` | **Exhaustive table coverage:** iterate every `Screen × EventType` pair; assert the produced `next`/`effects` against an expected-matrix literal — a missing or extra row fails the test even if types were loosened. Include: every row of design §4.4; illegal pairs → `next: null`; every outcome routes to Post-Level; verify terminal and Levels branches on `RESULT_ACK`. |
| `machine/guards.test.ts` | Boundary: `attemptLimitReached(4) === false`, `(5) === true`; `isFinalLevel` on the real 12-level config (`isFinalLevel(12) === true`, `isFinalLevel(11) === false`). |
| `store/game-flow.store.test.ts` | **`settleRound` race:** call `settleRound('failure')` then `settleRound('success')` synchronously → outcome stays `'failure'`, only one `ROUND_ENDED` recorded, second is a warned no-op; reverse order → `'success'`. Also: `tick` no-op outside `playing`; strike increment happens exactly once per failed round; `resetProgress` zeroes strikes + level. |
| `store/continuity.test.ts` | `startRound(id)` generates exactly `LEVELS[id].target` piece locations; the pre-game reveal index and the game-render input reference the same stored coords (AC-5 at the data layer). |
| `store/router-adapter.test.ts` | Fake router: screen change issues correct `to`/`replace`; `syncFromRoute('/play')` while `screen='levels'` redirects to `/levels` (risk #3). |
| `store/level-config.test.ts` | The 12 levels match spec §5.10 exactly (targets 8/10/12/12/14/16/18/20/22/24/24/26; times 30s L1–3, 20s L4–10, 16s L11–12); `LEVELS.length === 12`. |
| `hooks/useCountdown.test.ts` (vitest + happy-dom, fake timers) | 250 ms cadence; stops on phase change; StrictMode double-invoke → single interval; `visibilitychange` corrective tick. |

**Dead-end audit test:** derive the reachable-screen graph from the transition table and assert every reachable screen has ≥ 1 outgoing row with `next !== null` (AC-14, machine-checked).

### 5.2 Playwright E2E (`e2e/`)

| Spec | Scenario |
| :--- | :------- |
| `e2e/continuity.spec.ts` (**AC-5**) | Enter level 1 → after pre-game, capture `pieceLocations` bounding boxes from the DOM → trigger round start → assert Game-screen `PooPiece` boxes match within **0.5 px tolerance** at two viewport sizes (375×667, 1280×800). |
| `e2e/dead-end.spec.ts` (**AC-14**) | Table-driven walkthrough: for each screen, enumerate visible interactive elements, assert ≥1 yields a new legal screen; cover both Post-Level variants (force success/failure via the dev-only store hook). |
| `e2e/flow-happy.spec.ts` | Loading → auto Info → "התחל" → Levels → tap level 1 → pre-game → game → success → Post-Level auto-advances → Levels with marker on 2 (AC-1/2/3/9). |
| `e2e/strikes.spec.ts` (**AC-10**) | Fail level 1 five times via the dev-only store hook → fifth result → Post-Game `הפסדת` → "התחל מחדש" resets to level 1 → "סיים" returns to Info. |
| `e2e/final-level.spec.ts` (**AC-11**) | Seed `currentLevel = 12`, succeed → Victory `ניצחת!`. |
| `e2e/rtl.spec.ts` (**AC-13**) | Assert `document.dir === 'rtl'`; check ✓ sits on the expected side of the clock; no horizontal overflow at 375 px on every screen. |

A dev build exposes the store for targeted setup when opened with `?test=1`. The happy path uses normal input and timing. Production builds omit the store hook, and configured timers stay the same in both builds.

---

## 6. Risks / gotchas during implementation

1. **SSR/hydration mismatch (risk #8).** Animations and `Date.now()`-derived values must never influence first paint. `LoadingScreen` renders a deterministic indeterminate loader on the server; the load-completion timeout and all animation starts begin only in `useEffect` after hydration. Never read `window`/`document` during render.
2. **Greenfield bootstrap drift.** There is no project yet — pin TanStack Start, Vite, React, Tailwind, Zustand, Vitest, Playwright versions in the first commit so later phases don't fight version churn. Keep `package.json` runtime deps to exactly the locked stack (design §6.2: **zero new runtime dependencies**).
3. **Timer throttling in background tabs (risk #4).** `setInterval` throttles to ≥1 s when hidden; a naive timer stalls rounds. Implement the `visibilitychange` wall-clock correction in Phase D *before* writing E2E that uses real timers, or tests will flake.
4. **StrictMode double effects.** React 18 StrictMode mounts/unmounts twice in dev — `useCountdown` and the pre-game `setTimeout` must be idempotent (clear-then-create, not create-twice), or the countdown runs at 2× speed in dev and tests disagree with prod.
5. **RTL pitfalls (NFR-2).** Ban physical `left/right/ml/mr` in this feature — use `ms/me/ps/pe/start/end`, `border-s`, `text-start`. Watch: absolute positioning of `PooPiece` (use `left`/`top` **percentages + transform**, deliberately direction-agnostic — document this exception in code comments so a reviewer doesn't "fix" it to `start-*`); icon-beside-clock uses plain flex `row` (auto-mirrors); directional art (dog, hand) may need `scale-x-[-1]` **inside the asset component only**.
6. **Back-button / deep-link into mid-round (risk #3).** Every history navigation must pass through `syncFromRoute`. Test it explicitly — this is the classic dead-end source for AC-14.
7. **Strike/copy divergence (risk #5).** The Hebrew info string embeds "עד 5 ניסיונות"; build it from `MAX_ATTEMPTS_PER_LEVEL` (e.g. a `buildRetryCopy(limit)` helper) so guard and copy can't drift. The Q-2/Q-3/Q-4/Q-6 decisions are **resolved** (spec §8) — encode them as constants, not provisional flags.
8. **Collection input (risk #7).** Use native controls, pointer capture, and the bin’s rendered bounds. Keep the shared playfield and keyboard activation.
9. **Transition effects vs. React batching.** Apply all state patches for one `dispatch` synchronously before executing `navigate` effects; otherwise the destination screen can mount mid-patch and read stale `currentLevel` (visible as a one-frame wrong marker).
10. **Exhaustiveness test rot.** The compile-time `Screen × Event` assertion and the runtime expected-matrix test must both exist; types alone are insufficient because optional table entries (§2.4) can silently create real dead-ends.

---

*End of implementation plan — feature `game-flow`. Proceed to Phase A only after design approval gate is signed off.*
