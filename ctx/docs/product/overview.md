# Product Scope

- Path: `ctx/docs/product/overview.md`
- Template Version: `20260702`
- Changed: `20261125`

Gate, Office and Desk consume a single portable current-protocol service. It represents the PDE Wire v4 messages, including Consumer enrollment and deletion, complete Consumer inventories, Desk Policy exposure synchronization, Discovery and Invocation, validates bounded JSON, signs/verifies complete EdDSA JWS and checks request/result correlation. It owns no accounts, attachments, enrollment authority, Operation authorization, transport, storage, replay registry or retries. No old protocol compatibility or persistent-state migration is supported.

Canonical owners: [Wire](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/protocols/wire.md) and [package architecture](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/package-architecture.md).

## Product Lifecycle and Boundaries

Gate, Office and Desk use the portable Wire service to represent, protect, verify and correlate their current-protocol messages. Host components own trust, transport, request correlation and authorization; successful parsing or verification alone does not grant authority. The product excludes legacy compatibility and persistent-state migration. [Architecture](../architecture/overview.md) refines this boundary; environment and code describe runtime and implementation constraints.
