# Product Scope

- Path: `ctx/docs/product/overview.md`
- Changed: `20261030`

Gate, Office and Desk consume a single portable current-protocol service. It represents the eight PDE v3 messages, validates bounded JSON, signs/verifies complete EdDSA JWS and checks request/result correlation. It owns no accounts, attachments, enrollment authority, Operation authorization, transport, storage, replay registry or retries. No old protocol compatibility or persistent-state migration is supported.

Canonical owners: [Wire](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/protocols/wire.md) and [package architecture](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/package-architecture.md).
