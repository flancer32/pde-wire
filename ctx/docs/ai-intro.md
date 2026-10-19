# Agent Orientation

- Path: `ctx/docs/ai-intro.md`
- Changed: `20261019`

`@flancer32/pde-wire` is the shared implementation package for PDE Wire v1 formats, cryptography and protocol checks used by Gate, Desk and Office. The human confirmed this boundary on 2026-10-19 after inspection showed that the root README only described a scaffold.

Read [product scope](product/overview.md), [domain boundaries](product/domain.md), [architecture](architecture/overview.md), [source authority](architecture/sources.md), [environment](environment/overview.md) and [code constraints](code/overview.md) before implementation.

The repository has metadata and an empty source/test scaffold. No wire API, DI namespace, cryptographic provider, transport or state adapter is implemented or selected. Read [decisions](architecture/decisions.md) before assigning concrete modules or dependencies. [Conformance](verification/product/wire-conformance.md) separates package evidence from host/runtime acceptance.
