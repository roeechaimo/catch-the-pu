---
name: refactor-logic
description: Improve code readability and performance without changing behavior.
---

## Objective
Safely transform complex or messy code into clean, efficient, and maintainable logic.

## Workflow

### 1. Analysis
- Read the existing code and understand the edge cases.
- Identify "code smells" (long methods, deep nesting, magic numbers).
- Check `TECH_STACK.md` for preferred patterns.

### 2. Planning
- Outline the target structure for an extensive refactor.
- List the specific changes (e.g., "Extract function X", "Replace loop with map").

### 3. Implementation
- Execute the refactor in atomic steps.
- Ensure no functional changes are introduced.

### 4. Verification
- Run existing tests.
- Verify that the logic still handles previous edge cases.
- Confirm the new code is more readable.

## Constraints
- Do NOT change the API signature unless explicitly requested.
- Ensure the refactored code has better performance or significantly better readability.
