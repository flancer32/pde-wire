# Environment and Runtime Boundaries

- Path: `ctx/docs/environment/overview.md`
- Changed: `20261019`

## Current Development Facts

Root `package.json` declares Node.js `>=20`, native ESM and development dependencies `@types/node:^26.1.1` and `typescript:^5.9.3`. There are no production dependencies. These are manifest declarations, not evidence that all supported Node versions pass.

`jsconfig.json` enables `checkJs`, NodeNext resolution and no emit. The `.env` files contain placeholders; no runtime configuration loader is installed. No server, database, deployment target or background process exists in this package.

## Intended Consumer Environments

Gate, Desk and Office may run in different environments. Shared protocol code must avoid accidental Node-only imports in browser-reachable modules. Exact Node/browser support and adapter distribution remain open; no browser conformance or framework API compatibility is asserted.

Hosts qualify HTTPS/origin isolation, secure randomness, Ed25519 support, private-key custody, monotonic timing continuity and required atomic state transitions. A monotonic API name or a successful signature test does not establish those guarantees. Unbounded drift, unsafe elapsed-time continuity or lost session state must not be concealed by wall-clock fallback.

## External Sources

The sibling PDE skill is available for context authoring but is not a portable runtime installation contract. Implementation must explicitly decide how normative schemas and test artifacts are versioned/distributed. Source provenance is recorded in [sources](../architecture/sources.md); no npm/GitHub/network access is needed for the initial context itself.
