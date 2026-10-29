# Product Overview

- Path: `ctx/docs/product/overview.md`
- Changed: `20261029`

## Identity and Mission

PDE Wire is an npm infrastructure package for Personal Digital Embassy. It gives developers of Gate, Desk and Office reusable implementations of legacy Wire v1 and current Wire v2 formats, cryptographic processing and protocol validation. Wire v2 assigns Invocation timeout exclusively to Gate. It is a library, not a deployed PDE application.

The human confirmed this package boundary on 2026-10-19. The root README supplies the public package overview and development baseline; the current bounded acceptance and API inventory live in this context. [Sources](../architecture/sources.md) identify the upstream protocol authority.

## Scope

- Strict wire encoding/decoding and structural validation for the logical and communication profiles.
- Shared cryptographic byte processing, signature verification/signing support and protocol derivations.
- Reusable checks for versions, direction, context binding, correlation, replay and Snapshot representations. Conservative cross-endpoint time arithmetic remains available only for legacy Wire v1; Wire v2 does not propagate Invocation age or require Office/Desk clock qualification.
- Contracts that allow host-supplied state and runtime capabilities without moving application authority into the library.

These accepted responsibilities now have implemented, independently ACCEPTED JavaScript contracts through S6.2 in [decisions](../architecture/decisions.md). Version `0.1.0` alone proves neither feature coverage nor whole-network conformance. Actual host integration remains unqualified.

Design priority is correctness and security → simplicity → rapid evolution → availability. Within these constraints, support independently evolving packages in application-owned modular monoliths. A shared library must reduce protocol mistakes without adding an authority service or making other PDE packages evolve in lockstep.

## Consumers and Boundaries

Gate, Desk and Office developers compose this package into their applications. The Person remains the source of authority; the package does not operate on the Person's behalf independently.

Gate owns Operator authentication/Permissions and external API projection. Desk owns Mount Grants, final authorization, Resource argument validation and execution. Office mediates communication and checks its own delivery context without interpreting transit Resource semantics. The package must not silently take over any of these roles.

Out of scope: UI, OAuth/MCP integration, HTTP/SSE servers, iframe management, persistence backends, deployment, billing, execution queues and automatic Invocation retries. Protocol DTOs/checks for a transport do not make the package its transport runtime.

## Invariants

- Upstream PDE contracts and versioned Wire profiles own interoperability; Wire v2 is the current Invocation-timeout profile. Using TeqFW or this npm package is not required of independent implementations.
- Cryptographic possession, a UUID, a transport origin and channel readiness never substitute for Person-approved authority.
- Deleted/revoked authority cannot be recreated by reconnect, old messages or an implicit new relationship.
- Invocation remains a single attempt with its original frozen route. Only Gate measures its local waiting budget; a dispatched request may execute after Gate timeout and possible dispatch without reliable outcome evidence remains uncertain.
- Payload and complete authenticated Definitions retain their semantics; validation must not coerce, strip, silently repair or reinterpret them.
- Package tests alone cannot establish whole-application PDE conformance.

## Consumer Use Cases

1. Gate or Desk processes raw input through strict encoding, schema, signature and applicable contextual checks before any host-owned state effect.
2. An endpoint constructs protected messages and deterministic derivations under explicit host-supplied key/context capabilities.
3. Office validates communication DTOs and preserves exact Compact JWS bytes during relay; readiness grants no execution authority.
4. A developer verifies portable fixtures and negative cases, then validates host composition and lifecycle behavior separately.

## Required Reusable Guarantees

The package must distinguish structural validity, signature validity, current-context applicability and host authorization. No single successful check implies all four.
Strict parsing preserves evidence before ordinary JSON parsing; exact signed bytes remain distinct from canonical content bytes. Unsupported versions, encodings, required Definition semantics or runtime capabilities fail explicitly.
Cryptographic helpers implement the accepted Ed25519/JWS/hash profile through maintained primitives, with no algorithm substitution, remote key lookup or confidentiality claim.
Replay and time calculations are reusable; active session state, atomic use and qualified measurements remain host obligations. Invalid input cannot advance replay state; loss of session continuity cannot be repaired by a sequence reset.
Complete Definitions, Resource values and source-attributed execution evidence retain their meaning. The library checks evidence consistency; it does not certify that an external Resource effect occurred.

Gate Core captures Invocation start immediately at normalized execution entry, before its validation or asynchronous work. External authentication/parsing is excluded; all later resolution, Timeout determination and preparation consume that single Gate-local budget. Wire v2 carries no startMs/timeoutMs, and Office/Desk do not enforce Invocation age. A Gate timeout does not cancel a delivered request. This inherited accepted rule is not an open API decision.
