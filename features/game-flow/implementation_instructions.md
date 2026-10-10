# Implementation Instructions: `game-flow` ⚙️

> To start implementing, either copy this document into a fresh agent session, or simply say: **"Implement the feature according to `features/game-flow/implementation_instructions.md`."**

---

## 1. How to use this document

This file is the **single entry point** that tells an implementing agent *everything* it needs to build the `game-flow` feature. Treat the four companion documents as the source of truth, in this order of authority:

| Priority | Document | Role |
| :------: | :------- | :--- |
| 1 | [`spec.md`](./spec.md) | **What** to build — requirements (R-*), acceptance criteria (AC-*), NFRs. Verbatim Hebrew copy. |
| 2 | [`design.md`](./design.md) | **Architecture** — FSM over routes, Zustand store shape, continuity invariant, timer/arbitration, RTL rules. |
| 3 | [`plan.md`](./plan.md) | **How** — module layout, file-level responsibilities, key contracts, testing strategy, gotchas. |
| 4 | [`tasks.md`](./tasks.md) | **In what order** — 40 atomic tasks (T-A1 → T-F9) with titles, descriptions, and verifications. |

> If a conflict appears between documents, resolve in priority order above, then log it. Never silently "fix" a conflict.

**Global rule:** follow `AGENTS.md`, `PROJECT_CONTEXT.md`, and `TECH_STACK.md` in the project root at all times.

---

## 2. Feature snapshot

- **Name:** `game-flow` — the complete 8-screen lifecycle of *catch-the-pu*:
  Loading → Info → Levels → Pre-game → Game → Post-Level → (Levels ∥ Post-Game on loss · Victory on win).
- **Game:** Hebrew (RTL). Collect poo pieces into a trash can within a time limit, level by level, max 6 retries per level. 10 levels.
- **Status of documents:** spec **Ready** (open questions resolved — see §6). Design **Ready — reconciled with flow chart, pending approval gate**. Implementation must not begin until the design's approval gate (design §Approval Gate) is signed off by a human reviewer.

---

## 3. Verbatim Hebrew strings (DO NOT edit — character-for-character)

These come straight from the product owner and are legally/UX-critical. Test for exact match (spec AC-2).

- Info screen instructions: `אסוף כמה שיותר חתיכות קקי במסגרת הזמן שניתנה לך על מנת לסיים כמה שיותר שלבים. אם לא הצלחת לסיים שלב, תוכל להמשיך לנסות עד 6 פעמים`
- Loading title: `תפוס את הקקי`
- Info CTA: `התחל`
- Levels marker: `אתה כאן`
- Pre-game prompt: `יאלה מתחילים`
- Post-Level success: `הצלחת` | Post-Level failure: `נפסלת`
- Post-Game (loss) title: `הפסדת`
- Victory (win) title: `ניצחת!`
- Terminal buttons: `התחל מחדש` (restart → Levels level 1) · `סיים` (exit → Info)

**Related constant:** the `6` in "עד 6 פעמים" must be derived from a single `STRIKE_LIMIT` constant shared with the strike guard (`strikes > STRIKE_LIMIT`), so code and copy can never drift (plan §6.7 / risk #5).

---

## 4. Non-negotiable design rules

1. **FSM over routes** — a pure `transition(state, event)` table (`satisfies`-checked, compile-time exhaustive `Screen × Event` assertion) is the **only** navigation authority. Components dispatch events; the store executes effects; the router adapter is the only module that calls `navigate`. No component may `navigate()`.
2. **Single `/play` route** hosts both Pre-game and Game (`phase` distinguishes them). URL doesn't change on the "יאלה מתחילים" handoff.
3. **Continuity invariant (AC-5)** — `round.pieceLocations` is resolved **once** at `startRound(levelId)` from `level-config` and rendered by the *same* `PooPiece` component on both Pre-game and Game screens. Normalized 0–1 coordinates; `left/top` percentages + `translate(-50%,-50%)` (compositor-safe and RTL-agnostic).
4. **Exactly-one outcome (NFR-4)** — all round-end triggers funnel into write-once `settleRound(outcome)`. First writer wins; second is a dev-logged no-op. `phase='roundEnd'` stops the timer, making further triggers structurally impossible.
5. **Strike accounting** — increments happen in exactly one place (the `game → postLevel(failure)` transition). Post-Game (loss) fires when `strikes > 6`. Restart (`התחל מחדש`) calls `resetProgress()`; Exit (`סיים`) does **not** reset.
6. **Victory (AC-11)** — a success on the **final level (10)** routes directly to `victory` (title `ניצחת!`, happy poo face), **not** back to Levels (R-7.4, resolved Q-1). Intermediate success routes to `postLevel` and advances the level.
7. **Compositor-only animation** — animate only `transform`/`opacity` via CSS/Tailwind keyframes. **No animation library, no JS animation loop in the flow layer.** Zero new runtime dependencies (design §6.2).
8. **RTL** — `dir="rtl"` `lang="he"` set once in `__root.tsx`. Ban physical `left/right/ml/mr` for layout (use Tailwind logical utilities `ms/me/ps/pe/start/end`). Exception: `PooPiece` absolute positioning per rule 3 (comment the exception).
9. **Timer** — 250 ms `setInterval` → `store.tick`, gated to `phase==='playing'` (countdown never runs during the intro). Wall-clock correction on `visibilitychange`. StrictMode-idempotent start/stop.
10. **Only locked stack** — TanStack Start, TypeScript, TailwindCSS, Zustand, functional components. No class components. Dev-deps only for tests (`vitest`, `happy-dom`, `@playwright/test`).

---

## 5. Persona & skill routing

Assign work to specialized agents. When delegating, point them at this folder and the exact task IDs (titles/descriptions/verifications live in `tasks.md`).

| Task types | Persona | Skill |
| :---------- | :------ | :---- |
| Feature/system design refinement, architecture review | `@senior-architect` | `@design-document`, `@refactor-logic` */
| UI components & screens (Phase C, E) | `@frontend-expert` | `@create-component` |
| Machine/store/logic (Phase B, D) | `@backend-expert` (types/side-effects) or `@senior-architect` | `@refactor-logic` |
| Unit tests (transition table, settle race, guards, hooks) | `@qa-expert` | `@generate-tests` |
| E2E tests (continuity, dead-end, strikes, RTL) | `@qa-expert` | `@e2e-testing` |
| PR / commit / review | `@technical-lead` | `@commit-message`, `@generate-pr` |
| Final code review | code-review protocol in `AGENTS.md` | `@code-review` |

\* Use `@refactor-logic` only for post-implementation cleanup, not for architecture decisions.

**Suggested delegation pattern per phase (from `tasks.md`):**

- **Phase A** (scaffold + shell + InfoScreen): `@frontend-expert` for routes/shell; verify the dispatch loop.
- **Phase B** (machine + store + proofs): `@senior-architect` for `transitions.ts`/`guards.ts`; `@qa-expert` for the three proof tests (T-B5 exhaustiveness, T-B6 matrix, T-B7 dead-end audit) — **these ship before any screen wiring.**
- **Phase C** (screens): `@frontend-expert` per screen, verifying RTL + Hebrew copy in situ.
- **Phase D** (timer + arbitration): `@backend-expert` for `useCountdown`/`settleRound`; `@qa-expert` for race tests.
- **Phase E** (animations): `@frontend-expert`; baseline is critical (AC-4), View Transitions is stretch (T-E4).
- **Phase F** (E2E + QA + final AC pass, T-F9): `@qa-expert`.

---

## 6. Resolved decisions (encoded — spec §8)

All open questions have been resolved by the product owner and are encoded as constants/behavior. Do **not** re-open them; if you find a genuine conflict, log it per §1.

| # | Question | Resolution |
| :-- | :-------- | :--------- |
| Q-1 | When does the win (victory) screen appear? | Only after the **final level** (level 10) — success routes to `victory`, not Levels (R-7.4). |
| Q-2 | Strike boundary vs. copy "עד 6 פעמים" | 6 retries per level; `strikes > 6` (the 7th failure) ends the level attempts and routes to Post-Game. `STRIKE_LIMIT=6` shared with the copy builder. |
| Q-3 | Win title text | **`ניצחת!`** (verbatim, R-8.5). |
| Q-4 | Advance mechanism for pre-game and Post-Level | **Auto-advance after 3 s**, no user clicks. Pre-game: after the dog-walk-and-poop animation. Post-Level: timer→`RESULT_ACK` (both success and failure variants). Loading: on assets ready. |
| Q-5 | Level selection on the Levels screen | Current level auto-marked **"אתה כאן"** but **no auto-redirect** — the player taps the selected level to proceed. |
| Q-6 | Success/failure tie when the timer hits 0 the same moment as completion | **Success wins** (R-5.8). Encoded in one guard; one-line flip. |

---

## 7. Definition of Done (per task and overall)

**Per task:** task's `Verification` passes (usually `npx tsc --noEmit`, `npx vitest run`, `npx playwright test`, or a specific AC check), and the changes are committed as a **conventional commit** scoped to `game-flow` (e.g., `feat(game-flow): add zip transition table`, `test(game-flow): prove settleRound race is write-once`).

**Overall (feature done = spec §7):**
1. All 40 tasks (or approved descoping of nice-to-haves) complete; Phases done in order.
2. Execution of `tasks.md` T-F9 — walk through **all 14 acceptance criteria (AC-1 … AC-14)** with real Hebrew strings at mobile (375 px) + desktop (1440 px).
3. `tsc --noEmit` clean · `vitest run` green · `playwright test` green.
4. Zero runtime dependencies added beyond the locked stack.
5. All resolved decisions (Q-1…Q-6, spec §8) implemented as constants/behavior — no leftover provisional flags.

---

## 8. Suggested opener prompt (copy-paste to an implementing agent)

> Implement the feature "game-flow" for catch-the-pu.
> 1. Read `features/game-flow/spec.md`, `design.md`, `plan.md`, and `tasks.md` in that order, plus the root `AGENTS.md`, `TECH_STACK.md`, `PROJECT_CONTEXT.md`.
> 2. Start with Phase A (T-A1) and proceed in dependency order. Respect the design's approval gate (design.md §Approval Gate) — if it is not yet signed off, implement per the design and flag that the gate is pending.
> 3. Do not start a phase before its dependencies (design/plan/tasks) and don't skip the proof tests (T-B5/T-B6/T-B7).
> 4. Preserve all verbatim Hebrew strings (§3) exactly; derive `עד 6 פעמים` from `STRIKE_LIMIT`.
> 5. After each task's verification passes, create a conventional commit scoped `game-flow`. Do not commit secrets; do not add runtime dependencies.
> 6. On Phase F completion, run the full test suite and report which of AC-1…AC-14 pass. All resolved decisions (Q-1…Q-6) are already encoded — surface any new conflicts you hit instead of guessing.

---

*End of implementation instructions — feature `game-flow`.*