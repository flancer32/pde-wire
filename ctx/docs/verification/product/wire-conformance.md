# Shared Wire Protocol Conformance Specification

- Path: `ctx/docs/verification/product/wire-conformance.md`
- Changed: `20261029`

Current iteration statuses are recorded in [acceptance and next implementation](../../architecture/decisions.md): S1–S6.2 are independently ACCEPTED within their bounded package scope, including S6.1 Snapshot Comparison and S6.2 Time Rules. Host integration and full operational conformance remain unproven.

## Target and Authority

Primary target: shared Wire responsibilities/invariants in [product scope](../../product/overview.md). Secondary targets: [integration](../../architecture/integration.md), [runtime qualification](../../environment/overview.md), [implemented API](../../code/contracts.md) and [state/time](../../code/state-time.md).
The upstream [conformance matrix](https://github.com/flancer32/pde-skill/blob/77b3e13bf7a09808996dea2cc4be447830225461/skills/pde-skill/references/protocols/wire-v1-conformance.md) owns scenario requirements; [sources](../../architecture/sources.md) pin all artifacts. This document allocates checks and evidence scope without copying or weakening that matrix. Package API names do not modify accepted obligations.

## Layers and Acquisition

- **U**: one production component with explicit deterministic fakes, no effects outside returned values. Pure replay/time/context tests can use fake state/clock inputs.
- **K**: actual collaborating package components, real parser/JCS/generated validators/crypto provider, fixed versions and upstream fixtures. DI composition belongs here, separate from behavior tests.
- **H**: Gate/Desk/Office owner tests, including real current state, atomicity, invalidation and observable handoff/effect counters. A fake Resource is permitted to observe execution starts, but a mock atomic owner proves no real serialization guarantee.
- **X**: multiple real packages/participants with authenticated transport, explicit fault barriers, current authority changes and independent failure paths.
- **R**: real runtime/browser/provider/physical-clock qualification and independent cross-implementation exchanges.

U/K are package evidence; H/X/R require responsible application/provider owners and their test access. A pure function returning true does not prove its state inputs were authoritative. Use barriers rather than timing sleeps, controlled keys/fake clocks for deterministic unit tests, and real qualified providers for integration. No executable tests exist by virtue of this specification.

## Traceability and Scope Map

| Upstream scenarios | Reusable capability and package checks (U/K) | Owner, cross-package and runtime gates (H/X/R) |
| --- | --- | --- |
| W01–W04 | Codec/raw adapter + Security boundary: every example/positive payload exactly one concrete schema; unknown kind/version/member/type; UUID 1/4/7; Code and uint64 bounds; duplicate/escaped-equivalent names at every depth; UTF-8/BOM/surrogates; exact decimal/exponent unsafe integers, nonfinite/overflow and base64url pad bits. Test limits before materialization and no coercion/default/stripping. | Observe no owner effects or replay movement on rejection. Host ingress must preserve raw bytes; pre-parsed fixtures cannot prove this path. |
| C01–C06 | Security/provider: fourteen exact Compact strings, decoded payload and exact hashes; deterministic signing; wrong key, kid, curve/header/algorithm, tampered segments; exact relay versus reserialization; thumbprints/domains/JCS/Definition array order; established Ed25519 malformed/small-order/noncanonical negatives. | Real supported provider/runtime agreement on edge corpus; exact bytes through actual relay; independent JOSE/Web Crypto and other implementation exchange. Fixture success alone is insufficient. |
| D01–D02 | checkDefinition + snapshotDigest + canonical scalar checks: complete baseline and other-format documents, all sixteen Definition fixtures, embedded meta-schema/local references, dialect/vocabulary/unknown assertion, preservation of extensions/arrays, UUID/origin/cryptographic identity distinction. | Desk granted-only export, Gate full storage and explicit unsupported projection, no hidden Operations/Permission effects, endpoint movement with key pins. Wire supplies no MCP translator/Resource argument validation. |
| T01–T03, T07–T09 | deriveSession/deriveAuthorization + checkHandshakeContext: new/continue/existing transcript/key/tuple/attempt substitution, stable approval binding across fresh transcripts, no implicit local pending state, valid possession versus approval distinction. | Actual live nonce consumption, Person key versus Mount approval, independent records/readiness, missing continuity, retained approval after nonce expiry and lost Acceptance. Host establishes these truths. |
| T04–T06 | Old/new fingerprint and context rejection, exact derivations with changed nonce. | True one-sided deletion and noninheritance of Grants/Snapshot/Permissions; fresh explicit establishment. Surviving remote records/restore cannot recreate missing local authority. |
| R01–R04 | advanceReplay/allocateSequence + context domain: 2,0,1 order/duplicate, boundary top−255/top−256, big jumps, uint64 exhaustion, observation independence, invalid huge-seq before valid low-seq. Fakes observe no proposal on failed bytes/signature/context/version. | 64-way duplicate receiver and sender allocation barriers across actual workers: exactly one reservation/logical handoff, unique allocations; invalidation serialized with handoff. Pure transition races alone do not prove H. |
| R05–R08 | Context/result-only scoping, deterministic lost-state/epoch rejection and bounded time arithmetic. | Restart/rollback/reconnect/session replacement/deletion/account deletion; retained original windows only for allowed results; real suspension/clock qualification. Transport reconnect never resets a live session's window/allocator. |
| S01–S05, S07–S08 | snapshotDigest/compareSnapshot/context: sorted unique complete content, exact bytes/hash, newer/older/equal/conflict, omitted Codes only on apply, same-Code update, gap without invented history, fresh check correlation and current versus original route. | Desk current Grants projection, Gate persistent full Definitions, no duplicate Permission effects after later grants, no reintroduction inheritance, actual old-route refusal, acknowledgment loss/reconciliation. |
| S06 | Returned proposals do not mutate accepted inputs; stale context fails. | Actual failure injection/concurrent acceptance with Permission deletion and reassociation: never visible new Snapshot plus stale omitted-Code Permissions. A package mock cannot pass this gate. |
| I01–I03 (legacy v1) | Frozen-field/context/evidence checks; deskTime/officeTime: exact inequalities, asymmetric delay/drift, overflow, expiry/continuity. Numerical I02 fixture includes admit at d=1748, strict equality refusal at 1749. | Instrument normalized Core entry before checks/async work; delay pre-entry auth/parsing separately from post-entry authorization/resolution/Timeout determination. All post-entry delay counts; no start refund. Single dispatch/forward counts and no reconnect retry. Existing numerical fixtures do not test this local start boundary. |
| I04–I05 (legacy v1) | No package timer/executor/cancellation behavior; refusal/result shape checks only. | Legacy v1 timely Admission then late confirmation/work under current Grants; revoke/delete during confirmation versus after effects begin. Actual execution-start/authority race belongs to Desk. Current v2 timing behavior is covered by I10. |
| I06–I09 | checkResult (combined original-context/evidence): requestHash/ID/frozen route, success/error/effects/data, positive refusal sources, untrusted/conflicting Office claims cannot imply none. | Four response observations; bounded original-route results after reassociation/Gate removal; account deletion suppression; Office terminal nonforwarding versus its sole forwarding guard. Accepted honest-source policy remains explicit, no malicious-Office proof. |
| I10 / Gate-local v2 timing | v2 signed handshake without cross-endpoint clock readings; lv:2 `invocation.request` without `startMs`/`timeoutMs`; cv:2 preparation without age fields and with bounded active Invocation snapshot; correlated best-effort preparation cancellation. Reject mixed handshake versions and wrong version/extra timing fields; preserve signatures, transcript hashes and replay checks. | Gate alone starts/ends the Invocation wait. Office/Desk do not compare request age; a request already delivered may execute after Gate timeout under current authority. Timeout after possible dispatch is Unknown Outcome, is not cancellation and never triggers automatic retry. Verify delayed delivery/processing and lost result independently of Gate's local timeout. |
| O01–O02 | Separate inferred observation domain, bounded shape/source/certainty, safe errors without raw JWS/Payload/private cause. | Disable/drop/reorder/backpressure observation across full path: execution/result identical; inspect diagnostics with test secret sentinels and independent Gate/Office/Desk settings. No observation means no execution inference. |
| P01–P03 | Preparation DTO/context matching and time/session reuse calculations for cold, warm and missing-session paths. | Real SSE prepare, frame Hello/Ready/UUID, ready POST/direct response, fresh existing handshake only if needed, Confirm before request. Preparation never enters Resource executor. |
| P04–P06 | Conservative strict expiry/Office sample reuse, lost epoch and response correlation/reordering checks. | Late load/handshake, final handoff barrier, absent/stale evidence without per-Invocation handshake, suspension, lost HTTP response and SSE-before-response races. No late/retried forward or budget reset. |
| P07–P10 | Evidence/correlation checks distinguish Gate nondispatch, uncertain handoff, Office nonforward and Desk refusal. | Actual before/during/after handoff faults, reconnect during preparation versus after dispatch, stale live labels/CSRF, Last-Event-ID and uncertain POST. No replay/repreparation/fallback. |
| P11–P13 | Independent explicit contexts, frozen IDs/routes/budgets; reject every swapped account/Mount/Office/fingerprint/Invocation/session correlation. | Concurrent cold waiters with 64-way duplicate callbacks, one expiry, deletion/reassociation/Permission change at final barrier, shared frames/streams across accounts. Technical load sharing never shares authority or creates a queue. |
| B01–B06 | Codec/checkCommunicationContext: closed cv DTOs, channel/query/UUID, exact origin/source and inner/outer bindings, expected POST response path. | Real Human Session/CSRF/SSE attachment replacement, navigation/opaque origins, account isolation/storage partitions, direct POST versus 2xx, network fault/no replay, independent endpoint administration with peer offline. No library HTTP auth is claimed. |
| V01 | Independent logical/communication rejection; strict header/schema and context fail closed. | lv2 discovery through cv1 Office cannot imply endpoint support; cv2 cannot be accepted by lv1 endpoint assumptions; bounded unsupported hints prove neither auth nor nonexecution. |

All P01–P13 are application acceptance gates. For every case collect per-Invocation Gate dispatch and Office postMessage handoff counts, including throwing/uncertain calls: each <=1, forward<=dispatch, preparation execution count zero. Signed start must equal original Core-entry sample and all frozen fields remain unchanged. No arguments in preparation; no missing observations used as a zero-effect oracle.

## Fixture and Runtime Acceptance

Use all seven reviewed artifacts under the source manifest: normative schema, structural examples, fourteen-token crypto vectors/eight negatives/three JCS cases, twenty-one timing cases, thirty-eight preparation traces, sixteen Definition cases and the semantic-oracle list. Reference boolean or symbolic oracles specify expected outcomes; implementing their booleans does not test live authority or actual transport.
Check positive crypto payloads and exact bytes before any intentional regeneration. Keep public deterministic fixture keys isolated from production entropy; additionally generate fresh valid chains. Fuzz/mutate raw tokens, headers, every context binding and concurrency ordering while asserting no unintended state/effects.

For interoperability, two independent endpoint implementations must exchange the fourteen deterministic tokens and independently generate fresh chains. At least one should use maintained JOSE/Web Crypto and another an independent Ed25519/JWS implementation. Compare signature input/verification, thumbprints, transcript/session/authorization, Snapshot bytes/hash; vary object order, Unicode/JCS numbers, uint64 limits, unsupported algorithms and replay order. Two hosts using this same package are not independent implementations.
Each supported browser family needs real separate-origin/storage-partition integration and physical elapsed-time/capture/suspension evidence, not only headless DOM mocks or fake clocks. Unqualified clocks must fail closed; a failed qualification is not repaired by widening an undocumented constant or using wall clock.

## Evidence, Interpretation and Follow-Up

Run records belong outside durable docs, under operational space or ctx/assets. Record implementation/source commit, schema/fixture hashes, provider/dependency/runtime/browser versions, bounds/limits, commands, deterministic faults/barriers, observed counters and scope. Filter secrets/private keys/Payload; diagnostic metadata is minimized. Fixed fixtures use public keys only.
A bounded U/K pass supports only those returned values in that environment, never full PDE runtime conformance. Keep H/X/R unproven until owners supply applicable direct evidence. The package developer can run U/K and request integration access; human acceptance/independence policy and specialized crypto/clock reviews remain required where applicable.
Failures block affected claims; localize implementation/integration/stale-source/specification causes without presuming one. Correct under the owning authority, then rerun the original expectation and affected regressions. Source/provider/runtime/clock/atomicity changes require re-verification at their affected layers. Successful documentation validation is structural evidence only. No conformance pass is asserted by this design.

## Increment Allocation Without Premature Conformance

This section and the Raw/Codec/Definition/unsigned-Logical sections below preserve historical increment allocation. Current S1–S6.2 package evidence is described in the later sections; historical future-work statements are not current API inventory.

**Selected bounded next increment; parser/generation choices still require evidence.** First implement strict raw UTF-8 JSON, duplicates/escaped names, Unicode and exact unsafe-number rejection, size/depth/token limits, canonical scalars, exact communication DTO encode/decode with independent cv, and Definition structure/support checks within Codec. Include actual TeqFW named-producer resolution and Node 24.0.0/current-24 plus independently qualified browser import-graph smoke checks. No Security/JWS implementation is included.

| Evidence group | First Codec increment | Subsequent required evidence |
| --- | --- | --- |
| Pure parser U | Raw lexical rejection, limits and safe materialization portions of W03/W04 using unsigned raw inputs. | Does not prove rejection at a validly signed JWS boundary. |
| Codec/schema K | Communication examples in W01; communication wrong-shape/cv cases in W02; raw/scalar portions of W04; selected Definition structural/support cases. | Logical payload/header schema/version/encoding paths remain Security work. |
| Security/JWS U/K | Pending, including all normative W03 signed cases. | Full W01 logical positive corpus, W02 lv/header cases, W03 validly signed duplicate fixtures, W04 Compact/base64url/header/payload paths; C/T and other applicable cryptographic checks. |
| Host H/X | Not claimed by Codec tests. | Invalid input has no owner/replay effects; actual Gate/Desk/Office authority, dispatch, atomicity and lifecycle obligations. |
| Runtime/independent R | First-increment import smoke only, never full runtime conformance. | Real providers, physical clocks, browser isolation and independent implementation exchanges. |

All W01–W04 obligations remain; only their actual covered portions may be reported in the first increment. W03 parser-unit coverage is preparation, not a normative W03 pass. The scenario map above remains authoritative for full allocation; no Security-sensitive group is marked complete before its implementation and required observations exist.


## Legacy cv:1 Codec Evidence Boundary

[Raw](../../code/raw.md) implements byte/lexical foundations; [Codec](../../code/codec.md)
implements the five channel, seven Office connection/registry/signout, three transit, three preparation and five diagnostic/administrative kinds (23/23 cv:1).
Tests qualify their complete field sets/types/cv, canonical Digest/UUID/Code/Origin, nested closed MountViews/Routes, opaque JWS preservation, exact Millis tokens, conditional OfficePrepared/AdminRequest, unique ordered Grants, fixed [1] and endpoint-operation pairing, immutable
round trips, safe outbound serialization, explicit limits and real named-producer DI.
Self-contained exact examples/schema correspondence and installed strict NodeNext
consumers qualify this legacy cv:1 subset, including the accepted Node 24.0.0 API floor when run.

This covers selected W01/W02 communication cases and raw/scalar/limit portions of W04;
unsigned duplicate fixtures prepare W03 only. No W01–W04 group is complete. Remaining
logical/header schemas, Compact signature verification, host
authority/effects, replay, browser qualification and independent endpoint exchange
retain their original obligations. The package cannot advertise complete cv:1
interoperability from structural communication coverage. No broader conformance pass is asserted.

## Current Gate-Only Timeout Profile (Wire v2)

Wire v2 removes Invocation-age transport from the execution chain. U/K checks
must establish that v2 Session transcript messages contain no cross-endpoint
clock readings, all three handshake versions match, v2 `invocation.request`
omits `startMs`/`timeoutMs`, and cv:2 preparation/cancellation carries no age or
deadline. The preparation `active` snapshot is bounded, duplicate-free and
correlated to the authenticated Office association. Signatures, transcript
hashes, request correlation and replay protection remain mandatory.

Gate Core H/X tests own the single Invocation timer and verify that it consumes
one local budget through validation, preparation, dispatch and result waiting.
Office and Desk tests must show that Invocation age is not checked there and
that work already delivered may execute after Gate timeout under current
authority. After possible dispatch, timeout/lost result remains Unknown Outcome;
no cancellation or automatic retry follows. These checks establish no delivery,
execution or nonexecution guarantee in the distributed system.


## Bounded Definition Evidence Allocation

The [Definition contract](../../code/definition.md) adds checker-level evidence,
not complete W01–W04 or D01–D02 conformance:

| Requirement | Evidence boundary | Still outside the implementation |
| --- | --- | --- |
| W01 | Unit and real DI positive baseline/foreign-format/nested-local-schema tests; installed artifact successes. | Signed logical exchange, independent endpoint/browser interoperability. |
| W02 | Wrapper/baseline/meta-schema negatives, explicit dialect restriction, malformed local refs. | All logical/header/security/version boundary cases. |
| W03 | Existing unsigned lexical Raw regressions remain unchanged. | Validly signed duplicate-name rejection at the JWS boundary. |
| W04 | Descriptor-safe complete JSON copy, exact host ceilings, invalid Unicode/numbers, bounded private-data-free errors, adversarial depth/width and installed negatives. | Full signed Compact/resource processing and host side-effect observations. |
| D01 | All sixteen original Definition fixtures mapped by checker responsibility; genuine 2020-12 meta-validation, reference and unsupported-semantics qualification, complete immutable preservation. | Desk faithful complete export, Gate authenticated full storage, external projection fidelity/failure visibility, no hidden Operations or Permission effects. |
| D02 | No new Snapshot/digest implementation or runtime evidence. | Snapshot sorting/hash/equality and owner-consistent effects. |

Unit evidence isolates single modules; integration evidence uses the real npm
validator and actual TeqFW Container. Installed-consumer evidence qualifies the
shipped dependencies, fixed resource bytes, public API and strict declarations.
Fixture shape/project values remain original source data, never rewritten as
checkDefinition expectations. A valid array output is accepted despite project:false;
a syntactically shaped but invalid embedded schema rejects despite shape:true.
Host and MCP obligations remain independently necessary. No group is marked complete.


## Four-Kind Unsigned Logical Evidence Allocation

The [Logical subset](../../code/codec.md#logical-session-and-trust-subset) extends U/K
evidence to exactly session.hello, session.challenge, session.confirm and
trust.acceptance. W01 gains four unsigned schema examples; W02 gains their closed
structures, Hello conditions and independent lv dispatch; W04 gains canonical
JWK/Digest/UUID/Code/Counter/Millis, numeric lexical integrity, exact limits and safe
outbound data handling. Unsigned escaped-duplicate negatives still only prepare W03.
Independent installed DI/NodeNext/current Node and explicit Node 24.0.0 execution
qualify the shipped subset when run; actual outcomes remain in ctx/agent reports.

All eight other Logical kinds, protected headers, signed Compact verification,
validly signed duplicate tests, transcript/key/role/live pending state, approval,
Desk Acceptance sequence zero, replay and timestamp/clock correlation remain future
Security/Rules/host obligations. The unchanged example seq:"1" establishes no
context-correct sequencing. Empty sorted initialGrants is structurally valid and
establishes no current Grants. No complete W01–W04, T/R group, full lv:1 support or
runtime interoperability claim follows from this increment.


## Complete Unsigned Logical Evidence Allocation

The [complete structural Logical contract](../../code/codec.md#complete-logical-structural-coverage)
extends U/K evidence to all twelve lv:1 kinds. W01 gains all twelve unchanged unsigned
examples/schema oracles; W02 gains closed nested protocol structures and conditional
Snapshot/Invocation fields; W04 gains scope-aware nested integer evidence, complete
Resource preservation, deep immutable detachment and entire-message exact ceilings.
D01 gains embedded complete Definition qualification/preservation, including unsupported
semantics without dropping Operations. Snapshot ASCII order and null revision pairs
are structural; hash/equality/application/Permission state remain unproven owner work.

Independent packed DI/strict NodeNext/current Node 24 and actual 24.0.0 evidence cover
only shipped structural behavior. The illustrative success example with Gate/none
passes structure, never certifies Desk provenance or execution. Execution-error/none
requires explicit Desk origin by normative prose, while actual truth still requires
authenticated owner evidence. Unsigned duplicates only prepare W03. Full W01–W04,
D01, crypto, replay, time, browser, independent endpoints and all host effects retain
their original acceptance gates; complete structure closes none of those groups.

## S1 Crypto Allocation

| Obligation | Crypto evidence boundary | Remaining obligation |
| --- | --- | --- |
| C01 | Fourteen exact Compact records, correct explicit Gate/Desk keys, original payload bytes and deterministic signatures; Compact SHA-256. | Full Security structural/header/kid binding and independent endpoint exchange. |
| C02 | Wrong key, curve, algorithm and mutated input fail closed. | S1.2: false verification rejects SIGNATURE_INVALID; exceptions reject PROVIDER_UNAVAILABLE; kid/context binding belongs to S2. |
| C03 | EdDSA/none rejected, wrong curves rejected; signing rejects b64/crit overrides. | Full protected-header closure, detached/unencoded payload profile rejection and kid binding in S2. |
| C04 | Exact input passed to JOSE; original decoded bytes returned; reordered payload without resigning rejects. | Actual transport relay and Security strict framing/base64url. |
| C05 | SHA-256 primitive only. | Thumbprints, domains, sessions, authorization and JCS are S3. |
| C06 | Noncanonical S+L and invalid public point rejection on tested Node runtimes. | Full small-order/malformed-point corpus, browser/provider agreement and independent implementation. |
| W03 | Cryptographically valid malformed logical JSON is returned as original bytes. | Strict signed header/payload parsing and schema rejection in S2; no full W03 claim. |
| O02 | Fixed code-only errors, no native cause or payload/key diagnostic. | Application observation/diagnostic integration. |

Six of the eight signed negative records are intentionally accepted cryptographically:
duplicate-payload-key, escaped-duplicate-key, duplicate-header-key, unsafe-integer,
lone-surrogate and gate-identity-mismatch. Deprecated-algorithm is UNSUPPORTED;
invalid-signature fails closed with SIGNATURE_INVALID under S1.2
classification. Provider verification exceptions instead fail PROVIDER_UNAVAILABLE;
post-sign negative verification fails INVALID_INPUT. S1.2 acceptance is independently recorded by the architect; runtime pass records alone establish neither that acceptance nor replay safety or authorization.


## S2 Security Evidence Allocation

The explicit S2 task accepts prior Codec and S1/S1.1 work. At the historical S2 baseline Security implemented signLogical and verifySignature only; subsequent accepted S3–S5 increments add the derivations and Rules comparisons described below.
The earlier increment sections are historical scope boundaries. The current bounded
verification target is [S2 contracts](../../code/contracts.md#implemented-s2-boundary).

| Obligation | Implemented S2 library verification | Remaining qualification |
| --- | --- | --- |
| W01 | All fourteen frozen signed Logical payloads, exact headers, all twelve structural kinds through real DI. | Independent endpoints and host applicability. |
| W02 | Closed header/payload, unsupported lv/alg/typ, explicit key/kid and determinable identities reject before any successful result. | Live host context and absence of owner effects. |
| W03 | Validly signed duplicate payload/header and escaped duplicate fixtures reject through actual Raw/Codec. | Host ingress/effect integration. |
| W04 | Canonical unpadded Compact/pad bits, signature length, strict UTF-8/BOM/surrogates/unsafe lexemes and configured exact ceilings. | Deployment ceilings and full runtime/browser corpus. |
| C01 | Fourteen exact signatures/payloads/Compact hashes and both RFC 7638 thumbprints; deterministic fixture-byte signing and fresh-key round trips. | Independent implementation exchange and broader S3 derivations. |
| C02 | Mutated signatures/payloads, wrong key/kid and post-sign key mismatch fail closed; S1.2 distinguishes SIGNATURE_INVALID, PROVIDER_UNAVAILABLE and local key mismatch INVALID_INPUT. | Host replay/authority and independently qualified provider edge behavior. |
| C03 | Closed PDE profile, extra/remote headers, none/EdDSA, typ/curve/private JWK, detached payload, padding and encoding rejection. | Host key custody/selection and browser/provider qualification. |
| C04 | Original received Compact is passed unchanged; reordered bytes without resigning reject, newly signed equivalent member order accepts. | Real Office/transport preservation. |

Installed-package and type tests qualify the published artifact surface and host DI
composition; successful local checks do not establish full Wire v1 conformance.
S3 derivations/JCS and S4 state calculations are allocated below; S5 supplied-context comparisons are implemented and independently ACCEPTED below;
Person approval, current authority, replay reservation and effects remain host-owned.
Run-specific outcomes and commit identities belong in ctx/agent, not this specification.


## S3 Derivation Evidence Allocation

| Obligation | Bounded package U/K evidence | Remaining H/X/R work |
| --- | --- | --- |
| C05 | Exact RFC 7638 thumbprints, Compact hashes, all three JCS cases, fixed zero-byte domains, initial/continue/existing sessions and approval/authorization/Snapshot known answers. | Independent implementation exchange and deployed provider qualification. |
| T01–T03, T07–T09 | All three real signatures, explicit keys, kinds/tuple/attempt/transcript references, mode nullability, Desk pins and reading order; validly signed inconsistencies reject. Stable approval fingerprint across fresh transcripts. | Live nonce freshness/consumption, retained pending context, actual Person approval and relationship continuity. |
| D01, S01 | Shared complete Snapshot/Definition validation; sorted unique Operations; exact canonical bytes/hash; Resource extensions and internal arrays preserved. | Granted-only export, revision/application/Permission atomicity and real projection. |
| W04, O02 | Descriptor-only inputs, limits, safe JSON, immutable records, detached bytes and sanitized collaborator failures. | Host diagnostics, lifecycle and deployment resource policy. |

These are partial scenario allocations. Hashes prove matching inputs, not current
authority. No complete T/S/D/W/C group, entropy certification, full conformance or
independent endpoint interoperability follows from this package's fixture results.
Run evidence belongs in the S3 agent report; actual H/X/R remains deferred.


## S4 Sequence and Replay Evidence Allocation

S4 is accepted after independent audit, as confirmed by the S1.2 instruction.
S5.1 supplied-context comparisons are implemented below; S5.2 supplied Communication/Result comparisons are implemented below; host lifecycle/atomicity stays deferred.

| Obligation | Library arithmetic / bounded U/K evidence | Remaining authenticated selection and H/X/R work |
| --- | --- | --- |
| R01 | Exact 2,0,1 acceptance and duplicate rejection; independent bounded Set oracle with deterministic traces. | Actual once-only logical handling under correctly selected current state. |
| R02 | Exact distance 255/256 and bitmap positions, bounded large jumps, 256-bit invariant and uint64 MAX. | Deployment resource policies, correct trusted scope and actual host window retention. |
| R03 | Pure allocator boundary/uniqueness across successively returned states, MAX-once/exhaustion; inputs untouched. | DEFERRED: 64-way actual multiworker reservation, sender serialization, atomic commit and handoff against invalidation. No complete R03 claim. |
| R04 | Real Security verifies signatures and Logical structure before the test host calls Rules; invalid MAX signature, malformed seq and unsupported lv calculate no proposal. | Actual current authority and production ingress ordering; supplied-context comparisons are implemented in S5. |
| R05–R08 | Documented state-loss, reconnect, retained original-window and epoch/continuity obligations only. | DEFERRED: actual restart/rollback/invalidation, transport reconnect, bounded result-only handling, deletion, qualified clocks and suspension. |

Three distinct levels must remain visible: (1) S4 library arithmetic, (2) authenticated
and context-correct selection through Security/S5 and the host, (3) actual atomic
commit and handoff in Gate/Desk integration. A pure replay transition is not a replay
reservation. Test-local fake state/order cannot prove concurrency, session lifecycle,
absence of races or at-most-once execution. At the S4 baseline only advanceReplay/allocateSequence were implemented. S5.1/S5.2
now add supplied-context comparisons; S6.1 Snapshot comparison is implemented; S6.2 time is independently ACCEPTED within its package scope. Installed artifact tests qualify Direct exports and declarations,
not full Wire v1 conformance. Actual run outcomes belong in ctx/agent.


## S5.1 Supplied-Context Evidence Allocation

Implemented checkHandshakeContext/checkSessionContext add bounded U/K evidence for
T01–T04/T09 phase/mode/pin/transcript/approval comparisons, R04 kind-inferred domain
separation, S03/S07/S08 check/view/acknowledgment/current-Office matching and O01/O02
fixed observation direction/domain. They preserve all original normative obligations;
these allocations are partial library checks, never complete scenario passes.

All handshake phases and supported session directions are exercised with actual
Security verification; Acceptance also consumes actual S3 derivations in tests.
Invalid signatures stop before Rules; signed context mismatches stop before replay.
A test host explicitly selects separate observation/protocol windows. Unit and
installed-consumer negatives reject missing prerequisites, swapped tuple/key/Office,
stale transcript, wrong authorization/session/role and missing correlation, without
mutating inputs. The artifact retains exact public exports and strict declarations.

Host H/X gates remain unproven: actual current authority/approval, retained incomplete
establishment continuity, nonce consumption, atomic replay reservation and handoff,
delete/reassociate/session-replacement races, current Grants/Permissions and execution.
Rules sees a supplied snapshot and cannot determine whether the owner has invalidated
it. Successful Acceptance creates neither a Session nor execution permission.
S5.1 is independently ACCEPTED; S5.2 result/communication comparisons are implemented below; S6.1 Snapshot comparison is implemented; S6.2 timing is independently ACCEPTED within its package scope. Run-specific evidence belongs in the S5.1 agent report.


## S5.2 Communication and Result Evidence Allocation

[Exact contracts and 22-kind matrix](../../code/context/communication-result.md) define
the bounded verification target. U/K cover fixed transport/path/source restrictions,
required host prerequisites, strict frame origin/source/channel/query, pending echoes,
preparation/administration fields and no nullable wildcard. Actual Codec ingress rejects
bad bytes/version before comparison. This is partial B01–B06/P01–P13 evidence only.

Desk evidence uses actual Security verification, original signer/tuple/session/route/
Invocation/request hash and cross-field evidence relations before test-host replay.
Office assertions use actual Codec plus supplied original/current delivery and same-Office
reattachment facts, with no endpoint signer/domain. Tests allow original-route results
without a current Mount and reject substituted Office/request/source/route. These add
partial R04/R07/I07–I09/O01 evidence, not complete scenario passes or actual lifecycle.

Missing keys/window, account deletion, deadline, current source trust, contradictions,
actual dispatch, terminal exclusive nonforward/forward guard and atomic invalidation
remain Gate/Desk/Office H/X/R obligations. No complete R03–R08, I06–I09, B01–B06 or
P01–P13 claim follows. Test-host policy/counters do not authenticate real HTTP/Window
sources or prove serialization. No Outcome projection is implemented; S6.2 numerical timing is implemented below; S6.1 Snapshot comparison is allocated below. S5.2 is independently ACCEPTED within its agreed package surface; run evidence belongs in its agent report.


## S6.1 Snapshot Comparison Evidence Allocation

| Scenario | Bounded library U/K target | Remaining host obligation |
| --- | --- | --- |
| S01 | Existing complete shape/digest qualification plus strict sorted unique Code comparison; empty surfaces and complete native/baseline Definitions. | Desk granted-only completeness and actual export preparation. |
| S02 | Exact sorted omitted Codes; Definition-only updates preserve identity; reintroduction proposes no inheritance. | Persist actual Permission deletion without automatic restoration. |
| S03 | Equal hash and canonical bytes return duplicate/empty removals with a fresh logical seq; test model preserves later manual grants. | Actual no repeated Permission effects. |
| S04 | Older publication ignores; equal revision/different hash or bytes conflicts; fresh lower Desk report conflicts. | Actual freshness, current stored state and no rollback. |
| S05 | Skipped revisions compare only observed old/new surfaces with no inferred history. | Actual offline reconciliation/state continuity. |
| S06 | Frozen proposals and untouched inputs only. | DEFERRED: true atomic acceptance/Permission removal, concurrency, reassociation and crash injection. S06 is not passed. |
| S07 | Real Security/context rejects a former Office before comparison in a host-supplied context test. | Actual authenticated current association, revalidated at effect. |
| S08 | Fresh equal current report returns equal without full retransmission or repeat effects in a test host. | Real optional acknowledgment loss and opportunistic reconciliation. |

Rules compares qualified same-Authorization state and never proves context currency,
Signature/digest provenance, full Definition validity or actual Permission effects.
Installed artifact/strict declarations and deterministic reference models add package
compatibility evidence only. No complete S scenario group, Gate integration or full
operational conformance follows. S6.1 and S6.2 are independently ACCEPTED within their
package scope. Run-specific results belong in their agent reports.


## S6.2 Time Evidence Allocation

| Scenarios | Implemented U/K evidence | Remaining H/X/R gate |
| --- | --- | --- |
| I01 | Explicit immutable start/timeout inputs and test-host preparation/handshake delays consume the original limit. | Actual normalized Core-entry capture before authorization/resolution/Timeout, pre-entry exclusion and final Gate dispatch guard. |
| I02 | Exact signed transcript derivation plus BigInt I02 1261/2009/2010 oracles; independent rational model, strict equality, asymmetry, uncertainty/drift growth, all 21 time-vectors. | Qualified physical clock/rate/capture envelope, live serialized Admission/Grants and actual commit uncertainty. |
| I03 | Correct expired proposal versus TIME_UNSAFE; test-host no Admission/forward after refusal. | Real lazy-loading expiry/nondispatch, uncertain-dispatch evidence and transport races. |
| R08 | Wrong/lost epoch, backward sample and unconfirmed continuity reject TIME_UNSAFE, never false success. | Real process restart/suspension detection, session invalidation, preserved approval and no allocator reset. |
| P01–P03 | Real preparation Codec/context/session checks; scoped prepared/Confirm numerical paths and retained-evidence reuse. | Actual cold/warm/missing-session browser/HTTP sequence, capture boundaries and sole dispatch/forward. |
| P04–P05 | Original-limit expiry/equality, overflow and missing continuity; no budget extension by either helper. | Late readiness ignored, final sign/dispatch barriers, actual Gate epoch loss and timing races. |
| P06 | Both Office bounds, increasing stale-evidence drift, response-loss/reordering host refusal, foreign response/route/epoch rejection. | Actual once-only ready POST, authenticated response acquisition, suspension, bounded hold and forwarding concurrency. |

The test-only upstream timing artifact is exact and illustrative, not a clock guarantee.
Package tests assert no full I/R/P pass, browser/runtime interoperability or physical
clock qualification. H/X/R also retain live session invalidation, atomic replay,
current authorization/Grants, failure/crash injection and deadline/reassociation races.
S6.1 and S6.2 are independently ACCEPTED within their package scope; run evidence belongs in their agent reports.
