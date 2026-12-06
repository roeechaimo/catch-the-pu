# Project context

Catch the Pu (תפוס את הקקי) is a casual Hebrew-language browser game for mobile and desktop players. The goal is to clean up after the dog by collecting every poo piece in a round before the timer expires.

## Player flow

1. **Loading and Info.** Prepare the game assets, then show the rules and Start button.
2. **Levels.** Highlight the current playable level on the map. The player selects it to begin the round.
3. **Pre-Game and Game.** The dog places the pieces during the intro. The round starts automatically after the intro, with the pieces in the same locations. Players drag pieces into the bin by touch or mouse, or use keyboard activation to collect a focused piece.
4. **Post-Level.** Show the outcome, pieces collected, and time remaining. A failed round also shows attempts remaining. The result advances automatically after three seconds.
5. **Next level, retry, or terminal screen.** A successful round advances to the next level or Victory. Failure returns to the same level while attempts remain and leads to Post-Game when the fifth attempt fails. From either terminal screen, players can restart from level 1 or exit to Info.

## Gameplay terms and rules

- A **level** defines the piece target and time limit. The current game has 12 levels, with targets from 8 to 26 pieces and time limits from 16 to 30 seconds. See [level-config.ts](src/features/game-flow/store/level-config.ts) for exact values.
- A **round** is one attempt at a level. The countdown starts when play begins. Collecting every piece within the time limit clears the level.
- A **strike** is a failed attempt. Each level allows five attempts total, including the first try.
- A **session** tracks the current level, strikes, and round in memory. Reloading the page starts with fresh state.

## Product priorities

1. Make the next action, collection progress, and attempts remaining easy to understand.
2. Keep gameplay responsive on touch screens and desktop. Preserve Hebrew RTL layout, keyboard operation, and reduced-motion support.
3. Keep the yard, intro, and results visually consistent so players can follow pieces and outcomes across screens.

The current scope is single-player, Hebrew-only play. Accounts, cross-session saves, leaderboards, and additional locales are outside the current scope.

See the [game-flow specification](features/game-flow/spec.md) for detailed product requirements and [TECH_STACK.md](TECH_STACK.md) for implementation ownership.
