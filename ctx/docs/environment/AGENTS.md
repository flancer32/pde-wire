# Environment Context

- Path: `ctx/docs/environment/AGENTS.md`
- Template Version: `20260708`
- Changed: `20261105`

## Purpose

Defines the environment documentation level. Documents at this level describe runtime assumptions, external prerequisites, and operational constraints relevant to the package.

## Level Map

- `AGENTS.md` — level definition and local routing.
- `overview.md` — runtime assumptions and package environment constraints.

## Level Boundary

Defines environment conditions and external prerequisites.

Does NOT define product meaning, architecture ownership, or source-level implementation details.

## Reading and Editing

Read [overview.md](overview.md). Preserve product → architecture → environment → code authority and canonical pde-skill meaning. Check matching semantic skins before edits; none exist. Keep observations outside declarations.

## Template Local Rule

- Preserve project-specific nested environment subdirectories such as deployment, runtime, or operations areas when they improve maintainability.
