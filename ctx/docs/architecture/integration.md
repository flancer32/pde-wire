# Integration and Verification Boundaries

- Path: `ctx/docs/architecture/integration.md`
- Changed: `20261029`

Current iteration statuses are recorded in [acceptance and next implementation](decisions.md): S1–S6.2 are independently ACCEPTED within their bounded package scope, including S6.1 Snapshot Comparison and S6.2 Time Rules. Host integration and full operational conformance remain unproven.

[Source authority](sources.md) owns citations. This design applies the Trust, Mount Lifecycle, Discovery/Exposure and Invocation contracts and their trust-establishment, reconnection/removal, Snapshot, Invocation and observation interactions. Gate API is an organization precedent, not a Wire contract owner.

## Incoming Logical Data

1. Host selects expected relationship or live pending establishment from authenticated delivery context, without trusting payload key selectors.
2. Security checks strict Compact framing and raw protected-header/profile bytes, binds the explicit pinned/proposed key and kid, verifies the unchanged Compact and compares the authenticated payload bytes. It then applies strict Raw/Logical Codec validation and determinable signer-identity checks to that payload. An initial proposed key establishes possession only; Person approval remains independent.
3. Rules uses checkHandshakeContext for establishment, checkSessionContext for active non-result traffic, or S5.2 checkResult for original-attempt results/Office assertions. These compare fixed roles/versions, tuple, authorization/session and actual delivery against explicit owner records. checkResult combines original-request correlation with evidence cross-fields before any applicable reservation. Gate Acceptance additionally recomputes stable approval/session derivations before owner commitment.
4. In the owner's serialized section, revalidate current applicability/invalidation and recalculate context checks as needed; reserve the correct replay window and hand off at most once to logical handling. Cryptographic work can precede this section using detached input, but its context snapshot cannot replace current checks.
5. Host evaluates Operation availability, current Grants and Desk authorization after valid sequence reservation. A valid but refused logical message consumes its sequence. Invalid bytes/signature/version/context consume none. Wire v2 Desk handling does not compare Invocation age or enforce Gate's timeout.

The package offers no combined `verifyAndExecute` or permissive `verify` shortcut. No message-controlled schema/key URI is fetched. Native/provider error details and raw JWS/Payload never enter diagnostics.

## Handshake and Snapshot

Use `new`, `continue`, `existing` only under the matching host-owned pending/relationship state. Match exact Hello/Challenge/Confirm hashes, tuple, attempt and pinned keys; consume successful live challenges once under invalidation serialization. Trust Acceptance uses the retained establishment/initial Grant binding and fresh transcript; it creates no missing local approval.
Snapshot application requires current Office association at effect, unlike the original-route result exception. Compare full canonical content and uint64 revisions in the same authorization; compute omitted Codes only for a newer complete publication. Gate commits accepted visibility and Permission deletions consistently, then may issue optional signed acknowledgment. Fresh revision-check nonces distinguish a delayed publication from a freshly-behind report.

## Gate, Desk and Office Use

| Consumer | Reuses | Retains exclusive ownership |
| --- | --- | --- |
| Gate Trust/Snapshot/Invocation owners | Codec/Security/Rules, immutable request hash/result bindings; legacy v1 time arithmetic only. | Operator auth/Permissions, approved keys/pending state, Gate-local start/timeout, route and dispatch guard, Snapshot effects and outcome projection. |
| Desk Core | Same logical processing, handshake derivations and replay; no v2 Invocation-age estimate. | Person approval/Grants, challenge consumption, current execution authority, confirmation and Resource behavior. |
| Office Bridge | Versioned Communication DTOs/context and Security.compactHash for exact JWS hash without signature certification; no v2 Invocation-time check. | Registered frame/identity readiness, authenticated delivery, immutable exact relay bytes, sole forwarding/nonforwarding guard. No endpoint signature certification by relay alone. |

Wire v2 preparation carries identifiers and a bounded live-Invocation snapshot, no budget or arguments. `gate.prepared` is valid only as the exact ready-POST response on its authenticated context; it is no execution evidence. Outer communication labels never override signed inner bindings. A shared frame or stream does not share account/time/session authority.

Gate Core captures and enforces its one local Invocation timeout immediately on normalized Invocation entry; no Wire clock helper creates it on Gate's behalf. External authentication/parsing precedes entry, and all later Core work counts even before Timeout determination. No session replacement/preparation step extends the budget. Wire v2 carries no Invocation age/deadline to Office or Desk; delivered work may continue after Gate timeout under current Desk authority. Legacy Wire v1 retains its old timing fields only for explicit compatibility.

## Evidence

Signature, correlation and structural evidence checks are reusable; source honesty and owner guards are prerequisites. A functioning authenticated original Office can assert terminal nonforwarding under the accepted policy; Gate must verify its own dispatched request, exact route/hash and lack of contradictory evidence. This is not cryptographic proof against a malicious Office.
A Desk result retains Desk outcome/effects and Resource attribution. HTTP 2xx, readiness, timeout or absent observation prove no execution. Unknown/conflicting evidence stays uncertain; API adapters outside Wire translate it. No retries, cancellation, automatic uncertain-outcome recovery or late-result store follows a successful library call.

## First Package Integration Boundary

The initial shared integration-test runtime is Node.js 24+. Gate Core's [package integration plan](https://github.com/flancer32/pde-gate-core/blob/main/ctx/docs/code/integration-plan.md) separates deterministic package/DI/public-contract evidence from later real Office/Desk E2E conformance. Test doubles may supply owner state and simulated delivery, but the Wire codec/security/rules exercised in a package integration claim must be actual implementations. A fake Crypto or Wire service proves only the bounded consumer test using it.
No Gate API dependency, state manager, durable queue or recovery coordinator is added to Wire. Hosts translate public Operation names to the selected account-scoped route and Wire Code; Wire never receives public API Context or Credentials. The [Core compatibility matrix](https://github.com/flancer32/pde-gate-core/blob/main/ctx/docs/architecture/integration.md#cross-package-compatibility-baseline) records cross-package mappings without owning Wire signatures.


## Implemented S5.1 Guarantee Boundary

Security verification yields cryptographic authenticity and a structurally valid
Logical record; it does not identify the current relationship. The synchronous
checkHandshakeContext/checkSessionContext functions compare that record to explicit
trusted owner snapshots and authenticated delivery metadata. They return only the
matched signer and kind-inferred sequence domain. A valid signature with a different
role, tuple, Office, transcript, session or authorization cannot pass that comparison.

Snapshot currency is an independent host fact. Gate/Desk revalidate pending/session
validity, Person approval and authority, then serialize replay reservation and
logical handoff against invalidation. Context comparison neither performs nor proves
those effects. New Challenge key possession does not approve a key, Acceptance does
not activate a session or authorize execution, and unchanged old context snapshots
cannot establish continuity after deletion or loss. S5.2 supplied transport/original-result comparisons are implemented; actual result-only
lifecycle and transport authentication remain host gates; S6.1 Snapshot ordering and S6.2 numerical time calculations are implemented.

## S5.2 Communication and Original-Result Boundary

Actual Codec qualification precedes checkCommunicationContext; transport-authenticated
source, path and live association come from the host, never inbound labels. Fixed
22-kind direction/path restrictions and exact pending correlation are documented in
[Communication/Result contracts](../code/context/communication-result.md). No readiness,
Person approval or authority follows from an undefined success return.

Desk results follow Security → checkResult → original protocol replay reservation.
Office not-forwarded follows Codec → authenticated source/continuity comparison →
host evidence policy, with no endpoint signer/window. Original dispatch and current
delivery are separate records; host-proven reattachment of the same original Office
can use a new connection label. Reassociation cannot transfer the result to a new
Office. Account/deadline/retained-window and contradictions are Gate-owned gates.
Neither variant computes Outcome or restores general-session authority.


## S6.2 Time Proposal and Effect Boundary

This section applies only to legacy Wire v1 deadline qualification. Current Wire
v2 Invocation timeout ownership is defined by [A18](decisions.md); no Desk or Office time proposal is part of v2 Invocation handling.

Desk supplies matched authenticated G1/D2/D3/G4, a retained Desk epoch, justified
relative rate/capture/commit bounds, and a current sample at serialized Admission.
Signature/context verification precedes host-selected replay reservation; numerical
refusal consumes that valid sequence. Only the host can check live Session/current
Grants and initiate Admission consistently against invalidation.

Office supplies either its exact ready-POST/authenticated gate.prepared response pair,
or its retained Challenge-forward O3 and later authenticated Confirm G4. Bind evidence
to current account/Office/connection/channel/Mount/session; timestamps are no portable
proof. Missing/lost/foreign response supplies no readiness. Both helpers reject false
continuity or wrong epochs. Old valid evidence accumulates all drift, without fixed TTL.

A true TimeDecision is only a numeric proposal. Office still owns live WindowProxy,
registration/association/session and its sole-forward guard; Gate still owns its final
original-epoch budget check. Capture precision, sample-to-commit/forward uncertainty,
real restart/suspension, HTTP/SSE/postMessage ordering and actual deadline/reassociation
races require H/X/R evidence. Tests provide no process/transaction/browser guarantee.
