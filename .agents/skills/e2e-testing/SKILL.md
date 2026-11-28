---
name: e2e-testing
description: Create or maintain end-to-end browser tests for critical user journeys.
---

## Objective
Verify that the entire system works together from the user's perspective by simulating real browser interactions.

## Workflow

### 1. Scenario Definition
- Identify the critical user journey (e.g., "Add to Cart and Checkout").
- Define the "Happy Path" and key "Negative Scenarios".

### 2. Framework Setup
- Find the browser test runner in the project configuration or `TECH_STACK.md`.
- Identify existing Page Objects or helpers to reuse.

### 3. Implementation
- Write the test script using locators that are resilient to UI changes (e.g., `data-testid`).
- Implement setup/teardown logic (e.g., logging in, cleaning up DB).
- Follow existing test organization and reuse page objects where the project uses them.

### 4. Verification
- Run the test with the project’s normal command. Use headed execution or traces when diagnosing a failure.
- Verify that the test produces clear screenshots/videos on failure.

## Constraints
- Use the runner’s retrying assertions and wait for observable application state.
- Keep tests independent and idempotent.
- Ensure the test cleans up any data it creates.
