# Architecture Context

- Path: `ctx/docs/architecture/AGENTS.md`
- Changed: `20261019`

## Purpose

Refines product scope into package responsibilities and reviewable design.

## Level Map

- `AGENTS.md` — Local reading and editing instructions.
- `decisions.md` — Accepted constraints, recommended choices and human approval gates.
- `integration.md` — Trust, verification/effect and consumer boundaries.
- `overview.md` — Architecture orientation and package/host responsibility split.
- `sources.md` — Canonical source baseline, hashes and artifact distribution proposal.
- `structure.md` — Proposed decomposition, dependency direction and state ownership.

## Level Boundary

Preserve canonical PDE authority; capability split/provider architecture and prefix are accepted, but proposed detailed exports/provider/state-helper signatures retain their owning approval gates.

## Reading and Editing

Read product → architecture → environment → code; consult the cross-cutting verification specification for affected obligations. Read matching semantic skins before edits; none currently exist. Keep actual run evidence outside durable declarations. Do not promote proposals or successful structure checks into accepted meaning or runtime conformance.
