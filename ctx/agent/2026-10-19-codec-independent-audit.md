# Wire v1 Structural Foundation: Independent Acceptance Audit

- Audit date: 2026-10-19, UTC.
- Audited implementation: **21a44cae7b5bf126c468b1d397e519460b19c128**.
- Normative source: [pde-skill 5f7dc8d51309eee92310883ad39f1bf4b96e566d](https://github.com/flancer32/pde-skill/tree/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill).
- Scope: the complete implemented Raw, Communication, Logical, Definition, public declarations, DI and npm foundation.
- Mode: audit only; no production, declaration, dependency, fixture or normative-source repair.

**Verdict: REWORK REQUIRED.** One MAJOR qualification defect remains. Correct A01 and re-verify its original expectations before accepting this foundation for Security/Crypto/Rules development. The two MINOR findings should accompany that small corrective task. The passing project suite does not cover A01 or A02.

| Severity | Count | IDs |
| --- | ---: | --- |
| BLOCKER | 0 | — |
| MAJOR | 1 | A01 |
| MINOR | 2 | A02, A03 |
| NOTE | 3 | N01–N03 |

The independent suite ran 5,580 bounded cases in each of three environments. Each run produced **5,573 passes and seven failed expectations**, representing six reproductions of A01 and one of A02. These failures remain visible; this audit did not repair them or change their expected outcomes to obtain a green result.

## Baseline, Authority and Change Boundary

Both repositories started clean on `main`. Local Git inspection and authenticated `gh api repos/flancer32/<repository>/commits/main --jq .sha` independently returned:

| Repository | Local and remote main |
| --- | --- |
| pde-wire | `21a44cae7b5bf126c468b1d397e519460b19c128` |
| pde-skill | `5f7dc8d51309eee92310883ad39f1bf4b96e566d` |

`git fetch origin` and `git merge --ff-only origin/main` in pde-wire reported that it was already current. Repeated remote queries during the audit returned the same revisions. The separate shared-JSON diagnostic correction is delivered in the audited implementation: Logical calls the detacher with its internal boolean context; the default remains Definition. Its presence was verified in actual source and tests, not inferred from the assignment.

Read root/context instructions, project conventions, the installed `teqfw-platform`, `teqfw-esm-validator` and `adsm-ctx` skills, package contracts, historical increment/stabilization reports and current production sources. Historical reports supplied leads and limitations, not acceptance authority.

Authority remains Skeleton → Contracts → Components → Implementation → Experience. The reviewed normative material includes the upstream skill, concepts/responsibilities/authority, Operation Discovery & Exposure and Invocation & Execution contracts, relevant Gate/Desk/Office responsibilities, Wire v1 encoding/security/browser/conformance documents, original schemas, examples, Definition vectors and unsigned payloads from all fourteen crypto records. Schemas own shapes; normative prose adds rules; examples do not override either. Security, authenticated state, authorization, clocks and execution remain future owner obligations.

All sibling repositories were read-only. Only this report is intended for commit. Temporary harnesses, logs, the extra consumer and its tarball are under `/tmp`, outside the repository. No npm publication was performed.

## Method and Independent Oracles

1. **Static review:** read all seven production modules, all public declarations/exports, package metadata, compiler configuration and the actual test Composition Root. Followed parsing, dispatch, detachment, schema qualification, resource accounting, serialization and all producer dependencies. Reviewed current tests and historical decisions for coverage gaps.
2. **Black-box execution:** resolved real public products using the unchanged `test/Composition.mjs`, actual TeqFW Container/namespace discovery and real npm dependencies. No substitutions, mock validators or alternative codec implementations were supplied. Repeated the audit against a normally installed tarball with its own unchanged copy of the Composition Root and installed DI.
3. **Specification oracles:** compiled the original sibling `schemas.json` with Ajv rather than using the repository's finite Communication test evaluator; used a separately derived exact BigInt rational oracle for number tokens; measured actual compact JSON with a character-state token/depth counter and UTF-8 encoding; compared iterative serialization to native compact JSON on a deterministic supported corpus. Python `jsonschema 4.10.3` provided an additional independent Draft 2020-12 meta-schema engine. Normative prose was reviewed separately, which exposed A01 despite agreement between meta-schema engines.

The Python corpus has 588 keyword/value cases: 587 direct meta-validation comparisons and one independently classified invalid ECMAScript regex (`pattern:"["`). Python's default meta-check does not assert regex syntax; Wire's documented additional syntax check correctly rejects that case. This is not an implementation discrepancy. An initially mislabeled Raw negative containing a nested operations array was also corrected in the harness: it is valid JSON and Raw must preserve its Resource fraction, although a Logical Snapshot validator rejects that message shape.

The final temporary harness is `/tmp/pde-wire-independent-audit.mjs` (SHA-256 `6433ea07b0cddf8efae6694c922f34b56e8b3db67a290e817abce3350f169207`; source, installed-host and minimum-runtime commands below). It reads original normative data only as audit oracles; installed production code has no sibling dependency. The Python oracle data is `/tmp/pde-independent-python-meta.json`. Reproducers for every actionable finding are included in this report so they do not depend on retaining those temporary files.

No random timing, unbounded allocation, memory-exhaustion experiment, signature oracle shortcut or replacement production subject was used. Generated JSON uses a fixed LCG seed `0x14a5`, maximum generated depth four and at most four children; separate deep/wide cases have explicit bounds.

## Implemented Capability Inventory

| Capability | Actual implementation and boundary |
| --- | --- |
| Raw JSON | Strict ordinary Uint8Array/UTF-8/JSON boundary; decoded duplicate names, Unicode and original numeric lexemes; explicit byte/depth/token ceilings; detached deeply frozen values. A02 affects one invalid local byte argument. |
| Communication | Exactly all 22 normative `cv:1` kinds, closed nested records, scalars, conditional fields and safe outbound encoding. JWS remains an opaque lexical string. |
| Logical | Exactly all 12 normative `lv:1` kinds, unsigned structure, protocol scalar policies, complete Resource values and embedded Definition qualification. A01 propagates through Snapshot publication. |
| Definition | Complete immutable wrapper preservation, real fixed Draft 2020-12 meta-validation, reference/support qualification and explicit translator-required results. Core vocabulary placement is incomplete: A01. |
| API/DI/types | Five public named producers plus `__deps__`; type-only package root; native `.mjs`; actual TeqFW products; readonly declaration-only TypeScript. No Security/Crypto/Rules runtime facade. |
| npm | Fifteen-file native-source artifact, real Ajv dependencies, independently installable on Node 24.0.0 and 24.11.0; no build/transpilation step. Packaged README content is stale: A03. |

The exact Communication inventory is: `channel.hello`, `channel.ready`, `channel.identity.query`, `channel.identity`; `office.connected`, `office.attach`, `office.attached`, `office.registry.query`, `office.registry`, `office.signout`, `office.signedout`; `gate.transit`, `office.transit`, `channel.transit`; `gate.prepare`, `office.prepared`, `gate.prepared`; `office.not-forwarded`, `office.observation`, `communication.unsupported`, `admin.request`, `admin.evidence`.

The exact Logical inventory is: `session.hello`, `session.challenge`, `session.confirm`, `trust.acceptance`; `snapshot.revision`, `snapshot.publish`, `snapshot.accepted`; `invocation.request`, `invocation.result`; `relationship.status`, `gate.observation`, `desk.observation`.

Every original example was accepted by the full normative union and exactly one concrete member, then round-tripped through the real codec. The additional fourteen unsigned crypto-vector payloads also passed shape validation and real Logical round trips. Their signatures, transcript hashes and authenticated sequence meanings were not qualified by that experiment.

## Normative Traceability Matrix

| Requirement / authority | Production path | Independent evidence and assessment |
| --- | --- | --- |
| Wire encoding; W03/W04 byte/lexical subset | Raw.parse; Codec decoders | Fatal UTF-8/BOM, grammar, decoded duplicates, escapes, surrogates, number grammar/ranges, limits and immutability reviewed/executed. A02 violates the local invalid-input error contract. Unsigned probes do not close signed W03. |
| Exact CommunicationMessage union; W01/W02 structural subset | Communication.validate | All 22 kinds; 3,138 root mutation cases across all 34 kinds; nested-record and full-union oracles. No reproduced shape mismatch. |
| Digest/UUID/Code/Origin/Counter/Millis prose beyond schema | Communication.scalar; Logical scalars; Raw selectors | All 64 Digest final sextets, 15 canonical-origin cases, exact numeric policies and uint64/static checks. UUIDs are not restricted to v4. No signature/identity inference. |
| Preparation/admin prose and schema conditions | Communication.validate | Eight status/session/reason combinations; 16 request optional-field combinations and eight endpoint-operation pairs; route.office association reviewed and existing regressions pass. |
| Security Hello shape/nullability and initial Grants | Logical Session/Trust validator | All 24 mode/nullability combinations; exact JWK closure and sorted/unique initial Grants. Approval and Desk sequence-zero context remain N03. |
| Snapshot ordering, pairs and complete Definition | Logical.validate; Definition qualifier | Strict increasing Codes, no sorting, null pair restrictions, optional Timeout, complete foreign/baseline preservation. Six independent A01 failures include public Definition and both Snapshot directions. |
| Invocation shape and state-independent cross-fields | Logical.validate | 160 outcome/origin/effects/data-presence combinations. Explicit Desk origin required for execution-error/none; not-executed requires desk/none; unknown forbids none; success requires data. Authenticated success is N03. |
| Relationship/Observation | Logical.validate | recognized:true, optional/empty Metadata, Unicode, certainty and unsigned safe time fields. No clock synchronization or authority claim. |
| Complete Definition and Draft 2020-12; D01 checker subset | Definition; Schema | All sixteen original vectors, 24 additional reference/schema cases, 588 meta/regex cases, input/output isolation and immutable preservation. Meta-valid alone is insufficient: A01 remains MAJOR. |
| Safe complete JSON and exact ceilings; W04 subset | Json.detach/stringify; Codec encoders | 112 supported JSON values; 43 ordinary/rich message ceiling cases; 10,000-level Resource graph; cycles/shared subtrees/getters/prototypes/special keys. N01/N02 qualify resource guarantees. |
| Public ESM, DI and declarations | Codec; __deps__; exports; types | Actual source and installed Composition Roots, six exact runtime export names, producer/product identity, strict installed NodeNext with exactOptionalPropertyTypes off/on. No private import leakage or production static imports. |
| Distribution/runtime/provenance | package.json; installed package; manifests | Real tarball/install, current and minimum Node, fixed schema/fixture hashes and licenses. A03 is public-documentation drift. |

These are bounded library observations. They establish no complete W01–W04, D01/D02, crypto, replay, time, browser or host-conformance group.

## Independent Adversarial Results

The same final corpus ran against source on Node 24.11.0, an installed package on Node 24.11.0, and that installed package on actual Node 24.0.0. Each had the same seven failures and no additional discrepancy.

| Group | Cases per environment | Outcome |
| --- | ---: | --- |
| Original normative examples, full union/exclusivity | 34 | Pass |
| Unsigned payloads from original crypto records | 14 | Pass; signatures not tested |
| Root field deletion/type/extra mutations | 3,138 | Pass against original schemas, both directions |
| Exact message byte/token/depth ceilings | 34 | Pass; equality and one-unit-below checks |
| Hello matrix | 24 | Pass |
| OfficePrepared matrix | 8 | Pass |
| Administrative request/evidence matrix | 24 | Pass |
| Closed nested records | 166 | Pass |
| Rich nested exact ceilings | 9 | Pass |
| Digest pad-bit inventory | 64 | Pass |
| Canonical HTTPS origins | 15 | Pass |
| Opaque JWS lexical cases / exact preservation | 6 / 3 | Pass |
| Invocation evidence matrix | 160 | Pass within unsigned scope |
| Exact rational Raw number policies | 876 | Pass |
| Scoped Snapshot Timeout tokens | 132 | Pass |
| Resource scope isolation | 13 | Pass |
| Raw malformed grammar / UTF-8 / Unicode | 8 / 5 / 3 | Pass |
| Long exponents / root exact integers | 6 / 60 | Pass |
| Byte-view brand/local misuse | 5 | Four pass; A02 fails |
| Serializer/native equality and exact limits | 112 | Pass |
| Ownership / call descriptors | 16 / 8 | Pass |
| Bounded wide-object preflight | 3 | Pass within N01 limits |
| Original Definition vectors | 16 | Pass with checker-specific expectations |
| Additional Definition/reference cases | 24 | Pass |
| Independent meta engine / regex supplement | 588 | Pass |
| Normative vocabulary placement | 6 | All fail: A01 |
| **Total** | **5,580** | **5,573 pass; seven failures, two distinct implementation defects** |

Raw rational cases represent 292 unique decimal/exponent tokens under ordinary, exact-signed and exact-unsigned policies. The oracle uses BigInt numerator/denominator divisibility and exact range comparison, separately checking the admitted binary64 result. The corpus includes signed zero, unsafe exact integers, fractions rounding to safe integers, `.0`, very small fractions and positive/negative exponents. Separate bounded 10,000-digit exponent probes cover zero, overflow and underflow without exponent-sized allocation.

Scoped probes vary escaped `snapshot`, `operations` and the actual direct `timeoutMs` name, reverse root and Operation field order, and place misleading protocol names in foreign Definition data and Invocation Resource arrays/objects. Protocol fractional tokens cannot round into integers; those same ordinary Resource values retain the established binary64 domain. Malformed transitions never bypass final native JSON grammar validation.

The shared JSON corpus covers control/quote/backslash escaping, astral and multibyte Unicode, negative zero, fractions, numeric-looking keys, null-prototype records and own `__proto__`/`constructor`/noncallable `toJSON` keys. Iterative serialization equals native compact JSON on supported values. The 10,000-level graph uses an independently calculated output length rather than native recursive stringify; public encode/decode and iterative deep-freeze checks pass. A shared binary DAG at depth 20 rejects under a 128-token budget without expanding its full represented tree.

Cycles, sparse/decorated arrays, symbols, nonenumerable members, unsupported prototypes, functions/BigInt/nonfinite values, invalid Unicode, getters and callable toJSON reject. Instrumented hook counters stay zero. A completely frozen Snapshot input succeeds unchanged; its Resource/Definition output is independently detached. Own byte-view accessors are ignored in favor of intrinsic accessors; detached/shared/resizable views reject. The forged-view exception is retained as A02.

### All Sixteen Definition Vectors

The original vector `shape`/`project` booleans were not substituted for checker expectations. Meta-schema and local-reference validity can make a shaped vector malformed; MCP projection is a separate capability.

| Original ID | Observed checker result |
| --- | --- |
| minimal | baseline |
| complete | baseline, complete fields preserved |
| other-format | translator-required / FORMAT_UNSUPPORTED |
| missing-description | MALFORMED |
| missing-input | MALFORMED |
| empty-description | MALFORMED |
| invalid-schema | MALFORMED despite shape:true |
| unsupported-dialect | MALFORMED |
| external-ref | translator-required / REFERENCE_UNSUPPORTED |
| unresolved-local-ref | MALFORMED despite shape:true |
| unknown-vocabulary | translator-required / VOCABULARY_UNSUPPORTED |
| semantic-extension | translator-required / EXTENSION_REVIEW_REQUIRED |
| unsupported-output-projection | baseline; array output preserved, no MCP projection claim |
| nonobject-input | MALFORMED |
| invalid-constraints | MALFORMED |
| local-ref | baseline |

Additional cases cover self/mutual references, escaped JSON Pointers, normal/dynamic anchors, unknown/annotation/boolean destinations, invalid targets, required/optional unknown vocabulary, format-assertion, nonfragment references, embedded IDs and local anchors, cross-ID pointers, duplicate IDs/anchors, input/output isolation, invalid nested schemas/regex and invalid nested `$schema` placement. Unknown schema keywords remain annotations rather than asserted semantics; unsupported required semantics are reported. Reference targets outside recognized schema positions and noncanonical cross-resource pointers conservatively require translation, consistent with the bounded policy and [Core 9.2.1/9.4.2](https://json-schema.org/draft/2020-12/json-schema-core#section-9.4.2).

## Findings Ordered by Severity

### A01 — MAJOR: Invalid Nested `$vocabulary` Is Qualified as Baseline

**Requirement.** Wire v1 [Baseline exported Definition](https://github.com/flancer32/pde-skill/blob/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill/references/protocols/wire-v1.md#baseline-exported-definition) requires valid Draft 2020-12 input/output schemas in addition to wrapper shape and meta-schema checks. [JSON Schema Core 8.1.2](https://json-schema.org/draft/2020-12/json-schema-core#section-8.1.2) says of `$vocabulary`: **“It MUST NOT appear in subschemas.”** The reproducer uses an ordinary `properties.x` subschema without a new resource boundary. The same section's rule to ignore vocabulary declarations during ordinary instance evaluation does not make the forbidden authored location valid. This checker qualifies schemas; it is not evaluating Resource instances.

**Location.** `src/Internal/Schema.mjs:84–104` checks `$schema` placement but checks `$vocabulary` values/support without checking placement. `src/Internal/Definition.mjs:51–59` consequently returns baseline. `src/Internal/Logical.mjs:265` shares that qualifier, so both Snapshot encode and decode also accept the malformed Definition.

**Minimal reproduction** from the audited repository, Node 24+:

```bash
node --input-type=module <<'JS'
import {compose} from './test/Composition.mjs';
const container = await compose();
const check = await container.get('Pde_Wire_Codec__checkDefinition$');
const definition = {
  format: 'urn:pde:definition:json-schema:1',
  document: {
    description: 'Vocabulary placement',
    input: {
      type: 'object',
      properties: {
        x: {$vocabulary: {
          'https://json-schema.org/draft/2020-12/vocab/validation': true
        }}
      }
    }
  }
};
const result = check({definition,
  limits: {maxBytes: 10000, maxDepth: 20, maxTokens: 1000}});
console.log(JSON.stringify({support: result.support, issues: result.issues}));
JS
```

**Expected:** MALFORMED; an invalid standard-keyword location must not be presented as a valid baseline Definition.

**Actual:** `{"support":"baseline","issues":[]}`. Reproduced with required true and false in both input and output, and through public Logical encode/decode after putting that Definition in `snapshot.operations[0].definition`. All six failing expectations recur in the separately installed package on both Node versions.

**Consequence and severity.** The library's complete Definition-validity boundary accepts a schema prohibited by the selected dialect and reports no support issue. The same false qualification enters structural Snapshot acceptance. This is a correctness/interoperability gap in an explicit foundational capability, not a future signature or external-projection obligation. It requires correction before structural acceptance. No execution, authorization expansion or cryptographic exploit is claimed.

**Smallest correction.** Add an explicit vocabulary-location check during the existing recognized-schema traversal, at least rejecting declarations on non-resource-root subschemas. Keep document/root vocabulary-support reporting and opaque annotation/Resource data preservation. Review embedded-resource-root treatment against Core rather than applying a blanket recursive search through arbitrary JSON. No new schema engine or architectural change is needed.

**Regressions.** Public DI checkDefinition for input/output and true/false declarations at nonroot `properties`, `$defs` and applicator positions; Snapshot encode and decode with the same invalid Definition; valid root/embedded-resource controls; `$vocabulary` inside annotation/unknown Resource data remains uninterpreted. Retain all sixteen vectors, root unknown-vocabulary reporting and original schema/reference tests. These are normative-prose tests; meta-schema-engine agreement alone cannot cover them.

### A02 — MINOR: Forged Uint8Array Prototype Leaks a Native TypeError

**Requirement.** [Raw's documented failure contract](../docs/code/raw.md#failures-and-scope) requires fixed coded INVALID_INPUT for local argument misuse. `codec.d.mts` documents bounded WireFailure errors. Hostile Proxies and modified intrinsics are excluded, but this reproducer uses neither.

**Location.** `src/Internal/Raw.mjs:104–111`. Prototype/instanceof checks pass, then `getBuffer.call(bytes)` performs the actual TypedArray brand check outside the existing catch.

```bash
node --input-type=module <<'JS'
import {compose} from './test/Composition.mjs';
const container = await compose();
const decode = await container.get('Pde_Wire_Codec__decodeCommunication$');
try {
  decode({bytes: Object.create(Uint8Array.prototype),
    limits: {maxBytes: 1024, maxDepth: 10, maxTokens: 100}});
} catch (error) {
  console.log(JSON.stringify({name: error.name,
    code: error.code ?? null, message: error.message}));
}
JS
```

**Expected:** an Error with code INVALID_INPUT and message `Wire raw JSON: INVALID_INPUT`.

**Actual:** `{"name":"TypeError","code":null,"message":"Method get %TypedArray%.prototype.buffer called on incompatible receiver [object Object]"}`. The same shared Raw path affects Logical decode. Reproduced in source and installed package on 24.11.0 and 24.0.0. An extra own Symbol.toStringTag getter was not executed in a separate bounded probe.

**Consequence and severity.** Code-based host error handling cannot classify this misuse and receives a runtime-specific diagnostic. No malformed remote JSON is accepted; a remote byte stream cannot manufacture this host object. This is a localized nonblocking local-input defect.

**Smallest correction.** Put all intrinsic brand-dependent byte/buffer reads inside the invalid-input conversion boundary, preserving the existing strict ordinary/nonshared/nonresizable/attached view rules. Avoid reading caller overrides or adding coercion.

**Regressions.** Fake Uint8Array-prototype objects through both public decoders and real DI must yield the exact fixed code/message without cause or hook execution; keep genuine views/subviews, accessor overrides and detached/shared/resizable/Buffer rejection controls.

### A03 — MINOR: Shipped README Contradicts the Runtime Artifact

**Requirement.** Public package documentation must describe its actual exports, dependencies and capability limits accurately; this task explicitly audits misleading implementation/conformance claims.

**Location.** `README.md:23–30`, `91–93`, `109–112`; compared with `package.json`, `codec.d.mts` and `src/Codec.mjs`. The same README ships in the tarball.

**Reproduction:** inspect those lines with `nl -ba README.md`, inspect `package.json`, run `npm pack --dry-run --json`, and import `/codec` or run the installed consumer. In a packed host, enumerate `Object.keys(await import('@flancer32/pde-wire/codec'))`.

**Expected:** documentation of five implemented producers (Communication encode/decode, Logical encode/decode, checkDefinition), runtime Ajv dependencies, and the remaining Security/Crypto/Rules/host limitations.

**Actual:** README says there are two producers, no runtime npm dependencies, and that Definition checking and the Logical Codec are unimplemented. Actual runtime exports are those five producers plus `__deps__`; dependencies are `ajv:8.20.0` and `ajv-formats:3.0.1`. Installed consumers actually execute all three implemented capability families. Further-documentation links point into `ctx/`, which is available in the source repository but absent from the installed tarball.

**Consequence and severity.** Consumers receive an inaccurate capability and dependency description, and cannot follow those links within an offline installation. The actual export/dependency metadata and security-boundary declarations are correct. This is public-documentation drift, not an implementation or signature guarantee.

**Smallest correction.** Update the protected README in a separately authorized corrective task; document the complete current API, actual runtime dependencies and accurate future boundaries, and use documentation links usable by package consumers. Do not alter production behavior to match the stale text.

**Regression/review checks.** Compare the README against the five producers and dependency manifest, review its installed/tarball documentation destinations, and retain the existing actual installed-consumer checks. This audit intentionally leaves the protected file unchanged.

## Notes and Resource-Safety Assessment

### N01 — NOTE: Wide Objects Allocate Key Inventories Before Rejection

`Json.mjs:80` calls Reflect.ownKeys before object-count preflight; the Session/Logical shape inspectors also enumerate keys. Communication's record helper allocates the full descriptor map even before dispatch/shape validation. Those operations are proportional to the already supplied object's own-key count, irrespective of a very small serialized-output ceiling. The detacher's array length preflight does precede array enumeration.

Bounded objects with 1,000, 10,000 and 50,000 own getter properties, under `{maxBytes:16,maxDepth:2,maxTokens:8}`, all returned LIMIT_EXCEEDED. Instrumentation showed zero member-descriptor reads after the object-count preflight and zero getter execution; the initial key inventory still necessarily exists. No output graph is returned and no enormous heap experiment was attempted.

**Assessment:** a real, documented implementation limitation, not an additional MAJOR defect under the current caller model. Remote JSON is first byte-bounded by Raw, so tiny caller ceilings do not admit an unbounded remotely materialized object through that path. The outbound/Definition caller already holds the local object; output ceilings are not a total-heap or constant-work promise. Hosts constructing enormous in-process objects must bound that construction and reflection cost. Reassess this classification if the host threat model starts admitting hostile Proxies or promises total allocation proportional only to output ceilings.

### N02 — NOTE: Schema Meta-Validation Has a Runtime Stack Ceiling

The detacher/serializer/Raw freezing are iterative, but Ajv's fixed meta-validator is recursive. On Node 24.11.0, nested `properties.a` schema chains at depths 64 and 256 returned baseline, while depths 1,000 and 2,000 returned sanitized `Wire Definition schema: LIMIT_EXCEEDED` with host limits `{maxBytes:1000000,maxDepth:10000,maxTokens:100000}`. These are bounded probes, not universal depth thresholds.

This matches the documented limitation and does not mutate/drop schema contents or leak a native cause. Host maxima are upper bounds, not a guarantee to support every schema depth below them. Fixed-meta initialization uses Ajv code generation; browser/CSP and non-Node providers remain unqualified. No submitted schema is compiled into an instance validator, and no Resource arguments are validated here.

### N03 — NOTE: Unsigned Evidence and Illustrative Examples Remain Untrusted

The unchanged `invocation.result` example passes schema/Codec with execution-success, data, gate origin and none effects. The normative Desk-owned-success requirement concerns authenticated Desk attribution and actual execution evidence; the origin member is not a signer certificate. No exact alternative success-origin enumeration is specified by the schema. The structural API correctly makes no authenticated-success claim, so this audit did not invent one or mark that example as an authenticated positive. Security/Rules must independently enforce signer role, original request/route, context and responsible evidence.

Likewise the unchanged Trust Acceptance example has seq:"1". The Codec checks canonical uint64 structure; actual new Acceptance uses Desk sequence zero under future authenticated processing. The JWS string `A.A.A` is accepted as opaque lexical framing and preserved, without canonical binary decoding or verification. These observations do not authorize approval, replay acceptance, execution, authenticated Office nonforwarding or compatibility claims. They must remain explicit negative/context tests in the next implementation phase, not examples copied into trusted fixtures.

## Public API, Types and Composition Assessment

Production consists of seven native `.mjs` modules with @ts-check/JSDoc; there are no production static imports, top-level dynamic imports, TS implementation files or transpilation/build scripts. Runtime collaborators are declared through export-scoped frozen `__deps__`. Schema/Definition initialization uses real declared npm dependencies via DI. Runtime-specific namespace discovery and Container construction remain in the test/consumer host root.

`/codec` exports exactly `decodeCommunication`, `encodeCommunication`, `decodeLogical`, `encodeLogical`, `checkDefinition`, `__deps__`. Imported functions are producers; named `$` tokens resolve callable products. The type-only root and private source subpaths reject runtime package imports. No VerifiedLogical, authenticated approval placeholder or permissive Security/Crypto/Rules runtime export exists.

`types.d.ts` contains exact 22-kind and 12-kind unions, readonly nested JSON/records/arrays, separate producer/product contracts and conditional SnapshotRevision, InvocationResult, OfficePrepared, AdminRequest and AdminEvidence types. Hello's interface is intentionally broader than its runtime mode matrix and does not claim compile-time conditional proof. Scalar aliases likewise require runtime canonical checks. The installed declaration consumer tests both optional-property compiler modes, readonly violations, precise kind sets, conditional negatives and absence of private source analysis. Source `tsc --noEmit` and installed `skipLibCheck:false` NodeNext checks pass.

The installed package uses normal copied npm files, not a workspace symlink. The extra audit host contains only the tarball and DI plus their real dependencies; its own copied Composition Root resolves the package namespace. Production does not import a sibling checkout, test helper or audit oracle. Source and installed behavior matched, including the defects.

## Packaging, Provenance and Licensing

Actual dry-run and real tarball inventory: 15 files; **27,159 packed / 108,003 unpacked bytes**. Files are:

```text
CHANGELOG.md
LICENSE
README.md
codec.d.mts
package.json
resources/json-schema-2020-12/LICENSE
resources/json-schema-2020-12/source.json
src/Codec.mjs
src/Internal/Communication.mjs
src/Internal/Definition.mjs
src/Internal/Json.mjs
src/Internal/Logical.mjs
src/Internal/Raw.mjs
src/Internal/Schema.mjs
types.d.ts
```

Tarball SHA-256: `3853c6403b041e52ce7f83b39fba3d3699af0247b597fa37c2dabd653d865694`.

No test/context/skill/sibling directory, source map, generated validator, compiler or build output ships. Runtime dependencies are Ajv 8.20.0 and ajv-formats 3.0.1, with real transitive fast-deep-equal 3.1.3, fast-uri 3.1.8, json-schema-traverse 1.0.0 and require-from-string 2.0.2. Host DI is 2.11.0. No dependency was added or changed by the audit.

Exact source bytes and SHA-256 were compared against the clean pinned normative checkout:

| Local artifact | SHA-256 |
| --- | --- |
| resources/wire-v1/schemas.json | `5bc4eb55221cdd3360dcf253328fd8c47f8e0e019647a2b6bb6c4251ced78b43` |
| test/fixtures/wire-v1/examples.json | `ccaf62975e65106ce7780cbe9d8f02b4c395d18f33852aad58bf1739418a67ed` |
| test/fixtures/wire-v1/definition-vectors.json | `e8a0deb413945b06f8e4f46ea95cab96cfc3356738d64478d44cb972ed045ca4` |

All eight fixed 2020-12 schema/meta-resource hashes in the packaged source manifest match both the source installation and the independent consumer's pinned Ajv installation. Normative resources are authoring/test artifacts; the fixed meta-resources are provided by the pinned npm dependency, without runtime fetching. Package LICENSE and fixture LICENSE exactly match the upstream Apache-2.0 text. The retained Ajv MIT license matches its dependency text apart from a final newline; copyright/terms are preserved. This is provenance/content inspection, not an independent legal opinion.

## Commands, Versions and Full Verification

Environment: Linux x64, Node **24.11.0**, npm **11.19.1**, TypeScript **5.9.3**, @types/node **24.19.2**. Actual minimum binary: `/tmp/pde-wire-audit-node24/node_modules/node/bin/node`, **24.0.0**. Validators: teqfw-platform **0.1.0**, skill-teqfw-esm-validator **0.15.0**, skill-adsm-ctx **0.4.0**. Python's independent oracle: jsonschema **4.10.3**. No new oracle dependency was installed into the project.

Commands ran from pde-wire unless an explicit host/path is shown. Logs are local evidence, not additional committed artifacts.

| Command | Observed result |
| --- | --- |
| `npm ci --cache /tmp/pde-wire-independent-audit-npm-cache --no-audit --no-fund` | Exit 0; ten packages installed from lock. No dependency vulnerability-audit claim follows from this command. |
| `npm_config_cache=/tmp/pde-wire-independent-audit-npm-cache PDE_WIRE_MIN_NODE=/tmp/pde-wire-audit-node24/node_modules/node/bin/node npm test` | Exit 0; **195 unit + 234 integration + 1 package = 430 passes**, no failures/skips. Installed consumer executes on 24.11.0 and 24.0.0. Log: `/tmp/pde-independent-existing-tests.log`. |
| `PATH=/tmp/pde-wire-audit-node24/node_modules/node/bin:$PATH npm_config_cache=/tmp/pde-wire-independent-audit-npm-cache npm test` | Exit 0; all **430 tests** pass with the entire suite/compiler host on actual 24.0.0. Log: `/tmp/pde-independent-minimum-tests.log`. |
| `npm run typecheck` | Exit 0; strict checkJs/NodeNext, tsc --noEmit. Log: `/tmp/pde-independent-typecheck.log`. |
| `npm_config_cache=/tmp/pde-wire-independent-audit-npm-cache npm pack --dry-run --json` | Exit 0; 15-file inventory above. Log: `/tmp/pde-independent-pack-dry.json`. |
| `npm_config_cache=/tmp/pde-wire-independent-audit-npm-cache npm pack --json --ignore-scripts --pack-destination /tmp/pde-wire-final-audit-host` | Exit 0; real tarball inspected with tar and installed below. |
| `npm install --prefix /tmp/pde-wire-final-audit-host --cache /tmp/pde-wire-independent-audit-npm-cache --ignore-scripts --no-audit --no-fund /tmp/pde-wire-final-audit-host/flancer32-pde-wire-0.1.0.tgz @teqfw/di@2.11.0` | Exit 0; eight packages added in the separate host. Host metadata/copy of Composition.mjs supplied for real namespace discovery. |
| `node /tmp/pde-wire-independent-audit.mjs` | Exit **1**; source audit: 5,580 cases, seven failures, A01/A02. |
| `node /tmp/pde-wire-independent-audit.mjs /tmp/pde-wire-final-audit-host` | Exit **1**; same installed results on 24.11.0. |
| `/tmp/pde-wire-audit-node24/node_modules/node/bin/node /tmp/pde-wire-independent-audit.mjs /tmp/pde-wire-final-audit-host` | Exit **1**; same installed results on 24.0.0. |
| `teqfw-platform .` | Exit 0; valid:true, violations:[]; all seven source components have mirrored unit modules, no exclusions. |
| `teqfw-esm-validator src --profile type-regular` | Exit 0; valid:true, violations:[]. |
| `adsm-ctx validate` | Exit 0; **zero errors, 19 warnings** that local Markdown anchors were not validated by the tool. All 19 actual target headings were separately confirmed to exist. |
| `git diff --check` | Exit 0; final report patch checked before delivery. |

The existing package check was inspected, not just trusted by its name: it packs actual files, installs real dependencies, copies the unchanged Composition Root and fixture data into a separate host, tests public exports/private restrictions and actual DI products, and runs strict NodeNext with allowJs/checkJs false, types:[], skipLibCheck:false and exactOptionalPropertyTypes both off/on. The complete minimum-runtime run also executes those compiler invocations on 24.0.0. No sibling repositories are needed by that installed program.

Resolved harness/environment attempts, not product findings: initial dry-run pack hit the read-only default npm cache and succeeded with the explicit `/tmp` cache; the ESM wrapper's sandboxed spawn returned EPERM and its required command succeeded with escalation; the first extra audit-host composition attempt lacked a package name because npm had created a minimal dependency-only manifest, then succeeded after supplying normal host name/version/type metadata. No production code or assertion was changed to resolve these environment issues.

## Areas Not Independently Qualified

- No cryptographic signature verification, Ed25519 point validation, strict binary Compact processing, JCS/hash derivation, key custody/entropy or independent cryptographic implementation exchange. The fourteen vector tests above are unsigned payload tests only.
- No replay allocator/window, live handshake/pending approval, authenticated signer/tuple/route correlation, authorization, sequence-zero enforcement or state transition effects.
- No Snapshot hashing/equality/application, Permission deletion consistency, persistence, rollback/restart semantics, current Grants or Resource execution/argument validation.
- No actual MCP projection or proof that preserved constraints/extensions are faithfully presented to an external caller.
- No transport, browser/CSP/provider qualification, Human Session/CSRF, origin/source isolation, physical clocks/suspension bounds, multiworker owner serialization or complete cross-implementation PDE exchange.
- No exhaustive fuzzing, every possible valid JSON value, total process-heap bound, benchmark/availability guarantee or adversarial Proxy/compromised-intrinsic model. Static reasoning and deterministic bounded cases support only the stated scope.

These exclusions are either the explicitly unimplemented next phase or named residual qualification limits. They are not disguised as passing conformance gates or defects in absent functionality. A01 and A02 are verified current defects, not hypotheses attributed to those future capabilities.

## Required Corrective Actions

1. **P1 — A01, before Security/Crypto/Rules acceptance:** enforce normative `$vocabulary` placement in recognized schema positions; retain valid root support reporting and arbitrary metadata preservation. Add public-DI Definition and both Logical Snapshot regression paths. Re-run all original vectors, prose/reference negatives, exact ceilings, full source/installed/minimum-runtime suite and declarations. Re-assess the complete Definition qualification claim against prose as well as meta-schema validation.
2. **P2 — A02:** convert forged-view intrinsic brand failures into the fixed INVALID_INPUT contract; exercise both public decoders with valid and invalid view controls, without caller hook execution. This is nonblocking by itself and suitable for the same focused correction.
3. **P3 — A03:** obtain the protected README edit authorization in the corrective task and synchronize its API/dependency/limitations text with the actual artifact. Check installed documentation destinations. This audit does not authorize modifying that protected file.
4. **Re-acceptance:** retain N01/N02 as explicit host/runtime limits and N03 as an authenticated-processing boundary. A corrected implementation needs a new evidence record; the current 430-test pass and this report do not close A01/A02.

## Delivery and Acceptance Decision

The audited production revision is unchanged. The intended changed-file inventory is exactly `ctx/agent/2026-10-19-codec-independent-audit.md`; no production/tests/types/dependencies/normative artifacts/siblings/protected root files were edited. Delivery uses a normal report-only commit and non-force push to pde-wire/main; its commit URL is supplied in the delivery response. Remote baseline is rechecked before that operation, with no concurrent implementation change silently included in this audit claim.

**REWORK REQUIRED.** Structural coverage is broad and the independently installed artifact works on the claimed Node floor, but Definition qualification is not complete against the selected normative prose. A small corrective implementation task is required before accepting the foundation for Security/Crypto/Rules. No broad architectural refactoring or missing-future-capability implementation is requested by this verdict.
