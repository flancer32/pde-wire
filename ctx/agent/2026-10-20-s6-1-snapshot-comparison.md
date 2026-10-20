# S6.1 Snapshot Comparison — Implementation and Delivery Evidence

- Date: 2026-10-20.
- Repository/branch: flancer32/pde-wire, main.
- Starting SHA: `aefb0262467bece3b9459760a2f86e8186a16f87`.
- Final implementation SHA: `99682a8841e3e83332eca4396704e1b8011978d0`.
- Final delivery is the report-only commit containing this file; obtain its exact SHA with `git log -1 --format=%H -- ctx/agent/2026-10-20-s6-1-snapshot-comparison.md`. Its content-addressed SHA cannot be embedded inside itself. The delivery message reports that SHA after remote verification.
- Normative sibling: `5f7dc8d51309eee92310883ad39f1bf4b96e566d`, read-only and clean before/after implementation.
- Status: implemented and ready for independent audit; S6.1 is not independently accepted by this report. S6.2 remains unimplemented.

## Baseline and D5

The brief named the older 1f123de baseline and explicitly required retaining any published D5 correction.
Initial and pre-delivery fetches confirmed clean main/origin/main at aefb026.
That includes D5 implementation eed4707 and its report-only delivery aefb026.
The accepted S1/S1.1/S1.2/S2/S3/S4/S5.1/S5.2 statuses and their package-versus-host evidence distinctions are preserved.
Current documentation now marks S6.1 implemented/pending independent audit, followed by planned S6.2.
No historical agent report was edited.

## Public API and Actual DTOs

/rules and TeqFW Direct now expose exactly seven named synchronous functions:
advanceReplay, allocateSequence, checkHandshakeContext, checkSessionContext,
checkCommunicationContext, checkResult and compareSnapshot.
The new identity is `Pde_Wire_Rules__compareSnapshot`, with no `$`.
There is no default export, __deps__, producer, class or new runtime dependency.
The original 506-line Rules source is an unchanged byte-for-byte prefix.
Only Rules changed among production implementation modules.

```js
compareSnapshot({accepted, incoming});
// accepted: null | {revision, contentHash, snapshot, canonicalBytes}
// incoming publication: {kind:'publication', revision, contentHash, snapshot, canonicalBytes}
// incoming report: {kind:'current-report', revision, contentHash}
// result: {action, removedCodes}
```

Top-level/accepted/incoming DTOs require exact enumerable own data fields.
Snapshot and Operation access is descriptor-safe and restricted to operations/Code;
complete Definition qualification is not repeated.
Both revisions are canonical uint64 decimal strings parsed using BigInt, never Number or lexical order.
Both hashes must have canonical Digest encoding.
accepted:null means absent accepted state in the selected Authorization; it performs no automatic Permission loss/recovery.
A first full publication can carry any valid revision, including skipped revisions and uint64 MAX.
The host selects the same Authorization and guarantees genuine Security verification,
complete shape, digest correspondence, current relationship/session/Office and replay ordering.
A current-report additionally requires a live check nonce validated before comparison.
A null/null Gate accepted-view is not a Desk current-report.
No fabricated Authorization identity is added to these DTOs.

Canonical root declarations add AcceptedSnapshot, IncomingSnapshotPublication,
IncomingSnapshotCurrentReport, CompareSnapshotInput, SnapshotComparison and CompareSnapshot.
Readonly members and the incoming kind discriminator are preserved in NodeNext /rules declarations.
The global canonical alias and Rules namespace product include compareSnapshot.
CONTENT_CONFLICT, already required by the normative proposed Snapshot contract, is now included in WireFailureCode.
No alternate error category was invented.

## Decision Table

| Incoming evidence | Accepted comparison | Outcome | removedCodes |
| --- | --- | --- | --- |
| Publication | No accepted state | apply | Empty |
| Publication | Greater revision | apply | Sorted old minus new Codes |
| Publication | Lower revision | ignore-older | Empty |
| Publication | Equal revision, same hash and bytes | duplicate | Empty |
| Publication | Equal revision, different hash or bytes | CONTENT_CONFLICT | No result |
| Current report | No accepted state | request-publication | Empty |
| Current report | Greater revision | request-publication | Empty |
| Current report | Equal revision, same hash | equal | Empty |
| Current report | Equal revision, different hash | CONTENT_CONFLICT | No result |
| Current report | Lower revision | CONTENT_CONFLICT | No result |

Result and removedCodes are frozen; no next-state object, retained mutable state or partial removal result exists.
INVALID_INPUT rejects malformed DTOs, required accessors/missing fields, revisions,
hashes, unsafe byte storage and invalid/unsorted/duplicate Codes.
Public errors contain only `Wire rules: <CODE>` and code, with no native cause or submitted contents.

## Canonical Bytes and Removed Codes

Exact length and indexed byte comparison accompany hash comparison for equal publication revisions.
An equal hash with differing bytes is explicitly tested as a collision-shaped conflict.
Intrinsic typed-array access bypasses shadow getters and iterator/toJSON hooks.
Only ordinary Uint8Array views over fixed ordinary ArrayBuffer storage are accepted, including valid slices and empty arrays.
Shared/resizable/detached storage, other typed arrays, DataView, Buffer/subclasses and custom backing prototypes reject.
No hashing, serialization, JCS or user callback runs in Rules; snapshotDigest correspondence remains a caller prerequisite.
No copy is required across an async boundary because this calculation is entirely synchronous and rejects concurrently mutable backing storage.

Codes use the normative ASCII format, maximum length 32 and strict increasing order.
A forward cursor through the new catalog advances while its Code precedes each old Code;
only an old Code without a matching new Code is emitted.
The algorithm is O(old + new), without sorting, automatic deduplication or inspecting Definition semantics.
Same-Code Definition changes, additions, reintroduction and unseen intermediate revisions create no invented deletions.

## Positive/Negative Test Matrix

| Area | Actual evidence |
| --- | --- |
| Action matrix | Null accepted, first 0/nonzero/MAX, newer/older/equal publications and higher/equal/lower fresh reports. |
| Equality/conflict | Changed hash, equal hash/different bytes, length mismatch, equal empty bytes; real object-key permutation stays duplicate. |
| uint64 | 9 versus 10, values above Number precision, MAX-1/MAX, overflow and noncanonical/no-coercion negatives. |
| Catalog/Definitions | Empty, remove one/all, mixed additions/removals, same-Code Definition changes, reintroduction, revision gaps and preserved internal arrays. |
| Input safety | Required accessor/missing/extra fields, invalid hashes/kinds/Codes, sparse/accessor arrays, unsorted/duplicate Codes, invalid byte views/backing. |
| Immutability | Unchanged objects/catalogs/bytes; frozen wrapper/removedCodes; mutation attempts reject. |
| Independent oracle | 1,024 deterministic catalog pairs using Set membership/filter rather than production merge, plus sequential revision/catalog/Permission model. |
| Duplicate effects | Fresh logical seq for identical signed publication; duplicate after manual Permission grant has no repeated deletion proposal. |
| Real collaborator ordering | Security.verifySignature -> checkSessionContext -> host-selected advanceReplay -> snapshotDigest/hash comparison -> compareSnapshot -> test-host decision. |
| Invalid preconditions | Wrong signature/session/former Office stop before comparison; bad contentHash consumes a valid authenticated sequence in the test host but cannot propose apply; wrong live-check nonce rejects before replay. |
| Independent artifact | Public import and exact seven exports, Direct identity, all five actions and errors, digest bytes, readonly/discriminated NodeNext contracts, preserved S4/S5 checks. |

The full real Snapshot fixture includes native and baseline Definitions.
An internal native array permutation changes canonical content without changing Code identity.
Unsorted/duplicate full Snapshots reject at the existing Security/Logical qualification boundary.
Test-local Permission sets and sequential state updates demonstrate proposal use only, not database atomicity.

## Normative Fixtures and Evidence Scope

Read the package context and normative skill, Wire/security/conformance, schemas/examples/vectors,
Definition and semantic vectors, plus Discovery/Exposure and Snapshot interaction/component ownership.
The existing unchanged test fixture copies match the read-only normative sibling byte-for-byte:

| File | SHA-256 |
| --- | --- |
| examples.json | ccaf62975e65106ce7780cbe9d8f02b4c395d18f33852aad58bf1739418a67ed |
| vectors.json | c2ca10dcfb22737abd0d83ad2b6a07aa3463d8ac7963e037df26714f511a3cda |
| definition-vectors.json | e8a0deb413945b06f8e4f46ea95cab96cfc3356738d64478d44cb972ed045ca4 |

The deterministic signed snapshot record supplies real Ed25519 verification and known canonical hash.
Existing full Definition regression tests remain active; no normative fixture is rewritten or newly packaged.
S01–S05 and S07–S08 gain only the library portions recorded in the conformance allocation.
Granted-only export, actual fresh-state provenance and authentic Office association remain host obligations.
**S06 is not passed:** real atomic application/Permission deletion, concurrent invalidation/reassociation,
crash visibility and consistent optional snapshot.accepted delivery require Gate integration.
No rollback, recovery, polling, event history, revision allocator or Permission restoration is implemented.

## Both Node Versions and Installed Consumer

All final commands below exited 0 on actual Node 24.0.0 and Node 24.19.0:

| Command | Node 24.0.0 | Node 24.19.0 |
| --- | --- | --- |
| npm ci | 12 packages installed; 0 vulnerabilities | 12 packages installed; 0 vulnerabilities |
| npm test | 365 unit + 462 integration + 1 package = 828 passed; 0 failed | 365 unit + 462 integration + 1 package = 828 passed; 0 failed |
| npm run typecheck | Passed | Passed |
| npm pack --dry-run --json | 21 files; 198386 unpacked bytes | Same |
| teqfw-platform . | valid:true; violations:[] | Same |
| teqfw-esm-validator src --profile type-regular | valid:true; violations:[] | Same |
| adsm-ctx validate | 0 errors, 26 warnings | Same |
| git diff --check | Passed | Passed |

Platform topology uses .mjs and has no validator exclusion file/declared exclusions.
ADSM's complete 26-warning list exactly matches the D5 baseline: local-link anchors not validated by that tool.
A separate local Markdown target/heading check covered 104 links in the nine changed durable documents with zero missing files/anchors.
The final tarball shasum is `a9f8ac4646f5ae5f6bc800ca0c0886e49aae2b30` on both Node versions.
Tests/fixtures/ctx and normative authoring resources are absent from its exact 21-file inventory.
The package test installs an actual tarball into a temporary independent host, with no checkout link.
It executes all earlier consumers plus S6.1, resolves installed metadata through real DI,
and compiles strict NodeNext both with and without exactOptionalPropertyTypes.
PDE_WIRE_MIN_NODE points to the actual 24.0.0 binary and executes the same installed consumer there.

Run logs are `/tmp/pde-s6-{ci,test,typecheck,adsm}-{min,current}.log`,
`/tmp/pde-s6-{pack,platform,esm}-{min,current}.json` and matching check stderr files.
Initial focused-test setup exposed a test-hook ordering mistake and fixture prototype assertion;
these were corrected in the tests. An initial installed type check exposed a stale S5.2 negative assertion
and a reused test variable, both corrected before final full runs.
The ESM validator required Array<string> JSDoc notation instead of string[]; final checks pass.
An initial sandboxed ESM CLI launch hit EPERM; the required public CLI was rerun with approved process access.
None of those exploratory failures is counted as a passing final check.

## Delivery Audit and Limits

The seven requested durable documents were updated, plus only the two current-status
projections ai-intro.md and architecture/integration.md to keep D5 routing truthful.
Protected README.md, AGENTS.md, .gitignore, package manifests/lockfile, historical reports,
all other production implementation modules and neighboring repositories are unchanged.
No npm publication or S6.2 implementation occurred.
No normative conflict required changing authority or protocol semantics.
The brief explicitly strengthens equal-revision equality to require real bytes even when hashes agree;
this is consistent with the normative collision-conscious equality boundary.
No other unresolved normative ambiguity was found within this bounded API.

Implementation readiness, independent acceptance, installed artifact compatibility,
actual Gate/Desk/Office integration and full operational conformance remain separate claims.
Only the implementation/covered package checks and installed artifact are established here.
