# Functional Structure and State Ownership

- Path: `ctx/docs/architecture/structure.md`
- Changed: `20261029`

Codec/Security/Rules and replaceable Crypto architecture are **accepted** under [A12](decisions.md). [Internal/Raw](../code/raw.md) and the versioned Communication Codec (23 cv:1 kinds plus cv:2 preparation/cancellation) are implemented. [Definition qualification](../code/definition.md) is also implemented. All twelve lv:1 Logical kinds plus v2 Session/Invocation request shapes, Runtime/WebCrypto, Security and all nine Rules signatures are implemented and independently ACCEPTED within their package scopes. Cross-endpoint time rules are legacy v1 only. Host state and operational qualification remain outside library acceptance.

## Dependency Direction

```text
Gate / Desk / Office owners → injected Codec functions + Rules namespace + Security
                                         Security → Crypto contract
host Composition Root → selected WebCrypto/JOSE adapter → maintained primitives
Codec → strict JSON adapter + minimal fixed or justified precompiled checks
canonical content adapter → maintained JCS implementation
```

No dependency in either direction between Wire and Gate API is needed to share terminology. Hosts translate API contracts to Wire DTOs without passing opaque Operator Context or Credentials downstream. No sibling implementation, browser host, DB, CLI or web framework becomes a Wire production dependency.

| Surface / implemented physical module | Responsibility | Private implementation concerns |
| --- | --- | --- |
| internal `src/Internal/Raw.mjs` (implemented) | Strict bounded raw JSON. | Lexical guard, native materialization, immutable JSON; no schema or authority. |
| `codec` / `src/Codec.mjs` (versioned communication and logical profiles implemented) | Twenty-three cv:1 kinds plus cv:2 preparation/cancellation; twelve lv:1 kinds plus lv:2 Session handshake and Invocation request; complete Definition assessment. | Injected Raw for decode; shared Internal/Communication fixed closed fields, MountView arrays/Route, Digest/UUID/Code/Origin/Millis, opaque JWS and conditional OfficePrepared checks and nested output ceilings for both communication producers; Definition/Schema qualification and safe complete-copy ceilings for checkDefinition. |
| `security` / `src/Security.mjs` | Sign/verify exact logical bytes; protocol-specific derivations and fresh nonces. | Header enforcement, JWS segment boundaries, hashing/JCS, immutable verified records. |
| `rules` / `src/Rules.mjs` | Context and evidence checks, replay/sequence transitions, Snapshot comparison, conservative time. | Fixed type-to-role/domain rules; overflow-safe integer helpers. |
| `crypto/webcrypto` / `src/Runtime/WebCrypto.mjs` | First-party provider implementing the Crypto contract. | JOSE and host Web Crypto handles; no private-key export or automatic key generation. |

All ordinary module dependencies follow TeqFW DI, including raw/JCS adapters, internal helpers and any selected generated validators. Named Codec producers close over explicitly injected components and return the documented pure functions; Rules uses dependency-free named exports. No default function collection or static/dynamic imports in ordinary modules. Host composition selects providers before resolution; Wire never owns a Container.

Keep any selected generated validators and raw/JCS adapters private. Helpers may be split into private modules when actual complexity warrants it; no public wildcard export makes them consumer contracts. Internal catalog switches enumerate only the pinned profile and are not an extensible global registry.

## Data and Trust Boundaries

Rules separates handshake, active-session and original-result verification. The result checker combines result context with evidence consistency, replacing a separately callable evidence checker; shared comparisons stay private. This adds one focused entry while eliminating nullable cross-lifecycle context and duplicated result validation.

Raw input is untrusted until checked. Parsing cannot establish authority. A verified record establishes signature possession under the explicitly selected key, not approval. Context comparisons use host-supplied records selected through trusted routing; a bare `session` or `kid` cannot select cross-account authority.
Private keys are opaque provider handles supplied for one signing call. The service retains no keys or transcript/session records across calls. All returned JSON and state proposals are detached and read-only in effect; no caller-owned objects, arrays, bytes or storage are mutated.

Pure replay transitions return a replacement value. The host serializes calculation/commit/handoff with current session validity, or performs compare-and-swap against a versioned record that also changes on invalidation. No library storage interface or state-access callback is needed initially. A stale successful calculation is never a reservation.
Sender sequence allocation is similarly host-atomic, shared across transports/Offices by session, direction and inferred domain. Failed sending burns allocated values; exhaustion retires the session without wrapping. No exactly-once execution or UUID deduplication is promised.

## Lifecycle Allocation

Gate/Desk own pending establishment and live nonce records. Expiring handshake nonces does not revoke still-valid Person approval. Fresh continued transcripts can wrap the same retained approval; absent local continuity cannot be reconstructed from remote Acceptance.
One general session per Mount is host-owned. Replacement invalidates it for new work. Hosts may retain only bounded original-result context: original Invocation/request hash/route/keys/fingerprint, receive window and Gate-local deadline, or the corresponding Desk result sender. Wire v2 never propagates Gate's deadline. It permits no new requests, Snapshot, Acceptance or administration; Gate account deletion removes even this scope.
Replay/session state loss invalidates that session; for legacy v1, loss of qualified clock continuity also invalidates the affected timed operation. Intact trust approval may survive. Reconnection alone cannot reset either sequence domain. Observation has independently bounded resources and cannot evict protocol traffic.

## Snapshot and Definition

Wire calculates canonical bytes/digests and ordering proposals; Desk derives a sorted unique granted-only publication, never a full ungranted catalog. Gate owns persistent full Definitions and consistent Snapshot/Permission effects. A duplicate revision/content is a no-op even after later Permission grants; gaps disclose no intermediate history. New authorization cannot inherit prior state.
The baseline Definition requires valid 2020-12 input/output schemas with only document-local fragment references. Meta-schema validation is distinct from support assessment: unknown required vocabularies/assertions or dialects must produce explicit unsupported status or MALFORMED for a foreign explicit baseline dialect. Unknown document members/annotation keywords are preserved; external adapters decide whether their semantics can be faithfully projected. Wire never validates actual Resource arguments at Gate or supplies MCP translators.
