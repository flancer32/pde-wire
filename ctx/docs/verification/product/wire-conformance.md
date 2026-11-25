# Wire Conformance Review

- Path: `ctx/docs/verification/product/wire-conformance.md`
- Changed: `20261124`

Primary target: [Wire product scope](../../product/overview.md); secondary target: [portable architecture](../../architecture/overview.md). Apply the assembled checks only when the relevant consumers and execution environment are available; retain actual evidence separately and reverify affected expectations after correction.

Verify all public supported types against the canonical Wire owner. Distinguish objects authenticated by an account connection from endpoint-signed JWS. A successful verification authenticates bytes and key possession, not local current authority.

Trace enrollment and Invocation through actual Gate/Office/Desk consumers: original compact bytes must be relayed, full context and attempt correlation checked, trusted signer selected by approved setup, forged content rejected before effects. Verify Desk-signed live Discovery contributions and Gate-signed Consumer deletion with exact context and correlation. Consent inventory must work before Consumer enrollment without Operation/Policy disclosure. Reject removed Policy synchronization and Consumer roster message types. An unavailable Desk is not treated as automatically cleaned up.

Check portable imports and public asset delivery separately; no platform code may enter the shared service. No legacy negotiation, readiness/online authorization exchange, distributed Permission revisions, persistent deletion queues or cross-component deadline logic may return. Unit crypto tests and source scans cannot prove current transport freshness, Core Policy atomicity or the assembled happy path.
