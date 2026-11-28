---
name: systematic-debugging
description: Identify and resolve bugs using a logical, scientific approach.
---

## Objective
Reduce mean-time-to-repair (MTTR) by moving from "guess-and-check" to "hypothesize-and-verify".

## Workflow

### 1. Reproduction
- Gather the exact steps to reproduce the issue.
- Identify the environment and data state.

### 2. Hypothesis Generation
- Analyze logs, stack traces, and network requests.
- Propose 2-3 potential causes based on the evidence.

### 3. Isolation
- Use binary search (commenting out code) or debuggers to isolate the fault.
- Verify assumptions at each step.

### 4. Resolution
- Implement the fix.
- Verify the fix against the reproduction steps.
- Check for regression in related areas.

## Constraints
- Do not just fix the symptom; fix the root cause.
- Report the root cause, the change, and how you verified it.
