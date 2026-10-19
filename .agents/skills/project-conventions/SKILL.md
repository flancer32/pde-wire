---
name: project-conventions
description: Project-specific conventions for tasks in the @flancer32/pde-wire repository.
---

# Project Conventions

`AGENTS.md` overrides this file.

## Repositories and Context

- The product repository is `flancer32/pde-wire`.
- `ctx/` is reserved for cognitive context. Read its instructions and relevant documentation when available before changing product decisions.
- If `ctx/` is a separate repository, inspect and manage its working tree independently.
- Do not modify context unless the task requires a context change.

## Workflow

- Inspect the affected working tree and existing conventions before changes.
- Preserve existing architecture and terminology.
- Do not commit or push unless the user requests it.
- Explain the need before adding production dependencies.

## Communication

- User: Russian; code, comments, documentation, commits, and identifiers: English.
- Report changes, verification, and remaining risks.

## Implementation

- Use Node.js ESM modules with the `.mjs` extension under `src/`.
- Keep automated tests under `test/` with the `.test.mjs` suffix.
- Maintain public package declarations in `types.d.ts`.
- Keep local secrets in the ignored `.env`; document safe configuration examples in `.env.example`.

## Validation

- Run `npm test` and `npm run typecheck` after relevant changes.
- Run `git diff --check` in every affected repository.

## GitHub

- Run every `gh` command with `sandbox_permissions: "require_escalated"`.
- Do not read, print, export, or replace tokens. Use `gh` for GitHub API operations.
- Use actual line breaks in multiline GitHub text.
