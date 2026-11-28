---
name: spec-driven-flow
description: Turn a feature request into a product spec, technical design, implementation plan, task list, and handoff.
---

## Workflow

Find the project's existing feature documentation and use its conventions. If there is no convention, create a folder such as `docs/features/<feature-name>/`. Check for existing documents before drafting.

1. Write `spec.md` with the `write-feature-spec` skill. Use the product manager perspective to define the user problem, scope, and acceptance criteria.
2. Write `design.md` with the `design-document` skill. Use the senior architect perspective to document the architecture and trade-offs.
3. Write `plan.md` from the agreed requirements and design. Record affected components, sequencing, dependencies, and verification.
4. Write `tasks.md` with the `task-breakdown` skill. Use the technical lead perspective to identify deliverables and checks.
5. Cross-check the documents with `audit-feature`. Correct contradictions within the drafting scope and record unresolved decisions.
6. Write `implementation_instructions.md` with links to the four documents, the order of work, relevant skills, and verification commands. Keep it usable as a handoff in any supported client.

When custom subagents are available and delegation is appropriate, delegate spec, design, and task breakdown to the matching roles. Pass each agent the preceding outputs and ask it to own one deliverable. Otherwise complete the same stages in the current session. Use each client's native skill invocation or locate the skill by name.
