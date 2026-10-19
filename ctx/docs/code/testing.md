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

Use `node:test` and `node:assert/strict`. For every eligible `src/<path>.mjs` component provide exactly one `test/unit/<path>.test.mjs`; each unit module resolves one actual production component through the single test Composition Root with explicitly registered collaborator fakes. There are currently no declared exclusions. Any future exclusion must identify an existing exact source path and reason in `teqfw.platform.unitTests.exclusions`.

Multi-component, actual crypto/provider, DI composition and runtime tests belong outside `test/unit/`, at their corresponding integration or acceptance level. Avoid wrapping multiple production components into a purported unit fixture. Keep deterministic protocol fixtures separate from production entropy/key material.

## Evidence Limits

No executable package tests exist. `npm run typecheck` uses the declared development dependencies; its current empty declaration/source scaffold cannot establish runtime API compatibility. No lockfile, CI matrix or runtime compatibility evidence has been established.

Protocol scenarios and their observation boundaries are defined once in [wire conformance](../verification/product/wire-conformance.md). Actual run records belong outside durable declarations and must record versions, inputs, commands and applicability.

## Accepted Test Composition and First Increment

One configurable test Composition Root under `test/` is the standard for unit, contract, integration and installed-consumer scenarios. It uses real TeqFW DI and fresh Containers; never manually construct production subjects or duplicate their graph. Configure test mode/registrations before the first resolution. Keep actual host Preprocessor bindings separate from test substitutions. No test infrastructure is added until actual source exists. The [conformance allocation](../verification/product/wire-conformance.md) is the canonical scenario map; do not duplicate it in a second matrix.
Use deterministic fake Crypto/clock/state inputs for one-component unit modules; actual selected parser/fixed or qualified generated checks/JCS/JOSE collaboration and Container resolution belong in test/integration. Future runtime/independent exchange harnesses are separate from unit coverage.
If selected, generated validators are build artifacts, not hand-written business components: decide their exact-path topology exclusions with reasons only once actual paths exist; there are no exclusions now. Private hand-written source modules still need their own one-component unit mapping.
The first parser/Codec increment covers only parser/communication portions of W01/W02/W04, with unsigned raw-parser preparation for W03, and boundary/property cases: escaped duplicate names, prototype-safe materialization, unsafe exponents before rounding, malformed UTF-8 and resource limits. Test both pure rejection and real parser integration. A passing reference corpus without production boundary execution is not acceptance.
Before publishing, inspect the packed tarball and browser import graph, when generation is selected, verify it reproduces exact output with no runtime network/eval/Node built-ins, check canonical root type aliases/subpath consumer resolution, and execute the approved Node/browser/provider matrix. Use Node 24 declarations and verify selected APIs against Node 24.0.0; a passing type-check is not proof of minimum-runtime availability.
Documentation-only changes require ADSM, Markdown local path/fragment review and diff checks; type checks/test execution apply when implementation/type/configuration changes occur. Do not install dependencies just to produce a green empty suite.

Keep five evidence groups separate: pure parser U, real Codec/schema/DI K, later Security/JWS U/K, actual Gate/Desk/Office H/X, and runtime/independent R. The [increment allocation](../verification/product/wire-conformance.md) defines pending signed-message coverage. The first increment includes cv enforcement, encoding without coercion/normalization, Definition structure/support checks, TeqFW selected-export resolution and Node 24+/browser import-graph smoke tests. It does not complete W01–W04 or establish Security conformance.

The bounded [Codec plan](overview.md#first-codec-increment) selects communication messages and Definition checks. Local deterministic artifact tests and explicit remote-main compatibility checks are separate; installed consumers must resolve public declarations under strict NodeNext without JavaScript source analysis or sibling checkouts. No parser, Ajv generator or provider is installed merely to make scaffold tests pass.
