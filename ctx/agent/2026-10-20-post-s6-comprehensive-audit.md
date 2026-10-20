# Post-S6 Comprehensive Independent Audit — D6 + A1

Date: 2026-10-20. Package: `@flancer32/pde-wire`.

## Executive Summary

**NOT READY — CORRECTIONS REQUIRED.**

Independent review confirmed **0 P0, 1 P1, 1 P2 and 1 P3 findings**. No production source, declaration, dependency, resource or existing test was changed.

The supported Node 24.0.0 provider accepts an artificial identity-point signature for different Hello payloads without a private-key signing operation. Node 24.19.0 rejects it. This is a library/provider qualification issue, not a missing Gate/Desk/Office persistence or authority service. Definition qualification also repeats expensive validation of the same referenced target, producing quadratic processing cost.

Both fresh ordinary test runs passed **403 unit + 466 integration + 1 installed-package test = 870 tests**, with zero failures, skips, cancellations or todos. That result does not refute the findings: the cryptographic negatives omit the accepted weak-key case, and repeated reference-target validation is not cost-tested. Additional audit probes distinguish those failures from successful arithmetic, structure and packaging checks.

D6 aligns current documentation with the architect-supplied acceptance of S6.1/S6.2 and the actual nine-function Rules surface. Previous acceptance is recorded as supplied context, not treated as proof of correctness. This audit is **not independently accepted by the architect** and does not establish full PDE Network conformance.

## Audited Baseline

| Item | Inspected state |
| --- | --- |
| Implementation baseline | `9b890b4b717d79070e9024d1772e824fa21ac695`, clean `pde-wire/main` at entry. |
| D6 documentation commit | `a8deed6879debf823b6b345bc7f81c5aa80f7c53`. |
| Normative baseline | `pde-skill/main` at `5f7dc8d51309eee92310883ad39f1bf4b96e566d`, clean at entry and after review. |
| Remote verification | `git fetch origin main` for Wire and read-only `git ls-remote origin refs/heads/main` for the skill matched the requested baselines. No new commits required investigation. |
| Audited production files | All ten modules under `src/`, canonical `types.d.ts`, all four `.d.mts` files, package manifests/lockfile, resource manifests and packed file selection. |
| Production source identity | `src` Git tree is `deefab8c7bd9008bf8171750889a19b3efda29d3` at both implementation baseline and D6. A path-scoped Git comparison also confirms unchanged tests, declarations, manifests, resources and protected root files. |
| Current tested runtime | Node **24.19.0**, npm **11.17.0**, OpenSSL **3.5.7**. |
| Minimum tested runtime | Actual Node **24.0.0**, npm **11.17.0**, OpenSSL **3.0.16**. Binary: `/tmp/pde-s1-min/node_modules/node-linux-x64/bin/node`. |
| Initial shell | Node 22.12.0/npm 11.19.0; excluded from support evidence. Explicit PATH selection used the two Node 24 binaries for qualification. |

The canonical skill, four Wire prose documents and all seven JSON artifacts were inspected. Related owners include Identity & Topology, Trust Establishment, Mount Lifecycle, Discovery/Exposure, Invocation & Execution, trust/reconnection/reassociation/Snapshot interactions, Office, Administration, Invocation/Observation, Observation & Recovery and TeqFW implementation. Their source map is [sources.md](../docs/architecture/sources.md). Protocol prose owns requirements, schemas exact shapes, and fixtures examples; none of their reference-model successes is counted as a real host experiment.

All seven source hashes were independently recomputed and match the documented inventory. Relevant copied files/manifests retain the licensed `5f7dc8d` provenance. The protocol bytes are unchanged from the preceding `77b3e13` baseline. [Machine-readable evidence](2026-10-20-post-s6-audit/evidence.json) records hashes, runtime versions, commands, exit codes, findings and tarball inventory.

## Documentation Corrections

D6 changes 20 files, only `ctx/README.md` and current files under `ctx/docs/`:

- `ai-intro.md`; architecture `decisions.md`, `integration.md`, `overview.md`, `sources.md`, `structure.md`.
- Code `contracts.md`, `di.md`, `overview.md`, `state-time.md`, `testing.md`, `codec.md`, `raw.md`, `context/communication-result.md`.
- Environment `dependencies.md`, `overview.md`; `filesystem.md`, product `overview.md`, verification `product/wire-conformance.md`.

The corrections record independently ACCEPTED S6.1/S6.2; replace stale current claims that implemented capabilities/signatures are still proposals; enumerate nine Rules functions and their Direct identities; correct the four runtime pins and four runtime subpaths; remove the obsolete Momoa token from the selected DI inventory; use actual supported message type names; distinguish historical increment limitations from the present package. The ingress description now matches code: strict framing/header and key binding, cryptographic verification and payload-byte comparison, then strict Logical decoding and determinable identity checks.

Library acceptance remains explicitly separate from current Person/Operator authority, authenticated transport, atomic replay, Snapshot/Permission effects, physical clock continuity, Office's sole forward, host compatibility and whole-network conformance. Historical agent reports were not rewritten. Protected files with residual contradictory prose are reported in A1-03.

D6 validation: `adsm-ctx validate` exits 0 with **0 errors and the same 26 warnings** as the fresh pre-edit baseline. Every warning is `local-link-exists: Link anchor was not validated`, not a missing-file verdict. Independent resolution checked **149 local links, including 27 fragment links, across 30 current documents**, with no missing files/anchors. `git diff --check` exits 0. The [link checker](2026-10-20-post-s6-audit/check-links.py) additionally checks this report when present.

## Implementation Inventory

| Public path | Actual runtime surface |
| --- | --- |
| Root | Type-only `types.d.ts`; no root runtime aggregate. |
| `/codec` | Five named DI producers: `decodeCommunication`, `encodeCommunication`, `decodeLogical`, `encodeLogical`, `checkDefinition`; export-scoped `__deps__` metadata. Products are synchronous callables. |
| `/crypto/webcrypto` | Default WebCrypto producer, `__deps__`; frozen product with `sha256`, `signCompact`, `verifyCompact`, `randomBytes`. |
| `/security` | Default Security producer, `__deps__`; frozen product with `signLogical`, `verifySignature`, `compactHash`, `thumbprint`, `deriveSession`, `deriveAuthorization`, `snapshotDigest`, `nonce`. |
| `/rules` | Exactly nine synchronous named functions: `advanceReplay`, `allocateSequence`, `checkHandshakeContext`, `checkSessionContext`, `checkCommunicationContext`, `checkResult`, `compareSnapshot`, `deskTime`, `officeTime`. No default or producer metadata. |

Private modules are Raw, Communication, Logical, Json, Definition and Schema. Fixed inventories implement **22 communication kinds and 12 logical kinds**. `Pde_Wire_` maps actual `.mjs` files through `teqfw.fw.di.namespaces`; `Pde_Wire_Codec__name$` selects callable products, `Pde_Wire_Rules__name` selects Direct functions. The host maps `Pde_Wire_Api_Crypto$` and supplies WebCrypto; Wire constructs no Container and owns no authority/state store.

Runtime pins: **ajv 8.20.0, ajv-formats 3.0.1, jose 6.2.13, canonicalize 5.1.0**. Locked validator helpers are fast-deep-equal 3.1.3, fast-uri 3.1.8, json-schema-traverse 1.0.0 and require-from-string 2.0.2. Development pins resolved to @teqfw/di 2.11.0, TypeScript 5.9.3, @types/node 24.19.2 and undici-types 7.24.6. No package in the lockfile declares an install script; all resolved dependencies are registry packages, with no sibling/file/workspace links.

First-party production has no static/dynamic runtime imports, Node filesystem/discovery, logging, timers, wall-clock fallback or runtime protocol fetch. JSDoc `import()` expressions are type references. Third-party CommonJS helpers remain dependency-owned. Ajv compiles its fixed bundled meta-schema at product construction, not submitted Resource schemas; this still requires dynamic code generation and does not qualify a browser CSP without `unsafe-eval`.

Declaration review covered all subpath shapes, globals, null variants, readonly records, discriminated preparation/admin/result/time inputs and exact Direct/producer addressing. Public callable signatures preserve structured JSON/unknown boundaries. Internal implementation helpers include `any`, including the explicitly internal authenticated-message alias; this is not a public verification/provenance guarantee. Genuine `VerifiedLogical` origin remains a documented host prerequisite. Strict installed NodeNext checks, including `exactOptionalPropertyTypes`, pass without source analysis or TS runtime transpilation. No nonexistent runtime export was found.

## Confirmed Findings

### A1-01 — P1 High: minimum supported provider accepts identity-point signatures

**Affected component:** [WebCrypto](../../src/Runtime/WebCrypto.mjs), public-key shape check lines 50–54 and JOSE verification lines 69–73; [Security](../../src/Security.mjs), lines 273–285. Runtime: Node 24.0.0/OpenSSL 3.0.16.

**Source:** [Wire conformance C06](https://github.com/flancer32/pde-skill/blob/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill/references/protocols/wire-v1-conformance.md#encoding-and-cryptography) requires invalid/small-order point qualification and agreement across accepted runtimes, with unsupported runtimes rejecting the profile. [Trust Establishment](https://github.com/flancer32/pde-skill/blob/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill/references/contracts/trust-establishment.md#required-guarantees) requires proof of private-key possession.

**Reproducer:** [reproduce.mjs](2026-10-20-post-s6-audit/reproduce.mjs), A1-01 section. It creates public `A = 01 || 00^31`, signature `R = 01 || 00^31`, `S = 00^32`, a canonical protected header with its correct thumbprint, and two structurally valid new Hello messages differing in `g1Ms`. It never creates/imports/uses a private signing key for these messages.

```bash
PDE_WIRE_MIN_NODE=/tmp/pde-s1-min/node_modules/node-linux-x64/bin/node
"$PDE_WIRE_MIN_NODE" ctx/agent/2026-10-20-post-s6-audit/reproduce.mjs
/home/ag/.nvm/versions/node/v24.19.0/bin/node ctx/agent/2026-10-20-post-s6-audit/reproduce.mjs
```

**Expected:** reject the weak-key signature, or refuse an unqualified provider/profile before producing a verified record.

**Actual:** Node 24.0.0 returns `ACCEPTED` for both payloads; Node 24.19.0 returns `SIGNATURE_INVALID` for both. The shape-only JWK checks and provider availability checks do not prevent the minimum runtime's acceptance. Security then issues a structurally valid `VerifiedLogical` record.

**Impact:** the advertised minimum provider does not uniformly establish the intended proof of possession for this accepted key input. This is not evidence of forging signatures under an ordinary honestly generated pinned key, bypassing Person approval, or choosing another account's key. Those limits keep severity at P1 rather than P0. It nevertheless fails the explicit supported-runtime C06 gate and blocks integration approval.

**Recommended correction:** reject established weak/noncanonical public-key encodings before accepting provider verification, using a reviewed validation policy and established negative vectors, or explicitly reject an unqualified provider. Preserve the intended Node 24 floor with qualified behavior; do not silently rely on the newer 24.x binary or change the protocol/algorithm. Add the artificial-message case and a wider weak-point corpus to actual minimum/current provider and Security regressions. No custom signing primitive or automatic fallback is warranted.

**Why green tests missed it:** [crypto.test.mjs](../../test/integration/crypto.test.mjs), lines 52–68, checks S+L and an all-`ff` public encoding against an unrelated valid signature. It does not check an identity public point with a matching artificial R/S. Even the additional pinned Wycheproof corpus described below passes all 151 cases and does not exhaust this weak-key space.

### A1-02 — P2 Medium: repeated reference-target meta-validation has quadratic cost

**Affected component:** [Schema](../../src/Internal/Schema.mjs), reference loop lines 124–157, especially `validateMeta(target)` at line 156; reachable through `checkDefinition` and Snapshot qualification.

**Source:** the package's [boundary policy](../docs/architecture/decisions.md#corrective-decisions--accepted), A13, avoids repeated expensive schema checks; the audit brief specifically requires adversarial resource-cost review. Wire requires bounded input processing. This finding is a demonstrated processing limitation, not a claim that the protocol prescribes a universal millisecond threshold.

**Reproducer:** [schema-cost.mjs](2026-10-20-post-s6-audit/schema-cost.mjs). A Definition contains one unknown `custom` target with N `allOf` child schemas, plus N ordinary properties whose `$ref` is `#/custom`. Complete input is O(N); output correctly reports `REFERENCE_UNSUPPORTED`. Each reference nevertheless revalidates the same O(N) target. Limits remain `maxBytes:2000000`, `maxDepth:100`, `maxTokens:1000000`.

```bash
node ctx/agent/2026-10-20-post-s6-audit/schema-count.mjs
node ctx/agent/2026-10-20-post-s6-audit/schema-cost.mjs
# Optional larger measured cases; each 1600 case takes about 27 seconds here:
node ctx/agent/2026-10-20-post-s6-audit/schema-cost.mjs 800 1600
```

**Expected:** retain complete data and the same support result, while avoiding repeated full validation of an identical already-checked target in one call.

**Actual:** the real Schema component with a counted meta-validator invokes it N+1 times: 2, 3 and 101 calls for N=1, 2 and 100. Separate real Ajv/Definition measurements on Node 24.19.0 establish the cost, rather than inferring it from the fake alone:

| N | JSON bytes | Three elapsed times, milliseconds |
| --- | ---: | --- |
| 100 | 4,550 | 138.292 / 153.996 / 121.583 |
| 200 | 9,050 | 421.979 / 406.920 / 404.299 |
| 400 | 18,050 | 1717.771 / 1672.072 / 1720.074 |
| 800 | 36,050 | 6962.946 / 6472.243 / 6653.924 |
| 1600 | 72,650 | 26785.001 / 27663.782 / 26864.731 |

**Impact:** a relatively small accepted Definition can synchronously occupy the processing thread for seconds despite byte/depth/token ceilings. An authenticated Desk controls published Definitions; standalone Codec callers also expose the boundary. This is not an arbitrary unauthenticated authority bypass or a new architecture requirement.

**Recommended correction:** memoize meta-validation of resolved targets within the individual qualification call, preserving malformed-target rejection and `REFERENCE_UNSUPPORTED`. Prove the count with the existing injected collaborator pattern and retain one real repeated-target regression; do not use fragile absolute timing as the sole test. No remote loader, cache service, dependency or protocol change is needed. This bounded performance correction is not independently a P0/P1 blocker.

### A1-03 — P3 Low: protected public/routing documentation contradicts the current API

**Affected component/source:** [root README](../../README.md), lines 152–156; [code AGENTS](../docs/code/AGENTS.md), lines 15 and 23; [architecture AGENTS](../docs/architecture/AGENTS.md), line 21; [provider declaration comment](../../crypto-webcrypto.d.mts), line 2.

**Reproducer:** inspect those lines and compare with actual `/security`, `/rules`, `/crypto/webcrypto` exports and the provider classification tests. The README text is also present in the actual npm inventory.

**Expected:** public and agent routing descriptions accurately identify implemented capabilities and the first-party 6.2.13 error classification.

**Actual:** README says Security/signing/replay/context validation are unimplemented; AGENTS describes remaining capabilities/bindings as proposals; the JOSE declaration comment still describes `VERIFICATION_FAILED` for ambiguous failures, although the current first-party adapter no longer emits it. The alternative-provider code remains valid in the abstract contract.

**Impact:** consumers and future agents can infer an obsolete API or failure model. Current durable documentation was corrected in D6, but these protected files remain contradictory.

**Recommended correction:** a separately authorized documentation/declaration-comment correction to these files. They were deliberately left unchanged because this task forbids changes to README/AGENTS/declarations. This is not a request to change runtime behavior or to delay delivery of the audit.

## Security Review

### Raw, Codec and Definition

Raw uses fatal UTF-8 decoding, explicit BOM rejection, decoded-key duplicate sets and Unicode well-formedness checks before native JSON materialization. It checks exact numeric lexemes, including exponent forms, without expanding exponents into huge integers. Unsafe mathematical integers and unsafe rounded integer results reject; finite Resource fractions/underflow retain the documented binary64 interpretation. Root protocol integers and direct Snapshot Operation timeouts have narrow lexical selectors, without narrowing nested Resource numbers.

The lexical walk, container/key tracking and iterative freeze have input-proportional work/storage; explicit byte/depth/token ceilings bound ingress. Full grammar remains native JSON.parse's responsibility. Duplicate `__proto__` data is ordinary own data, not prototype mutation. Deep traversal does not use a recursive first-party call stack. Trusted in-process hostile Proxies/compromised intrinsics are outside the declared caller model; no sandbox claim is made. No Raw bypass was found in the reviewed negative cases or 6,000 independent numeric probes per runtime. Definition's distinct cost issue is A1-02; Raw's linear scan does not prove downstream meta-validation is linear.

Communication validates closed fields, exact scalars, conditional preparation/admin fields, Route/Office equality, MountView arrays and configured output ceilings. Transit keeps original JWS text opaque and unchanged. Logical validates all twelve structures, modes, sorted unique initial Grants/Operations, revision/content null pairing, Result data/effects conditions and observation vocabulary. `execution-success` source applicability is completed by `checkResult`, not claimed by structural Codec alone. Version dispatch keeps cv and lv independent. The additional Ajv oracle found no schema-invalid accepted structure in 4,981 mutations across all 34 kinds on either runtime; prose/context and Resource semantics are beyond that result.

Definition retains complete documents/extensions/internal arrays, distinguishes meta-validity from translator support, and does not compile/execute submitted instance validators or fetch reference URIs. Known foreign dialects, unresolved fragments, misplaced vocabulary and invalid embedded schemas reject; unsupported formats/vocabularies/nonlocal or nonschema references return explicit issues. Unknown annotation data is preserved, not certified as an enforced assertion. Resource argument validation and faithful MCP/output projection remain Desk/adapter obligations. All sixteen Definition fixture cases were exercised by the actual integration suite. Ajv recursion failure is normalized to a limit failure, not silently accepted.

### Crypto, exact JWS and derivations

The S1.2 adapter distinguishes JOSE's completed negative verification from exceptions using the own `cause` marker in installed jose 6.2.13. Tests exercise false, thrown undefined/null/0, native errors and provider outages, including post-sign binding. Only a completed negative post-sign verification maps to local key mismatch; failures retain provider classification. Fixed public errors do not expose native cause, raw payload, keys or submitted schema values. A1-01 concerns successful weak-key acceptance, not this error-classification logic.

Security bounds Compact input before splitting, rejects noncanonical segments/pad bits and signature length, enforces the exact alg/typ/kid header and explicit JWK, and verifies the original segments. It compares provider-returned payload bytes before Logical decoding and hashes the complete original Compact. It neither reserializes incoming signatures nor resolves remote keys. Outbound validation/capture precedes awaits; provider post-sign binding and exact returned header/payload checks preserve the intended key/message association. Strict Security JWK checks reject newline/padding/extra/private members independently of provider permissiveness.

All eight Security operations were traced. Thumbprints use required-member serialization; session derivation binds exact Hello/Challenge/Confirm hashes, tuple/attempt/key pins and event ordering; approval/authorization bind sorted immutable initial Grants and retained establishment/nonce; Snapshot hashes cover complete canonical data, preserving Definition array order. JCS uses the selected maintained canonicalizer after detached I-JSON qualification. Domains use the actual zero octet. Fresh nonces use the selected CSPRNG, not fixture constants. No private-key export, session registry, automatic retry or authority inference was found.

Additional primary corpus: [Wycheproof ed25519_test.json at 7a325932](https://github.com/C2SP/wycheproof/blob/7a325932231bd7a724c791c8b0d65ea4d6d2f435/testvectors_v1/ed25519_test.json), SHA-256 `752d2ea7d7c6cf4736381b6cbacb61f8182b126ab7cd9b058f00c50084975536`. Direct SubtleCrypto verification agrees with **88 valid / 63 invalid** labels on both Node versions. This tests the delegated primitive on arbitrary corpus messages, not a PDE endpoint or all possible small-order points. The extra hand-built identity case exposes the minimum/current disagreement despite those passes. The [corpus runner](2026-10-20-post-s6-audit/crypto-corpus.mjs) takes the downloaded JSON path explicitly and performs no download itself.

### Rules and authority boundaries

Replay validates top/bitmap invariants and canonical bounded uint64 text, uses a bounded branch for jumps >=256, and correctly handles top−255/top−256 and duplicate bits. Allocation exhausts at uint64 max without wrap/reset. Frozen replacement values do not reserve storage or choose session/direction/domain. A 16,000-step independent set model per runtime agrees. An exploratory Desk observation-zero rejection was not retained as a defect: the normative paragraph explicitly starts subsequent Desk messages at 1, and the accepted package contract includes its observation allocator. Independent replay domains do not require identical initial counters. The probe now checks zero/one against that explicit policy; real positive observation fixtures use 1. No domain-window coupling was demonstrated.

Handshake comparisons bind phase-specific signer, Gate/Desk pins, tuple, pending establishment, modes, transcript hashes, approval evidence and Acceptance protocol zero. They consume no nonce and cannot construct missing approval. Session comparisons restrict allowed kinds, role, authorization/session, current delivery and expected fresh checks; `relationship.status` direction is explicit rather than inferred from UUID/key inequality. Host snapshots must still be current at effect.

Communication checks all 22 kinds against fixed HTTP SSE/POST/response or frame directions, expected origin and Window object identity, channel/query, authenticated account/Office/connection, frozen preparation correlation and endpoint administration. Synthetic Window objects test identity comparison, not actual browser isolation. Office-prepared session is only a candidate; Gate-prepared is constrained to the corresponding ready POST response and selected session. No readiness or Person approval follows from a successful undefined return.

Result handling preserves the Desk result and Resource data and matches original request hash/ID/session/fingerprint/route/key. Result-only context is separate from current Mount authority; replacement Office fails, while explicitly host-proven reattachment of the same original Office can change connection labels. Office evidence returns null signer/domain, not endpoint authentication or an Outcome. The host must establish actual dispatch, trusted functioning Office, terminal serialized nonforwarding, live account/budget/retained context and absence of contrary evidence. Matching an assertion to an attempt alone does not prove nonexecution.

Snapshot comparison orders canonical uint64 via BigInt, compares hash **and exact canonical bytes** at equal revision, distinguishes delayed publication from fresh behind-current reports and returns sorted old-minus-new Codes only on apply. Duplicate after later Permission grant, Definition-only changes, revision gaps and collision-shaped equal-hash/different-byte cases are covered. It neither validates stored digest provenance nor mutates Permissions. The 2,000-case independent reference model per runtime agrees.

Time equations match the normative Desk and both Office evidence paths. Signed BigInt offsets are preserved; separate ceil terms use rational exact arithmetic; widened interval consistency, strict Deadline, zero timeout, MAX_SAFE/overflow, unknown bounds, wrong epochs/backward samples and lost continuity fail conservatively. Additional 5,000 Desk and 5,000 Office cases per runtime agree with independent quotient/remainder models. The 21 upstream cases and exact 1261/2009/2010 oracles also pass. These checks do not prove a host supplied authentic readings, the same Gate epoch for start/G1/G4, a physical drift bound, bounded suspension or sampling-to-effect uncertainty. `withinBudget:true` is solely a numerical proposal.

### Cross-component order and effects

| Scenario | Wire responsibility and reviewed evidence | Host/integration responsibility |
| --- | --- | --- |
| Malformed signature/version/context with huge seq | Security/context rejection precedes any returned replay proposal in real collaborating tests. | Select the current key/context through trusted ingress; do not reserve before successful applicable checks. |
| Valid authenticated request refused for Operation/Grants/time | Rules proposes the receive transition; numerical expiry returns false. | Atomically reserve before logical refusal; refused valid sequence stays consumed. |
| Signed Snapshot with wrong digest or equal-revision conflict | Security authenticates structure; snapshotDigest/compareSnapshot identify later logical refusal. The test host consumes the valid sequence before hash/content refusal. | Preserve consumed sequence, reject content/effects, revalidate current context and consistently commit later accepted content/Permission removals. |
| Correlated result with wrong original request hash/route | checkResult fails before applicable original-window proposal; it does not substitute today's Mount. | Retain the original dispatched hash and bounded old window, suppress after account deletion/deadline, never redispatch. |
| New Office association | Supplied current Snapshot context rejects old Office; original result accepts only its original Office/qualified reattachment. | Authenticated current association and actual switch/invalidation atomicity. |
| Qualified time followed by authority/clock change | Calculations neither lock state nor cache permission to execute. | Recheck live authority/epoch and sample at serialized Admission/sole forward; an earlier true result cannot override later invalidation. |
| Office assertion without trusted terminal decision | Correlation succeeds only for matching input; no Outcome is returned. | Keep Unknown/contradictory if trust, terminal guard, dispatch fact or consistency evidence is missing. |

## Test Evidence

Fresh command executions are recorded individually, including their duration and exit status, in [evidence.json](2026-10-20-post-s6-audit/evidence.json). Each row below was executed on **both** actual Node 24.0.0 and 24.19.0 with npm 11.17.0:

| Command | Minimum exit | Current exit | Result |
| --- | ---: | ---: | --- |
| `npm ci --cache /tmp/pde-a1-npm-cache --no-audit --no-fund` | 0 | 0 | Lockfile installation; no manifest/lock change. |
| `npm test` with `PDE_WIRE_MIN_NODE` set to the actual minimum binary | 0 | 0 | 403 unit, 466 integration, 1 package; all 870 pass, zero failures/skips/cancellations/todos. Matches the historical count, independently rerun. |
| `npm run typecheck` | 0 | 0 | Production strict checkJs/NodeNext succeeds. |
| `npm pack --dry-run --json` | 0 | 0 | Identical 21-file inventory, 47,950 packed bytes, 205,981 unpacked bytes. |
| `teqfw-platform .` | 0 | 0 | `valid:true`, `violations:[]`; `.mjs`, ten source/unit pairs, no exclusions/config file. |
| `teqfw-esm-validator src --profile type-regular` | 0 | 0 | `valid:true`, `violations:[]`. |
| `adsm-ctx validate` | 0 | 0 | 0 errors, 26 unchanged anchor-validation warnings; independently checked, not ignored. |
| `git diff --check` | 0 | 0 | No whitespace errors. |

There was no environment failure, failed/hidden/skipped ordinary test, unavailable minimum binary or replacement of the minimum run with current Node. Audit probes intentionally report known wrong outcomes separately; they were not inserted into or used to rewrite existing test expectations.

The installed-package test makes and installs an actual tarball in a fresh temporary host with @teqfw/di 2.11.0. It verifies non-link installation, exact runtime/dependency identities, hidden internal subpaths, all public surfaces, real DI binding and strict declaration consumption with `allowJs:false`, `checkJs:false`, `types:[]`, `skipLibCheck:false`; it repeats with `exactOptionalPropertyTypes`. The current run executes that installed consumer with both binaries; the minimum run executes it on the actual minimum again. All diagnostic success markers were observed, including S6.1 and S6.2. This is library/install evidence, not a real application deployment.

Packed SHA-1: `9b1f69599b8ae32670635ae0ddc8ba824eb271af`. The complete inventory is:

```text
CHANGELOG.md
LICENSE
README.md
codec.d.mts
crypto-webcrypto.d.mts
package.json
resources/json-schema-2020-12/LICENSE
resources/json-schema-2020-12/source.json
rules.d.mts
security.d.mts
src/Codec.mjs
src/Internal/Communication.mjs
src/Internal/Definition.mjs
src/Internal/Json.mjs
src/Internal/Logical.mjs
src/Internal/Raw.mjs
src/Internal/Schema.mjs
src/Rules.mjs
src/Runtime/WebCrypto.mjs
src/Security.mjs
types.d.ts
```

No `ctx`, tests, deterministic private seeds/fixture keys, sibling paths or authoring Wire fixtures ship. Fixed meta-schema bytes are delivered by the exact Ajv dependency; all eight installed resources are hash-checked by the consumer against the packaged inventory/license. No install-time normative fetch exists. A1-03 is the documentary mismatch in the otherwise correct tarball surface.

Test quality assessment:

| Group | What the oracle establishes | Substitutions/limits and missing cases |
| --- | --- | --- |
| Raw/Json | Negative byte/number/Unicode corpus, boundary counts, deep graphs, descriptor-only copying and immutable own data. | Native parser supplies grammar; this is no proof of a deployment's chosen resource budgets. Extra exact-rational numeric model adds independent checks. |
| Communication/Logical | Closed known kinds, cross-fields, lexical protocol integers and preserved Resource/Definition values; real Raw/Codec paths. | Existing schema evaluator implements selected keywords. Added full Ajv mutation comparison strengthens shape evidence; none proves authenticated transport. |
| Definition/Schema | Isolated collaborator calls plus real fixed Ajv meta-validation, local refs/vocabulary/dialect and all 16 vectors. | Fake Ajv unit tests cannot establish meta-validity; real integration does. Repeated non-schema-target references were absent until A1-02. No external translator or Resource-instance validation is tested. |
| Crypto/Security | Real JOSE/WebCrypto deterministic/fresh signing and verification, 14 positive and 8 negative Wire vectors, exact bytes, derivation domains and failure sanitization. | Fakes intentionally test outages/adapter exceptions. Original crypto negatives and the extra 151-case primitive corpus do not cover the identity-key construction; A1-01 contradicts broad runtime qualification. |
| Replay/context/result | Independent bounded-set/state math, fixed role/direction comparisons, real signed chains and original-route preservation. | Supplied owner records and connection/Window facts are fakes. No real multiworker transaction, authenticated reattachment or live Person state exists. |
| Snapshot/time | Set-based removal model, byte conflicts, exact rational models, 21 frozen time cases and real signed/context/replay collaboration. | Fake Permissions, fake epochs/rates and test-host counters prove only supplied-input decisions. They do not pass S06/R08/I01 or actual dispatch/forward guards. |
| Installed consumer | Actual installed public contracts, namespace composition, dependency resources, readonly/discriminated declarations and minimum runtime execution. | Copied synthetic fixtures are test inputs, not a sibling dependency or independent endpoint. Green installation is compatible with untested runtime defects. |

Additional audit probes are kept under [2026-10-20-post-s6-audit](2026-10-20-post-s6-audit) as review artifacts outside `test/` and outside npm packaging. They do not add dependencies or modify the ordinary suite. Commands run from the Wire root:

```bash
node ctx/agent/2026-10-20-post-s6-audit/properties.mjs
node ctx/agent/2026-10-20-post-s6-audit/schema-probe.mjs
node ctx/agent/2026-10-20-post-s6-audit/schema-count.mjs
python3 ctx/agent/2026-10-20-post-s6-audit/check-links.py
```

`properties.mjs` uses fixed seed `0x71920a1` and separate exact-rational/set/membership oracles: 6,000 Raw numbers, 16,000 replay transitions, 2,000 Snapshot comparisons, 5,000 Desk and 5,000 Office decisions **per runtime**, zero mismatches. `schema-probe.mjs` compares against the complete pinned normative schemas via actual Ajv: **34 kinds, 4,981 mutations, 295 accepted, zero schema-invalid accepted**, per runtime. This does not assert that every schema-valid input is protocol-applicable or that random sampling is exhaustive. Definition timing measurements were only on current Node; the source/count proof applies independently of that wall time.

To reproduce the additional primitive corpus, download only into a temporary audit location and check its pinned hash before running:

```bash
curl --fail --location https://raw.githubusercontent.com/C2SP/wycheproof/7a325932231bd7a724c791c8b0d65ea4d6d2f435/testvectors_v1/ed25519_test.json -o /tmp/pde-a1-ed25519.json
sha256sum /tmp/pde-a1-ed25519.json
node ctx/agent/2026-10-20-post-s6-audit/crypto-corpus.mjs /tmp/pde-a1-ed25519.json
```

## Conformance Coverage

The current allocation was compared against the entire pinned upstream matrix, including preparation and browser cases. **U** is isolated component evidence; **K** is real collaborating library components and installed consumption; **H** is a real owning host; **X** is multiple real packages/participants; **R** is runtime/provider/browser/physical-clock qualification. K does not mean an independent Gate/Desk implementation. No H/X gate was passed in this audit. R is limited to the named Node experiments and contains the C06 failure.

| IDs | Current bounded U/K assessment | Remaining H/X/R or out-of-package responsibility |
| --- | --- | --- |
| W01–W04 | Implemented and corroborated Raw/Codec/Security shape/byte rejection; added 34-kind schema mutations and numeric probes. | Actual ingress must preserve bytes and prevent owner effects on rejected data. Host resource ceilings and hostile-work limits remain deployment choices; A1-02 needs correction. |
| C01–C05 | Exact Wire vectors/signatures/hashes, key/profile negatives, relay reserialization rejection, JCS/array-order derivations pass in reviewed package scope. | Actual relays, browser providers and independent endpoint exchange remain unproven. |
| C06 | **FAILED qualification:** A1-01 on supported minimum, despite S+L/invalid-point and 151 primitive-corpus passes. | Correct weak-point rejection and demonstrate agreement on both Node versions, broader established edge corpus and every claimed browser/provider. |
| D01–D02 | Complete wrappers, embedded meta-schemas, preservation/issues, UUID version-independent shape, origin/key distinction implemented; A1-02 cost limitation confirmed. | Desk granted-only projection; actual Gate storage, translators/unsupported output reporting and endpoint movement with retained pins. |
| T01–T03, T07–T09 | New/continue/existing exact transcript/approval derivations and pending comparisons corroborated, subject to A1-01's key-validation correction. | Independent Person approval, key versus Mount approval, live nonce consumption/expiry, readiness, separate durable records, lost Acceptance and valid continuation. |
| T04–T06 | Supplied old/new context separation and changed nonce/fingerprint comparisons work. | Real one-sided deletion/rollback finality, no authority inheritance and consistent fresh-establishment state clearing. A surviving remote record is insufficient. |
| R01–R02 | 256-bit math, boundary distances, duplicates, jumps, max counter and no wrap corroborated. | Owner chooses exact session/direction/domain and commits state. |
| R03 | Pure math and independent-window models only; **not passed H**. | Actual 64-way sender/receiver worker barriers, one reservation/handoff, unique allocations, invalidation ordering. |
| R04 | Real bad signature/version/context at huge sequence leaves test-host window unchanged. | Production verify/context-before-reserve path and invalidation race; R04's normative row is this ordering case, while R03 owns the 64-worker experiment. |
| R05–R07 | Explicit current versus original-result contexts and selected replay inputs corroborated. | True restart/state loss, reconnect without reset, one general session, bounded old result window/sender and account-deletion suppression. |
| R08 | Bad supplied epoch/continuity/unknown bounds reject numerically. | Physical clock rate/capture/suspension evidence and actual invalidation; fake continuous flags do not qualify continuity. |
| S01–S05, S07–S08 | Digest/full content, uint64 ordering, byte equality, old/new/duplicate/current reports and old-Office comparisons corroborated. | Granted-only completeness, current state/freshness and actual omitted-Code Permission effects, no duplicate-after-grant effects, no inferred history, acknowledgment-loss reconciliation. |
| S06 | Immutable proposal/no mutation only; **not passed H**. | Real atomic visibility of Snapshot and deletions, crash/failure injection, concurrent acceptance/reassociation. |
| I01 | Frozen start/timeout values and simulated delay retain the original numeric limit. | Gate captures normalized Core-entry start before every Core check/async operation, excludes only prior external authentication/parsing, includes pre-Timeout resolution, and proves final dispatch barrier. |
| I02 | Exact Desk/Office formulas, 1261/2009/2010 and rational/overflow/strict-equality cases corroborated. | Authenticated timing context, same Gate epoch, qualified physical rates/capture and serialized sampling-to-Admission/forward uncertainty. |
| I03–I05 | Refusal/data/evidence structures and numeric expiry tested; no Wire executor/cancellation behavior claimed. | Actual load expiry and nondispatch, timely Admission followed by late confirmation, current authority during execution initiation, deletion/revocation/effect races. |
| I06–I09 | checkResult corroborates original-attempt bindings and Desk cross-fields; preserves Resource attribution and Office assertion separately. | Four response observations, lost delivery, bounded result-only lifecycle, authenticated same-Office reconnect, account/deadline checks, honest-source policy and terminal refusal/sole-forward conflict. |
| O01–O02 | Source/certainty and separate windows implemented; initial Desk sequence policy and independent windows are covered by supplied-input and real signed tests. Errors are sanitized in reviewed code/tests. | Actual disable/drop/backpressure invariance, independent settings and secret-sentinel inspection of runtime logs/storage. Metadata is not automatically safe. |
| P01–P03 | Preparation shapes/context/session/time arithmetic corroborated. | Real cold/warm/missing-session SSE/frame/POST flow, expected installation, Confirm ordering, no arguments/preparation execution and sole dispatch/forward. |
| P04–P06 | Original-limit equality/expiry, absent evidence and bad context/epoch refusal corroborated. | Late readiness/handshake, session/Gate epoch loss, once-only ready POST, held-request/SSE-response ordering, suspension and sampling-to-forward bound. |
| P07–P10 | Required correlation/evidence vocabulary and original-result distinction implemented. | Before/during/after handoff fault injection, actual positive nondispatch versus uncertainty, Office refusal race, reconnect during preparation versus after dispatch, stale labels/CSRF/Last-Event-ID/uncertain POST without retry. |
| P11–P13 | Independent explicit context comparisons reject substitutions. | Real concurrent cold waiters and 64 callbacks, shared technical load without shared authority, independent budgets, deletion/reassociation/Permission final barriers and two-account frame/stream isolation. |
| B01–B06 | Fixed communication path/origin/source/channel/query and administration comparisons corroborated with supplied facts. | Real Human Session/CSRF/TLS/attachment replacement, WindowProxy navigation/opaque origins, account/storage partitions, EventSource faults, direct POST versus mere 2xx, independent offline-peer administration. No full browser row passed. |
| V01 | cv/lv dispatch and unsupported profiles reject independently at package boundaries. | Actual lv2 discovery over cv1 relay, cv2 rejection, bounded hints without inferred endpoint compatibility or nonexecution. |

The 38 preparation traces and 29 semantic predicates were reviewed as reference expectations and allocated to these owners; they were **not executed as a replacement host engine** or counted as H/X. The package has no transport/executor to which those symbolic events could constitute real conformance. UI, OAuth2/MCP adapters, persistence backend, transport servers, key custody and a universal recovery service remain outside this library's current scope. Browser/CSP qualification remains open rather than a proven supported configuration.

## Integration Readiness

The public producer/Direct contracts, structural codecs, derivations, replay calculations, Snapshot comparison and exact numerical time APIs are concrete and reviewable. They can anchor host design and focused integration tests. They should not yet be approved as a qualified common runtime baseline because A1-01 requires correction.

Host handoff obligations are explicit:

1. Gate/Desk select trusted routing, pinned/proposed keys and live pending/session state; verify Person approval and current account/relationship/Operator Permissions/Grants under their owners. Structural `VerifiedLogical` typing or a signature never supplies that truth.
2. Serialize allocation, replay reservation and logical handoff with invalidation across actual workers/tabs. Consume authenticated logical refusals; never reset/merge/reconstruct lost replay state under the same session.
3. Gate authenticates transport/Human Session/CSRF and current Office associations; Office checks real WindowProxy/origin/channel/Desk installation and retains exact relay bytes. Reattachment proves continuity of the same original Office, not replacement ownership.
4. Gate applies full qualified Snapshot and omitted-Code Permission deletion atomically and rechecks current association/revision at effect. Desk owns current granted-only publication and revision production/exhaustion.
5. Gate captures the authoritative start at normalized Core entry and preserves frozen request fields/hash/route. Gate and Office each consume their sole handoff attempt before a potentially delivering call; an uncertain/throwing call cannot be retried.
6. Desk and Office qualify local epochs, rates, capture and sample-to-effect bounds, including suspension/restart; sample at the serialized decision. Numerical success is not current authorization or proof of a physical clock.
7. Gate keeps only bounded original-result verification context, applies account/deadline gates and source-owned evidence policy, and preserves uncertainty when forward/nonforward evidence conflicts. No callback, timeout, ready response, 2xx or missing observation proves nonexecution by itself.
8. Actual host/cross-package/browser qualification must supply the H/X/R evidence above, including independent endpoint exchange. Two hosts using this same package are not independent crypto/protocol implementations.

These are requirements for the existing owners, not proposals to move their mutable state, transactions, retries, transport or authority into Wire.

## Recommended Corrections

1. **Blocking — A1-01:** define and enforce the reviewed weak-key/provider qualification correction while preserving the Node 24 requirement; reproduce both payloads and reject across minimum/current runtimes. Broaden provider/whole-Security negative tests. Do not claim C06 passes from availability or an unrelated invalid-point example.
2. **P2 follow-up — A1-02:** avoid repeated meta-validation of the identical target inside one Definition call. Assert bounded collaborator call count and preserve malformed/unsupported-reference results with a real regression; no general caching framework.
3. **Non-blocking — A1-03:** separately authorize correction of the protected README, routing AGENTS and obsolete declaration comment; keep all normative ownership and runtime-scope limits.
4. After the blocking correction, independently rerun the original commands and focused reproducers, then proceed with actual Gate Core/Gate API/Desk integration and the explicit H/X/R gates. No arbitrary new Wire capability, extra DI, dependency, background retry or protocol revision is justified by this audit.

Unverified risks/hypotheses are kept separate: untested browsers/providers may differ on other Ed25519 edge encodings; a browser bundler/CSP may not support the selected Ajv initialization; real suspension/rollback/concurrency/transport races may violate the required host invariants. This audit neither confirms those as additional library defects nor claims they are safe. They require the specific runtime/owner experiments already allocated above. No issue was filed, npm package published, neighbor modified, or runtime defect silently fixed.

## Final Audit Verdict

**NOT READY — CORRECTIONS REQUIRED.**

A1-01 contradicts minimum/current provider agreement and intended proof of possession, with executable evidence against the unchanged implementation. A1-02 is an additional measured resource-cost limitation; A1-03 is protected documentation debt. Green 870-test runs, working installed consumers and the architect-supplied earlier acceptance do not remove these contradictions.

The next step is a bounded corrective iteration for the P1 finding, followed by independent verification and host integration. Full PDE Network v3 conformance remains unproven until the real H/X/R obligations are met. Acceptance of this audit itself remains the architect's decision.
