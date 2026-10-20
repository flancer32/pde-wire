# Implemented JavaScript Contracts

- Path: `ctx/docs/code/contracts.md`
- Changed: `20261020`

Current iteration statuses are recorded in [acceptance and next implementation](../architecture/decisions.md): S1–S6.2 are independently ACCEPTED within their bounded package scope, including S6.1 Snapshot Comparison and S6.2 Time Rules. Host integration and full operational conformance remain unproven.

**Accepted capability architecture:** Codec, Security, Rules and a replaceable Crypto provider. **S1 Crypto:** the WebCrypto producer applies the S1.2 classification below. **S2/S3 Security:** `/security` implements JWS signing/verification and six deterministic derivations. The explicit S4 task accepts S3, S2, S1/S1.1 and the complete structural Codec. **Current executable contracts:** the surfaces below are implemented and independently ACCEPTED through S6.2; future changes retain their own evidence gates in [decisions](../architecture/decisions.md). The [Raw contract](raw.md), [Definition contract](definition.md) and [structural Codec contract](codec.md) are implemented, including their types and INVALID_INPUT/MALFORMED/UNSUPPORTED/LIMIT_EXCEEDED codes. The complete twelve-kind SupportedLogicalMessage union is implemented; S4 replay/allocation calculations are implemented; S5.1 handshake/session and S5.2 communication/result comparisons are implemented; Snapshot comparison and time functions are implemented; S2 VerifiedLogical and the S3 derivations are implemented. Read [architecture](../architecture/structure.md) and [state/time contracts](state-time.md) together. Wire shapes remain upstream-owned.

## Validation Boundaries

Accepted: perform the minimum necessary checks once at each untrusted boundary and reject the first required failure. Strict raw-byte correctness, protocol shape/version/required fields, security-critical scalar encodings and configured resource ceilings are mandatory. No coercion, normalization, defaults, stripping or silent repair; avoid redundant expensive parsing/schema work on already trusted results.
Normative control objects are closed, including signed logical messages, communication/session/authorization structures, JWS protected headers and exact public JWKs. Unknown fields there reject. Resource arguments/results, complete Definition documents, embedded Resource schemas, Resource metadata and explicitly extensible fields remain extensible under their owner's contracts. Preserve their unknown properties and internal array order. The responsible adapter fails explicitly when it cannot faithfully project relevant semantics.
Do not apply those closed protocol schemas to arbitrary trusted internal JavaScript DTOs; extra internal properties are not inherently Wire errors. Outbound serialization still checks its actual JSON/protocol boundary. No universal validator or repeated internal method validation is required. The [first Codec increment](overview.md#historical-first-codec-increment) records the historical initial subset; the inventory below describes the completed package scope.

## Surface and Value Rules

| Implemented package subpath | Public exports |
| --- | --- |
| `@flancer32/pde-wire/codec` | Implemented named DI producers `decodeCommunication`, `encodeCommunication` for twenty-two communication kinds; implemented `checkDefinition`; `decodeLogical`/`encodeLogical` for all twelve logical kinds; no default export. |
| `@flancer32/pde-wire/security` | Implemented default DI producer `Security`; its frozen product implements exactly the eight operations below. |
| `@flancer32/pde-wire/rules` | Implemented nine named synchronous Direct functions: advanceReplay, allocateSequence, checkHandshakeContext, checkSessionContext, checkCommunicationContext, checkResult, compareSnapshot, deskTime and officeTime. Snapshot comparison and time functions are implemented. No default export. |
| `@flancer32/pde-wire/crypto/webcrypto` | Implemented default DI producer `WebCrypto`; S1.2 distinguishes completed negative verification from provider failure. |
| `@flancer32/pde-wire` | Type-only named exports through the canonical root type map; no aggregate runtime that eagerly imports providers. |

The implemented /codec path maps to `src/Codec.mjs` with `codec.d.mts` declarations. Security maps to src/Security.mjs with security.d.mts; WebCrypto maps to src/Runtime/WebCrypto.mjs with crypto-webcrypto.d.mts. Rules maps to src/Rules.mjs with rules.d.mts and exactly nine named functions. Do not publish wildcard internal paths. Future subpaths must verify usable declaration resolution, while keeping root `types.d.ts` canonical; do not point every differently shaped subpath at an unrelated shared declaration merely to suppress checker errors.
Canonical types include `JsonValue`, `SupportedLogicalMessage`, `SupportedCommunicationMessage`, `VerifiedLogical`, `PublicJwk`, `Limits`, `WireFailure`, `Crypto`, context/state/time DTOs and service aliases. Message unions mirror the pinned schemas without recreating a normative schema language. types.d.ts implements JsonValue, Limits, WireFailure, exact four-kind ChannelCommunicationMessage, seven-kind OfficeCommunicationMessage,
twenty-two-kind SupportedCommunicationMessage, twelve-kind SupportedLogicalMessage, SessionHello/SessionChallenge/SessionConfirm/TrustAcceptance, PublicJwk, Counter, MountView, Code/Origin and distinct Codec producer/product types. SupportedCommunicationMessage covers the complete normative communication union; LogicalMessage and future capability types are not exported as placeholders.
DecodeCommunication now returns SupportedCommunicationMessage; consumers previously
assuming a channel-only return must narrow by kind. ChannelCommunicationMessage
remains unchanged, and OfficeRegistry.mounts is readonly MountView[] with readonly fields.

`JsonValue` means null/boolean/finite binary64 number/well-formed Unicode string/array/plain own-property record, recursively. It excludes unsafe integer values, undefined, BigInt, accessors, functions, symbols, toJSON hooks, custom prototypes and cycles. Large exact integers are strings. Reject JavaScript inputs outside this domain before serialization; never invoke getters/toJSON or silently filter values. Trusted in-process callers must not pass hostile Proxies; type checks and DI do not sandbox malicious packages.
`Uint8Array` inputs are copied before an async boundary; do not accept shared-memory-backed arrays. Returned arrays and JSON are detached, JSON deep-frozen; returned bytes are caller-owned copies (typed-array immutability is not assumed). No method mutates caller input, state, storage or authority. Methods perform no network/logging/transport work.

`Limits = {maxBytes:number, maxDepth:number, maxTokens:number}` contains positive safe integers. Depth counts the root container as 1; scalar root depth is 0; tokens count JSON lexical tokens, excluding whitespace. Byte limits apply independently to each raw JSON text and to the whole Compact ASCII input; use the same configured bound for output. Token/depth ceilings are enforced before full materialization. Recommend host-explicit values, no hidden protocol-wide Payload limit or truncation. Deployment interoperability tests must record them.

## Codec

```js
// Signature notation for injected callable products; synchronous.
// Export-selected producers receive dependencies as specified in di.md.
decodeCommunication({bytes, limits}); // implemented: Uint8Array -> SupportedCommunicationMessage (twenty-two kinds)
encodeCommunication({message, limits}); // implemented: SupportedCommunicationMessage -> Uint8Array
decodeLogical({bytes, limits}); // implemented: Uint8Array -> SupportedLogicalMessage (twelve kinds)
encodeLogical({message, limits}); // implemented: SupportedLogicalMessage -> Uint8Array
checkDefinition({definition, limits}); // implemented -> DefinitionCheck
```

Decode is raw UTF-8 only. SSE strings, postMessage JSON strings and HTTP text are encoded at the host boundary after checking source type; a pre-parsed object cannot stand in for received bytes. Reject BOM, malformed UTF-8, duplicates at every nesting level (compare decoded names, including escaped equivalents), lone surrogates, invalid numbers, comments/trailing commas, unsafe decimal/exponent integers before binary64 rounding, and size/depth/token overflow.
Current encode/decode supports four channel, seven Office connection/registry/signout, three transit, three preparation and five diagnostic/administrative kinds at cv:1, with exact closed fields, nested MountView arrays/Route, canonical Digest/UUID/Code/Origin scalars, opaque lexical JWS, safe Millis and conditional office.prepared/admin.request, unique ordered Grants, fixed [1] hints and endpoint-operation pairing; see the [implemented contract](codec.md). All twenty-two normative cv:1 communication kinds are structurally implemented. This does not establish operational interoperability. For an unimplemented kind, UNSUPPORTED means this implementation does not handle that kind. It establishes neither complete normative-schema conformance nor cryptographic authentication, sender/channel trust or validity for another component to process. Invalid raw JSON and invalid implemented-kind structures remain MALFORMED; dispatch and error ordering follow [Codec limits and errors](codec.md#limits-and-errors). No negotiation or automatic fallback occurs.

Definition qualification is implemented; see [Definition contract](definition.md).
Each implemented message validates its concrete cv:1 or lv:1 schema.
The [Logical structures](codec.md#logical-session-and-trust-subset) validate Hello conditions,
public JWKs, canonical uint64 strings and ASCII-sorted initialGrants.
Unsigned structural acceptance establishes no approval or session-correct sequencing;
Trust Acceptance sequence zero is enforced by the implemented authenticated S5.1 context check; Codec alone does not establish this applicability. Canonical HTTPS origin comparison uses URL parsing and exact URL.origin equality, including IPv6. Never choose UUID v4 exclusively. Logical-version support is not implied by communication compatibility; transit preserves the JWS string exactly without interpreting Resource contents.
Encode checks detached JSON-domain values and the same shape/semantic constraints; returns ordinary UTF-8 JSON, not a new envelope or automatic JCS. It preserves every payload member/array order and exact transit JWS. Local outbound invalidity fails before transport.

Implemented `DefinitionCheck = {definition, support:'baseline'|'translator-required', issues:readonly DefinitionIssue[]}`.
See [Definition qualification](definition.md) for the exact wrapper/schema/reference/support,
ownership, errors and resource contract. Explicit foreign baseline dialects are MALFORMED;
foreign formats, external references and unsupported required semantics are preserved with
safe issues. No result certifies external projection or validates Resource instances.

## Security Service

```js
// Implemented S2/S3 product; its exact dependency set is in di.md.
await security.signLogical({message, key, publicJwk, limits}); // -> compact ASCII string
await security.verifySignature({compact, publicJwk, limits}); // -> VerifiedLogical
```

The following six S3 methods extend the preserved S2 behavior:

```js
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

### Implemented S2 boundary

S2 behavior uses Crypto, encodeLogical, decodeLogical and Raw. S3 additionally injects
Internal/Logical and the exact canonicalize default function; no alternate Codec or application state.
The sole internal thumbprint construction hashes the literal RFC 7638 required-member
serialization for the exact OKP/Ed25519 public JWK; public thumbprint reuses it.
Crypto's signCompact declaration now uses package-owned ProtectedHeader instead of
JOSE's open header type; Crypto runtime behavior and mandatory post-sign binding are unchanged.

Compact validation bounds the complete string before splitting/decoding, checks the
ASCII alphabet, nonempty three segments, impossible lengths and zero unused pad bits,
and requires the 86-character canonical encoding of a 64-byte signature. No platform
decoder permissiveness, normalization or member order assumption is accepted.
Generated headers pass Raw under the same ceilings before signing. Complete output
size is preflighted and provider output is checked for profile, kid and exact payload.

Inbound order is framing, strict Raw header/profile, explicit-key thumbprint/kid,
verification of the unchanged Compact, exact returned-payload comparison, Logical
Codec, determinable identity checks and exact Compact SHA-256. Invalid kid is MALFORMED;
a wrong signature with matching explicit kid fails SIGNATURE_INVALID.
Unexpected collaborator exceptions and invalid byte outputs are sanitized as
PROVIDER_UNAVAILABLE. Known Wire codes, including SIGNATURE_INVALID from capable
alternative providers, are preserved without native messages, stack or cause.

Gate signer types are Hello, Confirm, snapshot.accepted, invocation.request,
gate.observation and snapshot.revision with view=accepted: gate must equal signerKey.
Hello gateKey and Challenge deskKey must equal the explicit JWK. view=current is the
fixed Desk direction; other Desk messages cannot independently prove their pinned
Desk identity without host records. relationship.status can be signed by either
endpoint; no role is guessed from gate inequality, UUID or kid. Remaining pinned
role/tuple/session/approval/replay checks belong to S5 and the host.

Outbound Codec validation/serialization and identity scalar capture precede every
await; JWK/limits are detached, descriptor-only snapshots. Inbound Compact is a
primitive string; provider byte results are copied with intrinsic typed-array access,
rejecting shared/resizable/detached buffers. Raw/Codec supply deeply frozen protocol
data; the returned frozen record owns a fresh mutable payloadBytes copy. No global
registry marks serialized or caller-created records as authority evidence.

## Crypto Provider Contract

Implemented default producer `WebCrypto({webCrypto, jose, ed25519})` returns this capability.
TeqFW DI supplies the dependencies; alternative Crypto providers may use their own
implementations while satisfying the same capability contract.
All operations below are asynchronous except randomness; adapters may use host-held hardware references instead of CryptoKey if they satisfy the same behavior.

```js
crypto.sha256({bytes}); // Promise<Uint8Array>, exactly 32 bytes
crypto.signCompact({payloadBytes, protectedHeader, key, publicJwk}); // Promise<string>
crypto.verifyCompact({compact, publicJwk}); // Promise<Uint8Array>, or reject signature
crypto.randomBytes({length}); // Uint8Array; nonce caller requests exactly 32
```

JOSE provider binds exact `algorithms:['Ed25519']`, uses explicit key imports, no arbitrary resolver, returns raw verified payload. Security owns strict profile checks independently. Provider key import may be internally cached only by exact full immutable public key and provider instance, never by unverified kid/account; private handles have no global cache. No app/session authority is stored in provider caches.
WebCrypto producer inputs are `{webCrypto, jose, ed25519}`: the host supplies a qualified Crypto object, the JOSE namespace and the pinned `ed25519` object from `@noble/curves/ed25519.js` for public-point qualification. Signing and signature verification continue through JOSE/WebCrypto. Security sees only the injected Crypto contract. The first-party JOSE adapter specifically requires webCrypto to be the current globalThis.crypto object: reviewed jose 6.2.13 uses the runtime global crypto.subtle and offers no arbitrary SubtleCrypto injection parameter. Reject a mismatch with UNSUPPORTED; never replace globals or claim JOSE is using a supplied independent provider. Custom hardware/alternate crypto uses a different Crypto implementation. Source modules perform no capability capture at import time. SHA-256 uses subtle.digest, Ed25519 through JOSE, randomness through getRandomValues. No custom primitive/ECDH/encryption/key derivation/rotation. Constructing a provider is no clock qualification.

## Rules: Implemented S5.1 and S5.2 Context and Evidence

```js
checkHandshakeContext({record, pending, delivery}); // -> {signer, domain:null|'protocol'}
checkSessionContext({record, session, delivery}); // -> {signer, domain:'protocol'|'observation'}
checkCommunicationContext({message, context}); // -> undefined, or reject
checkResult({result, attempt, delivery}); // -> {message, signer:'desk'|null, domain:'protocol'|null}
```

These are synchronous comparisons, not signature checks or state changes. They require records obtained by Security, trusted host context and the current owner validity checks. All message kinds have a fixed direction/role table from upstream; snapshot.revision and relationship.status require the explicit expected signer. Enforce Acceptance sequence 0 and the initial directional sequence constraints for sessionMode; no later new/continued Desk message can occupy the reserved Acceptance value. Observation domain is inferred only from gate.observation/desk.observation; no caller-chosen lane overrides kind.

The three logical checks have disjoint responsibilities and narrower owner inputs. This replaces one broad lifecycle union plus a separately callable evidence checker. A single additional public entry removes nullable cross-lifecycle state and makes result correlation/evidence inseparable. No function per message or generic validation framework is introduced; common tuple/direction/scalar comparisons remain private shared helpers.

- `checkHandshakeContext`: only Hello, Challenge, Confirm and trust.acceptance. `pending = {phase, handshakeMode, signer, gate,account,desk,office,gateKey,deskKey,attempt,transcript,approval}`. phase is hello/challenge/confirm/acceptance; handshakeMode is new/continue/existing. transcript contains exactly the already authenticated prior hashes/derived session required at that phase; absent future values are omitted, never null wildcards. approval is the profile-specific retained establishment/key/fingerprint/initialGrants/nonce/approvalHash evidence, with priorAuthorization nullable only where normative continuation permits it. Match every applicable tuple/key pin, attempt, exact prior hash and derivation. Acceptance requires complete verified session/approval derivations. Context keys are thumbprints; sorted Grant Codes retain upstream meaning. Reject missing phase prerequisites. Host owns live nonce/pending validity and Person approval; no wire boolean establishes them.
- `checkSessionContext`: established messages other than trust.acceptance and invocation.result. `session = {signer,gate,account,desk,gateKey,deskKey,authorization,session,sessionMode,office,allowedKinds,expected}` with every field required. sessionMode is new/continue/existing. Host supplies a currently valid accepted relationship. Match signed tuple/fingerprint/session, fixed direction/kind/domain, current Office and expected pending correlation. expected is empty only for uncorrelated incoming request/publication/observation; snapshot.revision/relationship.status responses require the live check and expected view/direction, snapshot.accepted requires revision/contentHash. allowedKinds only narrows the fixed profile. Missing/inapplicable fields reject; no null wildcard or message-controlled lane.
- `checkResult`: only invocation.result or an authenticated Office terminal-nonforward assertion. `result` is `{kind:'desk', record:VerifiedLogical}` or `{kind:'office', message, connection,office}`. `attempt = {gate,account,desk,authorization,session,sessionMode,deskKey,invocation,route,requestHash,connection}` is the frozen original dispatch record; connection is the authenticated original Office association. A Desk result requires record.signerKey equal to attempt.deskKey (the original public-key thumbprint), its explicit original Desk key/signature record and original receive-window scope. Office assertions have no endpoint signer/replay domain. Match all original bindings and evidence cross-fields in one check, before any applicable replay reservation. The same result path handles active or retained original attempts without a general-session capability; it cannot validate requests/Snapshot/administration. Host independently proves prior dispatch, account alive, original budget, retained keys/window/communication validity, terminal Office guard and absence of contradictory reliable evidence.

For handshake `transcript`, Hello has no prior hashes; Challenge requires helloHash; Confirm requires helloHash/challengeHash; Acceptance requires helloHash/challengeHash/confirmHash and derived session. Readings remain S3/time evidence; S5.1 does not inspect clocks or duplicate S3 timestamp checks. `approval` for new mode carries the live pending establishment and expected keys, with final initialGrants/authorizationNonce/approvalHash/authorization required at Acceptance; continue carries retained establishment and approval evidence (priorAuthorization may be null under T09); existing requires retained authorization and valid local relationship continuity. Newly presented key possession never supplies missing owner approval. This is the implemented phase-specific S5.1 input contract, not permissive optional-field matching or new wire fields. The host distinguishes unsolicited queries from correlated responses through its owning handler, not a fabricated wire discriminator.

`delivery = {account,office,desk}` applies only to handshake/session checks.
Result delivery additionally requires current connection and explicit original/reattached
association. Exact Communication/Result DTOs, all 22 fixed routes, prerequisites and
original-route semantics are specified in [S5.2 contracts](context/communication-result.md).
Http/frame variants have no shared nullable evidence bag. These requirements supersede
the earlier broad sketch; canonical readonly types encode the handler discriminants.

These transport facts are acquired by the host, not copied from the received DTO. Rules knows fixed legal path/kind/direction relations; origin/source checks alone do not prove cryptographic applicability.

Result evidence checks preserve upstream success/error/effects/data relationships and exact original requestHash/ID/route. Office assertion must match original connection/Office and its allowed source-owned refusal. A returned consistent assertion is not a new public execution outcome. A malicious Office claim, conflict or absent evidence cannot prove nonexecution. The host owns dispatch/forward guards and external outcome projection; pure validation failure after possible dispatch preserves uncertainty.

## Error Contract

Every function throws or rejects a normal Error satisfying `{code, message}`; no public class/instanceof contract or automatic retry hint. Codes: `INVALID_INPUT` (local API/domain misuse), `MALFORMED` (raw encoding/shape), `UNSUPPORTED` (version/profile/runtime), `VERIFICATION_FAILED`, `SIGNATURE_INVALID`, `CONTEXT_MISMATCH`, `REPLAY_REJECTED`, `SEQUENCE_EXHAUSTED`, `TIME_UNSAFE`, `CONTENT_CONFLICT`, `PROVIDER_UNAVAILABLE`, `LIMIT_EXCEEDED`.
Expected timing expiry is a false result in [time checks](state-time.md), not an exception. A well-shaped unsupported Definition returns its explicit support result. Provider malfunction/outage must not be relabeled as an invalid peer signature. Unexpected programming errors fail closed and confer no evidence about execution.
Messages are fixed safe descriptions, no raw Payload/JWS, private keys, native cause/stack, schema instance values or private state. Errors are local library failures, not Wire messages or a replacement PDE outcome taxonomy. Host adapters apply external nondisclosure rules and preserve uncertainty after possible dispatch.

## S1 Crypto Adapter Limits and Failure Contract

### C1 Public-Point Qualification

The first-party provider accepts only RFC 8032 canonical Ed25519 encodings of
nonidentity points in the prime-order subgroup: decode with ZIP215 disabled,
reject the identity, and require `[L]A = identity`. This excludes all nonzero
torsion and mixed-order points, off-curve encodings, y >= p and negative zero.
Ordinary Ed25519 key generation produces points in this accepted subgroup.
Pinned Noble Point operations perform qualification; no first-party curve math or
alternative signature verifier exists. JOSE/WebCrypto still signs/verifies JWS.

Both signCompact and verifyCompact qualify once at their public-JWK boundary,
before native import/sign/verification. Mandatory post-sign binding reuses that
qualified JWK within the call. Security.signLogical/verifySignature delegate to
those guarded operations; deriveSession verifies all three messages through them.
Alternative Crypto providers own the same fail-closed qualification obligation.
An invalid local JWK is INVALID_INPUT; unexpected subgroup computation failures
are PROVIDER_UNAVAILABLE. Existing S1.2 signature/provider classifications remain.

Security.thumbprint deliberately remains RFC 7638 identity calculation over a
structurally valid public JWK. It neither qualifies a curve point nor proves
possession; even an unusable key has a calculable identifier. Structural Logical
Codec validation likewise supplies no cryptographic guarantee. No successful
VerifiedLogical can bypass the selected Crypto provider's key qualification.

DI resolves the additional Noble namespace from producer metadata. Manual producer
construction must supply the additive ed25519 dependency in WebCryptoDependencies.
Crypto/Security operation signatures and wire bytes for valid keys are unchanged.
Browser/provider qualification is always scoped to actual runtime evidence.

The public /crypto/webcrypto subpath exports only the default producer and frozen
__deps__. It adds Crypto, SigningKey, WebCryptoDependencies and WebCryptoProducer
to the canonical root declarations; the root remains type-only. SigningKey is an
opaque object capability with no compile-time authority guarantee. This first-party
adapter accepts genuine private Ed25519 CryptoKeys with sign usage, including
nonextractable handles. It does not accept private JWKs or Node KeyObjects. Other
providers can implement the abstract capability with their own opaque handles.

SHA-256 copies non-shared Uint8Array input before awaiting and returns independent
32-byte output. Signing snapshots payload/header/public JWK, requires Ed25519 and
pde+jws, rejects b64/crit overrides and non-string header values, and verifies the
produced Compact under the exact supplied public JWK before returning it. No private
key export occurs. Public JWK closure, canonical 32-byte x and the public-point policy above are checked here;
Security still owns full header closure, kid/thumbprint, strict parsing, logical
schema and context. Verification passes the received Compact string unchanged to
JOSE with explicit imported public key and algorithms:['Ed25519']; no key resolver.
Random length is a safe integer in [0,16777216], an adapter allocation bound rather
than a protocol limit; calls larger than 65536 are chunked to the CSPRNG quota.
Host capability identity/availability is checked at construction and operation entry.

INVALID_INPUT covers argument/key-handle/public-JWK shape and unsafe public points; UNSUPPORTED covers
capability mismatch, unsupported environment or algorithms; MALFORMED covers JOSE
framing/header syntax failures. Messages are fixed `Wire crypto: <code>` with no
native cause, key, Compact or payload. Unexpected primitive/library failures become
PROVIDER_UNAVAILABLE. All rejections fail closed; no cache or authority state exists.

**Historical S1.1 decision:** jose 6.2.12 discarded verification exceptions and
returned the same error for false results. VERIFICATION_FAILED correctly preserved
that uncertainty. This remains a public code for alternative providers with the
same limitation; it is no longer emitted by the first-party adapter.

**S1.2 classification:** exact jose 6.2.13 preserves exceptions from subtle.verify
as an own cause on ERR_JWS_SIGNATURE_VERIFICATION_FAILED. Absence of that property
proves a completed negative check; its presence means provider failure, including
when the thrown value is undefined. Cause truthiness, DOMException names and
message text are insufficient to classify a verification failure.

| Code | Evidence and meaning |
| --- | --- |
| VERIFICATION_FAILED | Alternative provider cannot determine the verification failure cause. |
| SIGNATURE_INVALID | JOSE verification completed with false, without an own cause. |
| PROVIDER_UNAVAILABLE | JOSE verification threw, or another primitive/provider failed. |
| MALFORMED | Invalid encoding/structure at the responsible boundary. |
| UNSUPPORTED | Established unsupported algorithm, profile or runtime capability. |
| INVALID_INPUT | Invalid local arguments, including post-sign verification returning false for inconsistent signing/public keys. |

Post-sign verification preserves provider failures; it converts only a completed
negative verification into INVALID_INPUT. Errors expose only a fixed code/message,
never the native cause or provider messages. No fallback, retry or extra diagnostic
verification is introduced. Upstream [issue #908](https://github.com/panva/jose/issues/908)
is addressed by [PR #909](https://github.com/panva/jose/pull/909) and release 6.2.13.
S1.2 is independently ACCEPTED; the historical 6.2.12 limitation above is superseded for the first-party adapter.
Successful signature verification establishes no approval, trust, session, replay
acceptance or authorization. S4 replay/allocation arithmetic is implemented; the four S5.1/S5.2 context/evidence checks are implemented and independently ACCEPTED; S2/S3 Security and JCS are described above.


## Implemented S3 Derivation Boundary

The Security product has exactly eight asynchronous operations. New local argument
records are closed plain/null-prototype own enumerable data descriptors. Invalid
local wrappers, limits and explicit JWKs fail INVALID_INPUT. Invalid protocol values
fail MALFORMED; configured bounds fail LIMIT_EXCEEDED. Authenticated transcript kind,
tuple, attempt, reference, Desk pin and timestamp-order inconsistencies fail
CONTEXT_MISMATCH. Earlier S2 structural/identity failures keep their classifications.
JOSE 6.2.13 uses the S1.2 classification above. Unexpected Crypto
or JCS faults and invalid provider byte outputs fail sanitized PROVIDER_UNAVAILABLE.

S3 canonicalization uses exact canonicalize 5.1.0, Apache-2.0, Node >=22. The dependency
receives detached qualified JSON only; it never traverses caller objects first.
Generated domain records contain only validated scalar values and frozen Grants.
Domains are private fixed session/approval/authorization/snapshot labels with one
zero byte. There is no generic public canonicalizer or arbitrary-domain API.
Snapshot canonicalBytes excludes the domain prefix and is a detached mutable byte
array in a frozen result; protocol/result records and readings are readonly/frozen.
The complete Snapshot walker detaches once and reuses Logical's Definition qualifier.
The publication path calls that same qualifier on its already detached Snapshot.

Session inputs are exact signed strings and explicit JWKs. All three verify through
S2 before correlation. new/continue/existing structural rules remain Codec-owned.
Gate identity and embedded keys are checked; continue/existing pin the Desk thumbprint.
Readings require D3>=D2 and G4>=G1 without comparing independent clock epochs.
No live handshake is consumed, activated, retained or restored. Host approval,
pending state, current relationship, clock qualification and replay remain required.

Authorization inputs gateKey/deskKey are thumbprint strings. Their canonical scalars,
gate===gateKey and strictly increasing ASCII Codes are validated directly with the
existing Logical scalar checks, without a fabricated envelope or silent sorting.
Approval fingerprints do not certify approval existence, validity or current Grants.
nonce asks Crypto.randomBytes for exactly 32 bytes and validates the ordinary detached
nonshared/nonresizable byte result; it stores no nonce history or fallback entropy.


## Implemented S4 Rules Boundary

`/rules` exports synchronous `advanceReplay({state,sequence})`,
`allocateSequence({state})`, `checkHandshakeContext` and `checkSessionContext`; no default, factory, producer metadata or collaborators.
Root types define ReplayState, SequenceState, AllocatedSequence, both input records
and callable types. [State/time](state-time.md#replay-and-sequence) owns the exact
bitmap/uint64 invariants and host obligations. Both methods return fresh frozen
records, including the nested allocator state, and never change supplied state.

All wrappers/states must be closed plain/null-prototype records of own enumerable
data properties; missing, extra, hidden, symbol, accessor and custom-prototype
members fail INVALID_INPUT without invoking submitted getters or hooks. Invalid
BigInt state types/ranges/invariants also fail INVALID_INPUT. State is validated
before the sequence. A present sequence of any non-string type, noncanonical decimal
or value above uint64 fails MALFORMED; missing/accessor sequence is an API descriptor
error. Duplicate/outside-window sequences fail REPLAY_REJECTED. Null next fails
SEQUENCE_EXHAUSTED. Errors are ordinary Error objects with a code and fixed bounded
`Wire rules: <code>` message; no input/state/native cause is included.
Trusted local callers must not supply hostile Proxies, as at other Wire boundaries.

These calculations select no session, role or domain and establish no authenticity,
current applicability, replay reservation or effective state change. Hosts preserve,
select, serialize and commit the correct state; reusing an old supplied state can
repeat a proposal. S5.1 context comparisons are implemented below; S5.2 communication/result comparisons are implemented; S6.1 Snapshot comparison is implemented below; S6.2 time calculations are implemented below.


## S5.1 Exact Local Context DTOs

All check wrappers, contexts, delivery, transcripts, approval evidence and expected
records are closed plain/null-prototype own enumerable data records. Missing,
extra, hidden, symbol, accessor or custom-prototype properties fail INVALID_INPUT
without executing getters, toJSON or coercion. The VerifiedLogical envelope/header
are closed; only required authenticated message members are inspected. Resource
content is not traversed or schema-validated again. As at other boundaries, hostile
Proxies are outside the trusted local input contract. JavaScript shape cannot prove
Security provenance: the caller must supply an actual verified record.

`HandshakeContext` is a readonly phase/mode union. Its required common fields are
phase, handshakeMode, signer, gate/account/desk/office, gateKey/deskKey thumbprints,
attempt, transcript and approval. gate must equal gateKey. Delivery is exactly
`{account,office,desk}` obtained from authenticated host transport state.

| Phase | Kind / signer | Exact transcript |
| --- | --- | --- |
| hello | session.hello / gate | `{}` |
| challenge | session.challenge / desk | `{helloHash}` |
| confirm | session.confirm / gate | `{helloHash,challengeHash}` |
| acceptance | trust.acceptance / desk | `{helloHash,challengeHash,confirmHash,session}` |

Every phase matches tuple, delivery, signer pin and applicable attempt/hashes.
Mode is bound directly by Hello and by the retained expected Hello hash thereafter.
For new Hello deskKey is null; for new Challenge/Confirm it is the explicitly
host-selected proposed Desk thumbprint, with no approval claim. Continue/existing
always require a retained Desk thumbprint. No payload key updates the context.
`approval` before Acceptance is exactly `{establishment,priorAuthorization}`:
new requires non-null establishment/null priorAuthorization; continue requires the
retained non-null establishment and exact nullable priorAuthorization; existing
requires null establishment/non-null retained authorization. These are owner-supplied
prerequisites, not records reconstructed from a received Hello.

Acceptance allows only new/continue and requires seq "0". Its approval is exactly
`{establishment,priorAuthorization,gate,account,desk,gateKey,deskKey,authorizationNonce,
initialGrants,approvalHash,authorization}`. All identity/key pins match the parent
context; every signed binding and sorted unique Grant Code matches the retained
evidence. Non-null retained priorAuthorization must equal authorization. S3 supplies
trusted hashes/session and approval/authorization derivations; Rules computes none.
A boolean approved flag cannot substitute for this evidence. The frozen return is
only `{signer,domain:null}` or Acceptance `{signer:'desk',domain:'protocol'}`.

`EstablishedSessionContext` requires signer, gate/account/desk/office,
gateKey/deskKey thumbprints, authorization, session, sessionMode, allowedKinds and
expected. Explicit key pins refine the earlier sketch so both signer directions can
be checked. allowedKinds is a unique array that only narrows this normative table:

| Kind | Signer | Exact expected | Domain |
| --- | --- | --- | --- |
| snapshot.publish | desk | `{}` | protocol |
| snapshot.accepted | gate | `{revision,contentHash}` | protocol |
| invocation.request | gate | `{}` | protocol |
| gate.observation | gate | `{}` | observation |
| desk.observation | desk | `{}` | observation |
| snapshot.revision | desk for current; gate for accepted | `{check,view}` | protocol |
| relationship.status | expected direction | `{check,signer}` | protocol |

Every message matches tuple, signer pin, authorization, session and delivery.
Invocation route.office must equal the current Office. Revision requires an explicit
host-held check; its returned revision/hash is not assumed known in advance.
Snapshot digest is S3; revision comparison/application remain deferred. S5.2 implements original-result correlation.
An accepted Snapshot acknowledgment requires the exact expected revision/hash pair.
Empty expected is legal only for the uncorrelated kinds shown. No requestId is added.
New/continue Desk protocol and observation seq zero reject; Gate and existing-mode
directions permit zero. Replay checks remain separate host-selected S4 calls.
The frozen return has only signer and kind-inferred domain; no lane override exists.

Context inequality fails CONTEXT_MISMATCH; invalid/missing local prerequisites fail
INVALID_INPUT; malformed canonical sequence text fails MALFORMED; unsupported lv or
non-session kind in the session checker fails UNSUPPORTED. Existing S4 errors are
unchanged. All errors are ordinary Error with only own code and fixed safe
`Wire rules: <code>` message, without input/cause or partial result.

Neither successful comparison claims current pending/session/Person approval,
Grants, Permissions, replay reservation, activation or execution authority. Hosts
revalidate those facts and serialize effects against invalidation. S5.1 and S5.2 are independently ACCEPTED within the agreed package surface; compareSnapshot (S6.1) and deskTime/officeTime (S6.2) are independently ACCEPTED within that same bounded scope.


## Implemented S6.1 Snapshot Comparison

`compareSnapshot({accepted, incoming})` is synchronous, pure and dependency-free.
AcceptedSnapshot is null at the input or `{revision, contentHash, snapshot, canonicalBytes}`.
IncomingSnapshotPublication adds `kind:'publication'` to that complete state shape;
IncomingSnapshotCurrentReport is only `{kind:'current-report', revision, contentHash}`.
Both revisions are canonical uint64 strings; hashes are canonical Digest values.
The current report is Desk-owned and bound to a live check, never a Gate null/null view.
[State/time](state-time.md) owns the decision table,
exact byte checks and linear sorted old-minus-new algorithm.

SnapshotComparison is frozen `{action, removedCodes}` with frozen readonly string array.
Actions are exactly apply, duplicate, ignore-older, request-publication and equal.
Only apply can contain removed Codes; there is no next-state object or mutable owner state.
INVALID_INPUT denotes malformed local descriptors/values/storage/order; CONTENT_CONFLICT
is the existing normative inconsistency class, now added to WireFailureCode for this API.
Errors expose only `Wire rules: <CODE>` and code, with no native cause.

The host guarantees same Authorization, genuine verified Signature/shape, current session,
relationship and Office association, replay ordering and snapshotDigest correspondence.
Rules neither proves these prerequisites nor chooses any identity/context. Complete
Definitions remain qualified by Codec/Security and uninterpreted by this comparison.
Gate revalidates current context/revision at effect and atomically exposes content with
required Permission deletion. Wire performs no storage, Permission effect or Accepted delivery.
S6.1 and S6.2 are independently ACCEPTED within their package scope; host effects remain unqualified.


## Implemented S6.2 Time Boundary

/rules additionally exports deskTime and officeTime, exactly nine named Direct values
in total. Both are synchronous and return readonly frozen TimeDecision. Full equations,
numeric/error distinctions and qualified host assumptions are in
[state/time](state-time.md).

```ts
QualifiedTimeSample = {epoch:string, ms:number, continuous:boolean};
RationalRate = {numerator:bigint, denominator:bigint};
DeskTimeReadings = {g1Ms:number, d2Ms:number, d3Ms:number, g4Ms:number, deskEpoch:string};
DeskTimeBounds = {rate:RationalRate, epsilonMs:number, epsilonNowMs:number};
OfficeTimePreparedEvidence = {kind:'prepared', epoch:string, oReadyMs:number, gateMs:number};
OfficeTimeConfirmEvidence = {kind:'confirm', epoch:string, o3Ms:number, g4Ms:number};
OfficeTimeEvidence = OfficeTimePreparedEvidence | OfficeTimeConfirmEvidence;
OfficeTimeBounds = {rate:RationalRate, epsilonMs:number};
DeskTimeInput = {readings:DeskTimeReadings, bounds:DeskTimeBounds,
    sample:QualifiedTimeSample, startMs:number, timeoutMs:number};
OfficeTimeInput = {evidence:OfficeTimeEvidence, bounds:OfficeTimeBounds,
    sample:QualifiedTimeSample, startMs:number, timeoutMs:number};
TimeDecision = {withinBudget:boolean, gateUpperMs:number, gateLimitMs:number};
DeskTime = (input:DeskTimeInput) => TimeDecision;
OfficeTime = (input:OfficeTimeInput) => TimeDecision;
```

Every declared property is readonly; notation above omits repeated modifiers.
Global DTO aliases use Pde_Wire_ followed by the exported type name; callable aliases
are Pde_Wire_Rules__deskTime and Pde_Wire_Rules__officeTime. TIME_UNSAFE extends
WireFailureCode without changing other codes. Invalid local DTOs reject INVALID_INPUT;
unusable timing assumptions reject TIME_UNSAFE; exact safe expiry returns false.
Neither numerical success authenticates evidence nor authorizes Admission/forwarding.
