---
name: commit-message
description: Draft a commit message for staged changes using the project’s commit conventions.
---

## Objective
Maintain a clean, searchable, and machine-readable git history using the project’s commit convention.

## Workflow

### 1. Analysis
- Analyze staged changes using `git diff --cached`.
- Check the project’s instructions, commit lint configuration, and recent history. If nothing is staged, say which changes the proposed message describes.

### 2. Formatting
- Default to `<category>: <description>` when the project has no established format.
- **Category**: The type of change (e.g., feat, fix, refactor).
- **Description**: A short summary of the change.

## Constraints
- Use a concise imperative subject, preserving the casing of names and identifiers.
- Return the proposed message.
- **Example**: `feat: add login validation logic`
