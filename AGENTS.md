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
