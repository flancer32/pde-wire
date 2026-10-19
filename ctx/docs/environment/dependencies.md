# Dependency Candidate Assessment

- Path: `ctx/docs/environment/dependencies.md`
- Changed: `20261019`

**PROPOSED — awaiting human architectural approval.** Metadata/source review date: 2026-10-19. No production candidate is installed or added to the manifest. Development Node declarations are aligned to major 24. Versions below are reviewed registry releases, not floating adoption instructions or a security audit. Release dates indicate recent maintenance activity, not guaranteed future support.

## Recommended Small Set

| Candidate / reviewed release | License; maintenance evidence | Proposed use and limitation |
| --- | --- | --- |
| [jose 6.2.12](https://registry.npmjs.org/jose/6.2.12), released 2026-09-05 | MIT; active [upstream](https://github.com/panva/jose); no runtime dependencies in reviewed manifest. | Production adapter for Compact JWS and Web Crypto key interoperability. ESM Web API build; exact `Ed25519` supported, but wrapper must reject `EdDSA` and extra headers. Native crypto availability still required; JOSE uses the runtime global crypto.subtle, not an arbitrary injected provider. The first-party adapter must guard object identity as specified in contracts. |
| [@humanwhocodes/momoa 3.3.13](https://registry.npmjs.org/@humanwhocodes/momoa/3.3.13), released 2026-09-02 | Apache-2.0; maintained [JSON tooling](https://github.com/humanwhocodes/momoa); Node >=18; no runtime dependencies. | Production strict-JSON tokenizer/AST adapter preserves duplicate members and source offsets. It is not itself a Wire validator: numbers already round in AST values and lone surrogates can remain. Inspect source lexemes and decoded names before materialization. |
| [canonicalize 5.1.0](https://registry.npmjs.org/canonicalize/5.1.0), released 2026-09-18 | Apache-2.0; [upstream source](https://github.com/erdtman/canonicalize/blob/v5.1.0/lib/canonicalize.js); no runtime dependencies. | Production JCS adapter after strict JSON-value checks. Node >=22 declared; `isWellFormed` required in browsers. Generic serializer supports transformations of non-JSON JavaScript values, so reject these before calling it. |
| [Ajv 8.20.0](https://registry.npmjs.org/ajv/8.20.0), released 2026-04-24 | MIT; active [upstream releases](https://github.com/ajv-validator/ajv/releases); four direct dependencies. | Development generator using Ajv2020; ship [standalone ESM](https://ajv.js.org/standalone.html) for fixed messages and embedded-schema meta-validation. No Ajv compiler/eval in message processing. Generated runtime helpers, if any, must be bundled into the private artifact and license/integrity inventory. |

Three small direct production dependencies are recommended: JOSE, raw JSON tooling, JCS. They avoid custom cryptography and a handwritten full JSON grammar/canonicalizer. Ajv remains a development dependency with generated output, not a fourth runtime compiler. Confirm actual generated standalone output is self-contained, bounded and CSP-compatible; failure is a design gate, not permission to add hidden runtime imports.

## Exact JOSE Profile

Reviewed `jose` tarball source `dist/webapi/lib/jws_algorithms.js` lists distinct `Ed25519` and `EdDSA` entries. Therefore exact Wire `alg` is achievable without rewriting received headers. The [upstream library](https://github.com/panva/jose) is general JOSE, not a strict PDE parser.
Use attached Compact signing/verification only, with `algorithms:['Ed25519']`, explicit key and no key resolver. Before the provider, enforce the exact protected header schema and raw JSON/base64url rules. After verification compare returned payload bytes with the already checked received payload. Never use JWT claim validation, JWK-set URL discovery or JCS-reserialized payload verification.
SHA-256 and secure randomness come from host Web Crypto. Provider failures are distinct from invalid signatures. Ed25519 malformed/small-order point and noncanonical-signature acceptance must agree across qualified real runtimes; deterministic happy-path tokens cannot establish that.

## Parsing and Schema Strategy

Configure Momoa JSON mode, trailing commas disabled; use lexical iteration to enforce byte/depth/token bounds before allocating a full recursive AST. Keep source ranges for exact decimal/exponent analysis, duplicate decoded member comparison and Unicode validation. Reject BOM/malformed UTF-8 before tokenization. Do not use ordinary JSON.parse/reviver as the evidence-preserving boundary. Build safe own-property objects only after validation; `__proto__` inside Resource JSON remains data and must never mutate a prototype.

Use Ajv2020 with `coerceTypes:false`, `useDefaults:false`, `removeAdditional:false`, no async loading or untrusted extensions. Separate schema lint strictness from data validity: do not reject the canonical upstream schema because of generator-specific strict-mode warnings. Precompile exact concrete message definitions and the 2020-12 meta-schema; never compile received Resource schemas to validate arguments at Gate. Validate local reference resolution and required-vocabulary/support semantics separately. A valid meta-schema does not prove an external adapter understands a Definition.

## Alternatives and Tradeoffs

[json-canonicalize 3.0.1](https://registry.npmjs.org/json-canonicalize/3.0.1), MIT, released 2026-09-10, Node >=8.5, no runtime dependencies, is an alternative JCS candidate. Its documented filtering/circular features and default undefined handling must be disabled/precluded; choose strict undefined rejection, no filtering, no circular replacement, and independently verify JCS Unicode/number cases. The accepted Node 24 floor supplies no compatibility reason to prefer it over canonicalize.
[@noble/ed25519 3.2.0](https://registry.npmjs.org/@noble/ed25519/3.2.0), MIT, released 2026-08-27, is an independently maintained primitive candidate for differential tests or a later explicit provider. It is not needed for the initial native Web Crypto path; adding a fallback increases key-format and validation-policy surface. No silent fallback is proposed.
Native `JSON.parse` alone loses duplicate-name/numeric evidence. A bespoke Ed25519 implementation is rejected. A bespoke strict lexical adapter around maintained JSON tooling is still security-sensitive and requires adversarial tests.

## TeqFW and Version Reproducibility

[@teqfw/di 2.11.0](https://registry.npmjs.org/@teqfw%2fdi/2.11.0), Apache-2.0, released 2026-09-21, ESM, Node >=20 and no runtime dependencies, is the reviewed host composition version. Wire services can declare tokens without importing Container; recommend development-only composition testing and no Wire-owned Container or dependency lookup. All first-party ordinary modules still use DI; independent implementations are not required to adopt it.
Registry metadata and extracted published sources, not a moving README example, support these choices. Record package tarball integrity, license notices and resolved transitive graph in the future lockfile/release provenance. Exact-pin the first security-sensitive releases; review updates deliberately. No automatic upstream/schema/provider replacement is authorized.

## Mandatory DI Integration

**ACCEPTED:** ordinary source modules never statically import dependencies. The proposed [DI declarations](../code/di.md) inject Momoa's namespace into the strict Raw adapter, JOSE's namespace into WebCrypto, canonicalize's selected default function into Security, and self-contained generated validator namespaces into Codec/Security. Dependency-bearing Codec named producers return pure callable products; dependency-free Rules functions are injected Direct. No redundant wrapper around an already usable module namespace is needed. Focused raw/crypto adapters enforce Wire-specific safety, not dependency lookup.
Ajv belongs only in a development generation Composition Root. Fixed validators must have no runtime imports or hidden helper resolution; self-contained generation/bundling must be verified before implementation approval. Runtime dynamic imports, globals as module registries and service locators cannot bypass DI. Host Composition Roots configure Node or browser resolution; unavoidable standard platform primitives are documented separately from module dependencies.
