---
name: design-document
description: Generate a comprehensive technical design document for a new feature or system.
---

## Objective
Establish a clear technical roadmap before implementation to ensure alignment across the team.

## Workflow

### 1. Context Collection
- Gather requirements from the user.
- Identify the target area (Frontend, Backend, or Infrastructure).
- Review `TECH_STACK.md` for architectural constraints.

### 2. Document Structure
Create a document with the following sections:
- **Title & Overview**: Brief description of the feature.
- **Problem Statement**: Why are we building this?
- **Proposed Solution**: High-level approach.
- **Technical Architecture**:
    - (Frontend) Component structure, State management, UI/UX flow.
    - (Backend) API endpoints, DB schema changes, Logic flow.
- **Complexity & Risks**: Potential bottlenecks or security concerns.
- **Dependencies**: New libraries or external services.

### 3. Review & Iteration
- Present the draft to the user.
- Refine based on feedback.

## Constraints
- Deliver the design and identify decisions that need review. Continue to implementation when the user has requested it and the design is actionable.
- Ensure the design aligns with existing patterns in the codebase.
