# Package Validation

- Path: `ctx/docs/code/testing.md`
- Changed: `20261019`

## Commands

From the package root:

```bash
adsm-ctx validate
teqfw-platform .
npm test
npm run typecheck
git diff --check
```

After source changes also run `teqfw-esm-validator src` using its applicable skill/profile. No source modules exist at initialization, so that source-form check is not applicable yet. Do not treat documentation checks, empty test discovery or source topology as protocol conformance.

## Test Ownership

Use `node:test` and `node:assert/strict`. For every eligible `src/<path>.mjs` component provide exactly one `test/unit/<path>.test.mjs`; each unit module tests one production component with explicit fakes. There are currently no declared exclusions. Any future exclusion must identify an existing exact source path and reason in `teqfw.platform.unitTests.exclusions`.

Multi-component, actual crypto/provider, DI composition and runtime tests belong outside `test/unit/`, at their corresponding integration or acceptance level. Avoid wrapping multiple production components into a purported unit fixture. Keep deterministic protocol fixtures separate from production entropy/key material.

## Evidence Limits

`npm test` currently discovers zero tests. `npm run typecheck` needs installed development dependencies; a compiler borrowed from another checkout is only a scoped fallback, not proof of reproducible package setup. No lockfile, CI matrix or runtime compatibility evidence has been established.

Protocol scenarios and their observation boundaries are defined once in [wire conformance](../verification/product/wire-conformance.md). Actual run records belong outside durable declarations and must record versions, inputs, commands and applicability.
