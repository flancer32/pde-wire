# Dependency and Input-Boundary Assessment

- Path: `ctx/docs/environment/dependencies.md`
- Changed: `20261020`

## Status

The implemented Raw boundary has no runtime npm dependencies. Development uses @teqfw/di 2.11.0, TypeScript ^5.9.3 and @types/node ^24.19.2 with committed lockfile integrities. Momoa was installed for source review and removed; Definition qualification selects Ajv 8.20.0 and ajv-formats 3.0.1 as runtime dependencies. S1.2 pins jose 6.2.13; S3 pins canonicalize 5.1.0. C1 pins @noble/curves 2.4.0 for public-point qualification, with its exact @noble/hashes 2.4.0 dependency. The upstream verification diagnostic blocker is resolved. Node 24 remains the minimum. The [decision register](../architecture/decisions.md) separates accepted boundaries, implementation direction and evidence gates.

Registry metadata reviewed on 2026-10-19 (Momoa subsequently installed for source inspection and removed): Momoa 3.3.13 declares Apache-2.0, Node >=18 and no runtime dependencies; Ajv 8.20.0 declares MIT and four direct dependencies. These observations describe candidates, not approved versions or runtime compatibility.

## Strict Raw Input: Alternatives

The normative [encoding rules](https://github.com/flancer32/pde-skill/blob/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill/references/protocols/wire-v1.md) require lexical evidence before JSON parsing loses it. Both alternatives first reject BOM/malformed UTF-8 with bounded fatal decoding; neither changes signed bytes. The [Raw implementation](../code/raw.md) now selects the lexical-guard alternative; the table preserves the evaluated design considerations.

| Concern | Maintained tokenizer/parser (Momoa candidate) | Minimal lexical guard + native JSON.parse |
| --- | --- | --- |
| Evidence | Momoa's [documented tokens/source offsets and AST](https://github.com/humanwhocodes/momoa/blob/main/js/README.md) expose source spelling and duplicate members. Select strict JSON mode with no trailing commas. It does not itself implement Wire semantics. | Scan strings/numbers/container boundaries before materialization; native parser remains the authority for full JSON grammar. A reviver alone is too late for duplicates/numeric rounding. |
| Duplicate names | Compare decoded member names per object, including escaped-equivalent names, before safe materialization. | Must distinguish property-name versus value strings and maintain object/key state. A regex or global set cannot handle nested/scoped names. |
| Unicode/numbers | Inspect original lexemes and decoded Unicode, not rounded AST number values. Bound exact decimal/exponent classification before expensive arithmetic. | Correctly handle escapes, surrogate pairs, backslash parity, number boundaries, signed/large exponents and decimals denoting unsafe integers. This approaches parser complexity quickly. |
| Resource limits | Installed 3.3.13 public tokenize() returns a complete array, despite iterator-like prose; its incremental class is private. It cannot enforce early token/depth limits. Full AST parsing also allocates before those checks. An unbounded AST followed by a limit check is insufficient. | A bounded single scan can reject early, then native parsing materializes once; it must also reject oversized tokens and pathological exponents without expensive expansion. |
| Work per message | Prefer tokenizer + one native parse after evidence checks if sufficient; otherwise measured bounded AST path. Do not tokenize, parse to AST and parse natively again without a demonstrated need. | One scan + one native parse; less third-party code, more security-sensitive first-party scanning logic. Neither path has a measured performance advantage yet. |
| Maintenance/dependencies | One maintained dependency plus a narrow Wire adapter, with source/version/negative-case review. Current published API/source must be qualified. | No new parser dependency, but bespoke lexical state needs sustained review and adversarial tests. Reject this option if it becomes a complete custom JSON parser. |
| Tests/DI | Inject the npm namespace via supported `npm:` addressing. Isolated Raw tests and real tokenizer/Codec integration use the one package test Composition Root. | Inject any split first-party helpers through `__deps__`; no second resolver. Use the same fixtures and DI/consumer checks. |

**Implemented selection:** lexical guard plus native JSON.parse. Installed-source evidence rejects Momoa's eager public tokenizer/recursive AST for this bounded increment; no private API or tokenizer fork is used. The guard deliberately delegates full grammar to native parsing and adds only evidence/limit checks. See the [decision](../architecture/decisions.md#implemented-decision-first-strict-raw-increment).

The actual reviewed `vectors.json` negatives include `duplicate-payload-key`, `escaped-duplicate-key` (`lv` / `l\u0076`), `duplicate-header-key`, `unsafe-integer` (`9007199254740993`) and `lone-surrogate` (`\ud800`). Their raw payload/header texts can seed unsigned Raw tests, while the original validly signed W03 cases remain later Security evidence. Add malformed UTF-8/BOM, nesting, size/token limits, duplicate keys at every depth, escaped quotes/backslashes, exponent-form unsafe integers, overflow/underflow decisions required by the profile and safe `__proto__` data. Frozen happy-path examples alone cannot qualify either design.

## Schema Work at the Boundary

Normative Draft 2020-12 schemas remain the format contract. Resource arguments/results are validated by their owner; Wire must preserve them, not compile caller-provided argument validators at Gate. Closed protocol shapes and extensible Resource content are distinguished in [contracts](../code/contracts.md#validation-boundaries).

| Option | Appropriate use | Remaining obligation |
| --- | --- | --- |
| Small fixed-shape checks | The selected finite communication kinds, required fields, closed property sets, scalars/cross-fields; reject first failure. | Keep a complete per-kind schema-constraint correspondence. This is not a general Draft 2020-12 validator or sufficient embedded-meta-schema validation. |
| Optional Ajv development generation | Fixed normative schemas and 2020-12 meta-schema resources. [Standalone code](https://ajv.js.org/standalone.html) avoids constructing a compiler per message. | ESM output can still need helpers; inspect actual generated graph, bundle or explicitly inject justified helpers, preserve notices, verify deterministic output without hidden imports/eval/network. Do not assume `code.esm` alone satisfies TeqFW. |
| Justified combination | Fixed fast checks for finite control shapes, qualified generated/meta-schema checks only where the actual Definition contract requires them. | One boundary decision per applicable constraint; no repeated schema validation at every trusted internal call or parallel universal validation framework. |

Prefer fixed checks for the finite communication surface if the constraint inventory is shorter and fully testable; assess optional precompilation for embedded Draft 2020-12 meta-validation because an incomplete handwritten subset cannot establish schema validity. Until exact generation/support evidence exists, unsupported required Definition semantics fail explicitly; they are never silently accepted, stripped or claimed as supported. Actual Resource argument validation remains Desk-owned.

## Crypto/JCS Qualification

Selected dependencies are [jose](https://github.com/panva/jose) for exact Ed25519 Compact JWS and [canonicalize](https://github.com/erdtman/canonicalize) for the specified RFC 8785 derivation domains. The current pins are jose 6.2.13 and canonicalize 5.1.0. Verify exact `alg: Ed25519`, reject EdDSA, use the explicit expected signer, preserve received segments, prohibit remote key discovery/fallback and qualify native Node/Web Crypto failure behavior against deterministic and adversarial vectors. Never reserialize signed payloads to accommodate a library. The implemented adapter enforces the reviewed JOSE 6.2.13 global-crypto constraint; this is not a portable arbitrary-provider guarantee. Future upgrades require requalification.

## Development Dependency Policy

Use `git+https://github.com/<owner>/<repository>.git#main` for unpublished first-party dependencies, or deliberately selected published registry releases. Do not encode a sibling path, workspace reference, developer absolute path, release tag or selected commit in place of active main. Versioned third-party registry choices remain explicit and reviewed; do not install all candidate libraries together.
A committed lockfile records the concrete npm-selected commit/integrities. `npm ci` reproduces that selection. Query `git ls-remote <url> refs/heads/main`, explicitly refresh the named Git dependency (`npm update <name>` in the currently verified npm version), compare the resulting lock SHA with the queried revision and installed bytes, then run type/contract/DI/package checks. Recheck main after verification, commit changed lockfiles, and report a moving branch or mismatch instead of assuming install/update refreshed it. Core's `refresh:api` and `check:remote-main` commands provide the existing bounded example; no polling or CI framework is introduced.

Wire has no first-party runtime dependency. Definition qualification selects the two validator dependencies below; S1.2/S3 additionally select jose and canonicalize; C1 adds Noble public-point qualification. Its committed lockfile records those runtime packages and the selected development host and tools. Namespace declarations/ordinary DI tokens do not require a Wire-owned Container or runtime dependency lookup.


## Implemented Codec Dependency Choice

The communication Codec uses explicit fixed checks for twenty-two closed kinds, including
MountView arrays. It extends the initial four-kind validator without a schema runtime.
Internal/Communication is injected as a Direct private namespace into both Codec
producers; decode additionally injects existing Raw. No runtime package, schema
compiler, JCS library or unused Raw encoder dependency is added. Exact source schemas
and examples are committed for audit and test correspondence, with no runtime loader.
The tarball therefore excludes authoring schemas and test-only fixtures. Node 24
TextEncoder/JSON.stringify operate only on fresh validated null-prototype records and ordinary frozen arrays;
standard URL parsing validates canonical HTTPS origins without network access.


## Implemented Definition Dependencies

Exact runtime pins: ajv 8.20.0 and ajv-formats 3.0.1, both MIT. The committed lockfile
also fixes fast-deep-equal 3.1.3, fast-uri 3.1.8, json-schema-traverse 1.0.0 and
require-from-string 2.0.2 (MIT). Ajv packages the fixed 2020-12 meta-schema graph;
[provenance](../architecture/sources.md#definition-meta-schema-resources) records its
exact bytes. First-party .mjs modules use DI; selected third-party packages retain
their own CommonJS implementation graph. Node ESM interop and actual npm DI export
selection are tested from the installed package, without source analysis.

Ajv getSchema compiles the fixed graph at product construction. No submitted schema
is compiled or registered; no qualification result is retained between calls and
no remote loader exists. Built-in meta-schema
format assertions are disabled by Ajv, so ajv-formats URI/URI-reference predicates
are explicitly applied to core members/vocabulary names. Regex syntax is checked
without matching arbitrary Resource instances. Meta-validator errors are cleared
and never exposed. This path requires dynamic code generation for fixed schemas at
initialization; browser/CSP without unsafe-eval is not qualified. Hosts requiring
that environment need a separately reviewed precompiled implementation.

## S1.2 JOSE Selection and Classification

Exact runtime pin jose 6.2.13 (MIT, no runtime dependencies) supersedes 6.2.12.
The npm registry and installed implementation establish that lib/jws_verify.js
attaches an own cause when subtle.verify throws, including undefined, and omits it
when verification completes with false. The first-party adapter maps these paths
to PROVIDER_UNAVAILABLE and SIGNATURE_INVALID respectively. Post-sign false means
INVALID_INPUT for an inconsistent local key pair. Public errors retain no cause.
S1.1's VERIFICATION_FAILED decision was justified for 6.2.12 and remains available
for alternative providers that cannot distinguish the causes.

[Issue #908](https://github.com/panva/jose/issues/908) is addressed by
[PR #909](https://github.com/panva/jose/pull/909) and release 6.2.13.
JOSE still uses runtime-global Web Crypto: the adapter requires injected webCrypto
=== globalThis.crypto and never replaces globals. No custom verification, fallback,
automatic retry or extra dependency is introduced. Other runtime pins are unchanged.


## C1 Public-Point Qualification Dependency

C1 selects exact @noble/curves 2.4.0 (MIT, native ESM, Node >=20.19.0), with its
exact @noble/hashes 2.4.0 dependency. Only the ed25519 namespace is injected, for
Point.fromBytes(bytes, false), is0 and isTorsionFree. Native JOSE/WebCrypto remains
the sole signature path; no second verifier, secret-key math or fallback is used.
WebCrypto importKey does not expose portable subgroup validation and demonstrably
accepts weak public keys on the Node 24 floor. A blacklist cannot implement the
selected prime-subgroup policy; handwritten field/point arithmetic would transfer
that sensitive responsibility into Wire. This reviewed maintained dependency is
justified by those missing capabilities, rather than performance speculation.

The [upstream source](https://github.com/paulmillr/noble-curves/blob/2.4.0/src/abstract/edwards.ts)
implements strict RFC decoding and full-order multiplication. The upstream security
notes report a full 2.3.0 review and earlier Edwards audits; those reviews are not
a certification of Wire or every later byte. The 2.4.0 changelog and installed
source were inspected; lockfile integrities pin the actual selected artifacts.
Dependency-owned global curve machinery sees public data only. Wire introduces
no global key cache, imported-key cache or new algorithm. Requalify future changes.
