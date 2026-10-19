# Decisions and Approval Register

- Path: `ctx/docs/architecture/decisions.md`
- Changed: `20261019`

## Accepted and Inherited

| ID | Established constraint / basis |
| --- | --- |
| A1 | Shared Wire v1 implementation library for Gate/Desk/Office formats, crypto and checks; human scope confirmation 2026-10-19. Not an application. |
| A2 | Person authority; Gate Operator Permissions; Desk current Grants/final execution; Office mandatory mediation. Upstream owners in [sources](sources.md). Signature/transport success creates none of these authorities. |
| A3 | Exact Wire v1: strict raw bytes/closed shapes, independent lv/cv, Ed25519 JWS (not EdDSA), exact received segments, specified JCS/hash domains, 256-bit independently scoped replay windows, conservative session-relative monotonic arithmetic. No new ECDH/confidentiality/time service. |
| A4 | Invocation budget starts at normalized Gate Core entry before Core checks/async work; pre-entry external authentication/parsing excluded. All later Core work/Timeout determination/preparation counts. This is already accepted upstream, not awaiting approval. |
| A5 | No automatic Invocation retry/alternate route/queue; current Desk authority survives neither revocation nor deletion merely because Admission occurred. Timely admitted continuation and bounded original-result exceptions remain required. Account deletion blocks Gate results. |
| A6 | TeqFW first-party modular monoliths with native ESM, explicit injection, application-owned Composition Roots; independent implementations interoperate through Wire, without npm/TeqFW adoption. Correctness/security → simplicity → rapid evolution → availability. |
| A7 | Current source/test/type scaffold contains no runtime functionality. Accepted capability architecture is distinct from implementation or detailed executable approval. |
| A8 | Node >=24.0.0, stable native APIs, ESM and Web Crypto; no obsolete-runtime compatibility pipeline/fallback. Development Node declarations use major 24. |
| A9 | All ordinary first-party modules use TeqFW DI for internal, npm and provider dependencies; static imports only at application Composition Roots. No second dependency mechanism. |
| A10 | Pure utility named exports have no redundant default-object duplicates. Dependency-bearing functions use supported injected producers, not classes solely for DI. |
| A11 | Apache-2.0 selected for owned pde-wire and pde-skill material, including normative schemas and fixtures. Preserve unrelated third-party terms/notices. |

## A12: Capability Surfaces and Namespace — Accepted

On 2026-10-19, the human architect's “Approved Contracts, DI Namespaces, and First Executable Gate Slice” instruction explicitly accepts Codec, Security and Rules as the public capability surfaces, replaceable Crypto provider architecture and `Pde_Wire_` as the DI prefix. Wire owns no persistent state, authority manager, transport or Composition Root. No Wire implementation is authorized by this increment; changes here are documentation-only.
This accepts the capability split in P1 and the prefix/provider allocation in P6. It does not automatically accept exact helper signatures, WebCrypto/JOSE adapter requirements, npm exports, library pins, generated-validator technique, source distribution/update policy or versioning. The corrective decisions below now select artifact distribution/development policy while preserving the remaining evidence gates. No executable namespace metadata is added until real source exists.

## Corrective Decisions — Accepted

The architect's repository/dependency and minimal-validation instruction of 2026-10-19 supersedes earlier recommendations that preselected a parser, mandatory generated validators or fixed first-party dependency revisions.

| ID | Accepted constraint |
| --- | --- |
| A13 | Fail fast at untrusted boundaries: reject the first required failure without coercion, normalization, defaults, stripping or silent repair. Do not repeatedly schema-check already trusted internal values or build a universal validation framework. |
| A14 | Normative closed control objects reject unknown fields: logical/communication/session/authorization structures, protected headers and exact public JWKs. Resource arguments/results, Definition documents, embedded Resource schemas and explicitly extensible content retain complete owner-defined fields. Ordinary internal DTO extras are not inherently Wire violations. |
| A15 | Node 24 remains the shared Core/Wire minimum. Node 26 is optional evidence only; Temporal does not qualify monotonic continuity/rate bounds. No obsolete-runtime fallback or multi-version framework. |
| A16 | One configurable test Composition Root per package resolves actual source subjects through TeqFW, with fresh Containers and explicit registered collaborator doubles. Real host Preprocessors verify abstract bindings separately. Direct/manual graph assembly is not the standard unit-test mechanism. |
| A17 | Wire owns no persistence, authority, replay storage, transport, user/account management or runtime Composition Root. Crypto is host-selected; exact signed bytes and fixed Ed25519 profile remain mandatory. No unnecessary automation, recovery or coordination framework. |

Priority is correctness and security → simplicity → rapid evolution → availability. A1–A12 remain accepted.

## Implementation Direction

| ID | Selected direction and bounded next action |
| --- | --- |
| I1 | Unpublished first-party dependencies use GitHub `main` in manifests, or selected published npm versions. No cross-repository file/link/workspace/absolute paths or human-selected commit pins. Commit ordinary npm lockfiles; separately refresh and check actual current main. No dependency is added to this source-free Wire scaffold. |
| I2 | Carry exact reviewed normative resources locally, with source revision/path, hash, destination and license/provenance under the [distribution policy](sources.md#artifact-distribution-policy). No runtime GitHub/schema fetch. Provenance revisions identify copied bytes; they are distinct from moving dependency branches. |
| I3 | A strict bounded raw-input adapter preserves lexical evidence before ordinary JSON materialization. Compare maintained tooling and a minimal lexical guard using the [candidate assessment](../environment/dependencies.md); no parser choice is approved yet. |
| I4 | The next bounded increment is [Codec foundation](../code/overview.md#first-codec-increment): strict raw input, fixed communication messages, complete JSON/Definition handling, real DI and independent consumers. Signed processing and Crypto remain later work. |

## Still Requiring Implementation Evidence

| ID | Evidence required before the corresponding choice/claim |
| --- | --- |
| E1 | Momoa versus another maintained parser/tokenizer or a minimal lexical guard: exact duplicate, Unicode, numeric, grammar and resource-limit behavior on real negative fixtures. Recommendation is not parser approval. |
| E2 | Whether optional Ajv development-time generation saves enough complexity; exact generated module shape, helper closure, license inventory, reproducibility and TeqFW compatibility. Fixed shape checks must not claim full Draft 2020-12 validation. |
| E3 | Preferred JOSE/canonicalize adapters: exact Ed25519/serialization/failure behavior, actual Node/Web Crypto interoperability and deterministic vectors. No library installed or runtime-qualified in this corrective task. |
| E4 | Detailed public signatures/exports and ordinary external declaration resolution; artifact contents and first real Codec implementation must supply evidence. Existing full draft contracts retain future scope. |
| E5 | Production persistence, atomicity, clocks/suspension, browser/runtime qualification, independent endpoints and publication/release policy. Node 26 availability creates no qualification or new minimum. |

Previous P1/P6 architecture is accepted in A12; P2's no-storage boundary remains accepted while its exact transition signatures remain future design. P3's mandatory Momoa/Ajv set is withdrawn. P5 distribution direction is selected as I2. P7 exact initial first-party manifest pins are superseded by I1; release readiness remains E5. P8 becomes I4, without authorizing executable Wire work in this corrective task.

## Bounded Remaining Work

Parser resource ceilings are explicit per host call, not guessed global protocol limits. Hosts choose documented safe limits and tests verify boundary rejection; actual values are deployment details, not pending changes to Wire meaning.
Provider edge-case corpus, production clock bounds/suspension qualification, real storage atomicity, actual browser isolation and independent endpoint exchange require implementation evidence. No installed specialized skill establishes cryptographic audit or physical-clock qualification; retain those review/qualification gaps rather than inventing guarantees.
No UI documentation branch is needed for this library. No pending approval exists for normalized Core-entry timing, Office source-owned nonforward policy, Definition preservation or one-sided deletion finality: they are accepted PDE constraints.
