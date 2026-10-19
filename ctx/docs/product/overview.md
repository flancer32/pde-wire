# Product Overview

- Path: `ctx/docs/product/overview.md`
- Changed: `20261019`

## Identity and Mission

PDE Wire is an npm infrastructure package for Personal Digital Embassy. It gives developers of Gate, Desk and Office reusable, consistent implementations of PDE Wire v1 formats, cryptographic processing and protocol validation. It is a library, not a deployed PDE application.

The human confirmed this package boundary on 2026-10-19. The root README supplies the existing scaffold identity and development baseline, but currently contains no fuller product description. [Sources](../architecture/sources.md) identify the upstream protocol authority.

## Scope

- Strict wire encoding/decoding and structural validation for the logical and communication profiles.
- Shared cryptographic byte processing, signature verification/signing support and protocol derivations.
- Reusable checks for versions, direction, context binding, correlation, replay, Snapshot representations and conservative time arithmetic where defined by Wire v1.
- Contracts that allow host-supplied state and runtime capabilities without moving application authority into the library.

These are product responsibilities, not an approved JavaScript API or module inventory. The first implementation increment and release acceptance subset remain undecided; version `0.1.0` in the scaffold is not an implemented feature claim.

## Consumers and Boundaries

Gate, Desk and Office developers compose this package into their applications. The Person remains the source of authority; the package does not operate on the Person's behalf independently.

Gate owns Operator authentication/Permissions and external API projection. Desk owns Mount Grants, final authorization, Resource argument validation and execution. Office mediates communication and checks its own delivery context without interpreting transit Resource semantics. The package must not silently take over any of these roles.

Out of scope: UI, OAuth/MCP integration, HTTP/SSE servers, iframe management, persistence backends, deployment, billing, execution queues and automatic Invocation retries. Protocol DTOs/checks for a transport do not make the package its transport runtime.

## Invariants

- Upstream PDE contracts and Wire v1 own interoperability; using TeqFW or this npm package is not required of independent implementations.
- Cryptographic possession, a UUID, a transport origin and channel readiness never substitute for Person-approved authority.
- Deleted/revoked authority cannot be recreated by reconnect, old messages or an implicit new relationship.
- Invocation remains a single attempt with its original frozen route and budget; possible dispatch without reliable outcome evidence remains uncertain.
- Payload and complete authenticated Definitions retain their semantics; validation must not coerce, strip, silently repair or reinterpret them.
- Package tests alone cannot establish whole-application PDE conformance.

## Consumer Use Cases

1. Gate or Desk processes raw input through strict encoding, schema, signature and applicable contextual checks before any host-owned state effect.
2. An endpoint constructs protected messages and deterministic derivations under explicit host-supplied key/context capabilities.
3. Office validates communication DTOs and preserves exact Compact JWS bytes during relay; readiness grants no execution authority.
4. A developer verifies portable fixtures and negative cases, then validates host composition and lifecycle behavior separately.
