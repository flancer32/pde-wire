# Source and Public API

- Path: `ctx/docs/code/overview.md`
- Template Version: `20260605`
- Changed: `20261124`

`src/Wire.mjs` is the single DI-addressed service component. `types.d.ts` describes the v4 message names, envelope, Identity and Wire service. `createIdentity()` creates a nonextractable signing key and RFC7638 public-key thumbprint. `message` and `validate` detach and validate v4 objects, including UUID identity fields, Desk routes, required `deskId` bindings, complete Consumer inventory and Policy snapshots. `sign` covers the complete message; `verify` checks trusted key/signature and parses the signed bytes; `inspect` establishes no provenance. `correlate` compares result type, full context, `replyTo` and relevant administrative/Invocation identifiers.

Input limits: 1 MiB UTF-8/compact messages, depth 64, 100000 parsing/copy tokens, 1024 collection entries, bounded identifiers/reasons/labels. JSON rejects unsafe integers, malformed Unicode, duplicate names, accessors and non-JSON local values. The v4 Policy snapshot messages represent descriptive Desk exposure; no legacy session or preparation API is exported.

Use owning DI namespaces and export-scoped dependencies for runtime collaboration; public npm runtime component imports are not the integration contract. Ordinary business decisions remain in their component. Small protocol helpers remain private in this service.

## Test Boundary

See [testing](testing.md) for the implementation checks, their scope, and limitations.
