# Logical Codec Increment 1: Session and Trust

- Date: 2026-10-19.
- Repository: flancer32/pde-wire, existing main, initially clean and tracking origin/main.
- Initial Wire HEAD: b27b0692772b12532895bc3c91f6bc8edbdbe5b3.
- Normative HEAD: 5f7dc8d51309eee92310883ad39f1bf4b96e566d, unchanged and clean.
- Delivery authorization: the explicit Logical Increment 1 task permits normal commit/push to main; no npm publication.

## Implemented Contract

The existing @flancer32/pde-wire/codec subpath adds named producers decodeLogical
and encodeLogical. Their synchronous products accept {bytes,limits} and
{message,limits}, returning SupportedLogicalMessage and caller-owned Uint8Array.
Public identifiers are Pde_Wire_Codec__decodeLogical$ and
Pde_Wire_Codec__encodeLogical$. Export-scoped frozen metadata injects Raw$/Logical
for decode and only Logical for encode. No new public subpath or production dependency.
The package root remains type-only.

Internal/Logical implements exactly these reviewed closed $defs:

| Kind | Exact required fields |
| --- | --- |
| session.hello | kind, lv, gate, account, desk, attempt, mode, establishment, g1Ms, priorAuthorization, gateKey, deskKey, gateNonce |
| session.challenge | kind, lv, gate, account, desk, attempt, helloHash, deskKey, deskNonce, d2Ms, d3Ms |
| session.confirm | kind, lv, gate, account, desk, attempt, helloHash, challengeHash, g4Ms |
| trust.acceptance | kind, lv, gate, account, desk, session, seq, authorization, establishment, authorizationNonce, helloHash, challengeHash, confirmHash, initialGrants, approvalHash |

Hello mode/new requires Digest establishment, null priorAuthorization/deskKey;
continue requires Digest establishment/deskKey and nullable Digest priorAuthorization;
existing requires null establishment and Digest priorAuthorization/deskKey.
The independent actual-schema oracle covers all 24 mode/nullability combinations,
with four valid combinations. Nullable continuation is preserved without owner-state claims.

Digest/JWK x: exactly 43 ASCII base64url characters and zero low two final sextet bits.
UUID: canonical lowercase 8-4-4-4-12, without version/variant restriction.
Public JWK: exactly kty:OKP, crv:Ed25519, x:Digest; private/extension fields reject.
Millis: unsigned safe integer; exact fraction/exponent integral forms are accepted,
while fractions that round into integers and unsafe exact integers reject lexically.
Counter: canonical decimal string, digit/length checked before BigInt comparison to
18446744073709551615n; numeric JavaScript values, leading zeros and overflow reject.
Codes: ASCII lower-case snake_case alphabet, max32; initialGrants must be strictly
increasing by ASCII comparison, with no duplicates, sorting or deduplication. Empty is valid.

Raw parses incoming bytes once. A narrow fourth internal signedIntegerFields option
selects root lv, preserving negative integer-version UNSUPPORTED dispatch like
Communication. Existing unsigned selectors handle g1Ms/d2Ms/d3Ms/g4Ms. The number
classifier, default Resource fractional policy and Communication policy are unchanged.
This avoids a global all-number integer assumption for future Resource-bearing kinds.
Root selectors include escaped-equivalent names and never select nested Resource data.

Encode reads own descriptors, checks closed inventories/prototypes/scalars/conditionals,
and exact byte/token/depth limits before output copying. Array length lower bounds
reject impossible ceilings before ownKeys. Fresh frozen null-prototype records and
ordinary frozen arrays reach JSON.stringify; caller getters/toJSON never execute.
No cycles, hidden/symbol/extra members or custom prototypes are accepted.
Decode returns detached deeply immutable values. There is no input mutation or JCS.
Fixed bounded INVALID_INPUT/MALFORMED/UNSUPPORTED/LIMIT_EXCEEDED errors expose no data/cause.
Unknown kinds and safe integer versions fail closed, with no fallback or owner handling.

Public declarations add the four actual interfaces, PublicJwk, Counter, the explicitly
partial SupportedLogicalMessage and distinct callable/producer types. Hello's interface
lists all required readonly fields; conditional combinations are enforced at runtime.
No full LogicalMessage, VerifiedLogical or future-kind placeholder is exported.

## Authority, Provenance and Ambiguities

Read the upstream skill, Wire encoding/security/conformance sources and the Trust
Establishment contract. Schemas own shapes; prose owns canonical encodings, uint64
maximum and context rules. Exact source artifacts remain unchanged; the existing
manifest pins repository, source commit/path, destination, license and SHA-256:

- schemas.json: 5bc4eb55221cdd3360dcf253328fd8c47f8e0e019647a2b6bb6c4251ced78b43.
- examples.json: ccaf62975e65106ce7780cbe9d8f02b4c395d18f33852aad58bf1739418a67ed.
- definition-vectors.json: e8a0deb413945b06f8e4f46ea95cab96cfc3356738d64478d44cb972ed045ca4.

All three hashes and complete bytes match the unchanged sibling sources. All four
exact examples are decoded, encoded and round-tripped. Integration compiles the actual
vendored $defs with the already installed Ajv as a test-only independent oracle;
production uses fixed checks. Schema acceptance alone does not prove prose constraints.

The known nonnormative Acceptance example has seq:"1", while
wire-v1-security.md requires Desk seq=0 for new Trust Acceptance. The example remains
unchanged; Codec accepts canonical uint64 domain only. Future authenticated Security/
Rules and owner processing must enforce sequence zero in the appropriate live context.
The requested empty-Grants negative coverage cannot mean unconditional rejection:
the normative schema and exact example allow empty. Empty is tested positively;
duplicates, unsorted and invalid Codes reject. No other normative conflict was found.

There is no JWS/header handling, signing/verification, thumbprint/key-possession check,
transcript/session/authorization derivation, approval, replay, allocation, live handshake,
role provenance, time correlation/continuity, storage, transport or network effect.
Structural trust.acceptance is never authenticated approval. lv and cv are independent.
The remaining eight logical kinds are UNSUPPORTED: snapshot.revision/publish/accepted,
invocation.request/result, relationship.status, gate.observation and desk.observation.

## Executed Verification

Environment: Node v24.11.0, npm 11.19.1, TypeScript 5.9.3; exact floor binary v24.0.0
at /tmp/pde-wire-audit-node24/node_modules/node/bin/node. Commands ran from pde-wire.

| Command | Actual outcome |
| --- | --- |
| npm ci --cache /tmp/pde-wire-definition-npm-cache | exit0; 10 packages added; 0 vulnerabilities |
| npm_config_cache=/tmp/pde-wire-definition-npm-cache PDE_WIRE_MIN_NODE=/tmp/pde-wire-audit-node24/node_modules/node/bin/node npm test | exit0; 189 unit + 199 integration + 1 package = 389 pass, 0 fail/skip |
| PATH=/tmp/pde-wire-audit-node24/node_modules/node/bin:$PATH npm_config_cache=/tmp/pde-wire-definition-npm-cache npm test | exit0; same 389 pass, 0 fail/skip, entire suite on Node24.0.0 |
| npm run typecheck | exit0, strict production checking |
| npm_config_cache=/tmp/pde-wire-definition-npm-cache npm pack --dry-run --json | exit0; 14 files, 23929 packed bytes, 92805 unpacked bytes |
| teqfw-platform . | exit0; valid:true, no violations; mirrored Logical unit module, no exclusions |
| teqfw-esm-validator src --profile type-regular | exit0; valid:true, no violations |
| adsm-ctx validate | exit0; 0 errors, 15 anchor-not-validated warnings; every local anchor independently checked against actual target headings |
| git diff --check | exit0 |

The historical 334 tests remain, with only the authorized existing export-inventory
assertions widened. New coverage adds 14 unit and 41 integration tests. Existing
Communication/Definition/Schema production code and Definition fixtures are unchanged.
Logical cases include all terminal sextets in every Digest role, UUID textual nibbles,
JWK negatives, field inventory/types, raw BOM/UTF-8/duplicate/surrogate/grammar failures,
Millis rounding/exponent boundaries, Counter maximum/overflow, ASCII Grants, hooks/
prototypes/special keys/cycles, exact resource limits, detachment and nonmutation.
Controlled ownKeys instrumentation proves maximum-length sparse Grants reject before
enumeration; it is not an allocation stress test or timing-based oracle.

The actual tarball is installed into an independent temporary host with TeqFW DI,
without either checkout or source links. Its exact inventory, /codec producer exports,
four-kind runtime positives/negatives, private-path rejection, unchanged existing
capabilities and Node24.0.0 execution pass. Independent NodeNext compilation uses
strict:true, allowJs:false, checkJs:false, skipLibCheck:false and types:[], with
exactOptionalPropertyTypes both off/on. No source analysis bypass is used.

Initial sandbox runs could not spawn npm/Node children (EPERM), yielding an empty
pack subprocess output. The full suites and ESM CLI then ran successfully with
sandbox escalation; no tests were skipped or weakened. An initial new-test data
mistake treated valid numeric Millis as wrong types and nullable Digests as invalid;
it was corrected against the actual schema oracle. The ESM validator required
ReadonlyArray<string> JSDoc instead of readonly string[]; final source passes.
Run logs: /tmp/pde-logical-full.log, /tmp/pde-logical-minimum.log,
/tmp/pde-logical-adsm.log and /tmp/pde-logical-pack.json.

## Changed Files

```text
codec.d.mts
types.d.ts
src/Codec.mjs
src/Internal/Logical.mjs
src/Internal/Raw.mjs
test/LogicalFixtures.mjs
test/unit/Codec.test.mjs
test/unit/Internal/Logical.test.mjs
test/unit/Internal/Raw.test.mjs
test/integration/codec.test.mjs
test/integration/logical.test.mjs
test/package/artifact.test.mjs
test/package/consumer.mjs
test/package/consumer.mts
ctx/docs/architecture/decisions.md
ctx/docs/code/codec.md
ctx/docs/code/contracts.md
ctx/docs/code/di.md
ctx/docs/code/overview.md
ctx/docs/code/raw.md
ctx/docs/code/testing.md
ctx/docs/verification/product/wire-conformance.md
ctx/agent/2026-10-19-logical-session-trust.md
```

Protected root files, package metadata/lockfile, normative artifacts, test Composition
Root and sibling repositories are unchanged. Full diff/inventory is reviewed before
normal main commit/push. No npm publication or force push is authorized/performed.

## Acceptance Recommendation and Limits

Accept this bounded four-kind structural increment after normal delivery. It is ready
for independent review of exact field/scalar/limit/error contracts. A subsequent
bounded increment can add the eight remaining structures, retaining arbitrary Resource
JSON numbers and complete Definition preservation. Do not promote this partial union
to full lv:1 or conflate Codec success with authenticated Security/Rules/host evidence.

Limits bound wire bytes/depth/tokens, not all heap use or wall time; own-key enumeration
allocates. Hostile Proxies/compromised intrinsics are outside the trusted local caller
model. Browser/CSP/provider/physical-clock/runtime authority qualification remains open;
existing recursive Ajv Definition meta-validation is untouched. No full Wire conformance,
cryptographic audit, interoperability or release/publication readiness is claimed.
