# Code Context

- Path: `ctx/docs/code/AGENTS.md`
- Changed: `20261029`

## Purpose

Defines implementation constraints, current executable contracts and future proposals.

## Level Map

- `context/` — Implemented communication and result evidence contracts.
- `AGENTS.md` — Local reading and editing instructions.
- `codec.md` — Implemented versioned public Codec contract and validation inventory.
- `contracts.md` — Public exports, values, Codec/Security/Crypto and context/evidence signatures.
- `definition.md` — Implemented complete Definition qualification and reference policy.
- `di.md` — Implemented capability identifiers, injected exports and host composition.
- `overview.md` — Source/type conventions and design navigation.
- `raw.md` — Implemented internal Raw contract, limits, number interpretation and errors.
- `state-time.md` — Pure replay, allocation, Snapshot and time interfaces; host atomicity.
- `testing.md` — Commands, source/test ownership and test harness boundaries.

## Level Boundary

Capability architecture and `Pde_Wire_` are accepted. Raw, all 23 cv:1 Communication and 12 lv:1 Logical structures, versioned v2 message shapes, Definition qualification, Crypto/Security and all nine Rules functions are implemented and independently accepted within their bounded package scope. Later corrections and future changes retain their own review gates in architecture/decisions.md. Host effects and full runtime conformance remain separate obligations.

## Reading and Editing

Read product → architecture → environment → code; consult the cross-cutting verification specification for affected obligations. Read matching semantic skins before edits; none currently exist. Keep actual run evidence outside durable declarations. Do not promote proposals or successful structure checks into accepted meaning or runtime conformance.
