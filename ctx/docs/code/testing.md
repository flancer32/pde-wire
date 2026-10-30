# Focused Verification

- Path: `ctx/docs/code/testing.md`
- Changed: `20261030`

Run `npm test`, `npm run typecheck`, `npm run check:platform`, `npm run check:esm`, `npm run check:context`, `npm run pack:check` and `git diff --check` for changed boundaries. Capture verbose logs outside context. ESM CLI may need permission to launch its child process.

Unit mapping: `src/Wire.mjs` → `test/unit/Wire.test.mjs`, .mjs extension, no exclusions. Tests use real Ed25519 signatures, semantic round trip, substituted arguments, wrong key/algorithm, duplicate raw signed JSON members, noncanonical JSON encoding, correlation, bounded local input and pre-access inventory. Integration checks fixed browser asset delivery. These tests do not establish an authenticated Gate/Office/Desk application vertical; that belongs to the consuming Gate group. Old suites validating obsolete protocols were removed under the authorized restructuring.
