# Implemented Structural Codec

- Path: `ctx/docs/code/codec.md`
- Changed: `20261029`

## Capability Boundary and Public Contract

`@flancer32/pde-wire/codec` publishes named dependency-bearing producers
`decodeCommunication`, `encodeCommunication`, `decodeLogical`, `encodeLogical` and `checkDefinition`, with no default export.
Their synchronous callable products are:

```js
decodeCommunication({bytes, limits}); // -> SupportedCommunicationMessage
encodeCommunication({message, limits}); // -> Uint8Array
decodeLogical({bytes, limits}); // -> SupportedLogicalMessage (twelve kinds)
encodeLogical({message, limits}); // -> Uint8Array
checkDefinition({definition, limits}); // -> DefinitionCheck; see definition.md
```

Communication supports all twenty-three closed `cv:1` objects below and these
versioned `cv:2` preparation shapes:

| Kind | Exact required own fields |
| --- | --- |
| gate.prepare | kind, cv, account, office, desk, invocation, route, authorization, active |
| gate.prepare.cancel | kind, cv, connection, account, office, desk, invocation |
| office.prepared | Same closed correlation/result fields as v1, with `cv:2` |
| gate.prepared | kind, cv, account, office, desk, invocation, route, authorization, session |

Logical support is the complete twelve-kind `lv:1` profile plus the v2 Session
handshake and Invocation request shapes, beginning with [session and trust](#logical-session-and-trust-subset).

In `cv:2`, `gate.prepare` replaces the v1 timing pair with the `active` Invocation
snapshot; `gate.prepared` omits `gateMs`; `office.prepared` retains its closed
v1 fields with `cv:2`; and `gate.prepare.cancel` is v2-only. These messages do
not carry cross-endpoint Invocation age or clock readings.

| Kind / normative $defs entry | Exact required own fields |
| --- | --- |
| channel.hello | kind, cv, channel |
| channel.ready | kind, cv, channel |
| channel.identity.query | kind, cv, channel, query |
| channel.identity | kind, cv, channel, query, desk |
| channel.key | kind, cv, channel, query, desk, deskPublicKey |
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

This completes structural validation of the normative 23-kind cv:1 CommunicationMessage union. It cannot establish
complete cv:1 interoperability for a Gate, Office or Desk. No other kind is partly
handled, forwarded, repaired or automatically answered. Structural validation
establishes no channel readiness, identity, trust, authorization or delivery.
[Definition checking](definition.md) is implemented separately. Signature/profile processing is implemented separately by S2 Security over S1 Crypto.
S3 Security implements JCS derivations; S4/S5 Rules implement replay arithmetic and supplied session/communication/result comparisons. Actual routing, transport, storage, atomic replay reservation and administration effects remain host-owned.

## Shape, Scalars and Data

Internal/Communication exposes fixed private checks shared through DI by both
Codec producers. Its correspondence test checks all twenty-three complete schema entries, Route and MountView,
required/property lists, additionalProperties:false and scalar references against
[the exact reviewed source](../architecture/sources.md#codec-artifact-snapshot).
Communication checks use no schema compiler or Ajv. Definition qualification uses a separate injected fixed meta-validator; no generic registry or second schema language exists.

kind is the exact selected string and its version must be valid for that kind.
The following scalar and nested-object rules apply across supported versions.
channel/query/connection/request/authorization/attempt/session/requestHash/action/expectedAuthorization Digests are exactly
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

Root types.d.ts remains canonical and type-only. It preserves the exact five-kind
ChannelCommunicationMessage union, adds seven Office interfaces/OfficeCommunicationMessage,
MountView, Code/Origin aliases and the versioned SupportedCommunicationMessage.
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
analysis is required. Codec, Security and WebCrypto have distinct runtime subpaths; Raw and validators remain
closed npm paths. Rules has its own implemented /rules subpath with nine Direct functions. Schemas/provenance and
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
messages. The implemented Rules checkCommunicationContext compares supplied authenticated transport facts; acquiring and maintaining those facts remains host-owned.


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
AdminEvidence types extend SupportedCommunicationMessage; v2 preparation variants
do not add fields to administration messages.
AdminRequest is operation-discriminated; AdminEvidence pairs endpoint and operation;
supported is readonly [1], Grants and Route members are readonly. Existing channel
and Office unions, producer signatures and DI identifiers remain unchanged.


## Logical Session and Trust Subset

The original four session/trust kinds are preserved within the complete twelve-kind
Logical Codec. See [Logical structures](logical.md#logical-session-and-trust-subset)
for fields, Hello conditions and the structural/authenticated boundary.

## Complete Logical Structural Coverage

[Logical Codec](logical.md#complete-logical-structural-coverage) defines all twelve
kinds, Snapshot/Definition handling, Resource preservation, scoped lexical integers,
conditional results, limits, types and DI. Public products share this /codec subpath;
complete unsigned structure does not establish full Wire v1 conformance.


## Private Snapshot Reuse for S3

Internal/Logical.validateSnapshot detaches bounded I-JSON once, then calls the same
closed Snapshot/Operation and complete Definition qualifier as snapshot.publish.
Publication already detached the full message and calls the qualifier without recopying.
Both preserve unknown permitted metadata/internal array order and reject unsorted or
duplicate Codes. This adds no public Codec method or synthesized Logical envelope.
