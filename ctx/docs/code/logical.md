# Implemented Logical Codec

- Path: `ctx/docs/code/logical.md`
- Changed: `20261029`

## Version Scope

The detailed `lv:1` inventory below is the legacy compatibility profile. Current
v2 shapes are `session.hello`, `session.challenge` and `session.confirm` without
cross-endpoint clock readings, plus `invocation.request` without
`startMs`/`timeoutMs`. Other Logical kinds, including `trust.acceptance` and
`invocation.result`, retain their closed `lv:1` shape. See the [Gate-only timeout
decision](../architecture/decisions.md).
The Wire library does not determine Invocation lifetime.

## Logical Session and Trust Subset

The first four unsigned `lv:1` payload schemas retain these exact fields; the eight additional kinds follow below:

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
and key continuity at the implemented Security/S5.1 boundary and under actual host-owned approval.

`seq` is canonical decimal uint64 text, from "0" to "18446744073709551615".
A bounded digit check precedes BigInt comparison; no Number conversion occurs.
initialGrants is an ordinary array of valid Codes in strictly increasing ASCII
order; empty is valid, duplicates/unsorted entries reject without sorting.
The retained nonnormative Acceptance example has seq:"1". Wire security requires
Desk sequence zero for new Trust Acceptance; this context-dependent allocator/replay
rule is checked by implemented S5.1 authenticated-context comparisons. Codec validates only
the uint64 domain and cannot certify context-correct sequencing or approval.

Logical decode calls Raw once with unsigned root selectors g1Ms/d2Ms/d3Ms/g4Ms/startMs/timeoutMs/timeMs and
a signed root selector lv. Fractional/exponent spellings cannot round into accepted
Millis or versions. Exact integral spellings are valid. Negative/other safe integer
versions dispatch as UNSUPPORTED, malformed version types/fractions as MALFORMED.
Nested Resource fractions remain outside these root selectors. lv is independent
of cv; Communication compatibility implies no Logical capability.

For the original four kinds, Logical encode reads only descriptors, rejects hostile
own keys/prototypes/accessors, cycles and hooks, and validates the finite shape and
exact output ceilings before copying,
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

`Pde_Wire_Codec__decodeLogical$` injects Raw$ and Internal/Logical$;
`Pde_Wire_Codec__encodeLogical$` injects Internal/Logical$ and Internal/Json. Export-scoped frozen
metadata, the existing /codec subpath and producer/product separation are unchanged.
Root declarations add SessionHello, SessionChallenge, SessionConfirm, TrustAcceptance,
PublicJwk, Counter and the complete SupportedLogicalMessage union, with
readonly nested values and separate DecodeLogical/EncodeLogical and producer types.
Hello nullable combinations are enforced at runtime; its interface describes the
complete required fields, not a compile-time conditional proof.

These are unsigned JSON payloads only. This Codec layer performs no Compact JWS/header processing, Ed25519,
transcript hashes, session/authorization derivation, key pins, Person approval,
live handshake, replay, sequence allocation, clock correlation or host effects.
A decoded trust.acceptance is never VerifiedLogical or authenticated approval.


## Complete Logical Structural Coverage

SupportedLogicalMessage covers all twelve normative lv:1 kinds. The eight additional
closed root records share kind, lv, gate, account, desk, session, seq, authorization.

| Kind | Additional required fields | Optional fields |
| --- | --- | --- |
| snapshot.revision | check, view, revision, contentHash | none |
| snapshot.publish | revision, snapshot, contentHash | none |
| snapshot.accepted | revision, contentHash | none |
| invocation.request | invocation, route, operation, operator, startMs, timeoutMs, arguments | none |
| invocation.result | invocation, route, requestHash, outcome, evidence | data (required for success) |
| relationship.status | check, recognized | none |
| gate.observation / desk.observation | invocation, stage, certainty, timeMs | classification |

Snapshot revision is Counter or null; contentHash is Digest or null. A null revision
requires accepted view and null hash; a nonnull revision requires a hash. Other
Snapshot revisions are Counter. Signer-specific current/accepted ownership requires
authenticated context and is not inferred. Hashes are checked as Digests, never computed.

Snapshot is exactly {operations:Operation[]}; Operation is exactly {code,definition,
timeoutMs?}. Arrays may be empty. Codes are strictly increasing ASCII with no repair,
sorting or deduplication. Omitted Timeout stays absent; zero and safe maximum are valid.
Each complete Definition is qualified by the existing [checker](definition.md),
including actual Draft 2020-12 meta-validation. Foreign formats and valid unsupported
semantics remain preserved even when translator-required. The internal qualifier
accepts already detached trusted JSON: there is no redundant public-boundary copy or
submitted-schema compilation. No translator, MCP projection, argument check, hash,
revision-state comparison, Permission effect or authenticated acceptance is performed.

Route is closed {office:UUID,attempt:Digest}. OperatorMetadata is closed {id:UUID,name?};
empty name is valid. Evidence is closed {origin,reason,effects}: origins gate/office/
desk/resource/unknown; effects none/possible/confirmed/unknown. Reason is a string.
Success requires present data (null is present). Not-executed requires desk/none;
unknown-outcome forbids none; execution-error allows none only with explicit desk
origin, following Wire v1's normative cross-field paragraph beyond the schema.
Other execution-error effects are possible/confirmed/unknown with optional data.
Success has no invented origin enumeration restriction: the unchanged example's
gate/none evidence passes structure but cannot prove Desk-owned success. Signature
provenance and request correlation are checked by implemented Security/S5.2 under caller-guaranteed provenance; source honesty and actual execution remain host responsibilities. No outcome authorizes retry or infers effects.

Relationship recognized is exactly true. Observation stage and optional classification
are open well-formed Unicode strings, including empty text. Certainty is confirmed,
inferred, unknown or contradictory. timeMs, startMs and all protocol Timeout fields
are nonnegative safe integers; Observation times have no cross-endpoint epoch promise.

Resource arguments/data and complete Definition documents retain arbitrary supported
I-JSON values, fractions, nested protocol-like keys, own __proto__/constructor names,
unknown Resource fields and every array order. Present null is distinct from omission.
Internal/Json reuses the Definition iterative descriptor-only detacher and charges
the entire message's compact UTF-8 bytes, lexical tokens and container depth together.
It rejects cycles/accessors/hooks/custom prototypes, sparse/decorated arrays,
non-I-JSON numbers and malformed Unicode. Shared acyclic subtrees detach independently.
Container lower bounds reject impossible array lengths before enumeration and wide
objects before member-descriptor reads. Keys enumeration itself still allocates.
Output containers are allocated incrementally only after their own preflight and
charged punctuation/keys; no unbounded second graph or reparse is introduced.

Raw's narrow fifth option selects exactly snapshot.operations[*].timeoutMs using
container scope states and decoded member names. Definition documents, nested Resource
keys, misleading dotted names and arrays at other paths never inherit integer policy.
The existing lexical scanner performs this check before Number conversion; it is not
a second parser. See [Raw](raw.md#snapshot-operation-timeout-selector).

Encode validates/detaches once, then Internal/Json serializes the trusted graph with
an iterative stack and scalar JSON.stringify calls. Deep Resource arrays do not rely
on native recursive serialization. Output chunks/work are bounded by the previously
charged bytes/tokens, followed by a final UTF-8 size check. This is ordinary JSON,
not JCS or reproduction of original numeric lexemes. Decode calls strict Raw once
and returns deeply immutable detached data. Equality at every caller ceiling passes.
No byte/token/depth ceiling guarantees total process heap or wall time; recursive
Ajv meta-validation retains its documented bounded LIMIT_EXCEEDED behavior.

Public declarations add SnapshotRevision, SnapshotPublish, SnapshotAccepted,
InvocationRequest, InvocationResult, RelationshipStatus, GateObservation,
DeskObservation, Snapshot, Operation, OperatorMetadata and Evidence, reusing Route.
Snapshot null pairs and Invocation outcome/evidence/data conditions are discriminated
unions. Types confer no authenticated provenance. Products and public DI identifiers
are unchanged; internal Logical is now a dependency-bearing producer injecting the
shared Json namespace and Definition qualifier. No runtime dependency or export path
is added. Complete structural lv:1 support is not full Wire v1 conformance.
