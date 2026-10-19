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
| A6 | TeqFW first-party modular monoliths with native ESM, explicit injection, application-owned Composition Roots; independent implementations interoperate through Wire, without npm/TeqFW adoption. Correctness/security → simplicity → availability. |
| A7 | Current source/test/type scaffold contains no runtime functionality. This task changes documentation only; API examples do not approve or implement contracts. |

## Recommended Decisions for Human Review

Every row is **PROPOSED — awaiting human architectural approval**. Details are owned by the linked documents, not duplicated here. Approval of documentation completion/commit does not imply approval of these executable choices.

| ID / actual problem | Concrete recommendation | Tradeoff / approval significance |
| --- | --- | --- |
| P1: Public capability/module boundaries | Three [surfaces](structure.md): Codec, Security, Rules; one explicit WebCrypto adapter. Direct pure functions plus constructed Security, no stateful manager. | Small export graph; Rules contains several related calculations instead of independent services. Human approval required for public naming/signatures/export boundaries. |
| P2: Host atomicity without package storage | [Pure transitions](../code/state-time.md); explicit current inputs; host serialization/CAS covering validity, reservation and handoff. No state-access DI contract. | Less hidden state; hosts must correctly implement concurrency/invalidation. Human approval required for contract allocation; mutex/transaction selection is host implementation detail. |
| P3: Strict parser/JCS/crypto implementation | [Momoa 3.3.13, canonicalize 5.1.0, jose 6.2.12](../environment/dependencies.md), native Web Crypto provider; Ajv 8.20.0 development-generated ESM validators. | Three small zero-transitive production dependencies; security-sensitive adapters remain necessary. Human approval required before production dependency changes. Internal tokenizer traversal/generator layout are implementation details constrained by checks. |
| P4: Runtime floor and browser support | [Node >=22.13.0](../environment/overview.md); qualify maintained 22/24 and native-Ed25519 Chromium/Firefox/WebKit lanes; no compatibility claim before tests. | Drops EOL Node 20 declared by scaffold; avoids pinning older JCS solely for it. Human approval required for engine/support policy. Exact tested versions recorded per release. |
| P5: Normative resources without sibling/network dependency | [Exact vendored source manifest](sources.md), locally generated fixed validators and test-only fixture copies. | Duplication of distribution bytes, not semantic authority; explicit update/review required. Human approval required for distribution and update policy. Hash-check implementation is detail. |
| P6: DI scope | [Pde_Wire_ namespace](../code/di.md), Crypto contract token and optional adapter; pure functions as-is, no mandatory DI runtime import. | Supports first-party late binding and ordinary JS callers. Human approval required for public tokens/metadata; concrete host provider mapping remains host policy. |
| P7: Versioning and acceptance | Explicit reviewed source/provider baseline; exact first dependency pins and development lockfile; pre-1.0 breaking APIs require a minor bump plus changelog/migration note, patches only compatible fixes. Wire lv/cv evolve independently of npm version. | Deliberate updates rather than automatic uptake. Human approval required for release policy and acceptable independent security/runtime evidence. No npm publication authorized here. |
| P8: First coherent implementation increment | Strict raw parser + complete fixed schema/communication Codec boundary, all W01–W04 cases, isolated and real-parser tests, explicit source manifest and portable import smoke test. | Useful foundation without premature handshake/session authority. It is partial package functionality, never a full Wire conformance claim. Human approves API/dependencies/runtime baseline before assignment. |

## Bounded Remaining Work

Parser resource ceilings are explicit per host call, not guessed global protocol limits. Hosts choose documented safe limits and tests verify boundary rejection; actual values are deployment details, not pending changes to Wire meaning.
Provider edge-case corpus, production clock bounds/suspension qualification, real storage atomicity, actual browser isolation and independent endpoint exchange require implementation evidence. No installed specialized skill establishes cryptographic audit or physical-clock qualification; retain those review/qualification gaps rather than inventing guarantees.
No UI documentation branch is needed for this library. No pending approval exists for normalized Core-entry timing, Office source-owned nonforward policy, Definition preservation or one-sided deletion finality: they are accepted PDE constraints.
