# Package Architecture

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20261029`

## Accepted Direction

[Product scope](../product/overview.md) selects one reusable implementation library for Gate, Desk and Office. Correctness/security → simplicity → rapid evolution → availability governs design. First-party applications use TeqFW, native ESM, explicit dependencies and runtime-specific application Composition Roots; network interoperability uses versioned Wire profiles, with Wire v2 current for Invocation timeout ownership and v1 retained for compatibility.
The package owns no deployment, authority service, session database or lifecycle coordinator. [Sources](sources.md) pin the normative owners; [decisions](decisions.md) distinguish inherited constraints from recommendations awaiting approval.

The [Raw boundary](../code/raw.md) and [versioned Codec](../code/codec.md) execute. Codec supports 23 `cv:1` kinds and the `cv:2` preparation/cancellation shapes; [Definition qualification](../code/definition.md), all twelve `lv:1` Logical kinds plus v2 Session handshake and Invocation request shapes, WebCrypto, Security and all nine Rules functions also execute and are independently ACCEPTED within their package scope. Real host integration remains the next qualification step.

## Responsibility Separation

| Concern | Package responsibility | Host responsibility |
| --- | --- | --- |
| Wire data | Strict bytes, exact shapes, semantic constraints and deterministic derivations. | Acquire input, select documented bounds, handle safe errors. |
| Cryptography | Strict profile and maintained primitives through explicit capabilities. | Private-key custody/lifecycle, approved pinned keys, secure entropy. |
| Context and replay | Explicit comparisons and pure bounded transitions. | Current relationship truth; serialized allocation, reservation, invalidation and logical handoff. |
| Time | Conservative integer calculations retained for legacy v1. Wire v2 carries no Invocation age or deadline. | Gate alone measures Invocation lifetime. Office/Desk do not qualify clocks for Invocation admission and may process delivered work after Gate timeout. |
| Snapshot | Complete representation/hash, revision comparison and omitted-Code calculation. | Granted-only export; atomic acceptance visibility with Permission removals. |
| Invocation | Correlation, frozen-field and evidence consistency checks. | Current authorization, at-most-once dispatch/forward, Desk Admission and Resource effects. |
| Browser | Closed communication DTOs and explicit delivery-context comparisons. | Human Session/CSRF, HTTPS, live SSE/POST association, actual Window/source/origin isolation. |

## Accepted Capability Structure

Codec/Security/Rules and replaceable Crypto, including the implemented signatures through S6.2, are independently ACCEPTED within their bounded package scope. Host/runtime qualification remains an evidence gate. Expose three coherent capability surfaces: **Codec**, **Security**, and **Rules**. Rules includes context, replay and time calculations, all with explicit state/evidence inputs. The four candidate functional areas do not justify four mutable managers or four packages.
Security is a constructed service; Codec dependency-bearing named producers return pure functions using injected parser/validator components. Rules exposes dependency-free named pure functions. A replaceable WebCrypto/JOSE adapter supplies real primitives. [Structure](structure.md) allocates internals; [integration](integration.md) defines verification/effect boundaries; [code contracts](../code/contracts.md) own signatures.

Pure calculations cannot authorize host actions. There is no universal message envelope, one class per message, generic protocol engine, event bus, retry coordinator or internal session registry. First-party ordinary modules receive every dependency through TeqFW DI, including internal helpers and npm libraries; only the application Composition Root may use static imports. No dynamic-import bypass, service locator or global dependency registry is permitted. Independent implementations may use suitable adapters without adopting TeqFW. Dependency-free pure utilities remain named functions without redundant default objects. Node >=24.0.0, native ESM and Apache-2.0 for owned material are accepted decisions.

## Package Boundary

The accepted [package architecture](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/package-architecture.md) classifies this existing package as common Protocol infrastructure. It depends on no Gate, Office or Desk application logic, TeqFW web host or Resource adapter. Runtime-specific integration must preserve the framework-independent protocol contract. Public consumers must need neither private Git credentials nor dependency-private context; required version-matched consumer contracts/fixtures belong in distributable artifacts with provenance from canonical pde-skill. This direction does not claim current publication readiness.
