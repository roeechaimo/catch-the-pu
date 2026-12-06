# Repository instructions

These instructions apply throughout Catch the Pu.

## Start here

- Read [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) for product rules and [TECH_STACK.md](TECH_STACK.md) for architecture and tooling.
- For gameplay changes, read the relevant sections of the [game-flow spec](features/game-flow/spec.md) and [design](features/game-flow/design.md). Check the current code and tests before describing shipped behavior. Call out discrepancies that affect the requested change.
- Use [README.md](README.md) for local setup and test commands.

## Working conventions

- Propose a short plan before executing complex changes. Keep changes in logical units and complete the requested logic. Explain any necessary gaps.
- Use functional React components, composition, and strict TypeScript. Avoid `any` in handwritten code. Give values concrete types or narrow `unknown` at input boundaries.
- Keep routes thin. Put progression and transition rules in the game-flow machine and store. Change level targets, time limits, and attempt limits in [level-config.ts](src/features/game-flow/store/level-config.ts).
- Keep player-facing Hebrew copy in [copy.ts](src/features/game-flow/copy.ts) where practical. Follow the [RTL stylesheet guidance](src/styles/rtl/logical.css) for logical layout properties and the playfield coordinate exception.
- Preserve touch, mouse, and keyboard collection, reduced-motion behavior, and piece positions across the pre-game and play screens when editing the affected UI.
- Let TanStack regenerate `src/routeTree.gen.ts` after route changes.

## Verification and review

- Run `npm run typecheck` and `npm test` for code changes. Run `npm run e2e` for changes to gameplay, navigation, input, or RTL layout. Run `npm run build` for build or hosting changes.
- When changing gameplay rules, check the relevant success, retry, loss, and victory paths. Keep round settlement single-shot, including when collection and timeout occur close together.
- Keep the README, product docs, and stack guidance aligned with changes to commands, gameplay, or architecture. Report checks run and any relevant checks left unverified.
- In reviews, check architectural alignment, security, performance, readability, and documentation.

## Agent assets

- Tool-specific agent definitions live in `.codex/agents/`, `.cursor/agents/`, and `.opencode/agents/`.
- Shared procedural skills live in `.agents/skills/`. Follow the Agent Skills format with one `SKILL.md` per skill directory, a lowercase, hyphenated `name` matching the directory, and a one-sentence `description` stating when the skill applies. Use **Objective**, **Workflow**, and **Constraints** sections in the body.
