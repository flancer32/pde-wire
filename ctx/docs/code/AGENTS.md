# Code Context

- Path: `ctx/docs/code/AGENTS.md`
- Template Version: `20260708`
- Changed: `20261105`

## Purpose

Defines the code documentation level. Documents at this level map accepted architecture into implementation constraints, source responsibilities, public contracts, and verification expectations.

## Level Map

- `AGENTS.md` — level definition and local routing.
- `overview.md` — implementation boundaries and code responsibilities.
- `testing.md` — test strategy and verification expectations.

## Level Boundary

Defines implementation mapping, code-level invariants, and verification expectations.

Does NOT define product meaning, architecture ownership, or runtime environment facts.

## Reading and Editing

Read [overview.md](overview.md), [testing.md](testing.md). Preserve product → architecture → environment → code authority and canonical pde-skill meaning. Check matching semantic skins before edits; none exist. Keep observations outside declarations.

## Template Local Rule

- Preserve project-specific nested code subdirectories such as modules, packages, or test areas when they improve maintainability.
