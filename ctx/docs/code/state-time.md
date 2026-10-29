# State and Time Calculations

- Path: `ctx/docs/code/state-time.md`
- Changed: `20261029`

Current iteration statuses are recorded in [acceptance and next implementation](../architecture/decisions.md): S1–S6.2 are independently ACCEPTED within their bounded package scope, including S6.1 Snapshot Comparison and S6.2 Time Rules. Host integration and full operational conformance remain unproven.

**Version scope:** `deskTime` and `officeTime` implement legacy Wire v1 deadline qualification only. They are not used by or required for Wire v2 Invocation requests, Session handshakes or preparation. The 2026-10-29 [Gate-only timeout decision](../architecture/decisions.md) supersedes these cross-endpoint checks for current v2 traffic; preserve them only for explicit v1 compatibility.

**S4 implemented:** advanceReplay and allocateSequence. **S5.1 implemented:** checkHandshakeContext and checkSessionContext. **S5.2 implemented:** checkCommunicationContext/checkResult; **S6.1 implemented:** compareSnapshot; **S6.2 implemented:** deskTime/officeTime, independently ACCEPTED within package scope. These synchronous Rules calculations refine [state ownership](../architecture/structure.md), using the value/error policy in [contracts](contracts.md). They perform no reads, writes, locking, clock sampling, timers or execution. All local state is host-owned, including its serialization format.

## Replay and Sequence

Implemented named Direct exports in src/Rules.mjs, published through /rules and rules.d.mts. No collaborators, default export or producer metadata.

```js
advanceReplay({state, sequence}); // -> ReplayState, or REPLAY_REJECTED
allocateSequence({state}); // -> {sequence:string, state:SequenceState}
```

`ReplayState = {top:bigint, bitmap:bigint}`: initial `{top:-1n, bitmap:0n}`; thereafter top is uint64, bitmap is a nonnegative 256-bit integer, bit zero represents top and must be set. Reject malformed state, bits representing negative sequences, or out-of-range values. `sequence` is a canonical uint64 decimal string in [0,18446744073709551615]. No Number conversion. top is in [-1,2^64−1] and bitmap in [0,2^256−1]; top=-1 requires bitmap=0. For 0<=top<255, bitmap must be smaller than 2^(top+1).
If sequence exceeds top, shift toward older bits by min(delta,256), mask to 256 bits, update top, set bit zero. Otherwise reject distance >=256 or an already set bit; set the unseen in-window bit. Gaps and out-of-order messages are legal. A delta >=256 immediately discards history; all actual transition shifts are below 256 bits. A large jump does not allocate unbounded memory. Every result is fresh and frozen; the supplied state is never changed. Exact errors and descriptor validation are specified in [contracts](contracts.md#implemented-s4-rules-boundary).
The API cannot select a window/domain by itself: host keys state by exact `(session, signer-direction, inferred domain)` selected by the host (S5.1 handshake/session comparisons are implemented; S5.2 original-result comparisons are implemented). Protocol and observation windows are independent. Only gate.observation and desk.observation select observation; other applicable session Logical messages use protocol. Authenticated type and trusted context fix signer direction; S4 accepts none of these selectors. No lane field from untrusted data selects the domain.

`SequenceState = {next:bigint|null}`: initialize under the authenticated session mode: existing-mode directions start at 0n; Gate starts at 0n; a new/continued Desk emits trust.acceptance at protocol sequence 0 and subsequent Desk messages start at 1n (including its separate observation allocator). Null means exhausted. Return next as canonical string and new state with next+1, or null after maximum uint64. A further allocation rejects SEQUENCE_EXHAUSTED; host retires session, never wraps. Failed signing/sending can burn a value; it cannot be reused. Fresh existing-mode directional domains start at zero under upstream rules.

The host supplies initialized state explicitly; allocateSequence never initializes
from session mode. Representative host-selected starting states:

| Selected outgoing scope | Host-supplied next |
| --- | --- |
| Existing-mode direction, either domain; Gate direction | 0n |
| New/continued Desk protocol, before Trust Acceptance | 0n (reserved for Acceptance) |
| New/continued Desk observation after applicable establishment conditions | 1n |

## Atomic Use Is a Host Contract

**A pure replay transition is not a replay reservation.**

Minimum receiver procedure, serialized across all workers/tabs using that state:

1. Acquire immutable bytes and verify structure/signature using the expected public key.
2. Validate the current authenticated context, including role/tuple/session/fingerprint and delivery; S5 and host integration own these checks.
3. Enter the state owner's serialized section shared by every worker/tab using that state.
4. Recheck current relationship, pending or retained-result applicability against invalidation.
5. Calculate advanceReplay using the current selected window.
6. Commit the replacement window and transfer the message to logical handling in the required atomic ordering against invalidation.

Host logical acceptance, availability, current Grants and Desk Admission follow
reservation. Refusal consumes the valid authenticated sequence. Invalid bytes,
signature, version or context never reach reservation. A crash after reservation
may lose a message; this is no exactly-once or recovery/retry promise.

Sender allocation must be serialized against other allocations and session invalidation; signing applicability and handoff share that ordering. The library provides none of this serialization. A mutex in one process is enough only if it is the sole authority for that state; multiple independent in-memory locks are not. Losing any allocator/window or unproven continuity after rollback invalidates the associated session; the host cannot recreate initial state under the same session. Transport reconnection preserves state only when its continuity is intact.
No universal transaction/store adapter, callbacks into arbitrary state services or mandatory persistence is proposed. Host tests prove the actual concurrency invariant. Pure transition unit tests cannot prove atomic reservation, invalidation serialization or at-most-once Resource execution.

Result-only retained windows are the original receive domain state, never reset copies or merged windows. Hosts restrict them to frozen original requests until original budget/account/communication validity ends. Account deletion blocks even such results. New authorization cannot consume old state.

## Snapshot Ordering — Implemented S6.1

```js
compareSnapshot({accepted, incoming}); // -> SnapshotComparison
```

`accepted` is null or `{revision:string, contentHash:string, snapshot:Snapshot, canonicalBytes:Uint8Array}` for the same authorization.
`incoming` is `{kind:'publication', revision, contentHash, snapshot, canonicalBytes}` or `{kind:'current-report', revision, contentHash}`. Inputs must already have passed Security digest/full-shape checks and current context/replay checks; current-report additionally needs the live fresh check nonce. No comparison across authorizations. accepted:null means no accepted Snapshot in the selected context; it does not itself delete, restore or recover Permissions.
`SnapshotComparison = {action:'apply'|'duplicate'|'ignore-older'|'request-publication'|'equal', removedCodes:readonly string[]}`.

- Publication with no accepted state or greater revision: apply; removedCodes is sorted old-minus-new Code set (empty without old state). The proposal carries no next-state object; the host retains incoming content. No inherited state is accepted for a new authorization.
- Equal publication: compare digest and canonical bytes; identical is duplicate with no removals. Unequal is CONTENT_CONFLICT. Do not repeat omissions after later Person grants.
- Older publication: ignore-older, no effects. It can be delayed, not proof of rollback.
- Fresh current-report with no accepted state/newer revision: request-publication, no effects. Equal hash is equal; equal revision/different hash or fresh lower revision is CONTENT_CONFLICT. Gate's null/null report is legal input to the corresponding exchange context, not an incoming Desk current-report.

Only a true apply proposal supplies removal effects. Revision gaps imply no historical removals; same-Code Definition updates imply none. Wire returns no storage mutation. Gate rechecks current Office/authorization/revision at effect and makes publication/Permission deletions consistently visible. Optional Accepted is generated only afterward. Desk owns monotonic revision production, initial zero and refusal on exhaustion.

### Exact Comparison and Local Qualification

The return wrapper and removedCodes array are frozen. No input is mutated or retained.
Only apply can carry removals; all other successful actions return an empty array.
Canonical uint64 revisions are parsed as BigInt, including MAX; first publication may
start at any valid revision because complete current content can skip unseen revisions.
Accepted and incoming DTOs are exact own enumerable data records. Invalid local DTOs,
noncanonical/out-of-range revisions, invalid digests, unsafe bytes and unsorted/duplicate
Codes reject INVALID_INPUT. Logical equal-content contradictions reject CONTENT_CONFLICT.
Public messages are exactly `Wire rules: <CODE>`, without payload, hash or native cause.

Publication equality checks both the hash and exact intrinsic byte length/content.
canonicalBytes accepts ordinary Uint8Array over fixed ordinary ArrayBuffer storage,
including valid slices; shared/resizable/detached backing, subclasses and other views reject.
No getters, callbacks, toJSON, serialization, JCS or hashing are called. Trusted callers
must not submit hostile Proxies, matching the existing local API boundary.
Security.snapshotDigest establishes full Snapshot/Definition qualification and canonical
bytes/hash correspondence before comparison. Rules checks only needed operations and
strictly increasing valid ASCII Codes; it neither requalifies nor interprets Definition.

Removed Codes use one forward cursor through each sorted catalog: advance incoming
while its Code precedes the old Code, then emit the old Code only if no equal incoming
Code exists. This is linear O(old + new), preserves input order and sorts nothing.
Definition-only updates, additions and reintroductions produce no removals for their
retained Codes. Revision gaps carry no unobserved revocation history.

## Time Inputs — Implemented S6.2

```js
deskTime({readings, bounds, sample, startMs, timeoutMs}); // -> TimeDecision
officeTime({evidence, bounds, sample, startMs, timeoutMs}); // -> TimeDecision
```

All wire milliseconds/durations are Number safe nonnegative integers. All calculations convert validated operands to BigInt, preserving signed intermediate offsets; never mix host epochs or use wall clock. Return only range-checked safe numeric outputs. An unsafe wire token was already rejected at the raw boundary. `startMs+timeoutMs` must fit `[0,2^53-1]` before use.
`sample = {epoch:string, ms:number, continuous:boolean}` is a host-qualified local reading. The identifier is host-local continuity provenance; empty/mismatched epoch, false continuous, backward age, explicit unknown bounds or overflow is TIME_UNSAFE. Missing required DTO fields and malformed supplied numbers/rates are INVALID_INPUT. An attacker-provided boolean cannot qualify a clock.

`readings = {g1Ms,d2Ms,d3Ms,g4Ms, deskEpoch:string}` comes from authenticated matched session transcripts plus the Desk's retained local epoch. Host verifies Gate G1/G4/start share their epoch; these epoch IDs are not wire fields. G4>=G1 and D3>=D2 required.
`bounds` for Desk is `{rate:{numerator:bigint,denominator:bigint}, epsilonMs:number, epsilonNowMs:number}`. Rate is a nonnegative rational upper bound on absolute Gate-minus-Desk offset change per Desk millisecond, denominator positive; epsilon terms are justified safe nonnegative integer upper bounds. The host derives a conservative relative rate from physical clock qualification, not a midpoint or measured network symmetry. All ceiling products use exact division `(product + denominator - 1)/denominator`.

Desk calculation uses the upstream equations: L0=G1-D2; U0=G4-D3; E0=epsilon+ceil(rate*(D3-D2)); reject empty/inconsistent widened interval. At current Desk d>=D3, upper=d+U0+E0+ceil(rate*(d-D3))+epsilonNow. Negative/out-of-range upper is unsafe. Lower/upper offset intermediates may be negative; do not clamp them or round down. sample.epoch must equal deskEpoch.

Office `evidence` is one of:

- `{kind:'prepared', epoch:string, oReadyMs:number, gateMs:number}` from the exact authenticated ready POST response after that Office's saved Oready;
- `{kind:'confirm', epoch:string, o3Ms:number, g4Ms:number}` from its saved Challenge-forward sample O3 and later authenticated bound Confirm G4.

Office bounds are `{rate:{numerator,denominator}, epsilonMs:number}` for Gate relative to Office, with capture/quantization/check-to-forward uncertainty included. At local o>=reference, upper=gateReading+(o-reference)+ceil(rate*(o-reference))+epsilon. Evidence epoch must match sample.epoch. Host binds the evidence to exact session/account/Mount/Office/channel context before calculation; timestamps alone are never portable authority. An old valid sample includes all elapsed drift; no invented freshness timer.

`TimeDecision = {withinBudget:boolean, gateUpperMs:number, gateLimitMs:number}`. withinBudget is true only for strict upper<limit; equality/expiry returns false, not TIME_UNSAFE. It means the numerical conservative test passed with supplied assumptions; deskTime does not admit and officeTime does not forward. Invalid timing evidence rejects and cannot grant a new budget.
Gate's own waiting check remains local `now < start+timeout` under its continuous epoch; the library does not sample start, select policy Timeout or implement Gate's Invocation lifecycle. Normalized Core entry owns the start, before all Core checks; pre-entry external authentication/parsing is excluded. Later Timeout determination, preparation, signing, session changes and waiting consume it without refund.


### S6.2 Exact Local Boundary

All input records are closed plain/null-prototype own enumerable data descriptors;
accessors, hooks, extra/missing fields, wrong types, negative/fractional/nonfinite or
unsafe Numbers and invalid rational parameters reject INVALID_INPUT without coercion.
Rate numerator/denominator are bigint with numerator>=0 and denominator>0; zero rate
is permitted only when independently justified by the host. No default bounds exist.
Explicit null/undefined bounds, rate or epsilon means unknown knowledge and rejects
TIME_UNSAFE; omission of a required record member is a malformed DTO (INVALID_INPUT).
Empty epoch, false continuity, mismatched epochs, backward readings, impossible local
orders, inconsistent widened interval and upper/limit overflow reject TIME_UNSAFE.
Public errors are ordinary Error with exactly `Wire rules: <CODE>` and code only.
All prior error classifications remain unchanged.

Every millisecond operand is checked as Number then converted to BigInt. MAX_SAFE is
9007199254740991. Addition, signed offsets, multiplication, ceiling division and strict
comparison use BigInt; only the final range-checked upper/limit convert to Number.
Both APIs return a fresh frozen TimeDecision, retain no input and have no effects.
No clocks, Unix timestamps, timers, TTL, refresh, retry or rate qualification occurs.

The normative illustrative I02 oracle has L0=250, U0=256, E0=3; d=1000 gives 1261,
d=1748 gives 2009 and d=1749 gives 2010, against limit 2010. Office reference=1000,
Gate=1400, o=1200, rate=200/1000000 and epsilon=2 gives upper=1603: limit 1604
passes, limit 1603 refuses for either evidence kind. These constants are fixture
assumptions, never deployment guarantees. All 21 upstream time-vectors are mapped
in tests; sessionValid/wall-clock fields stay in the test host, outside the API.


## Example Host Orchestration — S5.1 Comparisons and Host Effects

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
Permissions. The implemented S4 arithmetic and implemented S6.1 Snapshot comparison, implemented S6.2 time calculations and atomic host procedures above remain separate.

## S5.2 Original Result Window Selection

checkResult compares the frozen original dispatch, not a current Mount. Its Desk
return selects protocol only; the host retains/reserves that original Desk window.
Office assertions return null domain and consume no endpoint replay. Authenticated
reattachment may change the transient connection while preserving the original
Office/account and frozen route. See [exact delivery facts](context/communication-result.md).
Account deletion, deadline/window loss, actual prior dispatch, trustworthy source and
contradiction/forward guards remain host checks; success creates no authority.
