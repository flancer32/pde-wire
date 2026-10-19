# Proposed JavaScript Contracts

- Path: `ctx/docs/code/contracts.md`
- Changed: `20261019`

**PROPOSED — awaiting human architectural approval.** Every export, signature, DTO and error code below is a design proposal. No source or declaration implements it. Read [architecture](../architecture/structure.md) and [state/time contracts](state-time.md) together. Wire shapes remain upstream-owned.

## Surface and Value Rules

| Proposed import | Public exports |
| --- | --- |
| `@flancer32/pde-wire/codec` | Named pure `decodeCommunication`, `encodeCommunication`, `checkDefinition`; default frozen object containing those same functions. |
| `@flancer32/pde-wire/security` | Default constructor `Security`; methods listed below. |
| `@flancer32/pde-wire/rules` | Named pure functions in this document and [state/time](state-time.md); default frozen object of the same functions. |
| `@flancer32/pde-wire/crypto/webcrypto` | Default constructor `WebCrypto`, implementing the Crypto contract. |
| `@flancer32/pde-wire` | Type-only named exports through the canonical root type map; no aggregate runtime that eagerly imports providers. |

Explicit export paths map respectively to `src/Codec.mjs`, `src/Security.mjs`, `src/Rules.mjs`, `src/Runtime/WebCrypto.mjs`. Do not publish wildcard internal paths. Future packaging must verify usable per-subpath declaration resolution, while keeping root `types.d.ts` canonical; do not point every differently shaped subpath at an unrelated shared declaration merely to suppress checker errors.
Types will include `JsonValue`, `LogicalMessage`, `CommunicationMessage`, `VerifiedLogical`, `PublicJwk`, `Limits`, `WireFailure`, `Crypto`, context/state/time DTOs and service aliases. Message unions mirror the pinned schemas without recreating a normative schema language. Do not edit `types.d.ts` before approval.

`JsonValue` means null/boolean/finite binary64 number/well-formed Unicode string/array/plain own-property record, recursively. It excludes unsafe integer values, undefined, BigInt, accessors, functions, symbols, toJSON hooks, custom prototypes and cycles. Large exact integers are strings. Reject JavaScript inputs outside this domain before serialization; never invoke getters/toJSON or silently filter values. Trusted in-process callers must not pass hostile Proxies; type checks and DI do not sandbox malicious packages.
`Uint8Array` inputs are copied before an async boundary; do not accept shared-memory-backed arrays. Returned arrays and JSON are detached, JSON deep-frozen; returned bytes are caller-owned copies (typed-array immutability is not assumed). No method mutates caller input, state, storage or authority. Methods perform no network/logging/transport work.

`Limits = {maxBytes:number, maxDepth:number, maxTokens:number}` contains positive safe integers. Depth counts the root container as 1; scalar root depth is 0; tokens count JSON lexical tokens, excluding whitespace. Byte limits apply independently to each raw JSON text and to the whole Compact ASCII input; use the same configured bound for output. Token/depth ceilings are enforced before full materialization. Recommend host-explicit values, no hidden protocol-wide Payload limit or truncation. Deployment interoperability tests must record them.

## Codec

```js
// Signature notation; functions are synchronous.
decodeCommunication({bytes, limits}); // Uint8Array -> CommunicationMessage
encodeCommunication({message, limits}); // CommunicationMessage -> Uint8Array
checkDefinition({definition, limits}); // -> DefinitionCheck
```

Decode is raw UTF-8 only. SSE strings, postMessage JSON strings and HTTP text are encoded at the host boundary after checking source type; a pre-parsed object cannot stand in for received bytes. Reject BOM, malformed UTF-8, duplicates at every nesting level (compare decoded names, including escaped equivalents), lone surrogates, invalid numbers, comments/trailing commas, unsafe decimal/exponent integers before binary64 rounding, and size/depth/token overflow.
Then validate exactly one concrete communication schema, `cv:1`, canonical UUID/Code/origin/counter/digest constraints and fixed cross-field rules. Canonical HTTPS origin comparison uses URL parsing and exact URL.origin equality, including IPv6. Never choose UUID v4 exclusively. Logical-version support is not implied by communication compatibility; transit preserves the JWS string exactly without interpreting Resource contents.
Encode checks detached JSON-domain values and the same shape/semantic constraints; returns ordinary UTF-8 JSON, not a new envelope or automatic JCS. It preserves every payload member/array order and exact transit JWS. Local outbound invalidity fails before transport.

`DefinitionCheck = {definition, support:'baseline'|'translator-required', issues:readonly string[]}`. Return the detached complete wrapper, never an altered document. Malformed baseline/embedded schema rejects; a well-shaped other format or unsupported required vocabulary/assertion returns `translator-required` with safe issue identifiers FORMAT_UNSUPPORTED, DIALECT_UNSUPPORTED, VOCABULARY_UNSUPPORTED, ASSERTION_UNSUPPORTED or EXTENSION_REVIEW_REQUIRED as applicable. Baseline input is a 2020-12 object schema with root type object; output, if present, is a schema object with its actual type preserved. Fragments resolve inside the same input/output document only; explicit foreign dialect/external references are unsupported, never fetched. Invalid local references reject.
Unknown annotation keywords/document extensions are preserved and reported for adapter review when their semantics are not known; `baseline` means supported baseline schema semantics, not guaranteed faithful MCP projection. The caller must have a translator for every relevant extension/constraint. This function never validates Invocation arguments/results, invents schemas or changes Permissions.

## Security Service

```js
const security = new Security({crypto});
await security.signLogical({message, key, publicJwk, limits}); // -> compact ASCII string
await security.verifySignature({compact, publicJwk, limits}); // -> VerifiedLogical
await security.compactHash({compact, limits}); // -> H(ASCII(exact Compact string)); no signature claim
await security.thumbprint({publicJwk}); // -> base64url SHA-256 thumbprint
await security.deriveSession({hello, challenge, confirm, gateKey, deskKey, limits});
// -> {session, helloHash, challengeHash, confirmHash, readings:{g1Ms,d2Ms,d3Ms,g4Ms}}
await security.deriveAuthorization({gate, account, desk, gateKey, deskKey,
    establishment, authorizationNonce, initialGrants}); // -> {approvalHash, authorization}
await security.snapshotDigest({snapshot, limits}); // -> {canonicalBytes, contentHash}
await security.nonce(); // -> strict base64url of 32 fresh bytes
```

`key` is an opaque signing handle, never transmitted, exported or retained by Security. `publicJwk` is exactly `{kty:'OKP',crv:'Ed25519',x:string}` with strict 32-byte x, no private d. Provider must reject mismatched signing handle/public key, for example by verifying the produced signature under the supplied public JWK before returning it, without exporting private key material. `gateKey` and `deskKey` in deriveSession are public JWKs, not hashes; `gateKey` and `deskKey` in deriveAuthorization are thumbprint strings as in the normative authorization input. Distinct types/parameter documentation must preserve this distinction.

Sign validates exact logical schema, JSON domain, counters/versions and cross-field rules first; computes kid from publicJwk, emits only `{alg:'Ed25519',typ:'pde+jws',kid}`, and signs attached payload. Payload serialization may be ordinary JSON; it is not required to be JCS. No sequence allocation, time sampling or implicit ID/version/header defaults occur in message data. The caller already reserved seq and owns current applicability. Signing is not dispatch.

Verify checks exactly three nonempty Compact ASCII segments, strict unpadded base64url including pad bits, 64-byte signature, raw protected/payload JSON and closed shapes. Header accepts only exact alg/typ/kid profile. Match kid to explicit expected publicJwk; match gate identity to the Gate key where signer is Gate. Fixed type/role rules still require context when signer can be either endpoint. Pin provider algorithms to Ed25519; no remote resolution or EdDSA alias. Verify exact received segments, never JCS/re-encoded payload. Compare provider-returned payload to received bytes.
`VerifiedLogical = {compact, header, message, payloadBytes, messageHash, signerKey}` where messageHash is H(ASCII(exact compact)), signerKey is the explicit key's thumbprint. This records signature and structural success only. It is not a transferable authorization token, replay reservation, Person approval, Admission result or execution proof. Do not accept caller-supplied serialized copies as verified ingress.

`compactHash` validates bounded ASCII Compact framing, strict base64url segments and 64-byte signature representation, then hashes the untouched string. It does not parse Resource data, select a key or establish signature/logical-version validity. Office can use it for requestHash without becoming an endpoint verifier.
`deriveSession` receives exact Compact Hello/Challenge/Confirm strings; verifies all three with the explicit Gate/Desk keys, roles, versions, tuple, attempt and exact transcript references, checks timestamp ordering, then computes normative D('session',...). It does not consume live nonce state, confirm current approval or make a session active; the host applies the pending-context checks below before commit. A long Person review may require a fresh transcript without new approval.
`deriveAuthorization` validates identity/canonical scalar values including gate equal to gateKey, sorted unique initialGrants and immutable approval inputs; computes exactly the upstream approval and authorization domains. It cannot establish that approval exists. No arbitrary public hash-domain selector is offered.
`snapshotDigest` rejects unsorted/duplicate Operations and malformed full descriptors; validates baseline embedded schema validity without requiring every external translator to exist. Preserve unknown Definition formats/extensions and internal array order. JCS only for required content derivations, with UTF-8 and the exact domain zero octet. Do not sort invalid input or normalize Unicode. Hash comparisons do not imply mathematical collision impossibility.

## Crypto Provider Contract

All operations below are asynchronous except randomness; adapters may use host-held hardware references instead of CryptoKey if they satisfy the same behavior.

```js
crypto.sha256({bytes}); // Promise<Uint8Array>, exactly 32 bytes
crypto.signCompact({payloadBytes, protectedHeader, key, publicJwk}); // Promise<string>
crypto.verifyCompact({compact, publicJwk}); // Promise<Uint8Array>, or reject signature
crypto.randomBytes({length}); // Uint8Array; nonce caller requests exactly 32
```

JOSE provider binds exact `algorithms:['Ed25519']`, uses explicit key imports, no arbitrary resolver, returns raw verified payload. Security owns strict profile checks independently. Provider key import may be internally cached only by exact full immutable public key and provider instance, never by unverified kid/account; private handles have no global cache. No app/session authority is stored in provider caches.
WebCrypto constructor inputs are `{webCrypto, jose}`: the host supplies a qualified Crypto object and the selected JOSE module namespace. Security sees only the injected Crypto contract. The first-party JOSE adapter specifically requires webCrypto to be the current globalThis.crypto object: reviewed jose 6.2.12 uses the runtime global crypto.subtle and offers no arbitrary SubtleCrypto injection parameter. Reject a mismatch with UNSUPPORTED; never replace globals or claim JOSE is using a supplied independent provider. Custom hardware/alternate crypto uses a different Crypto implementation. Source modules perform no capability capture at import time. SHA-256 uses subtle.digest, Ed25519 through JOSE, randomness through getRandomValues. No custom primitive/ECDH/encryption/key derivation/rotation. Constructing a provider is no clock qualification.

## Rules: Context and Evidence

```js
checkLogicalContext({record, context, delivery}); // -> {signer:'gate'|'desk', domain:'protocol'|'observation'|null}
checkCommunicationContext({message, context}); // -> undefined, or reject
checkEvidence({message, attempt, source}); // -> detached unchanged message, or reject
```

These are synchronous comparisons, not signature checks or state changes. They require records obtained by Security, trusted host context and the current owner validity checks. All message kinds have a fixed direction/role table from upstream; snapshot.revision and relationship.status require the explicit expected signer. Enforce Acceptance sequence 0 and the initial directional sequence constraints for sessionMode; no later new/continued Desk message can occupy the reserved Acceptance value. Observation domain is inferred only from gate.observation/desk.observation; no caller-chosen lane overrides kind.

`context` for logical checks is one of these explicit owner-provided records (all members mandatory unless stated):

| mode | Context inputs and enforced comparisons |
| --- | --- |
| `handshake` | `{mode, phase:'hello'\|'challenge'\|'confirm'\|'acceptance', handshakeMode:'new'\|'continue'\|'existing', signer, gate,account,desk, office, gateKey,deskKey, attempt, establishment, priorAuthorization, helloHash,challengeHash,confirmHash, session, approvalHash,authorization, initialGrants, authorizationNonce}`. Nullable fields are null only when not yet available under that phase/profile mode. Match known tuple/keys/pins, mode-specific retained establishment/fingerprint, exact prior hashes, live attempt and Acceptance derivations. Context keys here are thumbprints, initialGrants sorted Codes. For first Hello/Challenge the host chooses which proposed key possession to check; lack of Person approval is never inferred away. |
| `session` | `{mode, signer,gate,account,desk,authorization,session, sessionMode:'new'\|'continue'\|'existing', office, allowedKinds, expected}`. Compare all signed bindings, type/role and host-selected permitted kinds; delivery association must match current Office for new work/Snapshot. The host only constructs this from a currently valid accepted relationship. expected contains kind-specific frozen correlations as described below. |
| `result-only` | `{mode, signer:'desk',gate,account,desk,authorization,session, sessionMode:'new'\|'continue'\|'existing', invocation,route,requestHash}`. Only invocation.result with exact original bindings; host independently checks account alive, original budget and retained replay/time/communication context. No current-Mount lookup is substituted. |

`delivery = {account, office, desk}` is actual authenticated host delivery metadata, not labels trusted from the DTO. Rules compares it to context and all carried signed bindings; session office is the current association, while result-only delivery uses the original route.office. Handshake delivery must match the pending designated Office, supplied as an additional office field in handshake context. Where the signed route exists, compare route.office as well. `expected` is an exact kind-specific comparison record, empty only for an uncorrelated incoming request/publication/observation. For a snapshot.revision response or relationship.status echo, require the live check nonce and expected view/direction; for snapshot.accepted require revision/contentHash; for invocation.result require invocation/route/requestHash of the dispatched attempt. The host distinguishes query receipt from a response through its owning handler/pending record, not a new wire discriminator. For results, also run checkEvidence before replay reservation so misbound/invalid evidence cannot consume the window. Pending correlation consumption is serialized with owner invalidation. `allowedKinds` can narrow a fixed profile, never authorize a forbidden role/version or make an unaccepted session usable. Missing/inapplicable context rejects; no null wildcard comparison.
For handshake fields not carried in a particular message, verify against derived/current transcript evidence, not a fabricated extra wire field. Phase preconditions (live nonce, still-valid pending authority, approval validity) remain owner rechecks, not boolean assertions accepted from wire data.

Communication context is a discriminated host input:

- HTTP/SSE: `{mode:'http', path:'sse'|'post'|'response', connection,account,office, endpoint, expectedKind, expected}`. Host already authenticated Human Session/account/connection, Origin and CSRF as applicable to that path. connection/account/office are null only before the corresponding fixed exchange establishes them (e.g. first office.connected); null is never a wildcard for a field the message carries. `endpoint` is gate or desk for endpoint administration and null otherwise. `expected` is a detached record of exact pending echo/current-context values: request/action/operation/expectedAuthorization/authorization/channel/query/desk/invocation/route/session as applicable to that exchange. Match an administration request to the host current authorization and an evidence response to its exact pending action; endpoint/action constraints are fixed by the profile, never inferred from origin alone. Compare every applicable frozen member; missing expected correlation rejects. Ready success response must be path response for that exact POST. Host verifies live connection registration again at effect.
- Frame: `{mode:'frame', origin,expectedOrigin,source,expectedSource,channel,query,desk,account,office,endpoint,expectedKind,expected}` with null query/desk/account/office only before that field exists in the channel phase; endpoint/expected follow the same administration and pending-correlation rules as HTTP. Source values are actual Window identity references; compare strict identity, exact canonical HTTPS origins, live channel/query, expected installed Desk and scoped labels. Host invalidates on navigation/channel replacement; identifier equality alone proves no trust.

These transport facts are acquired by the host, not copied from the received DTO. Rules knows fixed legal path/kind/direction relations; origin/source checks alone do not prove cryptographic applicability.

`attempt = {gate,account,desk,authorization,session,invocation,route,requestHash}` is frozen dispatch metadata. `source` is either `{kind:'desk'}` for an already signature/context-checked result, or `{kind:'office',connection,office}` for an already authenticated Office assertion. checkEvidence enforces exact correlation and the upstream outcome/effects/data cross-fields; Office assertion must match original office/route/hash/connection. Host must additionally prove it dispatched that request, original source applicability, terminal nonforwarding serialized against forwarding, and no contradictory reliable evidence. Returned message is a consistent source assertion, not a new public execution outcome. Malicious Office claims, conflicts or absence cannot yield success/nonexecution by this function alone.

## Error Contract

Every function throws or rejects a normal Error satisfying `{code, message}`; no public class/instanceof contract or automatic retry hint. Codes: `INVALID_INPUT` (local API/domain misuse), `MALFORMED` (raw encoding/shape), `UNSUPPORTED` (version/profile/runtime), `SIGNATURE_INVALID`, `CONTEXT_MISMATCH`, `REPLAY_REJECTED`, `SEQUENCE_EXHAUSTED`, `TIME_UNSAFE`, `CONTENT_CONFLICT`, `PROVIDER_UNAVAILABLE`, `LIMIT_EXCEEDED`.
Expected timing expiry is a false result in [time checks](state-time.md), not an exception. A well-shaped unsupported Definition returns its explicit support result. Provider malfunction/outage must not be relabeled as an invalid peer signature. Unexpected programming errors fail closed and confer no evidence about execution.
Messages are fixed safe descriptions, no raw Payload/JWS, private keys, native cause/stack, schema instance values or private state. Errors are local library failures, not Wire messages or a replacement PDE outcome taxonomy. Host adapters apply external nondisclosure rules and preserve uncertainty after possible dispatch.
