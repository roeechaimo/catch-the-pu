# Feature Specification: Game Flow 🎮

---

## Header

| Field | Value |
| :---- | :---- |
| **Feature Name** | `game-flow` |
| **Target Persona** | B2C casual gamer (Hebrew-speaking, mobile or desktop web user) |
| **Status** | Draft |
| **Author** | Product Manager |
| **Date** | 2026-10-10 |
| **Source of Truth** | Product owner's verbatim requirements (see below) |
| **Flow Chart Note** | The product owner provided a flow chart image (`image.png`). The image could not be rendered by the spec authoring model; therefore, the **verbatim text description provided by the product owner is treated as the authoritative reference** for this specification. |

---

## 1. Overview / Problem Statement

**catch-the-pu** is a Hebrew-language (RTL) web game in which the player collects poo pieces from the floor and deposits them into a trash can before a timer runs out, progressing through an increasing number of levels.

The **game-flow** feature defines the complete end-to-end screen navigation and lifecycle of a play session: how a user enters the game, learns the rules, selects a level, is briefed before play, plays a round, receives a pass/fail result, and either continues, retries, or exits. Without a well-defined flow, the individual game mechanics would be an incoherent set of disconnected screens.

This feature is the **skeleton of the entire product** — every other feature (level design, scoring, animation) hangs off this flow.

## 2. Objectives & Goals

1. **Seamless first-time experience**: A new user must be able to go from page load to first playable level in ≤ 3 taps/clicks after loading completes (Info → Levels → Pre-game).
2. **Unambiguous round lifecycle**: Every game round must resolve to exactly one of *success* or *failure*, and must always route the user onward — never to a dead end.
3. **Clear strike (lives) communication**: The user must always understand how many attempts remain, per the "up to 6 retries" rule stated verbatim on the info screen.
4. **Performance & responsiveness**: Flow transitions must feel instant; no screen may block on network or heavy computation (aligns with project objectives: *Speed* and *Performance*).
5. **Full RTL correctness**: All screens, text, and directional transitions must render correctly in Hebrew right-to-left layout.

**Success Metrics**

- 0 navigation dead-ends found in QA across all screen combinations.
- Screen transition time ≤ 100 ms perceived (excluding intentional animations).
- 100% of required Hebrew strings present verbatim (see §5.3).

## 3. Non-Goals

- **Gameplay mechanics details** (poo spawn physics, hit detection, scoring formula internals) — covered by separate feature specs.
- **Level content/design** (number of levels, difficulty curves, time limits per level) — out of scope here except where the flow depends on them.
- **Persistence across sessions** (accounts, saving progress to a server, leaderboards).
- **Audio/sound design.**
- **Localization beyond Hebrew** — the game is Hebrew-only for this feature.
- **Monetization, ads, or analytics instrumentation** (though the flow is designed so analytics hooks can be added later).

## 4. User Stories

| ID | As a… | I want to… | So that… |
| :-: | :---- | :---- | :---- |
| US-1 | New player | See a loading screen with a progress indicator and thematic imagery | I know the game is preparing and am primed for the theme before play begins. |
| US-2 | New player | Read a short description of the game and tap **"התחל"** | I understand the goal and rules (including the 6-retry rule) before playing. |
| US-3 | Player | View a levels road map with an **"אתה כאן"** marker on my current level | I can see my progression and know which level I'm about to play. |
| US-4 | Player | Watch a short pre-game intro where the dog poops at specific locations | I know exactly where the poo pieces will be when the round starts. |
| US-5 | Player | See the trash can with a live count of collected poo, a timer with a clock, and a hand to grab pieces | I can play the round with clear, real-time feedback. |
| US-6 | Player | See a result screen showing my remaining time and pieces collected, with a checkmark (pass) or X (fail) | I understand how I performed on the level. |
| US-7 | Player | Be returned to the levels screen after every result — to the *next* level on success, the *same* level on failure | I can continue progressing or retry without confusion. |
| US-8 | Player who failed a level | Retry the same level up to 6 times before being sent to the post-game screen | I have a fair number of chances, as promised on the info screen. |
| US-9 | Player | See a post-game screen with **"הפסדת"**, a sad poo face, and buttons to restart (**"התחל מחדש"**) or exit (**"סיים"**) | I always have a clear choice of what to do next after losing. |
| US-10 | Player who finished the game | See the post-game screen with a happy poo face and the same two buttons | I get satisfying closure after completing the game. |

## 5. Functional Requirements

### 5.0 Flow Overview

The game consists of **8 screens/states** connected as follows:

```
[1. Loading] → [2. Info] → [3. Levels] → [4. Pre-game] → [5. Game] → [6. Result]
                                                                          │
                          ┌───────────────────────────────────────────────┤
                          │ Success                                       │ Failure
                          ▼                                               ▼
                   [8. Post-game —           [3. Levels — next level]  [3. Levels — same level]
                    happy poo face]*              │                          │
                          │                       │                    (after >6 strikes total
                          ▼                       │                       on a level)
                   [3. Levels] ◄──────────────────┘                          │
                                                                             ▼
                                                              [8. Post-game — sad poo face]
```

\* Per requirement 8, the post-game screen with the **happy poo face** is shown when the success user *finished* (completed the final level). Failure users are routed to levels (same level) after each failed attempt; once they exceed 6 strikes on a level, they are routed to the post-game screen with the **sad poo face**.

**Authoritative sequencing rules (verbatim requirements 7 & 8):**

- **R-0.1** — From *both* result screens, the user returns to the **Levels screen** (§6.3): on **success → the next level**; on **failure → the same level**.
- **R-0.2** — The **Post-game screen** (§6.8) is shown when:
  - a. A **failed** user has exceeded **6 strikes** (failures) → *"הפסדת"* with a **sad poo face**; **or**
  - b. A **success** user has **finished** the game (completed the final level) → same screen structure with a **happy poo face**.
- **R-0.3** — All screens are rendered in **Hebrew with RTL layout**.

---

### 5.1 Screen 1 — Loading Screen

| ID | Requirement |
| :-- | :---------- |
| R-1.1 | On initial application load, the Loading screen is the first screen displayed. |
| R-1.2 | A **loader with a progress indicator** is displayed **at the top** of the screen. Progress must reflect actual asset-loading progress where measurable; if total progress is indeterminate, a looping/animated indicator is acceptable but must be visually a "progress" style element. |
| R-1.3 | Below the loader, the title text **"תפוס את הקקי"** is displayed. |
| R-1.4 | Below the title, an **image of a dog pooping** is displayed. |
| R-1.5 | Below the dog image, an **image of a trash can** is displayed. |
| R-1.6 | When loading completes (progress = 100% or all critical assets resolved), the user is automatically navigated to the **Info screen** (§5.2). No user action is required. |
| R-1.7 | If loading fails or stalls beyond a defined timeout (see NFR-4), an error state must be shown with a **retry** option — the user must never be stranded on an infinite loader. |

**Vertical layout order (top → bottom):** Loader/progress → "תפוס את הקקי" → dog-pooping image → trash-can image.

---

### 5.2 Screen 2 — Info Screen

| ID | Requirement |
| :-- | :---------- |
| R-2.1 | The Info screen displays a **short description of what the game is about**. |
| R-2.2 | The description **must contain the following instruction text verbatim**: > "אסוף כמה שיותר חתיכות קקי במסגרת הזמן שניתנה לך על מנת לסיים כמה שיותר שלבים. אם לא הצלחת לסיים שלב, תוכל להמשיך לנסות עד 6 פעמים" |
| R-2.3 | Below the description, a button with the text **"התחל"** is displayed. |
| R-2.4 | Tapping/clicking **"התחל"** navigates the user to the **Levels screen** (§5.3). |
| R-2.5 | The button must be a primary, clearly tappable call-to-action (minimum touch target 44×44 px; see NFR-5). |

---

### 5.3 Screen 3 — Levels Screen

| ID | Requirement |
| :-- | :---------- |
| R-3.1 | The Levels screen depicts **a road** along which level numbers are arranged in ascending order. |
| R-3.2 | Each level is represented by its **level number** on the road. |
| R-3.3 | A marker with the text **"אתה כאן"** ("you are here") points to the **current level**. On first entry, this is **level 1**. |
| R-3.4 | The marker must update to reflect the user's current level as they progress (see R-7.2, R-7.3). |
| R-3.5 | Selecting the current level navigates the user to the **Pre-game screen** (§5.4) for that level. *(Interaction model: the flow specifies the marker points to level 1 on entry; the current level is the one the user proceeds to play. Completed levels, if shown, must be visually distinguishable from locked/future levels — exact visual treatment is a design detail.)* |
| R-3.6 | Only the current level is playable; future levels are locked/visual-only. |

---

### 5.4 Screen 4 — Pre-game Screen

| ID | Requirement |
| :-- | :---------- |
| R-4.1 | An **image of a trash can** is displayed at the **bottom** of the screen. |
| R-4.2 | A **dog animates onto the screen** and **poops at a defined set of locations** on screen. The exact locations are determined by the level configuration. |
| R-4.3 | The pre-game animation **must run to completion** before gameplay begins; the user cannot skip ahead past the point where poo locations are established (a "skip" affordance for the intro *before* locations are placed is permitted but optional). |
| R-4.4 | After the dog finishes, the text **"יאלה מתחילים"** ("let's go, starting now") appears on screen. |
| R-4.5 | After **"יאלה מתחילים"** is displayed, the flow automatically transitions to the **Game screen** (§5.5) — either after a short visible delay (recommended ~1–2 s) or on user tap; the chosen mechanism must be applied consistently (see Open Questions). |
| R-4.6 | **Continuity invariant:** the poo pieces rendered at their locations during the pre-game animation must appear at the **exact same locations** on the Game screen (R-5.4). |

---

### 5.5 Screen 5 — Game Screen

| ID | Requirement |
| :-- | :---------- |
| R-5.1 | The **trash can image** from the pre-game screen remains at the **bottom** of the screen. |
| R-5.2 | The trash can displays the **number of poo pieces collected so far**, starting at **"0"** at round start. The count updates in real time as pieces are collected. |
| R-5.3 | A **clock/timer image** is displayed at the **top** of the screen, next to a **countdown timer** showing the time remaining for the level. |
| R-5.4 | The **poo pieces appear at the same screen locations** established during the pre-game animation (continuity from R-4.6). |
| R-5.5 | The player interacts using a **hand/palm cursor** that attempts to **lift poo pieces** (the core collection interaction; detailed hit/drag mechanics are specified by the gameplay feature, not here). |
| R-5.6 | The round ends when **either**: (a) the **timer reaches 0** → **failure**; or (b) the **level's completion condition is met** (e.g., all required pieces collected, per level config) → **success**. Exactly one terminal condition must fire — never both simultaneously (see Open Questions for tie-breaking). |
| R-5.7 | On round end, the flow navigates to the **Result screen** (§5.6). |

---

### 5.6 Screen 6 — Result Screen (Success & Failure Variants)

The Result screen has **two variants** sharing the same layout.

**Success variant:**

| ID | Requirement |
| :-- | :---------- |
| R-6.1s | The text **"הצלחת"** (verbatim: `"הצלחת"`) is displayed at the **top** of the screen. |
| R-6.2s | Below the title, a **clock image** displays **the time remaining** when the user finished the level. |
| R-6.3s | A **checkmark icon (✓)** is displayed **next to the clock image**. |
| R-6.4s | Below the clock, the **number of poo pieces collected** during the round is displayed. |
| R-6.5s | Below that number, the **trash can image** is displayed with **that same number inside it**. |

**Failure variant:**

| ID | Requirement |
| :-- | :---------- |
| R-6.1f | Same screen layout as success, but the top text is **" נפסלת "** (verbatim: `"נפסלת"`). |
| R-6.2f | An **"x" icon** is displayed **instead of the checkmark**. |
| R-6.3f | All other elements (clock with time left at round end, collected count, trash can with same number) render identically to the success variant. |

**Shared / Routing:**

| ID | Requirement |
| :-- | :---------- |
| R-6.6 | From **both** variants, the user is returned to the **Levels screen** (§5.3): **success → next level** becomes current; **failure → same level** remains current. |
| R-6.7 | Transition to the Levels screen occurs automatically after a brief display period **or** on user acknowledgement — applied consistently across both variants (see Open Questions). The chosen behavior must allow the user enough time to read their result (minimum ~1.5 s if auto-advancing, or explicit tap if manual). |
| R-6.8 | The result screen must **record the attempt outcome** for strike tracking (see R-8.1). |

---

### 5.7 Transitions — Requirement 7 (Return to Levels)

| ID | Requirement |
| :-- | :---------- |
| R-7.1 | After every Result screen, the user is routed to the Levels screen — **no other destination** (except the post-game path in R-8.1). |
| R-7.2 | On **success**, the Levels screen's "אתה כאן" marker points to the **next level**. |
| R-7.3 | On **failure**, the Levels screen's "אתה כאן" marker still points to the **same level**. |
| R-7.4 | If success occurred on the **final level**, the user is routed to the **Post-game screen (success/finished variant)** per R-0.2b instead of returning to Levels. |

---

### 5.8 Screen 8 — Post-game Screen

| ID | Requirement |
| :-- | :---------- |
| R-8.1a | **Failure trigger:** if a failed user has reached **more than 6 strikes** (failures) — i.e., strike count **> 6** on a level — the user is routed to this screen with the title **"הפסדת"** ("you lost") and a **sad poo face** image displayed **below the buttons**. |
| R-8.1b | **Success trigger:** if the success user has **finished** the game (completed the final level), the same screen is shown with a **happy poo face** instead of the sad one. *(Title text for this variant: see Open Questions — the requirement specifies "הפסדת" for the failed case; the finished-case title must be confirmed.)* |
| R-8.2 | The screen displays **two buttons**, positioned **above** the poo-face image: |
| R-8.2a | Button **"התחל מחדש"** ("restart") → navigates to the **Levels screen with level 1 as current** (resets progress to level 1). |
| R-8.2b | Button **"סיים"** ("finish/exit") → navigates to the **Info screen** (§5.2). |
| R-8.3 | The **poo face image** (sad or happy, per variant) is displayed **below the two buttons**. |
| R-8.4 | Strike count is **reset** when the user chooses "התחל מחדש". |

**Vertical layout order (top → bottom):** Title ("הפסדת") → Buttons ("התחל מחדש", "סיים") → Poo face image.

---

### 5.9 State & Data Requirements (Flow-Level)

| ID | Requirement |
| :-- | :---------- |
| R-9.1 | The flow must maintain, in client state (Zustand, per TECH_STACK): current screen, current level, current-level strike count, collected-piece count for the active round, and round result. |
| R-9.2 | Strike counting: each failed attempt on a level increments that level's strike count by 1. The post-game (sad) trigger fires when strike count **> 6** — i.e., the user gets the initial attempt plus retries consistent with the info-screen promise "תוכל להמשיך לנסות עד 6 פעמים" (up to 6 retries). See Open Questions for the exact boundary interpretation. |
| R-9.3 | All navigation must be **cycle-free of dead-ends**: every screen has at least one defined outgoing transition. |

## 6. Non-Functional Requirements

| ID | Category | Requirement |
| :-- | :------- | :---------- |
| NFR-1 | **Performance** | All screen transitions must be client-side and perceived-instant (≤ 100 ms excluding intentional animations). No full-page reloads between game screens. Aligns with project objectives: Speed, Performance. |
| NFR-2 | **Layout / i18n** | Entire UI rendered in Hebrew with **RTL** directionality. Mirrored layouts must be correct (e.g., icons "next to" the clock must appear on the correct side under RTL). |
| NFR-3 | **Responsive design** | All 8 screens must render correctly on mobile (primary) and desktop viewports using TailwindCSS. Touch targets ≥ 44×44 px. |
| NFR-4 | **Reliability** | Loading screen must not stall indefinitely: implement a timeout with a visible error + retry. Game round must always resolve to exactly one outcome. |
| NFR-5 | **Accessibility** | Buttons must have accessible labels; text must meet WCAG AA contrast against backgrounds; the game must remain navigable without relying solely on color (pass/fail use ✓/x icons). |
| NFR-6 | **Consistency** | Shared assets (trash can, clock, poo pieces) must be visually identical across screens they appear on (pre-game → game → result continuity). |
| NFR-7 | **Architecture** | Implement as functional components with Zustand for state, per TECH_STACK.md. No class components. |

## 7. Acceptance Criteria

1. **AC-1 (Loading):** Opening the app shows the loader at top, "תפוס את הקקי", dog image, trash can image (in that vertical order); on completion the Info screen appears automatically.
2. **AC-2 (Info):** The Info screen displays the exact verbatim instruction string (R-2.2) and a "התחל" button that navigates to Levels.
3. **AC-3 (Levels):** The Levels screen shows a road with level numbers and an "אתה כאן" marker on level 1 on first visit; selecting it starts level 1.
4. **AC-4 (Pre-game):** Entering a level shows the trash can at bottom, the dog animates and poops at the level's configured locations, then "יאלה מתחילים" appears.
5. **AC-5 (Continuity):** Poo piece positions on the Game screen exactly match the positions produced by the pre-game animation.
6. **AC-6 (Game HUD):** The Game screen shows the trash can at bottom with a live count starting at "0", and a clock + countdown timer at top.
7. **AC-7 (Success result):** Completing a level shows the `"הצלחת"` title, clock with remaining time, ✓ icon, collected count, and trash can containing that same number — in the specified vertical order.
8. **AC-8 (Failure result):** Running out of time shows `"נפסלת"` with an "x" icon in place of the ✓, with otherwise identical layout.
9. **AC-9 (Routing):** After success the Levels screen marker points to the next level; after failure it points to the same level; there is no other destination from the Result screen (except AC-11).
10. **AC-10 (Strikes):** A user who fails a level repeatedly is routed to the Post-game screen with "הפסדת" and a sad poo face after exceeding 6 strikes; "התחל מחדש" returns to Levels at level 1, "סיים" returns to the Info screen.
11. **AC-11 (Finished):** A user who completes the final level sees the Post-game screen with a happy poo face and the same two buttons.
12. **AC-12 (Layout of post-game):** Post-game vertical order is title → two buttons → poo face image.
13. **AC-13 (RTL):** All screens render RTL-correct Hebrew with no clipped or mirrored elements on mobile and desktop.
14. **AC-14 (No dead-ends):** QA walkthrough of every screen and both result variants confirms every screen has at least one working outgoing transition.

## 8. Open Questions

| # | Question | Impact | Proposed Default |
| :-- | :------- | :----- | :--------------- |
| Q-1 | Does the post-game (happy) screen appear **only** after the final level, or after **every** successful level? Requirement 8 says "if the SUCCESS user finished" — interpreted as *finished the game*. | Routing | Interpret as: final level only; intermediate successes return to Levels (R-7.4). |
| Q-2 | Exact strike boundary: "reached more than 6 strikes" (> 6) vs. info text "up to 6 times" (6 retries). Do these align (initial try + 6 retries = 7 attempts, strike count > 6)? | Fairness / copy consistency | Confirm with product owner; align both the code trigger and the verbatim info copy. |
| Q-3 | Title text on the post-game screen for the **success/finished** variant — "הפסדת" is specified only for failure. | Copy | Propose "顺利完成" equivalent Hebrew victory title (e.g., "ניצחת!") — needs product owner approval. |
| Q-4 | Does "יאלה מתחילים" auto-advance after a delay, or require a tap? Same question for the Result screen (R-6.7). | UX feel | Auto-advance after 1.5–2 s for pre-game; tap-to-continue on Result so users can read their score. |
| Q-5 | Is the level selectable on the Levels screen, or does tapping "התחל"→Levels→auto-start current level? | Navigation | Current level is pre-selected via marker; tapping the road/current level starts it (R-3.5). |
| Q-6 | What is the level completion condition (all pieces collected? a target count?) | Round end (R-5.6b) | Defer to gameplay/level feature spec. |

---

*End of specification — feature `game-flow`.*
