---
name: code-review
description: Review a patch, branch, or pull request for bugs, regressions, and missing verification.
---

## Objective
Ensure code quality, catch bugs early, and maintain architectural consistency.

## Workflow

### 1. High-Level Check
- Does the code fulfill the requirements?
- Is it aligned with `AGENTS.md` and `TECH_STACK.md`?

### 2. Technical Heuristics
Review for:
- **Correctness**: Logical bugs, race conditions, edge cases.
- **Maintainability**: Clear naming, S.O.L.I.D principles, DRY.
- **Security**: Sanitized inputs, secure auth patterns.
- **Performance**: Unnecessary re-renders, slow loops, N+1 queries.

### 3. Feedback Delivery
- Use a supportive tone.
- Provide examples for suggested changes.
- Lead with actionable findings ordered by impact. Cite file and line, and explain how the issue affects a real code path.

## Constraints
- Do not just identify problems; suggest solutions.
- Be objective and point to specific rules or patterns.
