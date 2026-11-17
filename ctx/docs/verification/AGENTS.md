# Verification Context

- Path: `ctx/docs/verification/AGENTS.md`
- Changed: `20261117`

## Purpose

Holds durable cross-cutting verification specifications. Use [Wire conformance](product/wire-conformance.md) and [project testing](../code/testing.md) to relate protocol expectations to bounded observations. Actual run results remain outside durable declarations.

## Level Map

- `product/` — Primary product-target specifications, currently wire-conformance.md.
- `AGENTS.md` — Local reading and editing instructions.

## Level Boundary

Verification is cross-cutting, never a fifth declarative level. Specifications are not run evidence.

## Reading and Editing

Read product → architecture → environment → code; consult the cross-cutting verification specification for affected obligations. Read matching semantic skins before edits; none currently exist. Keep actual run evidence outside durable declarations. Do not promote proposals or successful structure checks into accepted meaning or runtime conformance.

## Specification Routing and Review

The Verification Layer root is mandatory even without specifications. Create a primary-target category only for an actual durable specification, place each specification under its primary declarative target, and link secondary declarations. Read applicable declarations and matching semantic skins before editing; preserve traceability, applicability, interpretation bounds and blind spots. Keep observations and operational feedback separate from specifications. Escalate conflicts in accepted meaning.
