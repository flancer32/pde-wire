# Architecture Context

- Path: `ctx/docs/architecture/AGENTS.md`
- Changed: `20261020`

## Purpose

Refines product scope into package responsibilities and reviewable design.

## Level Map

- `AGENTS.md` — Local reading and editing instructions.
- `decisions.md` — Accepted constraints, recommended choices and human approval gates.
- `integration.md` — Trust, verification/effect and consumer boundaries.
- `overview.md` — Architecture orientation and package/host responsibility split.
- `sources.md` — Canonical source baseline, hashes and artifact distribution policy.
- `structure.md` — Implemented capability decomposition, dependency direction and host state ownership.

## Level Boundary

Preserve canonical PDE authority. Capability split, replaceable Crypto architecture, prefix and bounded public surfaces through S6.2 are implemented and independently accepted. The decision register distinguishes those increments from later corrections awaiting independent review, future proposals and unqualified host/runtime integration.

## Reading and Editing

Read product → architecture → environment → code; consult the cross-cutting verification specification for affected obligations. Read matching semantic skins before edits; none currently exist. Keep actual run evidence outside durable declarations. Do not promote proposals or successful structure checks into accepted meaning or runtime conformance.
