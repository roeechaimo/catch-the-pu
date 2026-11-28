---
name: generate-tests
description: Create comprehensive unit and integration tests for existing logic.
---

## Objective
Ensure code reliability by covering all logic paths with automated tests.

## Workflow

### 1. Requirements Gathering
- Identify the target file and its dependencies.
- Understand the core functionality and edge cases.
- Find the existing test framework and conventions in nearby tests, project config, or `TECH_STACK.md`.

### 2. Strategy
- Decide between Unit, Integration, or E2E tests.
- Mock external services and heavy dependencies.

### 3. Implementation
- Write test cases for the "happy path".
- Add edge cases (null values, error boundaries, empty states).
- Follow the Arrange-Act-Assert pattern.

### 4. Verification
- Run the tests and ensure they pass.
- Check code coverage.

## Constraints
- Never commit tests that are flaky.
- Follow the project’s coverage policy and prioritize behavior that could regress.
