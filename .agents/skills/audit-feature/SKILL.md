---
name: audit-feature
description: Check all the content of the feature folder for contradictions, present findings, and suggest fixes in the relevant locations.
---

# Skill: Audit Feature 🕵️‍♂️

## Objective
Thoroughly review all documentation and files within a specific feature folder (`spec.md`, `design.md`, `plan.md`, `tasks.md`, etc.) to identify inconsistencies, contradictory statements, or gaps in logic.

## Workflow

1.  **Gather Context**:
    - Identify the target feature folder provided by the user.
    - Read and analyze all relevant files within the feature folder:
      - `spec.md` (Product specifications and user requirements)
      - `design.md` (System design and architecture)
      - `plan.md` (Technical implementation approach)
      - `tasks.md` (Granular actionable tasks)

2.  **Cross-Reference Analysis**:
    - Compare the documents against each other meticulously.
    - Identify contradictions. Examples:
      - A design choice in `design.md` that conflicts with a requirement in `spec.md`.
      - Tasks defined in `tasks.md` that correspond to missing steps in `plan.md`.
      - Non-goals in `spec.md` that are actively being implemented in `plan.md` or `tasks.md`.
    - Note any missing pieces of information that leave ambiguity.

3.  **Synthesize Findings**:
    - Organize any discovered issues logically by severity (e.g., Critical Contradiction, Minor Inconsistency, Missing Detail).

4.  **Present and Suggest Fixes**:
    - Present the organized findings clearly to the user. Include exactly where the contradiction or issue exists (referencing specific file names and sections).
    - Provide concrete, actionable suggestions on how to resolve each issue.
    - An audit request produces findings. Apply fixes when the user has also requested edits or approves specific changes.

5.  **Apply Approved Changes**:
    - Once the user gives their approval or correction, apply the agreed-upon fixes directly to the relevant documents within the feature folder.

## Output Format
Start by outputting a clear summary report detailing your findings, labeled section by section. Upon user approval, make precise updates to the designated files.
