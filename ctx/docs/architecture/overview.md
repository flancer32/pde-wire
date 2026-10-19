# Package Architecture

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20261019`

## Accepted Direction

Follow the upstream TeqFW implementation strategy for reusable npm packages: native ESM, explicit dependencies, late binding and runtime-specific Composition Roots. This package contributes reusable functionality; the consuming application owns container creation, policies, application startup and runtime integration.

## Responsibility Separation

| Concern | Package responsibility | Host responsibility |
| --- | --- | --- |
| Wire data | Strict bytes, exact shapes, semantic checks and deterministic derivations. | Input acquisition, configured bounds and safe error presentation. |
| Cryptography | Profile enforcement and operations through explicit capabilities. | Key custody, entropy qualification, approved/pinned keys and lifecycle. |
| Context and replay | Reusable validation and bounded transition logic as selected by API design. | Live relationship truth, atomic reservations, concurrency and state lifetime. |
| Time | Conservative protocol calculations with explicit evidence/bounds. | Qualified monotonic epoch, drift/capture bounds and suspension detection. |
| Snapshot | Representation/hash/revision consistency checks. | Granted projection and atomic visibility of acceptance with Permission removal. |
| Invocation | Message/correlation/evidence validation. | Authorization, once-only dispatch/forwarding, current Grants and Resource effects. |
| Browser communication | Communication shape/context checks. | Authenticated HTTP association, CSRF, origin/source checks, actual SSE/postMessage behavior. |

The table defines responsibility boundaries, not callable interfaces or final module groups. Pure checks must not hide state mutations or infrastructure calls; any selected stateful protocol helper must expose its required state and atomicity contract explicitly.

## Security and Behavior Constraints

Validate raw UTF-8 JSON before ordinary parsing discards duplicate-name or unsafe-number evidence. Do not coerce data or fetch keys/schema references from message-controlled URLs. Verify the received Compact JWS segments; JCS content canonicalization is a different operation and must never replace signature-byte verification.

Respect independent logical/communication versions. Validate authenticated context before advancing replay state. Keep directional protocol and observation replay domains separate. Losing replay/timing continuity invalidates the affected session for new work; it does not erase valid retained approval or permit automatic re-establishment.

Preserve complete Definitions and Snapshot ordering rules. Deadline calculations use session-relative monotonic evidence, conservative integer arithmetic and strict admission bounds; fixture constants are not production clock guarantees. A general-purpose queue, global message registry, event bus or automatic replay mechanism is not part of this architecture.

## Composition and Integration

Node-only discovery must remain outside browser-reachable modules. Runtime-specific crypto, clocks, randomness and state capabilities require explicit boundaries, deterministic fakes and verified real implementations. Exact adapter contracts and package exports are open in [decisions](decisions.md).

When DI-addressable modules are introduced, use `package.json#teqfw.fw.di.namespaces` and export-scoped `__deps__` declarations; the namespace prefix is not yet selected. Namespace registration, dependency resolution and optional host lifecycle participation are separate operations. No CLI/web/database participation is implied.
