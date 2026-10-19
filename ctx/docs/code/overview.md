# Implementation Constraints

- Path: `ctx/docs/code/overview.md`
- Changed: `20261019`

Refines [architecture](../architecture/overview.md); describes conventions for the implemented [Raw boundary](raw.md) and future capability modules.

- Use native JavaScript `.mjs` under `src/` with JSDoc; do not introduce TypeScript production source or a mandatory transpiler.
- Use PascalCase module/namespace segments and a principal default export for constructed services; pure utilities and named producers use named exports without default collections. The selected namespace is `Pde_Wire_`; publish metadata only with actual mapped source.
- Ordinary implementation/consumer modules have no static ESM imports, including internal, npm, runtime-provider and generated-helper dependencies. No dynamic-import bypass or hidden lookup. Static imports belong only in application Composition Roots.
- Dependency-free pure utilities have named exports without a duplicate default object; dependency-bearing named producers return functions with injected dependencies.
- Declare injected dependencies explicitly through export-scoped `__deps__`; constructors or named producers receive them. A host resolves contracts and selects implementations; components do not create containers or import concrete sibling services to bypass composition.
- Module-level exported functions use function declarations. Constructor-private helpers use `const` function expressions; container-managed public behavior is attached to `this` inside the constructor.
- Keep one canonical root `types.d.ts`. Use namespace-based static aliases without runtime `$` markers; reserve `__Class` for constructor types. Keep external Node/npm types inline at use sites.
- Public subpaths must provide ordinary NodeNext-compatible declarations with no JavaScript-source-analysis requirement. Internal JSDoc programs include only the dependency type maps and referenced sources they actually use. The current finite-scope template include list is not a universal dependency-discovery rule; review it against the actual graph when dependencies are selected.
- Keep runtime effects and mutable state boundaries explicit. Never log raw invocation JWS, arguments/results, credentials or private keys as diagnostics.
- Do not add wire defaults, acceptance coercion, silent unknown-field removal or message-controlled remote fetches.

Use current version-matched upstream contracts before introducing actual TeqFW or crypto API calls. [Dependency candidates](../environment/dependencies.md) and [DI](di.md) record reviewed concrete proposals; the capability split, replaceable Crypto architecture and `Pde_Wire_` are accepted, while detailed dependencies/exports/signatures still require their evidence gates and are not implemented. See [testing](testing.md) and the [protocol verification specification](../verification/product/wire-conformance.md).

## Review-Ready Design Map

Codec/Security/Rules and replaceable Crypto architecture are accepted. Detailed executable signatures, export/provider choices, parser selection, optional generation and release readiness retain their evidence gates; local artifact distribution and GitHub-main development policy are selected directions.
Read [contracts](contracts.md) for exports, raw/parsed values, Codec/Security/provider/context/evidence DTOs and failures; [state/time](state-time.md) for pure transitions, atomic-use requirements, Snapshot comparison and integer time; [DI](di.md) for TeqFW composition and explicit host capabilities.
The proposed source map has Codec, Security, Rules and Runtime/WebCrypto public modules with private adapters and any justified generated validators. The sole current source module is src/Internal/Raw.mjs; other modules remain future scope. [Architecture decisions](../architecture/decisions.md) gates implementation and dependency changes.
The first strict Raw increment implements native ESM, mirrored unit tests, real DI integration and packed-consumer checks. Root JsonValue is the only exported type; no public executable subpaths exist. The manifest now records accepted Node >=24.0.0, Node 24 development types and Apache-2.0; root README and other protected files remain unchanged.

## First Codec Increment

The next implementation task is a bounded Codec foundation, not signed message or session processing. Only step 1 (strict Raw) is implemented by the subsequent dedicated task; steps 2–5 remain future work except shared testing/metadata needed for Raw. Preserve full future Security/Rules/provider draft scope without eagerly implementing it.

1. Qualify the smallest strict Raw design from the [parser comparison](../environment/dependencies.md). Reject invalid UTF-8/BOM/JSON, duplicate decoded names, unpaired surrogates, unsafe numeric lexemes and explicit byte/depth/token/work ceilings before untrusted values reach state or execution. Preserve complete JSON and safe own-property materialization.
2. Communication Codec encodes/decodes the fixed `cv:1` concrete schema kinds: `office.attach`, `office.attached`, `office.connected`, `office.registry.query`, `office.registry`, `office.signout`, `office.signedout`, `channel.hello`, `channel.ready`, `channel.identity.query`, `channel.identity`, `gate.transit`, `office.transit`, `channel.transit`, `gate.prepare`, `office.prepared`, `gate.prepared`, `office.not-forwarded`, `office.observation`, `communication.unsupported`, `admin.request`, `admin.evidence`. Maintain a per-kind normative constraint inventory; transit preserves opaque Compact strings byte-for-byte without verifying signatures. No transport handlers or administration effects follow from DTO support.
3. Definition handling preserves the complete document, arrays and extensions. Check required wrapper/baseline shape and qualify actual embedded 2020-12 meta-schema/local-reference/dialect/vocabulary behavior before claiming supported baseline semantics. If a required capability remains unsupported, fail explicitly; a fixed protocol-shape checker is not a complete schema validator. Do not validate Resource arguments or claim external projection support.
4. Carry the exact required normative resources with the reviewed manifest/license policy; no sibling source or runtime network/schema downloads. Export only implemented Codec types/functions with real `Pde_Wire_` metadata and usable public declarations; no placeholder Security/Crypto services.
5. Introduce one test Composition Root and mirrored unit tests with explicit substitutions, real parser/Codec DI integration, deterministic positive/negative fixtures and ordinary strict NodeNext installed consumers. Verify actual packed namespace/artifact contents, npm addressing and missing bindings. Record only covered W01/W02/W04, D01/D02 and raw preparation for W03 under the [increment allocation](../verification/product/wire-conformance.md#increment-allocation-without-premature-conformance).

Signed logical/header/JWS processing, cryptographic providers/JCS derivations, replay reservation, session management, Invocation, OAuth2/MCP, real Office/Desk transport, persistent storage and full conformance remain later increments. Do not grow this foundation into a generic validation/coordination framework. Exact parser/generation choices require the stated evidence; reviewed primary-source recommendations are not approvals.
