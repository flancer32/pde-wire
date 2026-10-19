# Agent Orientation

- Path: `ctx/docs/ai-intro.md`
- Changed: `20261019`

`@flancer32/pde-wire` is the shared implementation library for Wire v1 formats, crypto and protocol checks used by Gate, Desk and Office. The human confirmed the package scope on 2026-10-19; it is not a host or a new authority owner.
Read [product](product/overview.md) and [domain](product/domain.md), [architecture](architecture/overview.md), [structure](architecture/structure.md), [integration](architecture/integration.md) and [source authority](architecture/sources.md), then [runtime](environment/overview.md) and [dependency assessment](environment/dependencies.md), followed by [code orientation](code/overview.md).
[Decisions](architecture/decisions.md) separate inherited accepted constraints from review recommendations. [Contracts](code/contracts.md), [state/time](code/state-time.md) and [DI](code/di.md) contain detailed executable proposals whose pending scope is recorded in the decision register; capability architecture and prefix are accepted. [Conformance](verification/product/wire-conformance.md) allocates package versus host/runtime evidence across the upstream matrix.

The selected normative baseline is pde-skill main 77b3e13bf7a09808996dea2cc4be447830225461. Normalized Gate Core entry as the Invocation budget start is already accepted; do not reopen it. Seven JSON artifact hashes are unchanged from the prior baseline; provenance and explicit distribution/update policy are in sources.
No library or executable tests are implemented, no production dependencies installed, and types.d.ts/package.json remain scaffold files. Codec, Security, Rules and replaceable Crypto architecture, plus `Pde_Wire_`, are accepted by the architect on 2026-10-19. Fail-fast boundary checks, closed control/extensible Resource data and one DI test Composition Root are accepted. GitHub-main development and locally packaged normative resources are selected directions; parser/generation/provider choices retain evidence gates in architecture/decisions.md; Node 24+ is already accepted. Stop at design for this task; no implementation follows from committing these documents.
