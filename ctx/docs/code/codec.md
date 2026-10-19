# Implemented Structural Codec

- Path: `ctx/docs/code/codec.md`
- Changed: `20261019`

## Capability Boundary and Public Contract

`@flancer32/pde-wire/codec` publishes named dependency-bearing producers
`decodeCommunication`, `encodeCommunication`, `decodeLogical`, `encodeLogical` and `checkDefinition`, with no default export.
Their synchronous callable products are:

```js
decodeCommunication({bytes, limits}); // -> SupportedCommunicationMessage
encodeCommunication({message, limits}); // -> Uint8Array
decodeLogical({bytes, limits}); // -> SupportedLogicalMessage (four kinds)
encodeLogical({message, limits}); // -> Uint8Array
checkDefinition({definition, limits}); // -> DefinitionCheck; see definition.md
```

Communication supports `cv:1` and the following twenty-two closed objects.
Logical support is the separate [four-kind subset](#logical-session-and-trust-subset).

| Kind / normative $defs entry | Exact required own fields |
| --- | --- |
| channel.hello | kind, cv, channel |
| channel.ready | kind, cv, channel |
| channel.identity.query | kind, cv, channel, query |
| channel.identity | kind, cv, channel, query, desk |
| office.connected | kind, cv, connection |
| office.attach / office.attached | kind, cv, connection, request, account, office |
| office.registry.query | kind, cv, request, account |
| office.registry | kind, cv, request, account, mounts |
| office.signout / office.signedout | kind, cv, request, connection, account, office |
| gate.transit | kind, cv, account, office, desk, jws |
| office.transit | kind, cv, connection, account, office, desk, jws |
| channel.transit | kind, cv, channel, account, office, desk, jws |
| gate.prepare | kind, cv, account, office, desk, invocation, route, authorization, startMs, timeoutMs |
| office.prepared | kind, cv, connection, account, office, desk, invocation, route, authorization, status, session; reason only when failed |
| gate.prepared | kind, cv, account, office, desk, invocation, route, authorization, session, gateMs |
| office.not-forwarded | kind, cv, connection, account, office, invocation, requestHash, route, reason |
| office.observation | kind, cv, connection, account, office, invocation, stage, certainty |
| communication.unsupported | kind, cv, layer, supported |
| admin.request | kind, cv, action, account, desk, expectedAuthorization, operation; targetOffice only for reassociate; grants only for set-grants |
| admin.evidence | kind, cv, action, account, desk, authorization, endpoint, operation, result, reason |

This completes structural validation of the normative 22-kind cv:1 CommunicationMessage union. It cannot establish
complete cv:1 interoperability for a Gate, Office or Desk. No other kind is partly
handled, forwarded, repaired or automatically answered. Structural validation
establishes no channel readiness, identity, trust, authorization or delivery.
[Definition checking](definition.md) is implemented separately. Signatures, full JWS security processing, Crypto/JCS, replay/session Rules, routing,
transport, storage and host administration effects are unimplemented.

## Shape, Scalars and Data

Internal/Communication exposes fixed private checks shared through DI by both
Codec producers. Its correspondence test checks all twenty-two complete schema entries, Route and MountView,
required/property lists, additionalProperties:false and scalar references against
[the exact reviewed source](../architecture/sources.md#codec-artifact-snapshot).
Communication checks use no schema compiler or Ajv. Definition qualification uses a separate injected fixed meta-validator; no generic registry or second schema language exists.

kind is the exact selected string and cv is numeric 1. channel/query/connection/request/authorization/attempt/session/requestHash/action/expectedAuthorization Digests are exactly
43 ASCII base64url characters encoding 32 bytes, without padding; the final sextet
has zero low two bits (one of AEIMQUYcgkosw048). This fully enforces canonical
encoding, not just the schema's lexical prefilter. desk/account/office/invocation/targetOffice match the exact lowercase
8-4-4-4-12 hexadecimal UUID shape. No version or variant restriction is added;
canonical v1/v4/v7 and other schema-permitted nibbles are accepted.

MountView has exactly desk, origin, office, officeCode and mountCode. Code is ASCII
[a-z][a-z0-9_]*, maximum 32 characters; no normalization occurs. Origin matches the
normative HTTPS lexical prefilter and must equal standard URL.origin exactly:
HTTPS DNS/IPv6 and nondefault ports work; credentials, paths, queries, fragments,
default-port spelling, host case/IDN/whitespace normalization and malformed hosts/
ports reject. No DNS/HTTP validation occurs. An origin grants no endpoint trust.

Every required property must be an enumerable own data property. Additional string,
symbol and nonenumerable properties reject; accessors and custom prototypes reject
without execution. Ordinary current-realm and null-prototype records are supported.
Unsupported outbound values never reach JSON.stringify. The validator first checks
the complete field inventory and values, then constructs frozen null-prototype
records. Registry mounts is an ordinary detached frozen array of frozen records.
Empty/nonempty arrays are valid; each element must be a closed MountView record.
Array holes, symbols, hidden properties, accessors and unexpected own array properties
reject. Order and duplicate entries are preserved; no sorting, deduplication or
registry authority checks occur. No data is dropped, normalized, coerced or defaulted.
Caller messages and received byte views remain untouched; decoded results are detached
and immutable, output bytes are fresh caller-owned arrays. Hostile Proxies/compromised
intrinsics are outside the trusted in-process call model, as in the Raw contract.

Decode invokes [Raw](raw.md) exactly once, preserving its byte/JSON/Unicode/number/
duplicate evidence checks, with the integer-only numeric policy, then validates the closed protocol object.
Every communication number, including cv and supported-array items, must denote an
exact safe integer before binary64 conversion; fractional tokens cannot round into
supported versions. Exact integer fraction/exponent spellings such as 10e-1 remain valid.
Raw continues to accept extensions in arbitrary JSON; Codec rejects protocol extras. Encode checks
the outbound object directly and serializes only fresh checked records/arrays: no caller
toJSON hooks, reparsing cycle or JCS. Supported complete data survives encode/decode;
member order and whitespace have no canonicalization or byte reproduction promise.

## Limits and Errors

limits requires own data maxBytes/maxDepth/maxTokens positive safe integers, without
defaults. Decode uses Raw's exact conventions. Flat messages have depth 1 and
4n+1 tokens for n fields. Preparation has depth 2 and 4n+9 tokens, including its two-field Route; failed reason adds four tokens. Registry has depth 2 with empty mounts, depth 3 otherwise.
For m MountViews it has 22 tokens when m=0 and 21+22m tokens otherwise. Each MountView
adds a 21-token five-field object and the applicable array comma. Equality passes.

Encode passes validated ceilings to Internal/Communication. It checks known-shape
depth/tokens from the own array length before walking elements, then incrementally
accounts for exact JSON punctuation, property names and escaped scalar byte lengths.
Reasons permit well-formed Unicode; output accounting counts exact UTF-8 and JSON escapes incrementally. An origin's length is checked against the remaining
byte allowance before URL parsing/escaping. No hidden maximum is imposed. Validation
and all ceilings complete before the detached output graph is allocated. There is
no generic recursive object walker, schema runtime or encode/decode round trip.
Codec also checks the actual serialized UTF-8 size before return. Decode calls Raw
once; its already bounded result needs no second limit pass or reparsing.

Errors are ordinary Error objects with fixed bounded messages and code, no cause or
raw data. Invalid wrappers/missing local bytes/message/limits or invalid ceilings
are INVALID_INPUT. Invalid bytes/JSON or implemented-kind fields are MALFORMED.
A nonempty well-formed string kind plus a safe-integer cv identifies dispatch:
cv other than 1 or an unimplemented kind is UNSUPPORTED; this does not assert that
unknown data conforms to any unimplemented schema. For an unsupported kind it means
only that this implementation does not handle that kind. It proves no cryptographic
authentication, sender/channel trust or validity for processing by another component.
Raw parsing success does not validate that kind's required fields or full structure.
No version negotiation or automatic fallback is performed. Missing/non-string/empty kind, missing/wrong-type/noninteger cv and invalid container shape are MALFORMED.
LIMIT_EXCEEDED identifies explicit byte/depth/token ceilings. Checks fail at the
first observed failure; a raw ceiling may precede a later shape/version error.

## DI, Exports and Types

`Pde_Wire_Codec__decodeCommunication$` injects raw=Pde_Wire_Internal_Raw$ and
communication=Pde_Wire_Internal_Communication. `Pde_Wire_Codec__encodeCommunication$`
injects only the same communication namespace; unused Raw injection/reparse is avoided.
Export-scoped frozen __deps__ metadata is the single wiring mechanism. Real host
Composition Roots resolve these products; no application-owned Preprocessor is needed.
Singleton returns one callable per Container, Transient ($$) returns fresh callables,
and Direct selected exports are producers, not decoders/encoders.

Root types.d.ts remains canonical and type-only. It preserves the exact four-kind
ChannelCommunicationMessage union, adds seven Office interfaces/OfficeCommunicationMessage,
MountView, Code/Origin aliases and the exact twenty-two-kind SupportedCommunicationMessage.
The original seven-kind OfficeCommunicationMessage also remains valid and unchanged.
New GateTransit/OfficeTransit/ChannelTransit/GatePrepare/GatePrepared interfaces and
status-discriminated OfficePrepared expose Route, JWS and Millis. OfficePrepared
ready has Digest|null session and forbids reason; failed has null session and required
string reason. Decoded Route members are readonly. TypeScript supplements runtime checks.
DecodeCommunication returns the widened union; consumers must narrow by kind before
assuming channel-only fields. EncodeCommunication accepts the same combined union.
Registry arrays and entries are readonly. Limits, WireFailure and distinct
callable/producer types retain structural collaborator contracts. The private validator
accepts optional already-validated outbound limits; public producer DI identifiers
and dependency metadata are unchanged. codec.d.mts describes
only the codec runtime subpath and references root declarations; no private source
analysis is required. Runtime exports are only codec; Raw and the validator remain
closed npm paths, as do unimplemented Security/Rules/Crypto. Schemas/provenance and
examples for Communication are authoring/test resources excluded from the tarball.
Definition additionally ships a fixed-meta-schema provenance/license inventory and
uses the resources installed by its declared Ajv dependency. See [tests](testing.md) for independent consumer qualification.


## Office Host Responsibilities

Connection labels remain volatile host-owned data. Structural success does not attach
an Office, authenticate a Human Session or account association, match an outstanding
request, query registry topology or perform signout/revocation. Registry data proves
no Person approval, Gate–Desk trust, Grants, Operator Permissions or usable Secure
Session. Gate/Office own authenticated account-scoped discovery and current topology.
Codec performs no CSRF, transport, persistence, allocation, retries or follow-up
messages. checkCommunicationContext remains unimplemented.


## Transit and Structural Preparation

JWS is opaque: exactly three nonempty ASCII base64url-character segments separated
by two periods, without padding or whitespace. Codec preserves every character,
including noncanonical binary pad bits and placeholder signatures permitted by the
lexical schema. It never decodes headers/payloads, verifies signatures, computes
requestHash or relays data. Full strict binary/profile checks belong to Security.

Route is exactly {office:UUID,attempt:Digest}, accepts ordinary/null-prototype data
records and rejects extras, getters, hooks, symbols, hidden members and custom
prototypes. All three preparation kinds and office.not-forwarded require route.office === message.office.
Outputs contain detached frozen Routes; no attempt is generated or persisted.

Millis is an integer in [0,Number.MAX_SAFE_INTEGER]; zero timeout is valid. Codec
requests exact nonnegative integer-token checks for top-level startMs/timeoutMs/gateMs
from Raw before native numeric materialization. Thus 1.00000000000000001 and 1e-4000
cannot round into valid Millis. Integral decimal/exponent forms and negative zero
are preserved under JSON numeric semantics. Generic Raw Resource fractions retain
ordinary binary64 behavior. No clock, deadline, rounding or saturation is introduced.

OfficePrepared ready permits null or a Digest session and forbids reason. Failed
requires session:null and a well-formed Unicode string reason, including the empty
string. No reason enum or protocol-wide length bound is added. gate.prepared always
requires a Digest session. Outbound unbounded strings receive a cheap length check
before lexical inspection; exact escaped UTF-8 counting stops at the caller ceiling
without intermediate encoded buffers or large escaped strings. Copying and final
serialization follow successful shape and limit checks.

These are structural DTO checks. Gate owns the frozen pending Invocation and its
live correlation, session/authorization truth, original clock continuity and sole
dispatch guard. Office/Desk own delivery and Admission checks. A valid prepare DTO
is no dispatch; gate.prepared grants no execution authority or Admission; transit
is no verified logical message. No transport, retry or host-state effect occurs.

## Diagnostics and Administration

OfficeNotForwarded reuses the closed Route check, including same-message Office
agreement, canonical requestHash and required well-formed reason. It computes no hash
and establishes no source provenance or proof of nonexecution.
OfficeObservation has a required unrestricted well-formed stage string (empty valid)
and certainty confirmed/inferred/unknown/contradictory. It carries no Payload or extra
timestamp/result; observation supplies no Admission or execution authority.
CommunicationUnsupported requires layer communication/logical and exactly [1]. Its
supported array is detached/frozen, with no missing/extra/accessor/hidden/symbol
members or custom prototype/hooks. No response generation or negotiation occurs.

AdminRequest has operation remove-gate/remove-desk/reassociate/set-grants. Only
reassociate requires targetOffice:UUID and forbids grants. Only set-grants requires
grants and forbids targetOffice. Both removals forbid both fields. Grants is an
ordinary detached frozen array of unique canonical Codes; empty is valid, order is
preserved, no sorting/deduplication occurs. Uppercase Codes are invalid, so case
normalization cannot manufacture distinct accepted values. The expectedAuthorization
Digest conveys correlation only; current applicability remains endpoint-owned.

AdminEvidence requires endpoint gate/desk, the same operation enumeration, result
applied/rejected/unknown and well-formed reason (empty valid). Browser-profile ownership
requires gate for remove-gate/reassociate and desk for remove-desk/set-grants.
This endpoint-channel assertion is not JWS signed by Codec and establishes no Person
approval, authenticated source, current authorization, completed effects or delivery.
Hosts validate the current action context/source and perform administrative effects.
No state query, nonce allocation, retry, cross-session deduplication or effect occurs.

Primitive arrays have depth 2. Replacing one scalar field in the 4n+1 flat formula
with an array of m scalars adds 1+m+max(0,m-1) tokens. Thus supported:[1] adds two;
empty Grants adds one. Conditional targetOffice adds four tokens; conditional grants
adds four plus the array replacement. Byte accounting includes exact brackets,
commas and each checked element before output graph copying. Every unbounded stage
or reason gets a cheap remaining-byte check, well-formed Unicode validation and
incremental escaped UTF-8 accounting, without normalization or a universal ceiling.

Public OfficeNotForwarded/OfficeObservation/CommunicationUnsupported/AdminRequest/
AdminEvidence types extend SupportedCommunicationMessage to exactly twenty-two kinds.
AdminRequest is operation-discriminated; AdminEvidence pairs endpoint and operation;
supported is readonly [1], Grants and Route members are readonly. Existing channel
and Office unions, producer signatures and DI identifiers remain unchanged.


## Logical Session and Trust Subset

Only these four unsigned `lv:1` payload schemas are implemented by Internal/Logical:

| Kind / normative $defs | Exact required own fields |
| --- | --- |
| session.hello | kind, lv, gate, account, desk, attempt, mode, establishment, g1Ms, priorAuthorization, gateKey, deskKey, gateNonce |
| session.challenge | kind, lv, gate, account, desk, attempt, helloHash, deskKey, deskNonce, d2Ms, d3Ms |
| session.confirm | kind, lv, gate, account, desk, attempt, helloHash, challengeHash, g4Ms |
| trust.acceptance | kind, lv, gate, account, desk, session, seq, authorization, establishment, authorizationNonce, helloHash, challengeHash, confirmHash, initialGrants, approvalHash |

Every record is closed. `gate` and hashes/nonces/fingerprints are canonical 32-byte
Digests. Account/Desk UUIDs retain all schema-permitted version/variant nibbles.
Hello gateKey and Challenge deskKey are exactly `{kty:'OKP',crv:'Ed25519',x:Digest}`;
Hello deskKey is a nullable Digest, not a JWK. Extra JWK members (including private d,
kid/use/alg), malformed alphabets and nonzero pad bits reject. No curve-point,
thumbprint, possession or identity binding is checked.

| Hello mode | establishment | priorAuthorization | deskKey |
| --- | --- | --- | --- |
| new | Digest | null | null |
| continue | Digest | Digest or null | Digest |
| existing | null | Digest | Digest |

All fields remain required; no defaulting/null repair occurs. Continuation with
null fingerprint is structurally valid, but requires retained pending authority
and key continuity at the future Security/Rules/owner boundary.

`seq` is canonical decimal uint64 text, from "0" to "18446744073709551615".
A bounded digit check precedes BigInt comparison; no Number conversion occurs.
initialGrants is an ordinary array of valid Codes in strictly increasing ASCII
order; empty is valid, duplicates/unsorted entries reject without sorting.
The retained nonnormative Acceptance example has seq:"1". Wire security requires
Desk sequence zero for new Trust Acceptance; this context-dependent allocator/replay
rule remains mandatory for future authenticated processing. Codec validates only
the uint64 domain and cannot certify context-correct sequencing or approval.

Logical decode calls Raw once with unsigned root selectors g1Ms/d2Ms/d3Ms/g4Ms and
a signed root selector lv. Fractional/exponent spellings cannot round into accepted
Millis or versions. Exact integral spellings are valid. Negative/other safe integer
versions dispatch as UNSUPPORTED, malformed version types/fractions as MALFORMED.
Nested Resource fractions remain outside these root selectors. lv is independent
of cv; Communication compatibility implies no Logical capability.

Logical encode reads only descriptors, rejects hostile own keys/prototypes/accessors,
cycles and hooks, validates the finite shape and exact output ceilings before copying,
then serializes fresh frozen records/arrays as ordinary JSON UTF-8. It executes no
caller getter or toJSON and never mutates input. Decode results are detached and deeply
immutable; encoded bytes are caller-owned. Local hostile Proxies/modified intrinsics
remain outside the trusted caller model. No JCS is performed.

Flat n-field objects cost 4n+1 lexical tokens. A JWK adds 12 tokens in place of a
scalar; an empty Grants array adds 1, a nonempty m-item array adds 2m. Depth is 2 for
JWK/Grants and 1 for Confirm. Exact ASCII scalar bytes and punctuation are counted
before output copying; array length lower bounds reject impossible byte/token counts
before ownKeys. Object key enumeration itself allocates; limits are not total heap
or wall-time guarantees. Equality passes; the serialized byte size is checked again.

The four public failure codes retain the Communication meanings: INVALID_INPUT for
bad call wrappers/limits, MALFORMED for raw or implemented-kind violations, UNSUPPORTED
for unimplemented kind/safe integer version, LIMIT_EXCEEDED for explicit ceilings.
Errors are fixed bounded descriptions without submitted values or native causes.
No retry hint, negotiation, fallback or owner handling follows rejection.

`Pde_Wire_Codec__decodeLogical$` injects Raw$ and Internal/Logical;
`Pde_Wire_Codec__encodeLogical$` injects only Internal/Logical. Export-scoped frozen
metadata, the existing /codec subpath and producer/product separation are unchanged.
Root declarations add SessionHello, SessionChallenge, SessionConfirm, TrustAcceptance,
PublicJwk, Counter and the explicitly partial SupportedLogicalMessage union, with
readonly nested values and separate DecodeLogical/EncodeLogical and producer types.
Hello nullable combinations are enforced at runtime; its interface describes the
complete required fields, not a compile-time conditional proof.

The remaining eight kinds are unsupported: snapshot.revision, snapshot.publish,
snapshot.accepted, invocation.request, invocation.result, relationship.status,
gate.observation and desk.observation. There are no public placeholders or full
LogicalMessage union. Full lv:1 structural support is incomplete.

These are unsigned JSON payloads only. No Compact JWS/header processing, Ed25519,
transcript hashes, session/authorization derivation, key pins, Person approval,
live handshake, replay, sequence allocation, clock correlation or host effects exist.
A decoded trust.acceptance is never VerifiedLogical or authenticated approval.
