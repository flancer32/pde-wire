---
name: project-conventions
description: Project-specific conventions. Use for every task in the @flancer32/pde-wire repository.
---

# Project Conventions

`AGENTS.md` overrides this file.

## Repositories

- `flancer32/pde-wire` and its `ctx/` are one repository; inspect and manage their changes together.
- `ctx/` is the authoritative package cognitive context. Read `ctx/AGENTS.md` and relevant documents before changing product or architecture decisions.
- The sibling `../pde-skill/skills/pde-skill/` owns canonical PDE network semantics. Source provenance and the inspected baseline are recorded in `ctx/docs/architecture/sources.md`; the sibling is not a runtime dependency.

## Workflow

- Work in the repository's `main` branch. This project rule overrides any GitHub-skill instruction to use a separate branch.
- At the start of work, check upstream for the root repository and safely fast-forward local `main` when possible. `ctx/` shares this branch and needs no separate synchronization.
- Before changes, inspect every affected working tree. Do not overwrite local changes or force synchronization across divergent history.
- Do not commit or push unless the user requests it.
- When an `npm` or `git` operation is known in advance to require network access, request `sandbox_permissions: "require_escalated"` for the initial command.
- Keep local read-only Git inspection and local npm checks in the sandbox when they do not need network or external system access.

## Project-local skills

- Before reading a project-local skill, inspect its directory entry with `ls -la` and resolve symlinks with `readlink -f` or an equivalent command. Skill entries may point into `node_modules`; check the target before concluding that a skill is absent.

## Communication

- User: Russian; code, comments, documentation, commits, and identifiers: English.
- Report changes, verification, and remaining risks.

## Project boundaries

- `@flancer32/pde-wire` supplies shared PDE Wire v1 formats, cryptography and protocol checks for Gate, Desk and Office; it is not an application or transport host.
- Preserve Gate authorization, Desk Grants and Resource execution, and Office mediation under their existing owners. Protocol checks cannot grant authority or introduce automatic Invocation replay.
- Follow `teqfw-platform` for package architecture and conventions. Keep runtime-specific composition in consuming hosts and Node-only discovery outside browser-reachable modules.
- Use native `.mjs` source and the canonical root `types.d.ts`. Public APIs, adapters and the DI namespace remain subject to the decisions in `ctx/docs/architecture/decisions.md`.

## Validation

- Use the local fast path and targeted owner tests for implementation changes; add type checks for declaration/compiler changes and full L1 according to risk.
- Run `teqfw-platform .` for source/unit-test topology changes; map `src/<path>.mjs` to `test/unit/<path>.test.mjs`, one production component per unit module. Declare exact exclusions with reasons; do not infer them.
- Use `teqfw-esm-validator` and run `teqfw-esm-validator src` for source-module changes; exclude documentation, metadata and tests from this source-form check.
- Use `adsm-ctx` and run `adsm-ctx validate` for cognitive-context changes. Keep durable verification specifications separate from run evidence.
- Run `git diff --check` in every affected repository. Package checks alone do not establish PDE runtime conformance; use `ctx/docs/verification/product/wire-conformance.md` for evidence boundaries.

## GitHub

- Run every `gh` command with `sandbox_permissions: "require_escalated"`, because GitHub CLI credentials are stored in the OS keyring and are unavailable inside the sandbox.
- Do not read, print, export, or replace tokens. Use `gh` for GitHub API operations.
- In all multiline text sent to GitHub, including issues and comments, use actual line breaks; never send literal `\n`.

## Shared memory

- `flancer32/ai-memo` is the shared cross-project issue tracker and memory. Source identity: `flancer32/pde-wire`; package issue resolver: `flancer32/pde-wire`.
- Every issue must name the project or projects expected to resolve it. These conventions do not authorize automatic issue creation or messages to others.
- Notes: `project/flancer32/pde-wire/`.
- When referring to a commit in another repository, use its full GitHub URL: `https://github.com/vendor/name/commit/<sha>`.

## Standards and Check Selection

Follow root standards/verification routing and [canonical verification policy](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/verification-and-compatibility.md). Prefer latest stable standards; record older negotiated revisions as compatibility. Use the local fast path and changed-owner tests; add direct consumer and minimal successful integration checks for affected boundaries, expanding by risk. Keep all security and deep suites available; never imply omitted coverage passed.

## First-party dependency policy

Follow the [canonical dependency policy](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/verification-and-compatibility.md#development-dependencies): never track or generate npm lockfiles; declare every actively developed first-party PDE dependency as `github:flancer32/<repository>` without any ref, including overrides and transitive owners. CI and LIVE must resolve and verify a fresh remote-default-branch graph and fail on refresh or integration failure. Project `.npmrc` must set `package-lock=false` and `prefer-online=true`; preserve required settings. Never commit `file:` dependencies.
