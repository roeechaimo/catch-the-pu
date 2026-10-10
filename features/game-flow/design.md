# Design Document: `game-flow` 🏗️

---

| Field | Value |
| :---- | :---- |
| **Feature** | `game-flow` |
| **Document Type** | Technical Design Document |
| **Author** | Senior Architect |
| **Date** | 2026-10-10 |
| **Status** | Draft — awaiting approval |
| **Source of Truth** | [`features/game-flow/spec.md`](./spec.md) |
| **Stack** | TanStack Start · TypeScript · TailwindCSS · Zustand (see `TECH_STACK.md`) |

> **Flow chart note:** The product owner's flow chart image (`~/Downloads/dev/catch-the-pu/image.png`) could not be rendered by the authoring model. This design relies on the **authoritative verbatim text description** in the spec (§5.0, R-0.1 – R-0.3), which the spec itself designates as the source of truth in place of the image. Recommend a human cross-check of the diagram against §1.3 below during review.

---

## 1. Title & Overview

**catch-the-pu — Game Flow (screen lifecycle & session state machine)**

This document defines the technical architecture for the `game-flow` feature: the end-to-end navigation skeleton of a play session — Loading → Info → Levels → Pre-game → Game → Result → (Levels ∥ Post-game) — across all **8 screens/states**, and the client-side state machine, Zustand store, timer mechanics, animation strategy, and routing model that realize it.

The game-flow is the **load-bearing skeleton of the product**; every other feature (level design, gameplay hit-detection, scoring) plugs into it. Its correctness determines whether the game is coherent at all.

## 2. Problem Statement

The product requires an 8-screen Hebrew (RTL) casual game lifecycle with non-trivial cross-cutting constraints that naive route-based navigation handles poorly:

1. **Coupled transitions.** Navigation is not a simple sitemap — it is driven by *game outcomes*: round success advances the level, round failure re-attempts, exceeding 6 strikes on a level diverts to a terminal screen, and completing the final level diverts to a different terminal screen. Routing decisions must be made by game logic, not by user URL intent.
2. **Cross-screen continuity invariant (R-4.6 / R-5.4).** Poo piece coordinates established during the Pre-game animation must appear **identically** on the Game screen. This is a data-ownership problem, not a rendering problem.
3. **Deterministic round lifecycle (R-5.6, NFR-4).** Every round must resolve to **exactly one** of success/failure — never both, never neither — even under timer/animation race conditions.
4. **Performance (project objective #1, #2).** All transitions must be client-side and perceived-instant (≤ 100 ms, NFR-1) on mobile, with no full-page reloads and no heavy JS-driven animation loops.
5. **Full RTL correctness** for all layouts and "icon next to clock" adjacency relationships (NFR-2).

A disconnected set of screens without a single ownership model for this state would produce dead-ends, position mismatches, and double-fired round-end conditions — the exact failure modes the spec's acceptance criteria (AC-5, AC-9, AC-14) forbid.

## 3. Proposed Solution

Three coordinated decisions:

### 3.1 Explicit finite state machine (FSM) over screen transitions, layered *on top of* TanStack Start routes

**Evaluation — FSM vs. plain route-based navigation:**

| Criterion | Plain routes (`navigate()` per screen) | Route + explicit FSM (chosen) |
| :-------- | :------------------------------------- | :----------------------------- |
| Outcome-driven transitions | Logic scattered across `onMount`/effect code in each screen; hard to audit for dead-ends (AC-14) | Centralized in one `transition(event)` function — provably exhaustive |
| Illegal transitions (e.g., Game → Loading) | Possible; only convention prevents them | Impossible by construction (typed transition table) |
| Deep-linking / SSR / URL bar | Natural strength of TanStack Start | Retained — FSM *drives* routes, does not replace them |
| Back-button semantics in a game | Broken (user could "back" into mid-round Game screen) | FSM ignores/redirects invalid history states |
| Testability | Per-screen integration tests | Pure-function transition table → cheap unit tests |
| Bundle / complexity | Zero extra concept | One small module (~50–80 lines); negligible cost |

**Verdict:** Plain routing alone is insufficient because a game is an *outcome-driven* flow, not a *user-intent-driven* site, and TanStack Start's serverful/SSR nature means URL state is not authoritative for game progress. However, discarding routes entirely would forfeit TanStack Start's routing, code-splitting, and SSR strengths. The chosen hybrid:

- **Each of the 8 screens owns a route** (`/` loading, `/info`, `/levels`, `/play`, `/result`, `/postgame`) — enabling code-splitting per screen, SSR of the initial Loading/Info screens, and sane browser history.
- **A single Zustand-driven FSM is the authority on which screen is legal.** Route components render *only* when the FSM permits them; navigation calls (`router.navigate`) are issued by the FSM, never by ad-hoc component code.
- The browser back-button is intercepted: history entries are either collapsed (redirect-only routes) or the FSM re-syncs the URL (e.g., "back" into `/play` mid-round redirects to `/levels`).

### 3.2 Single-source-of-truth Zustand store

One root store owns: FSM screen state, current level, per-level strike counts, active round state (piece coordinates, collected count, remaining time), and the pre-game→game continuity data. Components are thin, functional subscribers.

### 3.3 Declarative, GPU-friendly animations

Pre-game dog/poop and HUD animations are **CSS/Tailwind keyframe + `transform`/`opacity` transitions** composited on the GPU, driven by a small number of JS orchestrator timers — *not* a requestAnimationFrame game loop for the flow layer (the separate gameplay feature may introduce rAF for hit-testing). This directly serves the Speed/Performance objectives.

## 4. Technical Architecture

### 4.1 High-Level Component & Module Structure

All functional components; composition over inheritance; no class components (NFR-7, `TECH_STACK.md`).

```
src/
├── routes/                          # TanStack Start file-based routes
│   ├── index.tsx                    # → Loading screen (entry)
│   ├── info.tsx
│   ├── levels.tsx
│   ├── play.tsx                     # Pre-game + Game (one route — see §4.4)
│   ├── result.tsx
│   └── postgame.tsx
├── features/game-flow/
│   ├── machine/
│   │   ├── transitions.ts           # Pure transition table (type-safe)
│   │   └── guards.ts                # Round-end, strike>6, isFinalLevel guards
│   ├── store/
│   │   ├── game-flow.store.ts       # Zustand root store (single source of truth)
│   │   └── level-config.ts          # Per-level config: time limit, piece coords, completion condition
│   ├── screens/
│   │   ├── LoadingScreen.tsx
│   │   ├── InfoScreen.tsx
│   │   ├── LevelsScreen.tsx
│   │   ├── PreGameScreen.tsx
│   │   ├── GameScreen.tsx
│   │   ├── ResultScreen.tsx         # Single component, variant-driven (✓ / x)
│   │   └── PostGameScreen.tsx       # Variant-driven (sad / happy poo face)
│   ├── components/                  # Shared presentational pieces
│   │   ├── TrashCan.tsx             # Shared asset — identical across Pre-game/Game/Result (NFR-6)
│   │   ├── CountdownTimer.tsx
│   │   ├── PooPiece.tsx
│   │   ├── DogAnimation.tsx
│   │   ├── LevelsRoadMap.tsx
│   │   └── YouAreHereMarker.tsx
│   └── hooks/
│       ├── useCountdown.ts          # Timer mechanics (§4.5)
│       └── useRoundEnd arbitration  # Single-outcome enforcement (§4.6)
└── styles/
    └── rtl/                         # RTL utilities, logical-property helpers
```

**Screen components are presentational + store-subscribing.** They never call `navigate()` directly; they dispatch FSM events (`{ type: 'TAP_START' }`, `{ type: 'ROUND_ENDED', outcome }`) and the machine layer performs navigation. This keeps routing authority in exactly one place.

### 4.2 State Management — Zustand Store Shape

Single root store ( slices composed via `zustand` vanilla + React bindings):

```
GameFlowStore {
  // ── FSM ──────────────────────────────────────────────
  screen: 'loading' | 'info' | 'levels' | 'preGame' | 'game' | 'result' | 'postGame'
  phase:  'idle' | 'playing' | 'roundEnd' | 'transitioning'   // sub-phases within screens
  lastOutcome: 'success' | 'failure' | null

  // ── Progress ──────────────────────────────────────────
  currentLevel: number                 // 1-based; the "אתה כאן" marker target
  strikesByLevel: Record<LevelId, number>   // per-level failure count (R-9.2)

  // ── Active round (populated on entering Pre-game) ─────
  round: {
    levelId: LevelId
    pieceLocations: readonly PieceCoord[]   // ← CONTINUITY INvariant source (§4.3)
    collectedCount: number                  // starts at 0 (R-5.2)
    remainingMs: number                     // countdown mirror
    status: 'preGame' | 'active' | 'settled'
    outcome: 'success' | 'failure' | null   // write-once (§4.6)
  } | null

  // ── Actions (the only mutators) ───────────────────────
  dispatch(event: GameFlowEvent): void      // FSM entry point
  startRound(levelId): void                 // generates pieceLocations from level-config
  tick(deltaMs): void                       // timer decrement
  collectPiece(pieceId): void
  settleRound(outcome): void                // write-once arbitration
  resetProgress(): void                     // "התחל מחדש" — strikes + level → 1 (R-8.4)
}
```

**Design rules:**

- **Immutability & selectors:** components subscribe via narrow selectors (`useGameFlow(s => s.round.collectedCount)`) to avoid re-render cascades — critical for the 60 fps HUD requirement.
- **Derived state is computed, not stored:** e.g., `strikeCount = strikesByLevel[currentLevel]`; `isFinalLevel` derived from `level-config`. No redundant fields to drift out of sync.
- **Time is stored as `remainingMs` (integer),** updated by the timer hook (§4.5) — never as a `Date` timestamp, to keep the model deterministic and testable.

### 4.3 Continuity Invariant: Single Source of Piece Coordinates

**Problem (R-4.6 → R-5.4, AC-5):** the dog "poops" at specific locations during Pre-game; those *exact* locations must appear on the Game screen.

**Solution — generate once, render twice:**

1. When `startRound(levelId)` fires (entering Pre-game), piece coordinates are resolved **once** from `level-config` (deterministic seeded generation or static per-level arrays) and written into `round.pieceLocations`.
2. `PreGameScreen` renders the dog animation and, as the animation *reaches each keyframe*, reveals a `PooPiece` at `pieceLocations[i]`. The animation's job is *revealing*, not *placing* — placement is data.
3. On transition to Game, `GameScreen` renders the **same `PooPiece` component at the same coordinates** from the same store field. Zero re-computation, zero drift.
4. Coordinates are stored as **normalized units** (0–1 relative to the play-field container), converted to pixels at render time. This makes the invariant hold across mobile/desktop viewport sizes (NFR-3) without per-breakpoint regeneration — a second, free correctness win.

The `PooPiece` component itself is shared between both screens (same module, same asset, NFR-6), so visual and positional identity are guaranteed by construction, not by discipline.

### 4.4 Screen/UI Flow & Routing Approach (TanStack Start)

Routes ↔ FSM states mapping:

| Route | FSM screen | Rendering gate |
| :---- | :--------- | :------------- |
| `/` (index) | `loading` | Always mounted at entry; redirects to `/info` on load-complete |
| `/info` | `info` | `screen === 'info'` |
| `/levels` | `levels` | `screen === 'levels'` |
| `/play` | `preGame` → `game` | **Single route for both** — see rationale below |
| `/result` | `result` | `screen === 'result'` |
| `/postgame` | `postGame` | `screen === 'postGame'` |

**Why Pre-game and Game share one route (`/play`):**

- They share the play-field container, trash-can position, and piece coordinates. Splitting them across routes would force a remount at the most visually sensitive moment (the "יאלה מתחילים" → play handoff), breaking CSS animation continuity and violating the ≤ 100 ms transition goal (NFR-1). The FSM's `phase` field distinguishes them; the URL need not.

**Navigation discipline:**

- The FSM is the **only** caller of TanStack Router's `navigate` (via an injected router adapter subscribed to store changes — keeps the store router-agnostic and unit-testable).
- TanStack Start provides SSR/code-splitting value where it matters: the **Loading and Info screens** (first paint, SEO-ish entry, fast TTFB). Game screens are client-only after hydration — no server involvement in round logic (NFR-1).
- **History/back-button:** route definitions for `result`/`play`-mid-round use `replace` semantics in history; the FSM additionally validates on every history event — any attempt to land on `/play` while `screen !== 'preGame'|'game'` redirects to `/levels`. This closes the AC-14 dead-end/illegal-state holes that pure routing leaves open.

**Transition table (authoritative — exhaustive by type system):**

| From | Event | Guard | To | Side effect |
| :--- | :---- | :---- | :- | :---------- |
| loading | `ASSETS_READY` | — | info | — |
| loading | `LOAD_TIMEOUT` | — | loading (error sub-state) | show retry (R-1.7) |
| info | `TAP_START` | — | levels | — |
| levels | `SELECT_LEVEL` | level unlocked | preGame | `startRound(level)` |
| preGame | `INTRO_COMPLETE` | — | game | `tick` starts |
| game | `ROUND_ENDED` | `outcome == success`, not final level | result | `settleRound`; advance `currentLevel` on exit |
| game | `ROUND_ENDED` | `outcome == success`, final level | postGame (happy) | — |
| game | `ROUND_ENDED` | `outcome == failure`, `strikes > 6` | postGame (sad) | — |
| game | `ROUND_ENDED` | `outcome == failure`, `strikes ≤ 6` | result | `strikesByLevel[level]++` |
| result | `RESULT_ACK` / auto-timer | — | levels | marker reflects new `currentLevel` |
| postGame | `TAP_RESTART` | — | levels | `resetProgress()` (R-8.4) |
| postGame | `TAP_EXIT` | — | info | — |

This table *is* the spec's §5.0 flow chart, rendered executable. Dead-end-freedom (R-9.3/AC-14) is auditable at a glance.

### 4.5 Timer / Countdown Mechanics

**Requirements:** countdown timer with clock icon at top of Game screen (R-5.3); round fails at 0 (R-5.6a); result screen shows time remaining at round end (R-6.2s/f).

**Design — `useCountdown` hook, `setInterval`-driven, not rAF:**

- A single `setInterval` at **250 ms granularity** decrements `round.remainingMs` via the store's `tick(deltaMs)` action. 250 ms is imperceptible for a seconds-level countdown yet costs ~4 store updates/second — orders of magnitude cheaper than rAF (60 updates/s), aligning with the Performance objective.
- The displayed integer seconds derive from `Math.ceil(remainingMs / 1000)` in a selector, so the UI shows whole seconds without extra state.
- **Pause discipline:** the interval is created on entering `phase: 'playing'` and torn down on `phase: 'roundEnd'` or unmount (cleanup in hook). React 18 StrictMode double-invoke safety is handled by idempotent start/stop.
- **Why not rAF?** rAF couples the timer to display refresh (battery cost on mobile, unnecessary precision). The countdown is a coarse game constraint; the *gameplay* feature (hit-testing, dragging) may use its own rAF loop, but the flow-layer clock does not.
- `remainingMs` at the moment of settlement is snapshotted into the result payload — the Result screen renders the frozen value, immune to any later timer drift.

### 4.6 Round-End Arbitration: Exactly-One-Outcome Guarantee

**Requirement (R-5.6, NFR-4):** the round ends when *either* the timer hits 0 (failure) *or* the completion condition is met (success) — **exactly one** may fire, never both.

**Race scenario:** the final piece is collected in the same tick the timer expires. Two independent listeners could each dispatch `ROUND_ENDED`.

**Solution — write-once settlement in the store:**

1. `settleRound(outcome)` is a **guarded action**: it is a no-op if `round.status` is already `'settled'` or `round.outcome !== null`. First writer wins; the second dispatch is silently dropped (and logged in dev).
2. All potential end-triggers (timer reaching 0 in `useCountdown`, completion-condition watcher in gameplay) dispatch through this single funnel — none of them navigate directly.
3. Settlement additionally **stops the countdown interval** and flips `phase: 'roundEnd'`, making subsequent triggers structurally impossible.
4. Tie-break policy (per spec Open Question Q-6, provisional): **success wins ties** — the player completed the objective in the allotted time. Flagged for product-owner confirmation; encoded in one guard function (`guards.ts`) so flipping the policy is a one-line change.

This makes the invariant a property of the state layer rather than a hope about event ordering.

### 4.7 Game Loops & Animations

Constraint: **Speed & Performance are project priorities #1 and #2.** Strategy: keep all flow-layer motion on the compositor.

| Animation | Location | Technique | Rationale |
| :-------- | :------- | :-------- | :------- |
| Loading progress indicator | Loading | CSS keyframes (`@keyframes spin/pulse`) | Indeterminate loop costs ~0 JS |
| Dog enters & poops (R-4.2) | Pre-game | **CSS keyframe timeline** on `DogAnimation` (`transform: translate` for entry; sprite/step keyframes for poop action) | Compositor-driven; JS only schedules phase boundaries |
| Poo piece reveal | Pre-game | CSS `opacity`/`scale` transition, staggered via `animation-delay` per piece index | No per-piece JS timer; one CSS rule drives all |
| "יאלה מתחילים" fade-in | Pre-game | CSS transition, triggered by class toggle | — |
| Hand/palm cursor lift (R-5.5) | Game | **Delegated to gameplay feature**; flow layer exposes the play-field container and coordinates. Recommended: pointer-events + CSS `transform` (GPU), *not* `top/left` (layout thrash) | Hit-testing may need rAF; that's gameplay's concern, isolated here |
| Screen transitions | All | View Transitions API where supported; fallback: short CSS cross-fade on route mount | No JS animation framework needed |
| Timer digit change | Game | No animation (plain text swap) | Avoid gratuitous motion |

**Hard rules:**

- **No animation library** (no Framer Motion, no GSAP) for the flow layer — they add bundle weight for motion CSS already covers. Re-evaluate only if gameplay needs physics-based motion (out of scope here).
- **Animate only `transform` and `opacity`** (compositor properties). Never animate `top/left/width/height` (layout-triggering → jank on low-end mobile).
- **`will-change` used sparingly** on the dog element only during its active animation window, removed after (memory hygiene).
- Orchestration between animation phases (dog done → show text → auto-advance ~1.5 s per Q-4 default) is done with **`animationend` listeners + a single timeout** — deterministic and testable, no polling.

### 4.8 Timer + Animation Orchestration Sequence (Pre-game → Game)

```
enter preGame (route /play, phase='preGame')
  └─ CSS keyframes: dog enters → poops at pieceLocations[i] (reveals PooPiece i via stagger)
       └─ animationend(dog) → show "יאלה מתחילים" (CSS fade-in)
            └─ setTimeout(~1500ms, Q-4 default) → dispatch INTRO_COMPLETE
                 └─ FSM: phase='game'; start countdown; gameplay input enabled
```

The countdown **must not start** before `INTRO_COMPLETE` — otherwise the player loses time to an unskippable cinematic (UX priority #1). The store's `phase` gate enforces this: `tick()` is a no-op unless `phase === 'playing'`.

### 4.9 Strike & Post-Game Trigger Mechanics

- **Strike increment (R-9.2):** exactly one place — the `game → result (failure)` transition in the FSM performs `strikesByLevel[levelId] += 1`. Result screen *displays* but never mutates strikes.
- **Sad post-game trigger (R-8.1a):** guard `strikesByLevel[levelId] > 6` evaluated **at settlement time**, on the failure path. Interpretation: initial attempt + 6 retries = 7 attempts ⇒ strike count reaches 7 ⇒ `> 6` fires (matches spec Q-2 default). The verbatim info copy ("עד 6 פעמים") and this constant live in one shared `STRIKE_LIMIT` constant to keep code and copy provably aligned.
- **Happy post-game trigger (R-8.1b, Q-1):** guard `isFinalLevel(levelId) && outcome === 'success'` on the success path. "Final level" is derived from `level-config` (single source for level count).
- **Restart (R-8.2a/R-8.4):** `resetProgress()` zeroes `strikesByLevel`, sets `currentLevel = 1`, then navigates to `/levels`.
- **Exit (R-8.2b):** navigate to `/info` **without** resetting strikes/level — the spec only mandates reset on "התחל מחדש". *(Flagged: product may want full reset on "סיים" too — confirm.)*

### 4.10 RTL Rendering (Hebrew, NFR-2)

- Root layout sets `dir="rtl"` and `lang="he"` at the document level (TanStack Start root route / HTML shell) — **one declaration**, inherited by all screens. No per-component `dir` toggling.
- **All spacing/bordering/positioning uses CSS logical properties** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*` in Tailwind's logical utilities; `border-s`, `text-start`). Physical `left/right/ml/mr` are **banned** in this feature's code — they are the #1 source of RTL bugs.
- "Checkmark next to clock" (R-6.3s) uses flexbox with logical ordering — under RTL, flex `row` automatically mirrors, so the icon lands on the correct side with zero special-casing.
- Directional imagery (hand cursor pointing direction, dog facing) may need explicit `scale-x-[-1]` mirroring — handled in the asset component, not inline.
- **QA gate (AC-13):** every screen reviewed at mobile + desktop widths with Hebrew strings *in situ* (not placeholders) to catch clipping.

### 4.11 Data: Level Configuration

`level-config.ts` exports a typed array/map — the single source for:

- `timeLimitMs` (drives countdown),
- `pieceLocations: readonly PieceCoord[]` (normalized; drives both Pre-game reveal and Game rendering — §4.3),
- `completionCondition` (e.g., `allPiecesCollected`) — consumed by the gameplay feature, produced here as the contract,
- `isFinalLevel` derivation.

Flow feature owns the *contract shape*; the separate level-design feature owns the *content*. This keeps game-flow decoupled from level authoring (spec Non-Goals).

## 5. Complexity & Risks

| # | Risk | Likelihood | Impact | Mitigation |
| :-- | :--- | :--------- | :----- | :--------- |
| 1 | **Double round-end** (timer + completion race) breaking the exactly-one-outcome rule | Medium | High — violates NFR-4, corrupts strike counting | Write-once `settleRound` arbitration (§4.6); single navigation funnel; unit-test the race explicitly |
| 2 | **Poo-position drift** between Pre-game and Game | Low (by design) | High — breaks AC-5, core UX | Single `pieceLocations` source, normalized coords, shared `PooPiece` component (§4.3); AC-5 as regression test |
| 3 | **Back-button / deep-link abuse** (user "backs" into mid-round Game) | Medium | Medium — dead-end or duplicated round | FSM validation on history events; `replace` semantics on transient routes (§4.4) |
| 4 | **Timer drift / background-tab throttling** (interval pauses when tab hidden; round could stall) | Medium | Medium — stuck round = dead-end | On `visibilitychange` → resume: either continue with wall-clock correction or settle as failure if expired; decide with product (recommend wall-clock correction — fair, zero UX surprise) |
| 5 | **Strike-limit constant diverges from verbatim Hebrew copy** (Q-2) | Medium | Low–Medium — fairness/legal-copy mismatch | Single `STRIKE_LIMIT` constant referenced by both guard and copy string builder |
| 6 | **Animation jank on low-end mobile** (target audience is casual B2C — broad device range) | Medium | High — project priority #2 violated | Compositor-only animation rules (§4.7); no animation libraries; QA on a low-end device matrix |
| 7 | **Over-scoping into gameplay mechanics** (hit-detection, drag physics) | High (temptation) | Medium — delays flow skeleton | Hard boundary: this feature ships coordinate *contracts* and containers only; gameplay feature plugs in (§4.11) |
| 8 | **SSR/client hydration mismatch** on animated screens | Low | Medium — console errors, flicker | Game screens render deterministic initial state post-hydration; animations start only after mount (no SSR-only animation state) |
| 9 | **Open Questions unresolved at build time** (Q-2 boundary, Q-3 title copy, Q-4 advance mechanism) | High (currently open) | Medium | Defaults chosen and encoded in single constants/guards (§6); documented as provisional pending product sign-off |

**Complexity assessment:** Moderate. The FSM + store are small and highly testable; the genuinely hard parts — the settlement race and the continuity invariant — are neutralized structurally (write-once guard; generate-once coordinates), converting them from QA-discipline risks into type-system properties.

## 6. Dependencies

### 6.1 Locked (per `TECH_STACK.md`)

| Dependency | Role | Notes |
| :--------- | :--- | :---- |
| TanStack Start | Monolith framework, file-based routing, SSR entry | Routes per §4.4; router adapter injected into FSM |
| TypeScript | Language | Exhaustive `transition` table via discriminated unions; `satisfies` on the transition map |
| Zustand | State management | Single root store per §4.2; selector-based subscriptions |
| TailwindCSS | Styling | Logical-property utilities for RTL (§4.10); keyframe support for animations (§4.7) |

### 6.2 New Runtime Dependencies

**None.** This feature intentionally adds zero libraries — animations are CSS, the FSM is a hand-rolled pure function (~80 lines), timers are platform APIs. (DRY does not justify pulling a state-machine library for 8 states; revisit only if the flow grows an order of magnitude.)

### 6.3 Internal Feature Dependencies

| Depends on | For | Status |
| :--------- | :-- | :----- |
| Level design/content feature | `level-config` content (time limits, piece coordinates, level count) | **Contract defined here (§4.11); content pending** — flow ships with 2–3 stub levels |
| Gameplay feature | Hand-cursor hit-testing, drag/lift interaction inside the Game play-field | Contract: normalized coordinates + container exposed by GameScreen |
| Scoring/animation features (future) | Overlay into Result screen / Pre-game cinematic | Optional; flow defines slots |

### 6.4 Environment / Tooling

- Browser APIs: `IntersectionObserver` not required; `visibilitychange` (timer fairness, risk #4); View Transitions API optional enhancement.
- Testing (recommended): Vitest for the pure transition table, `settleRound` race, and strike guards; Playwright for AC-5 continuity and AC-14 dead-end walkthroughs.

---

## Approval Gate

Per the design-document skill: **implementation must not begin until this design is approved.** Reviewers should specifically confirm:

1. Hybrid FSM-over-routes decision (§3.1) and single-route Pre-game+Game choice (§4.4).
2. Provisional defaults for open questions: strike boundary `> 6` / 7 attempts (Q-2), auto-advance timings (Q-4), success-wins-ties (Q-6).
3. Zero-new-dependencies stance (§6.2).
4. Human cross-check of the unreadable flow-chart image against §1 note and spec §5.0.

---

*End of design document — feature `game-flow`.*
