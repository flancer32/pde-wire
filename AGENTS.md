# Root Level

## Purpose

Root-level working rules for the PDE Wire repository (`@flancer32/pde-wire`).

## Project Context

- Read `.agents/skills/project-conventions/SKILL.md` before working on this project.
- `src/` contains implementation modules; `test/` contains tests.
- `ctx/` is reserved for project cognitive context. Consult its instructions and documentation when available before making product decisions.
- If `ctx/` is mounted as a separate repository, keep its changes and Git operations separate from this repository.

## Working Rules

- Communicate with the developer in Russian.
- Write source code, comments, documentation, commit messages, and identifiers in English.
- Inspect relevant context and existing conventions before modifying files.
- Preserve the current architecture and terminology unless explicitly instructed otherwise.
- Explain the need before adding production dependencies.
- Run relevant tests and type checks after changes; report changes, verification, and remaining risks.
- Do not commit or push unless explicitly requested.

## Root File Protection

Do not modify this file, `.gitignore`, or `README.md` unless explicitly instructed by the human.

## GitHub CLI

- Run every `gh` command with `sandbox_permissions: "require_escalated"`; credentials are stored in the OS keyring.
- Do not read, print, export, or replace tokens. Use `gh` for GitHub API operations.

## Standards and Verification

Follow the [modern-first strategy](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/teqfw.md#modern-first-external-standards) (latest stable specifications; older clients are compatibility) and [canonical verification policy](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/verification-and-compatibility.md) (L0–L4, scope and risk). Use meaningful fast checks routinely, deep tests at the changed responsibility, and minimum successful-path integration for relevant package changes. Preserve security invariants and every existing deep suite. Report actual commands, results and omitted coverage; documentation validation is not runtime qualification. Local commands: `npm run verify:fast` (L0), `npm run verify` (full L1); see `ctx/docs/code/testing.md` for scope and group ownership.
