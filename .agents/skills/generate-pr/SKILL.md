---
name: generate-pr
description: Draft a pull request title and description from a branch diff and its verification results.
---

## Objective
Provide clear context for reviewers to speed up the approval process.

## Workflow

### 1. Diff Analysis
- Use the intended base branch and review `git diff <base>...HEAD`. Distinguish any requested uncommitted work from the branch diff.
- Identify the core changes and any breaking changes.

### 2. Synthesis
Draft the description following this structure:
- **Title**: Clear, action-oriented.
- **Problem**: What was the issue or requirement?
- **Solution**: High-level explanation of the fix/implementation.
- **Key Changes**: Bullet points of notable changes.
- **Testing**: How was this verified?

### 3. Template Integration
- Use the `.github/pull_request_template.md` if available.

## Constraints
- Keep it concise but descriptive.
- Identify all TODOs or unresolved items.
