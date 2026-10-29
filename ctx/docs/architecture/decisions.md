# Decisions and Approval Register

- Path: `ctx/docs/architecture/decisions.md`
- Changed: `20261029`

## Current Acceptance and Next Implementation

The table records independently accepted bounded package iterations. This acceptance is the supplied architectural baseline for the separate comprehensive A1 audit; it is not a claim that A1 has been independently accepted.

| Iteration | Status |
| --- | --- |
| Raw Parser | ACCEPTED |
| Structural Codec | ACCEPTED |
| S1/S1.1 Crypto Provider | ACCEPTED |
| S1.2 JOSE Correction | ACCEPTED |
| S2 JWS Profile | ACCEPTED |
| S3 Security Derivations | ACCEPTED |
| S4 Sequence & Replay | ACCEPTED |
| S5.1 Handshake & Session Context | ACCEPTED |
| S5.2 Communication & Result Evidence | ACCEPTED |
| S6.1 Snapshot Comparison | ACCEPTED |
| S6.2 Time Rules | ACCEPTED |

S6.1 compareSnapshot and S6.2 deskTime/officeTime are implemented and independently ACCEPTED by the architect within their agreed package scope. Earlier increment descriptions below record their historical scope, not current missing functionality.

Implementation, independent acceptance and installed npm-artifact compatibility have bounded evidence. They do not establish Gate/Desk/Office compatibility or full normative/operational Wire v1 conformance. Host-level integration, atomicity and operational safety remain unfinished. This documentation correction records the architect's acceptance; it does not accept itself.

## Accepted and Inherited

| ID | Established constraint / basis |
| --- | --- |
| A1 | Shared versioned Wire implementation library for Gate/Desk/Office formats, crypto and checks; human scope confirmation 2026-10-19. Wire v1 remains a compatibility profile; Gate-local Invocation timeout is the current v2 profile. Not an application. |
| A2 | Person authority; Gate Operator Permissions; Desk current Grants/final execution; Office mandatory mediation. Upstream owners in [sources](sources.md). Signature/transport success creates none of these authorities. |
| A3 | Wire v1's exact shapes, strict raw bytes/closed shapes, independent lv/cv, Ed25519 JWS (not EdDSA), exact received segments, specified JCS/hash domains, 256-bit independently scoped replay windows and conservative session-relative monotonic arithmetic remain available as legacy compatibility. Wire v2 preserves signing/replay security and removes cross-endpoint Invocation timing. |
| A4 | Invocation budget starts at normalized Gate Core entry before Core checks/async work; pre-entry external authentication/parsing excluded. All later Core work/Timeout determination/preparation counts. This is already accepted upstream, not awaiting approval. |
| A5 | No automatic Invocation retry/alternate route/queue; current Desk authority survives neither revocation nor deletion merely because a request was delivered. A delivered request may continue after Gate timeout under current Desk authority. Account deletion blocks Gate results. |
| A6 | TeqFW first-party modular monoliths with native ESM, explicit injection, application-owned Composition Roots; independent implementations interoperate through Wire, without npm/TeqFW adoption. Correctness/security → simplicity → rapid evolution → availability. |
| A7 | Strict Raw, all twenty-three cv:1 Communication and twelve lv:1 Logical structures, Definition qualification, S1/S1.1 Crypto and S2/S3 Security are implemented in the bounded increments below; S4 Rules replay/allocation calculations are implemented; S5.1 handshake/session and S5.2 communication/result comparisons are implemented and independently ACCEPTED; S6.1 Snapshot Comparison and S6.2 Time Rules are independently ACCEPTED within their package scope. Accepted capability architecture is distinct from implementation evidence. |
| A8 | Node >=24.0.0, stable native APIs, ESM and Web Crypto; no obsolete-runtime compatibility pipeline/fallback. Development Node declarations use major 24. |
| A9 | All ordinary first-party modules use TeqFW DI for internal, npm and provider dependencies; static imports only at application Composition Roots. No second dependency mechanism. |
| A10 | Pure utility named exports have no redundant default-object duplicates. Dependency-bearing functions use supported injected producers, not classes solely for DI. |
| A11 | Apache-2.0 selected for owned pde-wire and pde-skill material, including normative schemas and fixtures. Preserve unrelated third-party terms/notices. |

## A12: Capability Surfaces and Namespace — Accepted

On 2026-10-19, the human architect's “Approved Contracts, DI Namespaces, and First Executable Gate Slice” instruction explicitly accepts Codec, Security and Rules as the public capability surfaces, replaceable Crypto provider architecture and `Pde_Wire_` as the DI prefix. Wire owns no persistent state, authority manager, transport or Composition Root. That approval increment was documentation-only; the subsequent explicit Strict Raw JSON task authorizes the implementation described below.
This accepts the capability split in P1 and the prefix/provider allocation in P6. It does not automatically accept exact helper signatures, WebCrypto/JOSE adapter requirements, npm exports, library pins, generated-validator technique, source distribution/update policy or versioning. The corrective decisions below now select artifact distribution/development policy while preserving the remaining evidence gates. At the Strict Raw increment, namespace metadata mapped only Internal/Raw. The subsequent Codec slice adds actual src/Codec.mjs and src/Internal/Communication.mjs under the same mapping; the public /codec export and declarations are implemented for all twenty-three cv:1 communication kinds (E4).

## Corrective Decisions — Accepted

The architect's repository/dependency and minimal-validation instruction of 2026-10-19 supersedes earlier recommendations that preselected a parser, mandatory generated validators or fixed first-party dependency revisions.

| ID | Accepted constraint |
| --- | --- |
| A13 | Fail fast at untrusted boundaries: reject the first required failure without coercion, normalization, defaults, stripping or silent repair. Do not repeatedly schema-check already trusted internal values or build a universal validation framework. |
| A14 | Normative closed control objects reject unknown fields: logical/communication/session/authorization structures, protected headers and exact public JWKs. Resource arguments/results, Definition documents, embedded Resource schemas and explicitly extensible content retain complete owner-defined fields. Ordinary internal DTO extras are not inherently Wire violations. |
| A15 | Node 24 remains the shared Core/Wire minimum. Node 26 is optional evidence only; Temporal does not qualify monotonic continuity/rate bounds. No obsolete-runtime fallback or multi-version framework. |
| A16 | One configurable test Composition Root per package resolves actual source subjects through TeqFW, with fresh Containers and explicit registered collaborator doubles. Real host Preprocessors verify abstract bindings separately. Direct/manual graph assembly is not the standard unit-test mechanism. |
| A17 | Wire owns no persistence, authority, replay storage, transport, user/account management or runtime Composition Root. Crypto is host-selected; exact signed bytes and fixed Ed25519 profile remain mandatory. No unnecessary automation, recovery or coordination framework. |

Priority is correctness and security → simplicity → rapid evolution → availability. A1–A12 remain accepted.

## A18: Gate-Only Invocation Timeout and Wire v2 — Accepted

The human decision of 2026-10-29 supersedes Wire v1's cross-endpoint Invocation-age enforcement. Gate starts and enforces one local Invocation timeout. Wire v2 omits `startMs` and `timeoutMs` from `invocation.request`, omits cross-endpoint clock readings from the v2 Session handshake and browser preparation, and preserves authenticated signatures and replay protection. Office and Desk do not decide whether an Invocation is too old; they may continue processing a delivered request after Gate stops waiting, subject to current authority and independent resource limits. Timeout is not cancellation. A timeout or lost response after possible dispatch does not establish nonexecution and never triggers automatic retry. Retain v1 fields and `deskTime`/`officeTime` only for explicit v1 compatibility.

## Implementation Direction

| ID | Selected direction and bounded next action |
| --- | --- |
| I1 | Phase II.2 supersedes branch-only manifests: direct GitHub branch or commit refs are permitted while unpublished, with exact committed lock revisions. No sibling file/link/workspace paths. Intentional updates require consumer verification; current-main checks are optional. Canonical policy is owned by verification-and-compatibility.md in pde-skill. |
| I2 | Carry exact reviewed normative resources locally, with source revision/path, hash, destination and license/provenance under the [distribution policy](sources.md#artifact-distribution-policy). No runtime GitHub/schema fetch. Provenance revisions identify copied bytes; they are distinct from moving dependency branches. |
| I3 | A strict bounded raw-input adapter preserves lexical evidence before ordinary JSON materialization. Compare maintained tooling and a minimal lexical guard using the [candidate assessment](../environment/dependencies.md); the Raw implementation decision below selects a lexical guard after installed-source evaluation. |
| I4 | The [Codec foundation plan](../code/overview.md#historical-first-codec-increment) has delivered strict Raw and all twenty-three structural cv:1 communication kinds, real DI and independent consumers. The bounded Definition increment below completes Definition qualification; runtime conformance obligations remain. Signed processing and Crypto were later work at that Codec baseline and are now implemented and accepted below. |

## Still Requiring Implementation Evidence

| ID | Evidence required before the corresponding choice/claim |
| --- | --- |
| E1 | Momoa versus another maintained parser/tokenizer or a minimal lexical guard: exact duplicate, Unicode, numeric, grammar and resource-limit behavior on real negative fixtures. Satisfied for Raw by the implementation decision and tests below; future parser changes require requalification. |
| E2 | Whether optional Ajv development-time generation saves enough complexity; exact generated module shape, helper closure, license inventory, reproducibility and TeqFW compatibility. Fixed shape checks must not claim full Draft 2020-12 validation. |
| E3 | S1/S1.2 and S2/S3 now qualify the selected JOSE/canonicalize adapters within the Node package scope below. Browser/provider and physical-runtime qualification remain separate gates. |
| E4 | Public decodeCommunication/encodeCommunication exports, named-producer DI and strict installed NodeNext declarations are qualified for all twenty-three structural cv:1 communication kinds. Subsequent accepted increments below implement the remaining current public signatures/exports; future API changes require their own evidence. |
| E5 | Production persistence, atomicity, clocks/suspension, browser/runtime qualification, independent endpoints and publication/release policy. Node 26 availability creates no qualification or new minimum. |

Previous P1/P6 architecture is accepted in A12; P2's no-storage boundary remains accepted; S4–S6.2 below now implement its bounded transition/comparison signatures. P3's mandatory Momoa/Ajv set is withdrawn. P5 distribution direction is selected as I2. P7 exact initial first-party manifest pins are superseded by I1; release readiness remains E5. P8 becomes I4, without authorizing executable Wire work in this corrective task.

## Bounded Remaining Work

Parser resource ceilings are explicit per host call, not guessed global protocol limits. Hosts choose documented safe limits and tests verify boundary rejection; actual values are deployment details, not pending changes to Wire meaning.
Provider edge-case corpus, production clock bounds/suspension qualification, real storage atomicity, actual browser isolation and independent endpoint exchange require implementation evidence. No installed specialized skill establishes cryptographic audit or physical-clock qualification; retain those review/qualification gaps rather than inventing guarantees.
No UI documentation branch is needed for this library. No pending approval exists for normalized Core-entry timing, Office source-owned nonforward policy, Definition preservation or one-sided deletion finality: they are accepted PDE constraints.

## Implemented Decision: First Strict Raw Increment

The explicit Strict Raw JSON task authorizes only `Internal/Raw`, not the broader
Codec plan. See [implemented contract](../code/raw.md) and [tests](../code/testing.md).
Installed Momoa 3.3.13 was inspected: public `tokenize()` constructs the entire token
array; its incremental Tokenizer is private. `parse()` builds a recursive AST.
Neither public path enforces caller depth/token limits before that allocation.
Using private internals, vendoring a tokenizer fork or adding a second preliminary
scanner would add maintenance or duplicate work. Momoa was removed after evaluation.

Selected: a narrow iterative lexical guard plus native JSON.parse, with string-token
decoding for Unicode/name comparison and one complete document materialization.
No full handwritten JSON grammar, AST, parser dependency or schema framework.
Tests cover exact decimal/exponent classification, bounded work, malformed grammar,
Unicode, duplicates, frozen own-property materialization and installed DI consumers.
The Raw production module is dependency-free; per TeqFW, it omits empty __deps__
metadata rather than inventing collaborators. Platform primitives are not npm modules.
At the historical Raw-only baseline, the package had no runtime dependencies; @teqfw/di 2.11.0 was the development test host. Current runtime pins are recorded in package.json and the later increments below.


## Historical Implemented Decision: First Communication Codec Slice

The explicit First Communication Codec Slice task authorizes public codec producers
for exactly channel.hello, channel.ready, channel.identity.query and channel.identity.
[Codec contract](../code/codec.md) fixes fields, canonical scalars, errors and limits.
A shared dependency-free Internal/Communication namespace supplies fixed validation;
Codec injects it into both producers and Raw into decode only. Encode validates once,
serializes a fresh null-prototype scalar record and computes exact token/byte bounds.
No unused parser dependency, reparse, service wrapper, new runtime dependency, Ajv or
JCS is justified. Real Container, artifact and declaration tests qualify this choice.
Exact reviewed schemas and examples are committed with provenance/license for audit;
neither is runtime-required by fixed checks, so neither ships in the npm artifact.
At that historical four-kind baseline, full communication coverage and Definition checks remained future work; both are now implemented below.


## Historical Implemented Decision: Office Connection and Registry Codec

The subsequent Office connection/registry/signout task extends the same producers
and Internal/Communication validator with seven closed message kinds: 11 of the
normative 22 cv:1 kinds. No DI identity, runtime export or production dependency is added.
MountView adds exact UUID/Code/canonical HTTPS Origin checks and a closed array of
closed records. Known-shape depth/token preflight and incremental exact JSON byte
accounting run before output copying; there is no general object-walker framework.
A detached frozen array preserves order and duplicates. Public SupportedCommunicationMessage
widens decoder results deliberately while ChannelCommunicationMessage remains exact.
Registry discovery, attachment, authentication, correlation and signout effects stay
with the host; checkCommunicationContext and the remaining eleven kinds stay future.


## Historical Implemented Decision: Transit and Structural Preparation Codec

The explicit Transit and Invocation Preparation Codec task extends the fixed
validator to 17/22 kinds without new runtime exports, dependencies or DI identities.
Transit checks opaque JWS framing only. Preparation checks closed detached frozen
Route and same-message Office equality, Millis and conditional OfficePrepared shapes.
An optional internal Raw integer-field selection preserves exact root numeric-token
evidence for Millis without changing generic Resource number semantics or reparsing.
Known-shape depth/token accounting and incremental escaped UTF-8 byte counts bound
outbound work before copying. Gate's actual pending attempt, Security, live Rules,
transport, replay, timing reliability and the final five kinds remain future work.


## Implemented Decision: Complete Structural Communication Codec

The final Communication Codec task completes 23/23 normative cv:1 kinds in the same
fixed validator. It adds original-Office nonforward Route consistency, diagnostic
observation strings/certainty, exactly [1] compatibility hints, explicit admin.request
conditional field sets and admin.evidence endpoint ownership from the browser profile.
A shared bounded array path preserves Registry behavior and checks primitive Grants
and supported arrays without getters/hooks. Grants remain unique, ordered Codes;
empty Grants are valid. Exact punctuation/token/depth/UTF-8 counts precede copying.
No runtime dependency, DI identity, signature, state machine or host effect is added.
Structural validity supplies no Person approval, current authorization, source
provenance, execution evidence or operational interoperability. At that historical Communication baseline, Definition, logical Codec, Security/Crypto/JCS and Rules remained later work; subsequent increments below implement them. Real host integration remains unqualified.


## Implemented Decision: Bounded Definition Qualification

The architect explicitly authorizes checkDefinition, implementation, commit and push
on main in the Definition task. [Contract](../code/definition.md) selects the proposed
synchronous preserved-data result and adds REFERENCE_UNSUPPORTED to avoid mislabeling
external references as dialect/assertion failures. Explicit foreign baseline $schema
is MALFORMED; fixture shape:false is not weakened. Valid non-object output types stay
supported independently of MCP projection. Unknown document extensions require review.

Selected runtime dependencies: Ajv 8.20.0 and ajv-formats 3.0.1, MIT, injected through
actual npm Direct export selections. Only fixed bundled meta-schemas are compiled.
Caller schemas are validated as data, with explicit maintained URI-format checks,
local-reference/identifier qualification and unsupported-semantics assessment.
No generated helper closure or runtime argument compiler is needed. Ajv's documented
URI resolver is reused for embedded resource identifiers. Recursive meta-validation
stack exhaustion is a bounded LIMIT_EXCEEDED; this is an implementation resource
boundary, not a new schema dialect or protocol limit.

Hyperjump 1.18.0 was inspected as an alternative: native ESM and vocabulary support,
but its public validate/compile path is asynchronous, uses module-level registration
and @hyperjump/browser retrieval, and has a broader dependency graph. Ajv's fixed
meta-data path preserves the synchronous API with per-product isolation and no
submitted-schema compilation or remote loading. Standalone generation would add a
reproducible helper/bundling workflow without removing the necessary semantic pass;
it was not selected. No new general-purpose schema engine or plugin framework exists.


## Implemented Decision: Logical Session and Trust Structures

The human's Logical Codec Increment 1 instruction authorizes decodeLogical and
encodeLogical named producers on the existing /codec subpath, with the existing
Pde_Wire_ namespace and explicit export-scoped dependencies. A dedicated fixed
Internal/Logical namespace validates exactly session.hello/challenge/confirm and
trust.acceptance; no registry, new framework or production dependency is added.
Raw's selected signed root integer option is necessary to preserve exact lv lexemes
and unsupported integer-version dispatch without imposing integer semantics on all
future Resource numbers. Existing default and Communication policies remain intact.
Definition/Schema and Communication implementation are unchanged.

Public types describe the implemented partial union, not full twelve-kind lv:1.
The [Logical contract](../code/codec.md#logical-session-and-trust-subset) preserves
Hello nullability, strict uint64, canonical scalars and ASCII Grant ordering.
The unchanged example's Acceptance seq:"1" is structural data; the normative
Desk protocol seq=0 rule belonged to subsequent authenticated Security/Rules and owner checks; those package comparisons are now implemented below.
Neither unsigned decoding nor serialization authenticates approval, establishes
trust, derives a session or authorizes effects. At that historical four-kind Logical baseline, the other eight logical kinds and cryptographic capabilities remained unimplemented; later increments below supply them. Live authority/state effects remain host-owned.


## Implemented Decision: Complete Structural Logical Codec

The human's Logical Codec Increment 2 task authorizes the remaining eight kinds,
commit and normal push on main. All twelve lv:1 shapes share the existing public
products and /codec export. Internal/Logical becomes a dependency-bearing producer;
its public Codec identities and callable signatures remain unchanged.

Selected minimal reuse: extract Definition's existing iterative detacher into
Internal/Json, add iterative trusted serialization, and expose a private Definition
qualification producer on already detached JSON. Public checkDefinition retains its
boundary copy and result contract. Snapshot detaches the whole message once, qualifies
each Definition once and preserves translator-required contents. No new dependency,
public subpath, alternate Codec, registry or general serialization framework is added.

Raw's fifth internal boolean selects only snapshot.operations[*].timeoutMs using
fixed container scopes and decoded keys within its existing scanner. Root Millis
selectors expand for Invocation/Observation; Resource and Definition fractions retain
their prior policy. Protocol lexemes cannot gain integer validity through rounding.

Wire v1's normative result cross-field paragraph requires execution-error/none to
carry Desk origin, supplementing the schema. Success requires present data, but no
invented origin restriction: the unchanged illustrative Gate/none example supplies
no authenticated Desk-owned success evidence. Source truth/provenance and endpoint
roles remain Security/Rules/owner obligations. No normative contradiction requires
fixture modification or weakened validation. Complete structure is not full Wire
conformance, Snapshot application, Invocation execution or release qualification.

## S1 Crypto Provider: Authorized Implementation and S1.1 Classification

The architect's 2026-10-20 S1 brief approves jose 6.2.12, the four-method Crypto
contract, default WebCrypto producer, explicit global Web Crypto constraint and
/crypto/webcrypto export, with commit/normal push on main. This supersedes their
proposal status above without implementing Security/Rules, JCS or host authority.
The adapter accepts private Ed25519 CryptoKey capabilities and verifies signing-key
binding under the supplied exact public JWK without private export.

The historical S1.1 correction approved VERIFICATION_FAILED for ambiguous failures
in jose 6.2.12, preserving uncertainty without granting authenticity or retries.

The S1.2 task authorizes exact jose 6.2.13. Its own cause property distinguishes
exceptions from completed false verification results: the former become sanitized
PROVIDER_UNAVAILABLE, the latter SIGNATURE_INVALID. In mandatory post-sign key
binding only a completed false result becomes INVALID_INPUT. Provider errors remain
provider errors. No cause or native message is exposed. VERIFICATION_FAILED stays
in the public vocabulary for alternative providers with indeterminate diagnostics.
Upstream issue #908 is addressed by PR #909/release 6.2.13. No Crypto contract,
DI architecture, fallback or retry changes. S1.2 is independently ACCEPTED.


## Implemented Decision: S2 Security JWS Profile

The human architect's explicit S2 task accepts the complete structural Codec, S1
and S1.1, and authorizes the first /security producer and its two operations.
The original JOSE 6.2.12/S1.1 limitation is historical; S1.2 supersedes it with 6.2.13.
S2 reuses Crypto, Logical encoder/decoder and strict Raw exactly through the four
proposed DI dependencies; no deviation or new production dependency is necessary.
One new production module owns bounded Compact framing/canonical base64url,
closed headers, narrow private RFC 7638 key thumbprints and output composition.
Crypto runtime, Raw, Logical, Definition and Codec implementations are unchanged.

The package-owned closed ProtectedHeader replaces the JOSE header reference in
Crypto's declaration only. No adapter behavior changes. VerifiedLogical is real
supported Logical data and original bytes, never approved identity or authorization.
Determinable Gate/embedded-key checks are local; trusted role/context, relationship,
Grants, replay, session and live authority remain with S5/hosts. Public S3 derivation
methods, generic JCS and stateful coordination are deliberately absent.
S2 is independently ACCEPTED within its package scope; this does not establish complete Wire conformance. Run evidence is in the S2 agent report.


## Implemented Decision: S3 Security Derivations

The explicit S3 task accepts S2 and authorizes the six remaining Security methods,
one exact compatible JCS dependency, narrow private Snapshot reuse, commit and normal
push on main. Security exposes exactly eight operations and retains S2 byte/signature
behavior; S1.2 subsequently refines the JOSE error classification.

Selected canonicalize 5.1.0: Apache-2.0, native ESM default, Node >=22, no runtime
transitive dependencies. npm metadata, installed exports/source and normative plus
independent RFC 8785 cases qualify this selection. Direct npm:canonicalize__default
injection works in actual DI and the independent installed host. Bounded I-JSON
qualification always precedes canonicalization; no custom general canonicalizer exists.

Internal/Logical shares one Snapshot/Definition qualification function between its
existing publication path and the new private standalone Snapshot boundary. Each
boundary detaches once. The private authorization checker reuses existing digest,
UUID and Code validators directly. No fabricated Logical message or duplicate schema
engine is introduced. CONTEXT_MISMATCH denotes authenticated transcript inconsistency;
earlier S2 malformed identity and profile classifications remain unchanged.

Derivations acquire no authority or storage. Current pending approval/Mount/session,
nonce consumption, replay, Grants, revision application, timers and execution stay
with their existing owners and future increments. S3 is independently ACCEPTED within its package scope; it does not establish full PDE Wire v1 conformance.


## Implemented Decision: S4 Rules Sequence and Replay

The explicit S4 task accepts S3 and previous increments and authorizes exactly
advanceReplay and allocateSequence in a single dependency-free src/Rules.mjs.
They are synchronous named Direct exports through /rules and rules.d.mts, without
factory, default collection, __deps__, new dependency or application-state owner.
State wrappers and BigInt invariants are checked at this local API boundary;
canonical uint64 sequence strings are parsed exactly. Large jumps evict at 256 bits.
MAX allocation returns exhausted null state and never wraps. Safe errors add
REPLAY_REJECTED and SEQUENCE_EXHAUSTED while preserving existing codes.

Pure frozen replacements are proposals. The host selects the exact directional,
type-inferred domain and preserves/atomically commits state against invalidation
and logical handoff. Losing state invalidates the associated session; transport
reconnect cannot reset counters. Independent worker locks are insufficient for
shared state; retained result-only contexts reuse their original receive windows.
Library arithmetic tests, authenticated/context-correct selection and real atomic
commit/handoff are separate evidence levels. No R03 or host lifecycle conformance
follows from deterministic math or test-local ordering. At the S4/S1.2 baseline, S5/S6 remained unimplemented.
The S1.2 instruction confirms S4 acceptance after independent audit; S5.1 is implemented below.


## Implemented Decision: S5.1 Handshake and Session Context

The explicit S5.1 task authorizes two synchronous Direct exports in existing Rules,
without collaborators, new runtime dependencies, state, cryptography or a policy
engine. The [exact contracts](../code/contracts.md)
refine the proposed phase-specific inputs: session context adds the explicit
Gate/Desk thumbprint pins needed for signer comparison; Acceptance evidence carries
the complete approved identity/key tuple and S3 derivations. New-handshake Desk key
proposal comparison remains distinct from owner key/Mount approval.

Security establishes cryptographic authenticity/structure. Rules compares to the
supplied trusted host snapshot. Only Gate/Desk establish actual currency, consume
nonces, reserve replay atomically and decide admission under current authority.
No successful library return spans these three distinct guarantees. Type declarations
cannot confer current authority or prove a JavaScript record originated in Security.
S5.1 was the supplied S5.2 baseline. S5.2 implements checkCommunicationContext/checkResult below; compareSnapshot is implemented in S6.1 below; deskTime/officeTime are implemented below. S1.2/S2/S3/S4 behavior remains preserved.

## Implemented Decision: S5.2 Communication and Result Evidence

The explicit S5.2 task authorizes two more synchronous Direct exports in Rules, for
exactly six named exports. No previous algorithm, production dependency or owner is
changed. [Exact contracts](../code/context/communication-result.md) refine the draft:
HTTP gains explicit source/receiver and required intended Desk; frame gains explicit
peer/path/phase with query in kind-specific expected. Bootstrap only permits null
connection for office.connected. Existing identity fields are intended scope before
association, never proof that attachment/identity checks already succeeded.

Result delivery adds a discriminated original/reattached association, distinguishing
immutable dispatch labels from current authenticated delivery and host-proven same-
Office continuity. This admits legal reconnect without enabling replacement Office
or recreating lost result state. Signed Resource-origin success is Desk-attributed
evidence; Gate/Office-origin success does not satisfy Desk-owned success semantics.
All current authority, source policy, deadlines, replay reservation and terminal
forwarding guards remain host-owned. S5.2 is independently ACCEPTED by the architect within its agreed pde-wire surface. Actual Gate/Desk/Office integration and runtime conformance remain unproven.


## Implemented Decision: S6.1 Snapshot Comparison

The explicit S6.1 brief authorizes one seventh synchronous Direct export compareSnapshot
in Rules, with accepted/publication/current-report DTOs and frozen action/removedCodes.
D5 corrections and the independent acceptance of S1–S5 remain preserved. S6.1 is
independently ACCEPTED by the architect within its agreed package scope. Implementation/test evidence alone does not establish acceptance or operational conformance.

Selected local boundary checks only descriptors, revisions, digests, required catalog
Codes and intrinsic fixed byte storage. Full Definition/shape and digest correspondence
remain Security/Codec prerequisites. Equal revision requires both hash and exact bytes;
current-report needs no bytes and a fresh behind report is CONTENT_CONFLICT. Sorted
old-minus-new Codes use a linear merge. No new dependency, taxonomy beyond the required
normative CONTENT_CONFLICT classification, manager, state or authority is introduced.

Same Authorization and actual current Office/relationship are host-selected prerequisites.
Gate alone serializes comparison/application, revalidates at effect and consistently
exposes accepted content with Permission removals. No S06, host integration or full
conformance is established. S6.2 Time Rules is also independently ACCEPTED under the supplied architectural baseline; neither iteration is self-accepted by this documentation correction.


## Implemented Decision: S6.2 Conservative Time Rules

The explicit S6.2 brief authorizes deskTime/officeTime as the eighth/ninth synchronous
Direct Rules exports. S1–S5 acceptance, D5 corrections and S6.1 implementation remain
preserved. S6.2 is independently ACCEPTED by the architect within its agreed package
scope; no self-acceptance or full operational conformance follows. No dependency or previously accepted algorithm changes.

Exact BigInt arithmetic computes conservative Gate upper bounds and the immutable
start+timeout limit. Safe equality/expiry returns withinBudget:false; unusable time
assumptions reject TIME_UNSAFE, malformed local DTOs INVALID_INPUT. Rate/epsilon/epoch
qualification remains host authority; no clock framework, TTL, refresh or new handshake.
The public [contracts](../code/contracts.md) and
[state/time](../code/state-time.md) own executable detail.


## C1 Post-Audit Corrections — Implemented, Awaiting Independent Review

The explicit C1 instruction authorizes correction of A1-01/A1-02/A1-03 and
standalone performance evidence without changing Wire v1 or earlier owners.
The WebCrypto adapter now enforces canonical nonidentity prime-subgroup public
points before JOSE. Exact @noble/curves 2.4.0 replaces the need for handwritten
point arithmetic; dependency justification and limits are in
[dependency assessment](../environment/dependencies.md#c1-public-point-qualification-dependency).
The additional injected namespace changes manual producer construction; ordinary
host DI policy and all Crypto/Security operation signatures stay unchanged.
Thumbprint calculation remains identity derivation without possession claims.

Schema memoizes successful target meta-validation by identity within one call,
without changing malformed rejection, Definition data or support classifications.
No provider key cache or cryptographic-profile optimization is selected by C1.
The authorized protected documentation corrections preserve all host boundaries.
These changes require independent review; the earlier S6.2 acceptance does not
accept them or establish whole-network/browser/host conformance.
