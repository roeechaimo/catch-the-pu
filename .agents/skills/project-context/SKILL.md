---
name: project-context
description: Generate or refresh TECH_STACK.md and PROJECT_CONTEXT.md from repository evidence. Use when someone wants to set up project context for an existing codebase or a new project.
disable-model-invocation: true
---

# Project context

Run this workflow only when the user directly invokes `project-context`. Wait for an explicit invocation if the client surfaces the skill automatically.

Generate project guidance in the consumer repository. Use the current project brief and repository files as evidence.

## Inspect the project

1. Identify the target repository or requested subproject. Read its agent instructions, README, and existing context documents. In a monorepo, identify package boundaries and where commands and conventions apply.
2. For technical context, check manifests, lockfiles, version files, CI, build and test configuration, and representative source. Record the important runtimes, frameworks, package managers, architecture, and commands. Use lockfiles for resolved versions, manifests for declared ranges, and CI or version files for runtime pins.
3. For product context, read user-facing docs, specs, and representative entry points. Capture the purpose, audience, key workflows, and domain terms where the evidence supports them. Record priorities and scope boundaries only when the user or project documents establish them.
4. For a new project, use the user's brief and any scaffold. Identify planned choices as planned. For an empty repo without a brief, offer the manual templates or ask for a short description if it would unblock a useful draft.

## Draft the context

- Reuse equivalent maintained docs for each type of context independently. For example, an architecture guide may cover the tech stack while the product context still needs a new file. Report the paths and mention any that project guidance could link to.
- Create missing documents in the target project's root when asked to generate them. For draft or preview requests, show the proposed content in the response. Update existing authored content only when the user requests a refresh. Replace a clearly unfilled starter template when generating that document, and preserve any project details already filled in.
- Use `TECH_STACK.md` for the stack and versions, repository layout and boundaries, build and verification commands, and relevant engineering conventions. Use `PROJECT_CONTEXT.md` for the purpose, audience, main workflows, domain terms, and documented priorities or boundaries. Omit sections that have no useful evidence.
- Link key claims and commands to their repo-relative sources. Label inferences and planned choices. If sources disagree, cite the discrepancy and ask a focused question only when it affects the result. Exclude secrets and local credentials.

Summarize the files drafted, written, or reused, along with any open questions that affect their use.
