# Code Context

- Path: `ctx/docs/code/AGENTS.md`
- Changed: `20261019`

## Purpose

Defines implementation constraints and proposed executable contracts.

## Level Map

- `AGENTS.md` — Local reading and editing instructions.
- `contracts.md` — Public exports, values, Codec/Security/Crypto and context/evidence signatures.
- `di.md` — Proposed TeqFW identifiers, injected exports and host composition.
- `overview.md` — Source/type conventions and design navigation.
- `raw.md` — Implemented internal Raw contract, limits, number interpretation and errors.
- `state-time.md` — Pure replay, allocation, Snapshot and time interfaces; host atomicity.
- `testing.md` — Commands, source/test ownership and test harness boundaries.

## Level Boundary

Capability architecture and `Pde_Wire_` are accepted; detailed executable proposals retain the gates in architecture/decisions.md. Only the strict internal Raw boundary is currently implemented; future capability contracts remain proposals.

## Reading and Editing

Read product → architecture → environment → code; consult the cross-cutting verification specification for affected obligations. Read matching semantic skins before edits; none currently exist. Keep actual run evidence outside durable declarations. Do not promote proposals or successful structure checks into accepted meaning or runtime conformance.
