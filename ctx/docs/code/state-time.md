# Proposed State and Time Calculations

- Path: `ctx/docs/code/state-time.md`
- Changed: `20261020`

**PROPOSED — awaiting human architectural approval.** These synchronous Rules exports refine [state ownership](../architecture/structure.md), using the value/error policy in [contracts](contracts.md). They perform no reads, writes, locking, clock sampling, timers or execution. All local state is host-owned, including its serialization format.

## Replay and Sequence

```js
advanceReplay({state, sequence}); // -> ReplayState, or REPLAY_REJECTED
allocateSequence({state}); // -> {sequence:string, state:SequenceState}
```

`ReplayState = {top:bigint, bitmap:bigint}`: initial `{top:-1n, bitmap:0n}`; thereafter top is uint64, bitmap is a nonnegative 256-bit integer, bit zero represents top and must be set. Reject malformed state, bits representing negative sequences, or out-of-range values. `sequence` is a canonical uint64 decimal string. No Number conversion.
If sequence exceeds top, shift toward older bits by min(delta,256), mask to 256 bits, update top, set bit zero. Otherwise reject distance >=256 or an already set bit; set the unseen in-window bit. Gaps and out-of-order messages are legal. A large jump does not allocate unbounded memory.
The API cannot select a window/domain by itself: host keys state by exact `(session, signer-direction, inferred domain)` returned by the applicable handshake/session/result check. Protocol and observation windows are independent. No lane field from untrusted data selects the domain.

`SequenceState = {next:bigint|null}`: initialize under the authenticated session mode: existing-mode directions start at 0n; Gate starts at 0n; a new/continued Desk emits trust.acceptance at protocol sequence 0 and subsequent Desk messages start at 1n (including its separate observation allocator). Null means exhausted. Return next as canonical string and new state with next+1, or null after maximum uint64. A further allocation rejects SEQUENCE_EXHAUSTED; host retires session, never wraps. Failed signing/sending can burn a value; it cannot be reused. Fresh existing-mode directional domains start at zero under upstream rules.

## Atomic Use Is a Host Contract

Minimum receiver procedure, serialized across all workers/tabs using that state:

1. Acquire immutable bytes and complete structural/signature verification with the explicitly selected key; record which trusted context version was used.
2. Enter the owner critical section. Recheck current relationship/pending/result-only applicability and all invalidation/context preconditions; run the applicable focused context/result check against current state and actual authenticated delivery.
3. Calculate advanceReplay from the current scoped window, commit replacement and transfer once to logical handling in the same invalidation-serialized ordering. A compare-and-swap may use an owner record version, but it must cover validity and handoff as well as the bitmap; retrying this local calculation cannot resend anything.
4. Evaluate host logical acceptance/availability/Grants and serialized Desk Admission. Refusal at this stage consumes the authenticated message sequence. Invalid bytes/signature/version/context never reach reservation. A crash after reservation can lose a message; do not replay it to recover execution.

Sender allocation, signing applicability and handoff must likewise be ordered against session invalidation. A mutex in one process is enough only if it is the sole authority for that state; multiple independent in-memory locks are not. Storage rollback/state loss invalidates the entire session. Transport reconnection preserves state only when its continuity is intact.
No universal transaction/store adapter, callbacks into arbitrary state services or mandatory persistence is proposed. Host tests prove the actual concurrency invariant. Pure transition unit tests cannot prove atomic reservation, invalidation serialization or at-most-once Resource execution.

Result-only retained windows are the original receive domain state, never reset copies or merged windows. Hosts restrict them to frozen original requests until original budget/account/communication validity ends. Account deletion blocks even such results. New authorization cannot consume old state.

## Snapshot Ordering

```js
compareSnapshot({accepted, incoming}); // -> SnapshotComparison
```

`accepted` is null or `{revision:string, contentHash:string, snapshot:Snapshot, canonicalBytes:Uint8Array}` for the same authorization.
`incoming` is `{kind:'publication', revision, contentHash, snapshot, canonicalBytes}` or `{kind:'current-report', revision, contentHash}`. Inputs must already have passed Security digest/full-shape checks and current context/replay checks; current-report additionally needs the live fresh check nonce. No comparison across authorizations.
`SnapshotComparison = {action:'apply'|'duplicate'|'ignore-older'|'request-publication'|'equal', removedCodes:readonly string[]}`.

- Publication with no accepted state or greater revision: apply; removedCodes is sorted old-minus-new Code set (empty without old state). Proposed next content is exactly incoming. No inherited state is accepted for a new authorization.
- Equal publication: compare digest and canonical bytes; identical is duplicate with no removals. Unequal is CONTENT_CONFLICT. Do not repeat omissions after later Person grants.
- Older publication: ignore-older, no effects. It can be delayed, not proof of rollback.
- Fresh current-report with no accepted state/newer revision: request-publication, no effects. Equal hash is equal; equal revision/different hash or fresh lower revision is CONTENT_CONFLICT. Gate's null/null report is legal input to the corresponding exchange context, not an incoming Desk current-report.

Only a true apply proposal supplies removal effects. Revision gaps imply no historical removals; same-Code Definition updates imply none. Wire returns no storage mutation. Gate rechecks current Office/authorization/revision at effect and makes publication/Permission deletions consistently visible. Optional Accepted is generated only afterward. Desk owns monotonic revision production, initial zero and refusal on exhaustion.

## Time Inputs

```js
deskTime({readings, bounds, sample, startMs, timeoutMs}); // -> TimeDecision
officeTime({evidence, bounds, sample, startMs, timeoutMs}); // -> TimeDecision
```

All wire milliseconds/durations are Number safe nonnegative integers. All calculations convert validated operands to BigInt, preserving signed intermediate offsets; never mix host epochs or use wall clock. Return only range-checked safe numeric outputs. An unsafe wire token was already rejected at the raw boundary. `startMs+timeoutMs` must fit `[0,2^53-1]` before use.
`sample = {epoch:string, ms:number, continuous:boolean}` is a host-qualified local reading. The identifier is host-local continuity provenance; empty/mismatched epoch, false continuous, backward age, missing/unknown bounds or overflow is TIME_UNSAFE. An attacker-provided boolean cannot qualify a clock.

`readings = {g1Ms,d2Ms,d3Ms,g4Ms, deskEpoch:string}` comes from authenticated matched session transcripts plus the Desk's retained local epoch. Host verifies Gate G1/G4/start share their epoch; these epoch IDs are not wire fields. G4>=G1 and D3>=D2 required.
`bounds` for Desk is `{rate:{numerator:bigint,denominator:bigint}, epsilonMs:number, epsilonNowMs:number}`. Rate is a nonnegative rational upper bound on absolute Gate-minus-Desk offset change per Desk millisecond, denominator positive; epsilon terms are justified safe nonnegative integer upper bounds. The host derives a conservative relative rate from physical clock qualification, not a midpoint or measured network symmetry. All ceiling products use exact division `(product + denominator - 1)/denominator`.

Desk calculation uses the upstream equations: L0=G1-D2; U0=G4-D3; E0=epsilon+ceil(rate*(D3-D2)); reject empty/inconsistent widened interval. At current Desk d>=D3, upper=d+U0+E0+ceil(rate*(d-D3))+epsilonNow. Negative/out-of-range upper is unsafe. Lower/upper offset intermediates may be negative; do not clamp them or round down. sample.epoch must equal deskEpoch.

Office `evidence` is one of:

- `{kind:'prepared', epoch:string, oReadyMs:number, gateMs:number}` from the exact authenticated ready POST response after that Office's saved Oready;
- `{kind:'confirm', epoch:string, o3Ms:number, g4Ms:number}` from its saved Challenge-forward sample O3 and later authenticated bound Confirm G4.

Office bounds are `{rate:{numerator,denominator}, epsilonMs:number}` for Gate relative to Office, with capture/quantization/check-to-forward uncertainty included. At local o>=reference, upper=gateReading+(o-reference)+ceil(rate*(o-reference))+epsilon. Evidence epoch must match sample.epoch. Host binds the evidence to exact session/account/Mount/Office/channel context before calculation; timestamps alone are never portable authority. An old valid sample includes all elapsed drift; no invented freshness timer.

`TimeDecision = {withinBudget:boolean, gateUpperMs:number, gateLimitMs:number}`. withinBudget is true only for strict upper<limit; equality/expiry returns false, not TIME_UNSAFE. It means the numerical conservative test passed with supplied assumptions; deskTime does not admit and officeTime does not forward. Invalid timing evidence rejects and cannot grant a new budget.
Gate's own waiting check remains local `now < start+timeout` under its continuous epoch; the library does not sample start, select policy Timeout or implement Gate's Invocation lifecycle. Normalized Core entry owns the start, before all Core checks; pre-entry external authentication/parsing is excluded. Later Timeout determination, preparation, signing, session changes and waiting consume it without refund.

## Example Host Orchestration

```js
// Established invocation.request at Desk; not the handshake path.
// Host-owned serialized operation; illustrative boundaries, not a new Wire API.
const verified = await security.verifySignature({compact, publicJwk, limits});
await owner.withCurrentSession(async (current) => {
    const scope = rules.checkSessionContext({record: verified,
        session: current.context, delivery});
    const next = rules.advanceReplay({state: current.window(scope),
        sequence: verified.message.seq});
    // Owner commits reservation and performs its logical handoff atomically
    // against invalidation. Desk owns current Grants and serialized Admission.
    await current.reserveAndHandle({record: verified, scope, next});
});
```

`withCurrentSession`, window and reserveAndHandle are illustrative host operations, not proposed library exports or a prescribed store API. Ordinary unit fakes can test calculations; actual owner integration must prove ordering and sampling at effect. Post-Admission confirmation/execution remains under current Desk authority and may continue after expiry; no second executor deadline, replay retry or automatic recovery is added.


## S3 Inputs Do Not Own State

Security now derives matching authenticated transcripts, approval fingerprints and
canonical Snapshot bytes/hash. These immutable derivation records do not activate a
session, prove a retained approval, compare revisions, reserve replay state or apply
Permissions. The proposed Rules and atomic host procedures above remain separate.
