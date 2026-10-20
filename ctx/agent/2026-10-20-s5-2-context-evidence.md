# S5.2 Communication Context and Result Evidence — Implementation Evidence

- Date: 2026-10-20
- Repository: https://github.com/flancer32/pde-wire
- Starting SHA: `859fc49d7b9ca2b6e85050f126d31486642d9b70`
- Implementation SHA: `5cc17c8d1c45871c988b6fadf420d19cfb346b18`
- Final implementation SHA: `5cc17c8d1c45871c988b6fadf420d19cfb346b18`.
- Final delivery SHA: the separate report-only commit containing this file; resolve
  with `git log -1 --format=%H -- ctx/agent/2026-10-20-s5-2-context-evidence.md`.
  Its literal full SHA is also included in the final delivery message and checked
  against remote main. A commit cannot contain its own content-addressed SHA.
- Normative read-only pde-skill SHA: `5f7dc8d51309eee92310883ad39f1bf4b96e566d`.
- Status: implemented and verified for independent audit; not independently accepted.

## Baseline, Scope and Files

Starting main/remote main matched the requested baseline, the worktree was clean,
and fetch/fast-forward reported already up to date. Before committing, ls-remote
still reported the same starting main, with no divergence. The normative sibling
remained clean at its pinned SHA. No sibling/protected file or dependency changed.

Implementation files:

- src/Rules.mjs: exactly two appended synchronous pure Direct functions and private
  helpers/fixed path matrix; all prior source bytes remain identical as a prefix.
- types.d.ts, rules.d.mts: readonly discriminated contexts, original attempt,
  delivery/source/evidence contracts, callables and canonical TeqFW aliases.
- test/unit/Rules.test.mjs: mirrored unit matrix and descriptor/error/immutability cases.
- test/integration/rules.test.mjs: real Codec/Security/DI and bounded test-host ordering.
- test/EvidenceFixtures.mjs: test-only predetermined host snapshots, not authority discovery.
- test/package/artifact.test.mjs, consumer.mjs, consumer.mts: installed artifact,
  six Direct identities, Communication/Desk/Office/reconnect cases and strict declarations.
- ctx/docs/architecture/decisions.md and integration.md: selected refinements and boundaries.
- ctx/docs/code/contracts.md, di.md, overview.md, state-time.md, testing.md: current
  implemented surface, host ordering, exclusions and verification allocation.
- ctx/docs/code/context/communication-result.md: complete exact DTO/matrix/evidence
  reference in one nested document, preserving the nine-file direct code-doc budget.
- ctx/docs/verification/product/wire-conformance.md: bounded partial evidence allocation.

Only this agent report is added by the final delivery commit.

## Exact Public API and DTOs

Rules has exactly six named exports: advanceReplay, allocateSequence,
checkHandshakeContext, checkSessionContext, checkCommunicationContext and checkResult.
No default, __deps__, producer/class, static imports, runtime dependencies, I/O,
clocks, logging, transport/state manager or authoritative transition was added.

`checkCommunicationContext({message,context})` returns undefined synchronously.
message is the actual Codec-qualified Communication product; provenance is a caller
obligation, not a structural brand, copied identifier or claimed type.

HTTP context is exactly `{mode:'http',path,source,endpoint,connection,account,office,
desk,expectedKind,expected}`. Paths/peer/receiver are fixed by the table below.
Only office.connected permits connection:null; all other HTTP contexts require live
non-null host facts. Intended account/Office/Desk UUIDs remain mandatory during
bootstrap without claiming that attachment or identity has already been established.

Frame context is exactly `{mode:'frame',path:'message',origin,expectedOrigin,source,
expectedSource,channel,peer,phase,desk,account,office,endpoint,expectedKind,expected}`.
Canonical HTTPS tuple origins, strict actual source identity, live channel and
fixed opening/ready/identified handler prerequisites are required. query belongs
only to identity-specific expected. There is no shared nullable transport evidence bag.

Expected records bind request/query/action nonces, operation-specific administration,
Invocation/route/authorization/frozen preparation, selected Gate session or diagnostic
layer as appropriate. Missing prerequisites reject; expectedKind only narrows fixed
normative possibilities. Full shapes are in types.d.ts and
[durable contracts](../docs/code/context/communication-result.md).

`checkResult({result,attempt,delivery})` accepts exactly:
Desk `{kind:'desk',record:VerifiedLogical}` or Office
`{kind:'office',message:OfficeNotForwarded,connection,office}`.
OriginalDispatchAttempt is exactly `{gate,account,desk,authorization,session,
sessionMode,deskKey,invocation,route,requestHash,connection}`.
AuthenticatedResultDelivery is exactly `{account,office,desk,connection,association}`:
association is `{kind:'original'}` or `{kind:'reattached',originalConnection}`.
These are host-established facts, never values derived from an inbound result's claims.

Frozen return is `{message,signer:'desk',domain:'protocol'}` or
`{message,signer:null,domain:null}`. message is the exact original qualified object;
Resource data is neither transformed nor recursively revalidated. No public Outcome
is computed and no absence of effects is inferred from missing transport evidence.
Errors preserve the existing taxonomy with fixed `Wire rules: CODE`, only own code,
no private identifiers/payload/JWS/native cause or public Error subclass.

## Complete Communication Verification Matrix

All 22 rows have an explicit unit positive, missing-local/expected-field negatives,
path/source/association narrowing checks, real Codec bytes/version/extra-field ingress
integration and independent installed-consumer positive/negative calls.

| Kind | Legal transport/path | Authenticated source → handler | Exact expected / local phase |
| --- | --- | --- | --- |
| office.connected | HTTP/SSE | Gate → Office | {}; only unbound connection:null |
| office.attach | HTTP/POST | Office → Gate | request; live connection |
| office.attached | HTTP/response | Gate → Office | original attach request |
| office.registry.query | HTTP/POST | Office → Gate | request; authenticated account |
| office.registry | HTTP/response | Gate → Office | original registry request |
| office.signout | HTTP/POST | Office → Gate | request; associated Office |
| office.signedout | HTTP/response | Gate → Office | original signout request |
| channel.hello | frame/message | Office → Desk | {}; opening |
| channel.ready | frame/message | Desk → Office | {}; opening |
| channel.identity.query | frame/message | Office → Desk | query; ready/identified |
| channel.identity | frame/message | Desk → Office | query/expected Desk; ready/identified |
| gate.transit | HTTP/SSE | Gate → Office | {}; outer account/Office/Desk |
| office.transit | HTTP/POST | Office → Gate | {}; same plus live connection |
| channel.transit | frame/message | Office↔Desk | {}; identified/live channel/tuple |
| gate.prepare | HTTP/SSE | Gate → Office | frozen Invocation/route/auth/start/timeout |
| office.prepared | HTTP/POST | Office → Gate | same frozen preparation; status/nullable candidate |
| gate.prepared | HTTP/response | Gate → Office | frozen preparation, owning ready POST, selected session |
| office.not-forwarded | HTTP/POST | Office → Gate | Invocation/route/requestHash/current association |
| office.observation | HTTP/POST | Office → Gate | Invocation; Office metadata only |
| admin.request | HTTP/POST or frame/message | Office → Gate or Desk owner | action/auth/operation/conditional fields; frame identified |
| admin.evidence | HTTP/response or frame/message | Gate or Desk owner → Office | same pending action and endpoint; frame identified |
| communication.unsupported | HTTP/SSE/POST/response or frame/message | Gate↔Office / Office↔Desk | layer; frame opening/ready/identified; diagnostics only |

Additional route cases explicitly cover both channel.transit directions and every
admitted diagnostic HTTP/frame direction/phase. Invalid expectedKind cannot widen
these choices. request/query/channel/action substitution, foreign Window/origin,
old connection, wrong tuple, missing expected facts and null wildcards reject.

## Result Evidence and Original-Route Behavior

| Evidence source | Required checks | Sequence and authority consequence |
| --- | --- | --- |
| Desk invocation.result | Original Desk key/signature; Gate/account/Desk; authorization/session; Invocation; requestHash; route.office and route.attempt; evidence cross-fields | Canonical original-session seq; new/continue Desk zero rejects; protocol only; actual replay separately on original retained Desk window |
| Office office.not-forwarded | Original source-owned Office/account; Invocation/hash/route; authenticated current delivery; original or host-proven same-Office reattachment | No endpoint signature, key, sequence or replay domain; no automatic Not Executed projection |

Tests exercise wrong Desk key/role, changed hash/Invocation/route/auth/session, old
result versus new attempt, replacement Office despite knowing all old identifiers,
old label with no continuity, valid same-Office authenticated reconnect, missing
continuity evidence, insufficient/contradictory effect evidence and non-result kinds.

The original frozen attempt remains unchanged after reassociation/Mount deletion;
current Mount/general session is not an input to checkResult. Real signed results
can be checked and proposed only against the retained original protocol window.
Snapshots/requests/Acceptance cannot enter that path. The method neither restores
general authority nor recreates lost keys/windows. Original deadline/account/source
policy and retained-window validity remain actual Gate responsibilities. Account
deletion rejects even result-only handling outside this pure comparison.

Test-host Office policy keeps source trust, actual dispatch, exclusive terminal
nonforwarding and contrary credible evidence separate from successful correlation.
Untrusted/contradictory/nonserialized evidence remains uncertain. This is bounded
orchestration evidence, not a functioning Office guard or real transport authentication.

## Normative Clarifications and Minimal Refinements

1. The proposed context sketch lacked independent source/path/frame phase facts.
   Explicit transport-specific role/receiver/path/phase discriminants were added;
   actual Window identity is compared, not reconstructed from payload strings.
2. Bootstrap still has intended host scope; only the first connection is unbound.
   UUID/origin/readiness equality does not establish installation trust or approval.
3. office.prepared reports an Office channel session candidate, which Gate need not
   already know. It accepts nullable canonical ready candidates without treating one
   as selected/usable; failed requires null. Gate decides reuse versus existing-mode
   handshake. gate.prepared instead requires the exact selected non-null session and
   an owning ready POST. This avoids inventing a pre-known candidate prerequisite.
4. start/timeout are absent from office.prepared/gate.prepared schemas; they stay in
   the exact original preparation context, correlated by Invocation/route/auth.
   No nonexistent wire echoes or budget refresh are fabricated.
5. Resource-origin success in the signed normative vector is Desk-attributed under
   its signature, valid alongside explicit Desk origin. Gate/Office-origin success
   in merely structural examples is not Desk-owned success evidence. A read may
   legitimately report effects:none. Unknown/error/refusal relations stay explicit.
6. Reconnect changes temporary connection, not original Office identity. The new
   association union separates immutable original dispatch, current authenticated
   delivery and host-proven reattachment. It never fabricates an Office crypto key.
7. Direct HTTP responses are selected for attached/registry/signedout/admin evidence;
   diagnostics admit only fixed authenticated peer pairs. No extra unsolicited SSE
   alternatives or endpoint URLs are invented. No upstream file was changed.

## Verification on Both Actual Node Runtimes

Current executable: `/home/ag/.nvm/versions/node/v24.19.0/bin/node` → v24.19.0.
Floor executable: `/tmp/pde-s1-min/node_modules/node-linux-x64/bin/node` → v24.0.0.
For the floor pipeline, PATH starts with its bin directory, followed by the current
Node installation's npm directory; npm scripts/children therefore run the actual floor.
PDE_WIRE_MIN_NODE retains its explicit floor path for the installed-consumer check.

| Required gate | Node 24.0.0 | Node 24.19.0 |
| --- | --- | --- |
| npm ci | Pass; 12 packages, 13 audited, zero vulnerabilities | Same |
| npm test | Pass: 338 unit + 459 integration + 1 package = 798 | Same |
| npm run typecheck | Pass | Pass |
| npm pack --dry-run --json | Pass, exact 21-file inventory | Same |
| teqfw-platform . | valid:true, violations:[] | Same |
| teqfw-esm-validator src --profile type-regular | valid:true, violations:[] | Same |
| adsm-ctx validate | Pass, zero errors, 26 existing anchor warnings | Same |
| git diff --check | Pass, repository-wide | Same shared worktree |

Both full npm-test sessions terminated with exit 0, zero failed/cancelled/skipped/todo.
Rules-specific unit suite has 110 cases; Rules integration suite has 52. These retain
all previous regressions and add 32 unit/24 integration cases over S5.1. All checks
qualify the implementation SHA; the delivery commit changes only this report.

Each packed artifact has 21 files, unpacked size 191910 bytes and SHA-1 shasum
`8813b51b3d3de807d1afcbc7d056556abc50ba18`. Test fixtures, ctx, sibling resources and
node_modules are absent. Explicit temporary npm caches keep dry-run writes out of the
restricted user cache. No dependency/lock/version/engine or npm publication changes.

Independent package test installs the actual tarball and @teqfw/di 2.11.0 into a
separate temporary npm project, verifies no checkout symlink, resolves all six Direct
exports and real crypto/Codec/Security, executes both actual runtimes, and compiles
strict NodeNext with skipLibCheck:false in both exactOptionalPropertyTypes modes.
Readonly DTOs, source/result narrowing, gate.prepared path/status/session constraints,
missing frame/reattachment facts and absence of compareSnapshot/deskTime are checked.

Actual run logs are `/tmp/pde-s52-{ci,test,typecheck,platform,esm,adsm}-{current,min}.log`
and `/tmp/pde-s52-pack-{current,min}.json`. Early development attempts exposed missing
JSDoc array typing, a test helper import, null-prototype comparison assumptions and
legally broader diagnostic paths; corrected before final runs. An overstrict success-
origin assumption was corrected against the signed Resource-origin normative vector.
An initial sandbox validator subprocess failed EPERM; the authorized escalated run
passed. Those exploratory failures are not counted as successful verification.

## Deferred Owner Obligations and Delivery Audit

No S6 deskTime/officeTime, compareSnapshot, HTTP/CSRF/Person authentication, SSE/frame
lifecycle, storage/locks, dispatch/forward, current Grants/Permissions, deadline,
retained-state manager, retry/recovery, execution or Outcome projection is implemented.
Full R03–R08, I06–I09, B01–B06 and P01–P13 require actual Gate/Desk/Office integration;
these tests do not establish runtime interoperability or malicious-Office proof.

Audit confirms unchanged protected README.md/AGENTS.md/.gitignore, package metadata/
lock and Codec/Security/Internal/Runtime production sources. The entire prior Rules
file is byte-identical as a prefix; S4/S5.1 algorithms are preserved. Normative sibling
remains clean at the pinned SHA. Delivery is a normal main push, never force or npm
publication; final remote SHA and clean worktree are verified separately after push.
