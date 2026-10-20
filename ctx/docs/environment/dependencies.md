# Dependency and Input-Boundary Assessment

- Path: `ctx/docs/environment/dependencies.md`
- Changed: `20261019`

## Status

The implemented Raw boundary has no runtime npm dependencies. Development uses @teqfw/di 2.11.0, TypeScript ^5.9.3 and @types/node ^24.19.2 with committed lockfile integrities. Momoa was installed for source review and removed; Definition qualification selects Ajv 8.20.0 and ajv-formats 3.0.1 as runtime dependencies. S1 installs exact jose 6.2.12; canonicalize remains deferred to S3. The JOSE error-classification gate remains BLOCKED. Node 24 remains the minimum. The [decision register](../architecture/decisions.md) separates accepted boundaries, implementation direction and evidence gates.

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

Preferred candidates remain [jose](https://github.com/panva/jose) for exact Ed25519 Compact JWS and [canonicalize](https://github.com/erdtman/canonicalize) for the specified RFC 8785 derivation domains. S1 adds only jose 6.2.12; canonicalize is not installed. Verify exact `alg: Ed25519`, reject EdDSA, use the explicit expected signer, preserve received segments, prohibit remote key discovery/fallback and qualify native Node/Web Crypto failure behavior against deterministic and adversarial vectors. Never reserialize signed payloads to accommodate a library. The reviewed JOSE global-crypto constraint in the future adapter draft must be rechecked against the selected version; it is not a portable arbitrary-provider guarantee.

## Development Dependency Policy

Use `git+https://github.com/<owner>/<repository>.git#main` for unpublished first-party dependencies, or deliberately selected published registry releases. Do not encode a sibling path, workspace reference, developer absolute path, release tag or selected commit in place of active main. Versioned third-party registry choices remain explicit and reviewed; do not install all candidate libraries together.
A committed lockfile records the concrete npm-selected commit/integrities. `npm ci` reproduces that selection. Query `git ls-remote <url> refs/heads/main`, explicitly refresh the named Git dependency (`npm update <name>` in the currently verified npm version), compare the resulting lock SHA with the queried revision and installed bytes, then run type/contract/DI/package checks. Recheck main after verification, commit changed lockfiles, and report a moving branch or mismatch instead of assuming install/update refreshed it. Core's `refresh:api` and `check:remote-main` commands provide the existing bounded example; no polling or CI framework is introduced.

Wire has no first-party runtime dependency. Definition qualification adds the two maintained third-party runtime dependencies below. Its committed lockfile records those runtime packages and the selected development host and tools. Namespace declarations/ordinary DI tokens do not require a Wire-owned Container or runtime dependency lookup.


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
is compiled, registered or cached; no remote loader exists. Built-in meta-schema
format assertions are disabled by Ajv, so ajv-formats URI/URI-reference predicates
are explicitly applied to core members/vocabulary names. Regex syntax is checked
without matching arbitrary Resource instances. Meta-validator errors are cleared
and never exposed. This path requires dynamic code generation for fixed schemas at
initialization; browser/CSP without unsafe-eval is not qualified. Hosts requiring
that environment need a separately reviewed precompiled implementation.

## S1 JOSE Selection and Blocking Finding

Exact runtime pin jose 6.2.12 (MIT, no runtime dependencies) was approved for maintained
Compact JWS, exact Ed25519 support and Web Crypto primitives. Installed
lib/jws_algorithms.js contains Ed25519 and lib/jws_verify.js verifies exact received
segments with crypto.subtle.verify. JOSE uses runtime-global Web Crypto; the adapter
requires injected webCrypto === globalThis.crypto and never replaces that global.

The installed verifySignature implementation catches all primitive verification
exceptions and converts both exceptions and false into JWSSignatureVerificationFailed.
An injected OperationError and false produce indistinguishable public errors. This
blocks correct peer/provider failure classification. The adapter conservatively
returns PROVIDER_UNAVAILABLE for both, never claiming a provider outage is peer fault.
An approved upstream correction or API preserving verification exceptions is needed
before S1 acceptance. SHA-256/signing/CSPRNG and positive Compact operations remain
independently executable. No alternative library, patched dependency, primitive
verification path, key registry or JCS dependency is introduced. Ajv pins are unchanged.
