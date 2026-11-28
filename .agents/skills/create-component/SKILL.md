---
name: create-component
description: Generate a standardized, performant UI component or logic unit (hook, composable, service) adapted to the project's frontend framework.
---

## Objective
Accelerate frontend development while maintaining consistency, accessibility, and clean logic — adapted to whichever framework `TECH_STACK.md` specifies.

## Workflow

### 1. Specification
- Identify the component name and its purpose.
- Determine if it's a "Presentational" (UI) or "Container" (Logic) unit.
- Inspect nearby components and project manifests to determine the framework, version, and conventions. Use `TECH_STACK.md` when available.

### 2. Framework-Specific Implementation

**React:**
- Follow existing function component and props conventions. Extract a hook when logic is reused or independently complex.

**Vue.js:**
- Follow the project’s Single File Component and API conventions. Extract a composable for reusable logic.

**Angular:**
- Match nearby components’ standalone or NgModule setup. Use a service for shared logic when appropriate.

### 3. Common Requirements (all frameworks)
- Ensure proper accessibility (ARIA labels, keyboard navigation).
- Use the project’s existing styling system.
- Handle loading, empty, and error states.

### 4. Optimization
- Minimize unnecessary re-renders / reactivity triggers.
- Keep the component focused on a single responsibility (SRP).

## Constraints
- Follow existing localization and folder conventions.
- Check responsive behavior where relevant.
