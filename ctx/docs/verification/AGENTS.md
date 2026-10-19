# Verification Context

- Path: `ctx/docs/verification/AGENTS.md`
- Changed: `20261019`

## Purpose

Holds durable cross-cutting verification specifications.

## Level Map

- `product/` — Primary product-target specifications, currently wire-conformance.md.
- `AGENTS.md` — Local reading and editing instructions.
- `overview.md` — Verification scope and interpretation.

## Level Boundary

Verification is cross-cutting, never a fifth declarative level. Specifications are not run evidence.

## Reading and Editing

Read product → architecture → environment → code; consult the cross-cutting verification specification for affected obligations. Read matching semantic skins before edits; none currently exist. Keep actual run evidence outside durable declarations. Do not promote proposals or successful structure checks into accepted meaning or runtime conformance.
