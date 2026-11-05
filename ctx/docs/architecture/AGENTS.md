# Architecture Context

- Path: `ctx/docs/architecture/AGENTS.md`
- Template Version: `20260708`
- Changed: `20261105`

## Purpose

Defines the architecture documentation level. Documents at this level describe stable engineering structure, responsibilities, trust and integration boundaries, and constraints established by product meaning and canonical PDE contracts.

## Level Map

- `AGENTS.md` — level definition and local routing.
- `overview.md` — package architecture, ownership boundaries, and integration constraints.

## Level Boundary

Defines package architecture and its constraints.

Does NOT define product meaning, runtime environment, or code-level implementation details.

## Reading and Editing

Read [overview.md](overview.md). Preserve product → architecture → environment → code authority and canonical pde-skill meaning. Check matching semantic skins before edits; none exist. Keep observations outside declarations.

## Template Local Rule

- Preserve project-specific nested architecture subdirectories such as runtime, state, integration, or lifecycle areas when they improve maintainability.
