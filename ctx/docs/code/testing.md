# Package Validation

## Phase II.2 Repository Verification

When full L1 is selected, run `npm run verify` against the installed lockfile graph. [Canonical verification and compatibility](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/verification-and-compatibility.md) owns L0–L4 and development Git policy. No sibling sources or remote-main freshness are needed. Group ownership belongs to Apps; historical prototype records are evidence, not current ownership.

L1 includes all Wire suites, strict installed consumers using offline npm, types, topology, source ESM, context and packing. The public Node-only `./delivery/browser-assets` entry supplies a closed installed-source asset map; it is never browser reachable. Source ESM validation follows this package convention; strict declaration consumers check public types separately. The root validator currently produces false positives for builtin never/Error types and legacy ambient aliases; source checks are not a claim that root type-map validation passes.

- Path: `ctx/docs/code/testing.md`
- Changed: `20261021`

Current iteration statuses are recorded in [acceptance and next implementation](../architecture/decisions.md): S1–S6.2 are independently ACCEPTED within their bounded package scope, including S6.1 Snapshot Comparison and S6.2 Time Rules. Host integration and full operational conformance remain unproven.

## Commands

Use Node 24+ from the package root:

```bash
npm ci
npm test
npm run typecheck
npm pack --dry-run --json
teqfw-platform .
teqfw-esm-validator src --profile type-regular
adsm-ctx validate
git diff --check
```

`npm test` runs unit, integration and independent packed-consumer groups;
`npm run test:package` can run the installed artifact check separately. Installation
in the temporary host may need registry access; package runtime needs no network.
The temporary directory is deleted in finally. Supply `PDE_WIRE_MIN_NODE` as the
absolute path to a Node 24.0.0 binary to run the same installed consumer on the
accepted floor as well as the current Node executable. This is explicit verification,
not a second compatibility framework or a silent required runtime download.

## Ownership and Coverage

Source/unit mappings (no exclusions):

- src/Internal/Raw.mjs → test/unit/Internal/Raw.test.mjs.
- src/Internal/Communication.mjs → test/unit/Internal/Communication.test.mjs.
- src/Codec.mjs → test/unit/Codec.test.mjs.
 Unit tests resolve the actual subject through `test/Composition.mjs`.
Raw has no injectable collaborator. Codec unit tests register explicit Raw/Communication doubles before first resolution and test only Codec; validator unit tests resolve its actual namespace. Actual collaborating subjects are exercised at integration level.
The one configurable Composition Root uses public NamespaceRegistry/Container APIs,
real package metadata, fresh Containers and optional registrations in test mode before
first get. Actual singleton/transient/direct resolution and isolated Containers are
checked in integration; no abstract boundary requires a host Preprocessor.

Positive/negative unit cases cover scalar/container JSON, Unicode/escapes, unknown
fields, same-name sibling members, unsafe integer/fraction/exponent spellings,
overflow, finite fractional rounding and underflow, exact byte/depth/token ceilings,
malformed grammar/UTF-8/BOM, decoded duplicate names at depth, special data properties,
detachment, deep freezing, nonmutation and getter-free local argument validation.
Large-exponent and deeply nested deterministic cases exercise bounded lexical work
and iterative freezing. Public errors have fixed code/messages without input/cause.

Integration reuses five exact unsigned negative JSON segments with checked hashes;
[source provenance](../architecture/sources.md#raw-test-fixture-subset) describes the
small test-only derivative. It has no dependency on a sibling checkout.

The package test packs the actual artifact, asserts its exact file inventory,
installs that tarball plus TeqFW DI 2.11.0 into a new temporary host, copies only the
shared test Composition Root/consumer entries and normative examples, then resolves installed Raw and both Codec producer products. Public codec imports are compared to DI Direct identities; products are exercised through real DI.
It verifies real positive/negative behavior, immutable extension data, no symlink,
private-subpath rejection and absence of fake public capabilities. Root JsonValue, exact five-kind channel and seven-kind Office unions, combined twenty-three-kind
SupportedCommunicationMessage, readonly MountView/limits/error vocabulary and distinct Codec producer/product
types plus public codec imports compile under strict NodeNext, allowJs/checkJs false, skipLibCheck false and
no ambient types. The compiler executable belongs to development tools; its input
program resolves only installed consumer declarations. No production source is copied.

`typecheck` checks strict production src and root types. Test infrastructure runs as
native JavaScript rather than pulling the DI host's source/type graph into Wire's
production compiler program. ES2024 checking and real Node 24.0.0 consumer execution
qualify the selected language/platform APIs; no Node 26 requirement is introduced.

## Evidence Boundaries

The following paragraph records the historical structural foundation scope. Current
Crypto and signed Security coverage is specified in the S1/S2 sections below.

[Raw](raw.md) implements lexical/encoding portions of W01/W03/W04 only. Unsigned
fixtures do not establish validly signed W03 rejection. The twenty-three-kind [Codec](codec.md) adds complete selected closed shapes, independent cv dispatch, canonical Digest pad bits/UUIDs/Code/Origin, nested closed MountViews, no-accessor serialization, round trips and exact output ceilings. All 64 final Digest sextets, every schema-permitted UUID version/variant nibble and explicit v1/v4/v7 real round trips are covered. At that historical Codec baseline, Logical schema, Compact verification, Crypto, JCS and replay calculations were future work; the accepted increments below now cover their package scope. Actual host effects remain unproven. The [conformance specification](../verification/product/wire-conformance.md)
owns the complete allocation; successful package tests do not establish full Wire
conformance, browser interoperability, production clock quality or host authority.
Actual run evidence belongs under ctx/agent, separate from this durable specification.


## Office Registry Coverage

Both directions cover every added kind and all twenty-three normative examples through
real DI. MountView matrices include empty/one/multiple entries, duplicate entries
and array order, IPv6/nondefault ports, exact Code lengths, missing/extra/hidden/
symbol fields, getters/hooks, holes and prototype-pollution attempts. No authority
or state-transition oracle is inferred from valid DTOs. Independent lexical token
counting plus Raw checks exact byte/depth/token boundaries for nested output.
Schema-driven integration reads committed $defs and recursively exercises required
fields, scalar references and closed objects; URL canonicality and Digest pad bits
are additional normative prose checks. Existing artifact hashes remain asserted.
The packed consumer exercises all twenty-three kinds, a nonempty ordered Registry with
duplicates, exact nested ceilings, private-path restrictions and NodeNext kind
narrowing after decoder-union widening, on the current runtime and optional floor.


## Transit and Preparation Coverage

All six added exact examples run through isolated validator tests, real Raw/Codec
DI and an independently installed tarball. Compact variants preserve each segment;
lexical negatives reject without header/payload decoding or signature claims.
Preparation tests cover Route closure, descriptors/prototypes/hooks, detachment,
freezing and Office equality; Millis endpoints/zero/invalid local values and exact
wire fractions/exponents that would otherwise round into integers. Raw's existing
Resource-number regressions remain unchanged. Conditional ready/failed matrices
cover null/Digest session, required/forbidden reason, empty/Unicode/escaped strings,
ill-formed Unicode and caller bounds. Independent JSON lexical counting and actual
Raw decoding qualify exact byte/depth/token ceilings in both directions.

The test-only committed-schema evaluator supports the actual enum/anyOf/allOf/
if/then/else/not, integer range and nested Route keywords in this slice; it is not
a production schema engine. Tests assert source identity/path/destination/hash/license.
Strict installed NodeNext tests cover all twenty-three kinds, kind/status narrowing,
readonly Route, required/closed fields and all five final kinds, with conditional administrative types and readonly arrays. One Composition
Root remains; no browser, network relay, session establishment or execution is tested
or claimed by DTO success.


## Complete Communication Coverage

All twenty-three exact normative examples and final operation/endpoint/result/certainty
variants run through real Raw/Codec DI and exact independent lexical resource limits.
Final tests cover every admin.request conditional combination, forbidden fields,
empty/single/multiple ordered Grants, uniqueItems, Code boundaries, exactly [1],
array holes/properties/descriptors/hooks/prototypes, Unicode and escaped text,
Route equality, immutable detachment, nonmutation and bounded secret-free errors.
The test-only schema evaluator reads all twenty-three committed oneOf entries and
handles structural const-array equality, uniqueItems, items and conditional keywords.
Prose-only canonical Digest pad bits and endpoint ownership are asserted separately.
Packed consumer executes all twenty-three kinds without sibling sources or runtime
normative reads; strict independent NodeNext checks conditional fields, enum values,
readonly arrays/Route and exact supported tuple. No production schema engine is added.
These tests qualify structural communication, with host effects and full Wire
conformance remaining outside their evidence scope.


## Definition Verification

[Definition qualification](definition.md) has mirrored unit modules for
Internal/Definition and Internal/Schema. Each resolves its production subject through
the existing Composition Root with explicit collaborator doubles. Codec unit tests
verify the new producer/product boundary and delegation. Real integration tests
exercise Ajv meta-validation, URI-format supplementation, schema-position traversal,
local Pointers/anchors/dynamic anchors, embedded resources, reference cycles,
unknown required vocabularies, unsupported assertions and document extensions.

All sixteen exact copied Definition vectors retain shape/project/expected data and
have separately mapped checker outcomes. shape:true is insufficient for embedded
schema qualification; project:false is not automatically checker rejection.
Unsupported-dialect remains MALFORMED; array output projection remains an adapter
obligation. Hash/provenance checks guard the complete copied bytes. Additional cases
cover nested keyword constraints, invalid refs, preservation, descriptor safety,
Unicode/numbers, precise lexical ceilings, deep metadata, wide/deep schemas,
sanitized errors, fresh Container isolation and simultaneous Communication products.

The independent installed consumer exercises Definition successes/failures through
actual DI with ambient fetch disabled. It verifies all installed fixed Ajv meta-schema
hashes against the packaged inventory, strict NodeNext declarations in both optional
property modes and readonly producer/product types. Test-only vectors remain outside
the tarball. The explicit PDE_WIRE_MIN_NODE mechanism exercises the actual 24.0.0
binary; engine declarations and a newer patch alone never establish the floor.
Per-run versions, counts, exact commands and failures belong in ctx/agent reports.

Definition stabilization regressions distinguish recognized schema targets from
unknown/annotation locations and noncanonical cross-resource pointers, preserving
valid local applicators and embedded-resource-local anchors. Invalid target syntax
and shape remain separate failures. Test-only bounded intrinsic spies demonstrate
that impossible array lengths reject before own-key enumeration and impossible
object counts reject before member descriptors. No timing or memory-exhaustion
oracle is used. Exact lexical boundaries, nested Resource arrays, shared subtrees,
Unicode/numbers and installed-package regressions preserve the existing contract.


## Historical Four-Kind Logical Verification

src/Internal/Logical.mjs maps to test/unit/Internal/Logical.test.mjs, without exclusions.
Codec unit cases inject Raw/Logical doubles; real integration uses the same sole
Composition Root and fresh Containers alongside Communication/Definition products.
The exact four source examples remain unchanged. Integration compiles the actual
vendored `$defs` with Ajv as an independent test oracle (no new dependency), including
all 24 Hello mode/nullability combinations. Prose-only digest pad bits, uint64 ceiling
and ASCII Grant ordering are checked separately from schema prefilters.
Every required/extra field, nested JWK, all terminal sextets, UUID version/variant
nibbles, Millis lexical rounding/exponent regressions, Counter boundaries, empty and
invalid Grants, descriptors/hooks/prototypes/special keys/cycles, exact limits and
immutable detachment have executable coverage. A controlled ownKeys spy proves
maximum-length sparse Grants reject before enumeration under impossible ceilings.
Raw adds mirrored tests for signed root integer selection, escaped field names,
invalid selectors and unchanged nested fractional behavior.

The packed artifact inventory includes only the additional Internal/Logical module.
Installed runtime tests exercise both new producers via DI, four exact examples,
all Hello combinations, uint64/ordering/JWK/numeric negatives, exact limits and the
unsupported eight kinds. Independent strict NodeNext tests check actual interfaces,
partial union inventory, nested readonly values, producer/product separation and
both exactOptionalPropertyTypes modes. Node 24.0.0 runs through the existing explicit
minimum-runtime mechanism. No sibling checkout, source-analysis bypass or private
npm export is needed. This remains unsigned structural evidence, never authenticated
Trust Acceptance, full lv:1 support, replay correctness or complete W01–W04 conformance.


## Complete Logical Verification

logical-completion.test.mjs runs all twelve unchanged examples and source-derived
required/optional/closed fields through the actual Ajv test oracle and real DI.
Snapshot tests cover empty/ordered/duplicate/unsorted Operations, exact nested shapes,
optional zero/max Timeout, preserved complete baseline/foreign/unsupported Definitions,
invalid embedded schemas and revision/hash condition matrices. The full Invocation
outcome/origin/effects/data-presence matrix follows schema plus normative Desk-only
error/no-effects evidence. The success example remains illustrative unsigned data.

Resource tests preserve arbitrary nested JSON, fractions, protocol-like keys,
__proto__/constructor, Unicode/escapes and omission versus null. Exact independent
lexical limits cover deep/wide/long values and large Operation arrays. A 12,000-array
round trip exercises iterative encoding/decoding. Json has a mirrored unit module
for shared detachment, preflight, hook/cycle rejection and iterative serialization;
Raw unit tests cover exact scoped paths, escaped keys and misleading Resource paths.
Logical's qualifier-double test proves one qualification per detached Definition.

The actual tarball consumer exercises all twelve kinds, nested Resources, complete
Definitions, result conditions, nested numeric attacks and exact ceilings with real
production DI. NodeNext noEmit covers complete union inventory, readonly nested
values and conditional Snapshot/Invocation declarations under both optional-property
modes. Current Node 24 and explicit actual 24.0.0 runs qualify the installed artifact;
run outcomes and inventory belong in ctx/agent reports. No source/private import,
sibling checkout, browser/crypto/owner effect or authenticated conformance is implied.

## S1 Crypto Verification

Runtime/WebCrypto.mjs maps to unit/Runtime/WebCrypto.test.mjs, with no exclusions.
The same Composition Root resolves the actual producer with explicit collaborator
substitutions in unit tests and ordinary host preprocessor policy in integration.
Real Web Crypto/JOSE integration covers all fourteen exact signed fixtures, original
payload bytes, Compact hashes, deterministic signatures with nonextractable fixture
handles, fresh real keys, wrong keys, byte mutations and signing/public-key mismatch.
Known-answer SHA-256 and CSPRNG length/quota/input checks are independent operations.

The exact vectors.json copy and crypto-source.json manifest pin source SHA/path/hash;
CryptoFixtures.mjs imports public deterministic fixture seeds only in tests. The
npm artifact excludes all fixtures and test code. Negative allocation is explicit:
deprecated algorithm rejects, invalid signature fails SIGNATURE_INVALID, and the
other six validly signed malformed logical/header/context records return original
payload bytes for S2 validation. RFC 8032 noncanonical S+L and invalid-point cases
remain bounded rejection evidence, not complete interoperability qualification.

S1.2 fault injection independently checks native false versus exceptions from
subtle.verify, including OperationError, NotSupportedError, Error, undefined, null
and zero. Own cause presence is asserted against real JOSE 6.2.13; public errors
are sanitized. False becomes SIGNATURE_INVALID for verification and INVALID_INPUT
for post-sign binding. Exceptions remain PROVIDER_UNAVAILABLE in both paths;
DOMException names alone do not establish unsupported operations. Digest, sign
and CSPRNG failures retain sanitized PROVIDER_UNAVAILABLE. All fourteen positive
and eight negative frozen JWS vectors remain in the test corpus.
The independent tarball consumer imports the public default producer, resolves
actual provider and abstract capability through ordinary policy, performs real
sign/verify/hash/randomness and compiles strict NodeNext in both optional-property
modes. PDE_WIRE_MIN_NODE additionally runs that consumer on actual Node 24.0.0.


## S2 Security Verification

src/Security.mjs maps to test/unit/Security.test.mjs, without exclusions. Unit tests
resolve the actual producer with the four explicit collaborator substitutions;
verify ordering, exact original Compact forwarding, single Codec calls, mismatching
payload and malformed byte outputs, sanctioned errors, sanitization, getter-free
inputs, preflight limits and mutation across awaits. Shared/resizable/detached
collaborator bytes reject; intrinsic reads ignore accessor shadows.

Real DI integration verifies all fourteen frozen signatures, payload bytes, headers,
thumbprints and exact Compact hashes; fixture-byte signing reproduces every frozen
signature. S2 signing is deterministic over the existing Codec serialization, whose
member order may differ from the fixture, especially Acceptance seq/authorization.
Round trips cover all twelve kinds, both relationship.status signers and revision
views, fresh nonextractable keys, Resource preservation and independent Containers.
All eight existing negatives reject at their responsible boundaries; signed malformed
JSON additionally exercises header/payload duplicates, escaped duplicates, unsafe
numbers, invalid UTF-8/BOM/surrogates and closed schema/version checks.
Canonical alphabet/padding/pad bits, exact framing/signature length, header extras,
algorithms/typ/kid/key constraints, mutations and exact ceilings have direct tests.
No cryptography is mocked in integration; deterministic doubles remain unit-only.

The independent tarball consumer retains Codec/Crypto checks, resolves installed
Security through ordinary host policy, signs/verifies fresh keys, verifies all frozen
positives/negatives, rejects a validly signed duplicate payload and changed signature,
and compares VerifiedLogical fields/hash/detachment. Test fixtures are copied into
the temporary host only, never published. Strict NodeNext tests cover Security
producer/product/dependencies/input/result/header types and the six S3 methods,
with exactOptionalPropertyTypes both off and on. Root remains type-only, private
subpaths unavailable. The same host executes on the explicit minimum Node binary.
Evidence qualifies S2 library portions of W01–W04/C01–C04; owner side effects,
browser/provider qualification and independent implementation exchange remain unproven.


## S3 Security Derivation Qualification

Security unit tests substitute Crypto, Raw, Codec, Logical and JCS through the sole
Composition Root. They check fixed zero-byte domains, qualified-data handoff, byte
outputs, provider/JCS errors and nonce length. Mirrored Logical tests check the
shared Snapshot path, single detachment/qualification and publication regressions.

Integration tests use actual Crypto/Codec/JCS and all pinned Compact hashes,
thumbprints, three transcript modes, approval/authorization and Snapshot expectations.
Individually valid inconsistent signatures must fail correlation. Signed malformed
JSON, wrong keys/pins/modes/readings, exact-byte tampering, sorted Operations/Grants,
complete Definitions, Unicode UTF-16 ordering, I-JSON/resource ceilings and caller
mutation are covered. All three general JCS fixtures test canonicalize independently;
1e30 is valid in that isolated test and still rejects as unsafe Wire/Snapshot data.
Independent RFC numeric/string/control/key cases supplement the fixtures.

The packed independent host resolves exact canonicalize 5.1.0 through real DI,
exercises all six methods, frozen records, mutable detached canonical bytes and
representative negatives, while preserving all existing consumer checks. Strict
NodeNext checks distinguish session public JWKs from authorization thumbprints.
Both full Node 24.0.0 and current available 24.x pipelines remain required.
Nonce sampling checks allocations/representation, never certifies deployment entropy.


## S4 Rules Evidence

src/Rules.mjs maps to test/unit/Rules.test.mjs with no exclusions. Tests resolve
Pde_Wire_Rules and both named functions through the existing Composition Root,
asserting exact namespace identity and absence of default/__deps__/unimplemented exports.
R01 and R02 assert every bitmap bit, duplicates, distance 255/256 and untouched
inputs. Boundaries cover shifts 1/255/256/257, 0-to-MAX, full-window masking,
all historical top<255 ranges, invalid descriptor/prototype/type/state cases,
canonical uint64 syntax, MAX-once allocation/exhaustion and successive allocations.
Frozen records, fresh identities, safe errors, no hooks and independent caller
scopes are checked directly on BigInt values.

A separate test-only bounded Set oracle retains accepted numeric values rather
than computing bitmap shifts. Deterministic increasing/decreasing/out-of-order,
duplicate/eviction/large-jump/near-MAX traces and seeded mixed traces compare every
accepted/rejected transition and exact retained set. No production fuzzing or
history registry is involved.

Integration uses actual S3 Security and real signatures before invoking Rules:
valid authenticated seq, signed MAX jump, invalid signature, signed malformed seq
and unsupported lv. Failed verification yields no state proposal/calculation.
This harness demonstrates caller ordering, not current-context correctness or
multiworker atomicity. S5 and actual host checks remain required.

The installed artifact adds exactly src/Rules.mjs and rules.d.mts to its inventory.
A fresh npm host imports /rules, resolves all three actual TeqFW Direct identities,
runs R01/R02 and MAX allocation/exhaustion, checks frozen outputs/nonmutation and
compiles strict NodeNext readonly/synchronous/function types. Existing Codec,
Crypto and Security checks remain. Both actual Node 24.0.0 and current Node 24.x
must execute the package consumer; no checkout links or sibling dependencies qualify.
Run evidence belongs in the S4 agent report. R03 atomic reservations and R05–R08
lifecycle guarantees require actual Gate/Desk integration; S4 arithmetic cannot pass them.


## S5.1 Context Qualification

Rules unit tests cover all four phases in new/continue and all three existing
handshake phases, every supported session kind/direction and Gate empty accepted
Snapshot view. Each context operation asserts nonmutation and frozen synchronous
results. Negative matrices swap roles, keys, tuple, delivery/Office, attempt,
transcript/session/authorization, approval/Grant bindings, mode prerequisites,
phase, reserved Desk zero, check/view, accepted pair and allowedKinds. Required
local fields, data descriptors and safe errors are checked without hooks.

Real integration verifies all eleven normative handshake tokens through S1.2/S2,
and signs every supported session direction with actual keys. Acceptance uses real
S3 derivations. A test-only host counts context/replay calls: invalid signatures
reach neither; correctly signed context mismatches reach no replay; observation
jumps leave the protocol window intact. Acceptance returns no execution/admission
capability and changes no pending/window state. No production coordinator exists.

The independently installed tarball imports /rules and resolves both new Direct
identities, runs real signed phase/session positives and context negatives, retains
S1–S4 consumer checks and compiles strict NodeNext in both optional-property modes.
ContextFixtures is copied only into the temporary test host and never packaged.
Both actual Node 24.0.0 and current 24.x remain mandatory, preserving PDE_WIRE_MIN_NODE.
These are supplied-context library observations; actual owner currency, Person
approval, multiworker reservation, invalidation, browser/transport and execution
conformance remain outside their proof scope. This earlier slice did not implement S5.2; the following allocation extends it.


## S5.2 Communication and Result Qualification

Rules unit tests exercise each of 22 kinds against its fixed legal path/source,
required context/expected fields and changed association/echo values. Additional
matrices cover frame identity/origin/channel/query, bootstrap null vs live connection,
preparation frozen values and direct ready response, all four administrative operations
in both directions, exact optional-operation fields, safe descriptors and errors.
Desk/Office result tests bind frozen original key/tuple/session/route/hash/Invocation,
sequence and evidence cross-fields, original versus authenticated reattachment, new
Office rejection, absent prerequisites and no input mutation/getter/toJSON execution.

Real Codec/DI integration runs every Communication kind from bytes and counts that
bad bytes/version stop before Context. Real Security signs/verifies original requests
and Desk results; wrong signatures stop before Result, signed mismatches before replay.
The test host selects only the retained original Desk protocol window without current
Mount dependence; non-result traffic cannot enter that result path. Office assertions
use Codec and explicit delivery continuity without endpoint signatures/replay. Test
policy demonstrates that contradictory/untrusted/nonserialized Office evidence remains
uncertain; it is not proof of a real forwarding guard or transport authentication.

Independent installed consumers resolve all six Direct exports, run every Communication
kind plus Desk/Office result and reconnect negatives, preserve S1–S5.1 regressions and
compile readonly/discriminated declarations under both strict NodeNext optional modes.
EvidenceFixtures and ContextFixtures are copied only into the temporary host, excluded
from the packed artifact. PDE_WIRE_MIN_NODE still executes the identical consumer on
actual Node 24.0.0; full checks must also run under that runtime and current Node 24.
Actual run counts/SHAs are agent report evidence, not acceptance or runtime conformance.


## S6.1 Snapshot Comparison Evidence

The mirrored Rules unit module covers the full publication/current-report decision
matrix, exact uint64 boundaries, hash/byte conflicts, sorted Codes, fixed backing
storage, descriptor safety, freezing and unchanged inputs. An independent Set/filter
oracle checks deterministic catalog pairs and sequential revision/Permission models;
it does not copy the production merge. Duplicate publication after a later manual
Permission grant produces no new removal proposal.

Rules integration uses actual sign/verify, checkSessionContext, advanceReplay,
snapshotDigest and compareSnapshot before a test-host decision. Normative native and
baseline Definitions retain internal arrays and full content. Invalid signature/context
stop before replay/comparison; a validly authenticated wrong hash stops after replay
and before comparison. This explicit test ordering proves no real atomic transaction.

Installed /rules and TeqFW Direct tests assert nine exact exports, positive/negative
Snapshot decisions, readonly discriminated NodeNext declarations and all earlier S4/S5
regressions. The artifact excludes tests/fixtures and uses no source checkout at runtime.
[Conformance allocation](../verification/product/wire-conformance.md) limits S01–S05,
S07–S08 to U/K; S06 remains an unproven Gate integration obligation.


## S6.2 Time Verification Scope

Rules.test.mjs retains the one-component/one-unit-module mapping and resolves both real
Direct functions. The exact test-only time-vectors.json copy is pinned by resources/wire-v1/source.json and covers all 21 upstream cases;
missing session/replay state is a test-host refusal, not a deskTime field. I02 asserts
1261/2009/2010; both Office variants assert 1603 and strict equality refusal. Independent
quotient/remainder rational models cover zero/fractional/huge rates, drift monotonicity,
large age, signed offsets, widened intervals, exact MAX_SAFE and overflow. Closed DTO,
descriptor/hook, numeric type, epoch/continuity, freezing and nonmutation checks are local.

Real Security verification/deriveSession, S5 context and S4 host-selected replay precede
deskTime in integration. New/continued Desk sequence zero remains Acceptance-only.
Real communication Codec/context checks bind preparation responses before officeTime;
Confirm relay has a separate authenticated path. Lost/foreign responses, wrong routes,
continuity loss and original-budget expiry refuse before test-host effects. These test
hosts establish neither browser transport authentication nor atomic Admission/forwarding.

Actual npm pack/install asserts nine Rules exports and both Direct identities, positive
and negative time fixtures, TIME_UNSAFE taxonomy and synchronous readonly/discriminated
strict NodeNext declarations with and without exactOptionalPropertyTypes. The same
consumer runs on current Node 24.x and PDE_WIRE_MIN_NODE=Node 24.0.0. Test fixtures never
ship in the asserted artifact inventory. H/X/R gates remain in the conformance spec.

## Local Fast and Scope Selection

Select checks using the [canonical verification policy](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/verification-and-compatibility.md); external standards follow the [modern-first strategy](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/teqfw.md#modern-first-external-standards). After explicit locked installation, routine L0 is `npm run verify:fast`:

```bash
node --test --test-name-pattern='^fresh nonextractable key, independent Containers and complete Resource round trip$' test/integration/security.test.mjs
```

Real DI/Wire encoding, signing, verification and Resource round trip. This bounded check does not replace full L1 or cross-package qualification. Documentation-only edits use context/affected-reference validation and `git diff --check` without unrelated runtime suites. Deep behavior checks stay at their owner; signatures, authority, Grants, replay, durable state and uncertainty changes require their targeted negative/failure coverage.

`npm run verify` retains the complete L1 suite. This package owns no App group command; select the relevant consuming App smoke for integration changes and targeted L3 only for cross-boundary risk. Report exact commands/results and omitted levels.
