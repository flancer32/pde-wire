# Decisions and Open Design

- Path: `ctx/docs/architecture/decisions.md`
- Changed: `20261019`

## Established

| Decision | Basis |
| --- | --- |
| Shared Wire v1 package for Gate/Desk/Office formats, cryptography and protocol checks. | Human confirmation, 2026-10-19. |
| Preserve PDE component authority and open interoperability. | Upstream protocol architecture and accepted implementation strategy. |
| Use TeqFW package composition conventions with runtime-specific hosts. | Upstream accepted implementation strategy; requested `teqfw-platform` skill. |
| Keep a source scaffold without claiming implementation or runtime conformance. | Current `package.json`, `types.d.ts`, empty `src/` and `test/`. |

## Unresolved Before Implementation

- Initial delivery increment, exported JavaScript interfaces, component names and DI namespace prefix.
- Public export surface and whether any direct runtime imports complement DI consumption.
- Crypto/JCS/JSON Schema providers, versions, licenses and their exact runtime compatibility.
- Parser size/depth bounds and configuration ownership; protocol-required rejection cannot be weakened by convenience defaults.
- Mutable protocol-state API, atomic replay allocation/admission, concurrency and invalidation contracts.
- Node/browser adapter allocation, browser support matrix and qualified timing/entropy assumptions.
- Artifact distribution and fixture synchronization with the normative upstream skill.
- Release compatibility policy, reproducible dependency assembly and independence required for security acceptance.

The developer proposes implementation choices; the human decides product/authority changes and unresolved acceptance policy. Do not implement a speculative API merely because it is listed here. Adding production dependencies requires explaining the need under root instructions.

## Specialization Gaps

The current skills cover ADSM context lifecycle and TeqFW conventions, not a specialized cryptographic security audit or physical runtime-clock qualification. Those implementation reviews and actual browser isolation evidence remain required where applicable. A browser UI documentation branch is not justified for this shared library.

## Evolution

Before adopting a changed upstream protocol, compare its normative owners and artifacts against the recorded baseline, classify package/API impact and update product declarations before lower levels. A discrepancy between prose and schema is an upstream error to resolve, not permission to select the weaker check. Do not copy historical PDE package allocations or Alarisa application behavior into this package.
