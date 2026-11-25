# Focused Verification

- Path: `ctx/docs/code/testing.md`
- Template Version: `20261104`
- Changed: `20261105`

Run `npm test`, `npm run typecheck`, `npm run check:platform`, `npm run check:esm`, `npm run check:context`, `npm run pack:check` and `git diff --check` for changed boundaries. Capture verbose logs outside context. ESM CLI may need permission to launch its child process.

Unit mapping: `src/Wire.mjs` → `test/unit/Wire.test.mjs`, .mjs extension, no exclusions. Tests use real Ed25519 signatures, semantic round trip, substituted arguments, wrong key/algorithm, duplicate raw signed JSON members, noncanonical JSON encoding, correlation, bounded local input, Consent inventory, deletion notification, Discovery and Invocation validation; the target requires rejecting Consent inventory and Consumer enrollment as well as removed Policy synchronization and Consumer roster message types. `test/integration/v4.test.mjs` checks fixed browser asset delivery. These tests do not establish an authenticated Gate/Office/Desk application vertical; that belongs to the consuming Gate group. Legacy v3 is rejected without negotiation.

## Verification Target Boundary

Keep executable test organization, framework conventions, fixtures, and isolation at the code level. A durable specification under `ctx/docs/verification/` states its primary declared target, observable expectation, applicability, interpretation limits, and blind spots. Distinguish project health checks from product verification; use the project-specific scope and limits above and the `adsm-ctx` testing and verification guidance.
