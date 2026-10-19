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

## Proposed Implementation Harness

**PROPOSED — awaiting human architectural approval.** The [conformance allocation](../verification/product/wire-conformance.md) is the canonical scenario map; do not duplicate it in a second matrix.
Use deterministic fake Crypto/clock/state inputs for one-component unit modules; actual parser/generated schemas/JCS/JOSE collaboration and Container resolution belong in test/integration. Future runtime/independent exchange harnesses are separate from unit coverage.
Generated validators are build artifacts, not hand-written business components: decide their exact-path topology exclusions with reasons only once actual paths exist; there are no exclusions now. Private hand-written source modules still need their own one-component unit mapping.
The first parser/Codec increment must include W01–W04 and boundary/property cases: escaped duplicate names, prototype-safe materialization, unsafe exponents before rounding, malformed UTF-8 and resource limits. Test both pure rejection and real parser integration. A passing reference corpus without production boundary execution is not acceptance.
Before publishing, inspect the packed tarball and browser import graph, verify standalone generation reproduces exact output with no runtime network/eval/Node built-ins, check canonical root type aliases/subpath consumer resolution, and execute the approved Node/browser/provider matrix. A type-check must not acquire Node 26 APIs accidentally through scaffold declarations.
Documentation-only changes require ADSM, Markdown local path/fragment review and diff checks; type checks/test execution apply when implementation/type/configuration changes occur. Do not install dependencies just to produce a green empty suite.
