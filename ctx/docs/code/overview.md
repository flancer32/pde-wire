# Implementation Constraints

- Path: `ctx/docs/code/overview.md`
- Changed: `20261029`

Current iteration statuses are recorded in [acceptance and next implementation](../architecture/decisions.md): S1–S6.2 are independently ACCEPTED within their bounded package scope, including S6.1 Snapshot Comparison and S6.2 Time Rules. Host integration and full operational conformance remain unproven.

Refines [architecture](../architecture/overview.md); describes conventions for the implemented [Raw boundary](raw.md), [versioned Codec](codec.md), [Definition qualification](definition.md) and future capability modules.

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

Use current version-matched upstream contracts before introducing actual TeqFW or crypto API calls. [Dependencies](../environment/dependencies.md) and [DI](di.md) record the selected runtime pins and implemented bindings; the complete Codec, Crypto/Security and all nine Rules functions are independently ACCEPTED through S6.2. New changes and host/runtime qualification retain their evidence gates. See [testing](testing.md) and the [protocol verification specification](../verification/product/wire-conformance.md).

## Current Implementation Map

Codec/Security/Rules and replaceable Crypto architecture are accepted. Raw parser selection and versioned Codec producers, /codec export and declarations are implemented. Current executable signatures and export/provider choices are implemented and independently ACCEPTED within their bounded scopes. Optional generation changes and release/runtime readiness retain their evidence gates; local artifact distribution and GitHub-main development policy are selected directions.
Read [contracts](contracts.md) for exports, raw/parsed values, Codec/Security/provider/context/evidence DTOs and failures; [state/time](state-time.md) for pure transitions, atomic-use requirements, Snapshot comparison and integer time; [DI](di.md) for TeqFW composition and explicit host capabilities.
The implemented source map has Codec, Security, Rules and Runtime/WebCrypto public modules with private validation/JSON helpers. The earlier structural source inventory is src/Internal/Raw.mjs, src/Internal/Communication.mjs, src/Internal/Logical.mjs, src/Internal/Json.mjs, src/Internal/Definition.mjs, src/Internal/Schema.mjs and src/Codec.mjs; Runtime/WebCrypto, Security and Rules are now implemented as described below. [Architecture decisions](../architecture/decisions.md) gates implementation and dependency changes.
The first strict Raw increment implements native ESM, mirrored unit tests, real DI integration and packed-consumer checks. The initial four-kind slice added root vocabulary and the public codec subpath;
the Office connection/registry/signout, transit/preparation and final diagnostic/administrative expansions bring support to twenty-three cv:1 kinds; the complete twelve-kind unsigned Logical union now shares /codec. S2 now exports the bounded Security capability described below. The manifest now records accepted Node >=24.0.0, Node 24 development types and Apache-2.0; the C1 task explicitly authorizes the protected README/routing/declaration corrections. Root AGENTS.md and .gitignore remain unchanged.

## Historical First Codec Increment

This historical Codec foundation plan preceded the now-accepted Security and Rules increments below; signed message and session processing were subsequent work at that baseline. Step 1 (strict Raw) is complete. The Codec tasks complete structural step 2 and its artifact/DI/types/tests portions of steps 4–5. Communication structural coverage is complete; step 3 Definition qualification is implemented under the explicit Definition task. The later accepted Security/Rules/provider increments below supersede the historical missing-feature descriptions.

1. Qualify the smallest strict Raw design from the [parser comparison](../environment/dependencies.md). Reject invalid UTF-8/BOM/JSON, duplicate decoded names, unpaired surrogates, unsafe numeric lexemes and explicit byte/depth/token/work ceilings before untrusted values reach state or execution. Preserve complete JSON and safe own-property materialization.
2. **Completed communication structure:** all twenty-three normative cv:1 kinds with [exact fields/scalars](codec.md), synchronous encode/decode, real DI and independent consumer evidence. The final increment adds `office.not-forwarded`, `office.observation`, `communication.unsupported`, `admin.request`, `admin.evidence`, including closed conditional fields and primitive arrays. Maintain a per-kind normative constraint inventory; transit preserves opaque Compact strings byte-for-byte without verifying signatures. No transport handlers or administration effects follow from DTO support.
3. Definition handling preserves the complete document, arrays and extensions. Check required wrapper/baseline shape and qualify actual embedded 2020-12 meta-schema/local-reference/dialect/vocabulary behavior before claiming supported baseline semantics. If a required capability remains unsupported, fail explicitly; a fixed protocol-shape checker is not a complete schema validator. Do not validate Resource arguments or claim external projection support.
4. **Completed for this subset:** exact schemas.json/examples.json source snapshot, source manifest/license, implemented-only codec export/types. Carry the exact required normative resources with the reviewed manifest/license policy; no sibling source or runtime network/schema downloads. Export only implemented Codec types/functions with real `Pde_Wire_` metadata and usable public declarations; no placeholder Security/Crypto services.
5. **Completed for Raw and twenty-three-kind cv:1 Codec:** one test Composition Root, mirrored isolated unit tests, actual collaborators/producer lifetimes and installed strict NodeNext consumer. Definition coverage adds mirrored isolated tests and real meta-validator/installed-consumer checks. Use one test Composition Root and mirrored unit tests with explicit substitutions, real parser/Codec DI integration, deterministic positive/negative fixtures and ordinary strict NodeNext installed consumers. Verify actual packed namespace/artifact contents, npm addressing and missing bindings. Record only covered W01/W02/W04 and raw preparation for W03; D01/D02 retain host/projection and Snapshot obligations beyond Definition qualification, as specified under the [increment allocation](../verification/product/wire-conformance.md#increment-allocation-without-premature-conformance).

At this Codec baseline, signed processing, Crypto/JCS and Rules comparisons were subsequent work; they are now implemented through S6.2 below. Atomic replay reservation, session management, Invocation execution, OAuth2/MCP, real Office/Desk transport, persistent storage and full conformance remain host work. Do not grow this foundation into a generic validation/coordination framework. Exact parser/generation choices require the stated evidence; reviewed primary-source recommendations are not approvals.


## Historical First Logical Structural Increment

The explicit Logical session/trust task adds synchronous decodeLogical/encodeLogical
producers to /codec, a fixed Internal/Logical validator and actual readonly public
interfaces for session.hello, session.challenge, session.confirm and trust.acceptance.
See [Codec](codec.md#logical-session-and-trust-subset) for exact conditions, limits,
errors and sequencing boundaries. Raw adds selected signed root integers for lv,
without changing generic Resource-number or Communication behavior. The subsequent completion increment implements all eight remaining structural kinds.
At this historical baseline JWS/Crypto/Security/Rules were later work and VerifiedLogical was not yet exported. Current Security exports VerifiedLogical; runtime authority remains host-owned.


## Historical Complete Logical Structural Increment

All twelve lv:1 kinds use the same public Logical products. Snapshot qualifies each
complete Definition through the existing private qualifier on already detached JSON;
Invocation preserves arbitrary Resource arguments/data. Internal/Json extracts the
existing bounded iterative Definition detacher and adds iterative trusted serialization.
Raw adds a narrow nested Operation Timeout lexical selector without narrowing Resource
numbers. [Codec](codec.md#complete-logical-structural-coverage) owns exact fields,
conditions, limits, types and evidence boundaries. No Security/Rules implementation,
new runtime dependency, registry or authority-bearing output is introduced.

## S1 Crypto Increment

src/Runtime/WebCrypto.mjs implements the default four-operation producer via injected
Web Crypto and jose 6.2.13; /crypto/webcrypto and crypto-webcrypto.d.mts are public.
S2/S3 Security, JCS derivations and S4 Rules replay/allocation are implemented; S5.1 context comparisons are implemented; S5.2 communication/result comparisons are implemented. Earlier scope descriptions
above are historical for the Codec increments. S1.1 historically preserved JOSE 6.2.12 uncertainty with VERIFICATION_FAILED;
S1.2 on 6.2.13 distinguishes SIGNATURE_INVALID, provider failure and local key mismatch;
see [the actual failure contract](contracts.md#s1-crypto-adapter-limits-and-failure-contract).


## S2 Security JWS Profile

The explicit S2 instruction accepts the prior Codec/S1/S1.1 work and authorizes
src/Security.mjs, /security and security.d.mts. The S2 operations signLogical and verifySignature
are implemented. [Contracts](contracts.md#implemented-s2-boundary) owns validation,
identity, byte preservation and result/error semantics; [DI](di.md#s2s3-security-product)
owns the current dependency set, including the two S3 additions. The accepted Crypto/Raw/Logical implementations
are reused unchanged. No new dependency or generic canonicalization is introduced.
A genuine Security-produced VerifiedLogical establishes signature possession and structural validity only. Its structural type is not a provenance certificate: the calling host must guarantee that the record came from successful Security verification.
S3 derivations and S4 replay/allocation calculations are implemented below; S5.1 context comparisons are implemented; current authority stays host-owned;
hosts retain Person approval, current Grants, session and execution authority.


## S3 Security Derivations

Security adds compactHash, thumbprint, deriveSession, deriveAuthorization,
snapshotDigest and nonce to the preserved S2 methods. Exact canonicalize 5.1.0 is
injected for qualified RFC 8785 data; existing Logical validation is reused privately.
Hashes identify cryptographic inputs only. Session activation, approval records,
current Grants, replay, persistence, transport and execution remain host-owned.
The explicit S4 task accepts S3 and previous increments; S4 is accepted following independent audit; S5.1 and S5.2 are independently ACCEPTED within their agreed package scope.


## S4 Rules Sequence and Replay

The S4 increment introduced two synchronous named functions, advanceReplay and
allocateSequence, in dependency-free src/Rules.mjs; S5.1 extends the same module. /rules and rules.d.mts expose the
same Direct functions. No other production runtime is changed in this increment.
BigInt arithmetic validates uint64 values and the complete 256-bit bitmap invariants,
with a bounded eviction branch for large jumps. Pure calculations return fresh
frozen replacements without retaining input or selecting a scope. No runtime
imports, dependencies, storage, clock, locking or ingress coordinator are added.
[Contracts](contracts.md#implemented-s4-rules-boundary) defines safe error classes;
[state/time](state-time.md) separates arithmetic from host atomic reservation and
invalidation/handoff. S5.1 adds handshake/session comparisons; S5.2 communication/result context is implemented; S6.1 Snapshot comparison is implemented; S6.2 time functions are independently ACCEPTED within their package scope.


## S5.1 Handshake and Session Context

The S5.1 increment brought the total to four synchronous named Direct exports; S5.2 brought it to six, and S6.1/S6.2 to nine. checkHandshakeContext compares
one phase against explicit pending/approval/transcript data; checkSessionContext
compares supported non-result established messages against a trusted session snapshot
and authenticated delivery. Exact readonly unions and key pins live in types.d.ts;
/rules declarations expose the functions without source analysis or transpilation.
Successful checks return frozen signer/domain only and do not confer current authority,
consume nonces, activate a session or reserve replay. S5.1 is independently ACCEPTED;
S5.2 communication/result comparisons are implemented; S6.1 Snapshot comparison is implemented; S6.2 time arithmetic is independently ACCEPTED within its package scope.

S5.2 adds checkCommunicationContext/checkResult in the same source module, declarations
and mirrored Rules unit test. [Detailed DTOs and the complete fixed route matrix](context/communication-result.md)
separate original dispatch, live delivery and same-Office reattachment. No transport
manager, result manager, authority transition or new production dependency is added.


## Current Rules Surface

Exactly nine synchronous named Direct exports are implemented: advanceReplay, allocateSequence, checkHandshakeContext, checkSessionContext, checkCommunicationContext, checkResult, compareSnapshot, deskTime and officeTime. All nine are independently ACCEPTED within their agreed package scope. Their TeqFW names are Pde_Wire_Rules__ followed by the exact export name, without `$`; [DI](di.md) records each identifier. There is no default export.

checkCommunicationContext returns undefined. checkResult returns a frozen wrapper retaining the original message: Desk evidence has signer desk/domain protocol; Office evidence has null signer/domain. This validates supplied original-attempt evidence, not a Tool Outcome or current authorization. The host guarantees VerifiedLogical provenance, authenticated transport and same-original-Office continuity across changing connection labels, then owns replay reservation and effects.


## S6.1 Snapshot Comparison

The seventh Rules export compares host-qualified same-Authorization publication/current
report data and returns a frozen action/removal proposal. Exact canonical bytes resolve
equal-revision publication equality alongside the hash; BigInt orders uint64 revisions.
One linear merge yields sorted omitted Codes only for apply. No JCS, hashing, deep
Definition validation, host identity choice, storage or Permission mutation is added.
[State/time](state-time.md) specifies actions, safe DTO/storage checks and Gate atomicity.
S6.2 deskTime/officeTime is independently ACCEPTED within its package scope.


## S6.2 Conservative Time Rules

The eighth and ninth Rules exports deskTime/officeTime implement exact BigInt upper
bounds from authenticated retained evidence and host-qualified local samples/bounds.
All input millisecond values and output upper/limit values remain safe Number integers;
rate components are bigint. Readonly declarations preserve the two-kind Office union.
[State/time](state-time.md) owns equations and error policy.
This completes the requested independently ACCEPTED computational surface, with no
host clocks, state/effects, deadline reset, time service or retry coordinator.
