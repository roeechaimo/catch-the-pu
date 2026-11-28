---
name: api-docs
description: Generate or update comprehensive API documentation (Markdown or OpenAPI).
---

## Objective
Ensure all external and internal API contracts are clearly documented for other developers.

## Workflow

### 1. Endpoint Discovery
- Scan the code for route definitions and controller logic.
- Identify methods, paths, and middleware.

### 2. Schema Extraction
- Identify request body parameters and types.
- Identify response codes and body structures.
- Document any required headers (e.g., Auth tokens).

### 3. Generation
- Format the output in Markdown or OpenAPI (YAML/JSON).
- Include clear descriptions for each field.

## Constraints
- Never include sensitive data in documentation.
- Ensure the documentation is in sync with the current implementation.
