# Logical Codec Increment 2: Complete Structural lv:1

- Date: 2026-10-19.
- Repository: flancer32/pde-wire, existing main, initially clean and tracking origin/main.
- Initial Wire HEAD: 33a4f8c05cf3cdaa7fd61873fd5b2d4ceb4a6807.
- Normative local and authenticated remote main: 5f7dc8d51309eee92310883ad39f1bf4b96e566d.
- Authorization: the explicit completion task permits implementation, normal commit and push on main; no npm publication.
- Final commit identity is reported in the delivery response; this report is part of that commit.

## Delivered Public Contract

The existing /codec producers decodeLogical and encodeLogical keep their synchronous
products {bytes,limits} -> SupportedLogicalMessage and {message,limits} -> Uint8Array.
Identifiers remain Pde_Wire_Codec__decodeLogical$ and Pde_Wire_Codec__encodeLogical$.
The root stays type-only and no new runtime subpath/dependency/compilation is introduced.
All source remains native .mjs with @ts-check, JSDoc and declaration-only TypeScript.

SupportedLogicalMessage now covers exactly all twelve normative lv:1 kinds:

1. session.hello
2. session.challenge
3. session.confirm
4. trust.acceptance
5. snapshot.revision
6. snapshot.publish
7. snapshot.accepted
8. invocation.request
9. invocation.result
10. relationship.status
11. gate.observation
12. desk.observation

The [Logical contract](../docs/code/logical.md) records every required/optional field,
closed nested object, canonical scalar, conditional and evidence boundary. Existing
four-kind behavior and all 22 Communication kinds remain regression-qualified.
Readonly declarations add the eight kinds, Snapshot, Operation, OperatorMetadata and
Evidence, reusing Route/OperationDefinition. Snapshot revision/hash null pairs and
Invocation outcome/data/evidence requirements use discriminated unions. Hello's
existing required-field interface remains; its condition matrix is enforced at runtime.

## Snapshot and Definition Qualification

Snapshot/Operation/Definition wrappers are closed. Operations may be empty; Codes
must be strictly ascending ASCII and unique. No sorting, deduplication or repair.
Optional Timeout preserves absence; zero and maximum safe integer are accepted.
Revision uses canonical uint64 text; nullable revision requires accepted/null hash,
while nonnull revision requires a Digest. Codec never invents authenticated signer roles.

The existing iterative Definition detacher was extracted verbatim into Internal/Json;
byte comparison with the initial source confirms no behavior change in that routine.
Definition qualification is exposed as a private injected named producer accepting
already detached trusted JSON. Public checkDefinition still detaches its input first
and retains its exact output/support/issues contract. Logical detaches the entire
message once and qualifies each Operation Definition once, without another graph copy.
A collaborator-double test verifies the exact detached Definition identity and call count.

Baseline input/output schemas receive the existing real Draft 2020-12 meta-validation,
URI/reference/dialect/vocabulary qualification. Foreign formats, unknown extensions
and valid translator-required semantics remain complete. All Definition arrays retain
order, including constraints/annotations/extensions. There is no external fetching,
argument validation, translator/MCP projection, contentHash calculation, revision-state
comparison, Snapshot application, Permission effect or acknowledgment authority.

## Invocation, Evidence and Observation

Invocation Route, Operator and Evidence are closed. Operator name omission stays
omission; empty/Unicode names are valid. Arguments and present result data retain
arbitrary supported I-JSON, fractions, protocol-like nested names, special own keys,
array order and unknown Resource properties. Data:null is present; missing data stays
absent. Success requires data. Not-executed requires desk/none. Unknown forbids none.
Execution-error permits optional data and possible/confirmed/unknown effects, or none
only with explicit Desk origin, per wire-v1.md's normative cross-field paragraph.

The unchanged success example uses gate/example/none with {value:7}. It passes the
published schema and structural Codec. The requirement for Desk-owned success is
not proven by these unsigned fields; no invented success-origin restriction is imposed.
Authenticated Desk attribution, signature provenance and actual execution truth remain
Security/Rules/owner work. The prose-only execution-error/none rule supplements a
schema that omits that condition; it is not a schema requirement to accept such an
invalid claim. No normative contradiction or fixture edit is necessary.

Relationship recognized must equal true. Both Observations allow open stage and
optional classification strings (including empty/Unicode), exact certainty values
and safe unsigned timeMs. No invented stage taxonomy, cross-epoch clock comparison,
replay allocation or execution/delivery inference follows structural success.

## Scoped Numeric Evidence and Safe Resource Processing

Raw's existing scanner adds a fifth internal boolean snapshotTimeouts option.
Fixed container states track only root object -> snapshot object -> operations array
-> direct Operation object. Decoded member names defeat escaped-equivalent bypasses.
Only numeric timeoutMs in that exact scope acquires exact unsigned integer policy.
Root Millis selectors also cover startMs/timeoutMs/timeMs; signed root lv preserves
unsupported-version dispatch. Default Raw and all Communication numeric policies
remain unchanged. No second parser, AST or generic selector framework is added.

Tests reject protocol lexemes 1.00000000000000001, 9007199254740993,
9007199254740991.1 and 1e-4000, including escaped names and later array elements.
Misleading Resource paths, dotted names, nested arrays and Definition documents
retain established binary64 rounding/underflow/fraction behavior where permitted.
Exact integral decimal/exponent tokens and negative zero remain valid integers.

Decode invokes strict Raw once. Descriptor-only iterative detachment validates the
complete output graph, rejects hooks/accessors/cycles/custom prototypes/non-I-JSON/
malformed Unicode and safely preserves own __proto__/constructor members. Arrays are
genuine dense ordinary arrays. Output is detached and deeply frozen; shared acyclic
input subtrees become independent output subtrees. Caller values are never mutated.

The shared walker charges entire-message compact UTF-8 bytes, lexical tokens and
container depth. Equality passes; one-unit-below ceilings fail. Conservative length
lower bounds reject impossible arrays before ownKeys and wide objects before member
descriptors. Output containers/tasks are allocated incrementally under these charges.
Logical encoding uses a small iterative serializer of the already validated graph,
with native scalar escaping only, then checks actual UTF-8 byte size. Deep Resource
arrays at depth 12000 round-trip without native stringify recursion. No unbounded
extra graph, reparse or native cause/data leakage is introduced.

Internal Logical is now an injected producer rather than a dependency-free namespace:
Logical$ injects Json and Definition__qualify$; Logical encode also injects Json.
Public producer/product identifiers and callable arguments remain unchanged.
The single test Composition Root remains byte-identical. No manual production graph.

## Normative Provenance

Read the upstream skill, Wire encoding/security/conformance, Snapshot/Operation Exposure
and Invocation contracts. Authority remains Skeleton -> Contracts -> Components ->
Implementation -> Experience. Exact licensed source copies and manifest remain unchanged:

- schemas.json: 5bc4eb55221cdd3360dcf253328fd8c47f8e0e019647a2b6bb6c4251ced78b43.
- examples.json: ccaf62975e65106ce7780cbe9d8f02b4c395d18f33852aad58bf1739418a67ed.
- definition-vectors.json: e8a0deb413945b06f8e4f46ea95cab96cfc3356738d64478d44cb972ed045ca4.

Every destination's complete bytes and SHA-256 were compared with its sibling source.
All twelve unchanged examples run through real Raw/Codec DI and an independent Ajv
oracle compiled from the actual source $defs. Required/optional/closed inventories,
Snapshot nullability and all outcome/origin/effects/data-presence combinations are
schema-derived; pad bits, uint64, Code ordering and explicit Desk error/no-effects
requirements are tested separately from schema prefilters. The old Acceptance seq:1
example still proves only uint64 structure; context-correct Desk seq=0 remains future.
All sixteen original Definition fixtures and previous tests remain intact.

## Executed Verification

Environment: Node v24.11.0, npm 11.19.1, TypeScript 5.9.3; actual floor binary
/tmp/pde-wire-audit-node24/node_modules/node/bin/node reports v24.0.0.
Commands run from pde-wire; the final complete runs have no skipped tests.

| Command | Exit / result |
| --- | --- |
| npm ci --cache /tmp/pde-wire-definition-npm-cache | 0; 10 packages added, 0 vulnerabilities |
| npm_config_cache=/tmp/pde-wire-definition-npm-cache PDE_WIRE_MIN_NODE=/tmp/pde-wire-audit-node24/node_modules/node/bin/node npm test | 0; 195 unit + 232 integration + 1 package = 428 pass, 0 fail/skip |
| PATH=/tmp/pde-wire-audit-node24/node_modules/node/bin:$PATH npm_config_cache=/tmp/pde-wire-definition-npm-cache npm test | 0; all 428 pass on actual Node24.0.0 |
| npm run typecheck | 0; strict tsc --noEmit |
| npm_config_cache=/tmp/pde-wire-definition-npm-cache npm pack --dry-run --json | 0; 15 files; 27091 packed / 107798 unpacked bytes |
| teqfw-platform . | 0; valid:true, no violations/exclusions |
| teqfw-esm-validator src --profile type-regular | 0; valid:true, no violations |
| adsm-ctx validate | 0; 0 errors, 19 anchor-not-validated warnings; all 20 local anchors independently checked against actual headings |
| git diff --check | 0 |

The 389-test historical baseline is retained; 6 unit and 33 integration tests are
added. Each matrix test exercises multiple cases; counts above are actual runner totals.
The real tarball installs into an independent temporary consumer with actual TeqFW DI,
without sibling checkout/private source imports or links. It runs all twelve examples,
nested Resources/Definitions, conditions, numeric negatives and exact ceilings on
24.11.0 and 24.0.0. Existing Raw/22-kind Communication/Definition consumer checks
remain. Strict NodeNext noEmit passes with exactOptionalPropertyTypes off and on.
The root runtime and private paths remain closed, and the exact tarball inventory is
asserted; the sole additional production file is Internal/Json.mjs.

Early new-test runs found a malformed handwritten Resource JSON string and duplicate
new consumer variable names; these test defects were corrected, then complete suites
reran. The ESM CLI rejected shorthand string[] in one JSDoc and passed after the
Array<string> spelling. Initial sandbox runner output collapsed file failures; explicit
TAP/no-isolation diagnosed them, while final normal npm test used ordinary isolation
with approved escalation for subprocess/npm install access. No test was skipped or
weakened to hide a regression. No automatic-approval rejection occurred.

Final logs: /tmp/pde-completion-final24.log, /tmp/pde-completion-floor.log,
/tmp/pde-completion-pack.json and /tmp/pde-completion-adsm.log.

## Exact Changed-File Inventory

29 files, including this report:

```text
codec.d.mts
ctx/agent/2026-10-19-logical-completion.md
ctx/docs/architecture/decisions.md
ctx/docs/code/codec.md
ctx/docs/code/contracts.md
ctx/docs/code/definition.md
ctx/docs/code/di.md
ctx/docs/code/logical.md
ctx/docs/code/overview.md
ctx/docs/code/raw.md
ctx/docs/code/testing.md
ctx/docs/verification/product/wire-conformance.md
src/Codec.mjs
src/Internal/Definition.mjs
src/Internal/Json.mjs
src/Internal/Logical.mjs
src/Internal/Raw.mjs
test/LogicalFixtures.mjs
test/integration/codec.test.mjs
test/integration/logical-completion.test.mjs
test/integration/logical.test.mjs
test/package/artifact.test.mjs
test/package/consumer.mjs
test/package/consumer.mts
test/unit/Codec.test.mjs
test/unit/Internal/Json.test.mjs
test/unit/Internal/Logical.test.mjs
test/unit/Internal/Raw.test.mjs
types.d.ts
```

Package metadata/lockfile, protected root files, all normative artifacts/fixtures,
Communication/Schema source and test Composition Root are unchanged. Siblings remain
read-only and clean. Review inventory/diffs and recheck upstream immediately before
normal commit/push. No force push, npm publication or host/network runtime is included.

## Independent Audit Recommendation and Limits

Recommend a final independent structural Logical Codec audit against the twelve
source $defs plus prose, focusing on scoped numeric evidence, complete Definition
qualification, safe arbitrary Resource handling, conditional result claims and exact
limits. This implementation is ready for that audit; this report does not constitute
an independent security review or full Wire v1 conformance.

No remaining implementation requirement in this bounded increment is intentionally
left unverified. Security/Crypto/Rules, authenticated endpoint/source attribution,
JWS/protected headers, hashing/JCS, replay, clocks/admission, owner-state consistency,
Permission changes, actual Resource execution, MCP projection, browser/independent
endpoint interoperability and publication/release readiness remain excluded.
Hostile Proxies/modified intrinsics are outside the trusted local caller model.
Own-key enumeration allocates; caller ceilings do not guarantee total-process heap
or wall time. Ajv's existing recursive meta-validation stack boundary still yields
bounded LIMIT_EXCEEDED rather than promising every caller-permitted schema depth.
