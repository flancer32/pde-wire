# Code Context

- Path: `ctx/docs/code/AGENTS.md`
- Changed: `20261019`

## Purpose

Defines implementation constraints, current executable contracts and future proposals.

## Level Map

- `AGENTS.md` — Local reading and editing instructions.
- `codec.md` — Implemented twenty-two-kind public Codec contract and validation inventory.
- `contracts.md` — Public exports, values, Codec/Security/Crypto and context/evidence signatures.
- `di.md` — Implemented Raw/Codec identifiers and proposed future bindings, injected exports and host composition.
- `overview.md` — Source/type conventions and design navigation.
- `raw.md` — Implemented internal Raw contract, limits, number interpretation and errors.
- `state-time.md` — Pure replay, allocation, Snapshot and time interfaces; host atomicity.
- `testing.md` — Commands, source/test ownership and test harness boundaries.

## Level Boundary

Capability architecture and `Pde_Wire_` are accepted; detailed executable proposals retain the gates in architecture/decisions.md. Strict internal Raw and the twenty-two-kind public communication Codec are implemented; remaining capability contracts remain proposals.

## Reading and Editing

Read product → architecture → environment → code; consult the cross-cutting verification specification for affected obligations. Read matching semantic skins before edits; none currently exist. Keep actual run evidence outside durable declarations. Do not promote proposals or successful structure checks into accepted meaning or runtime conformance.
