# S4 Rules Sequence and Replay Implementation Evidence

Date: 2026-10-20.
Status: PASS — implemented and qualified within the S4 package boundary.
Separate architectural/code audit and human acceptance remain required.
Full Wire v1 conformance is not claimed.

## Revisions and Scope

- Actual starting local HEAD and fetched origin/main: `1297ecc797e750fd6013f6c04f9e77bda5f12ca3`.
- Final implementation SHA: `ecbae7f615c7509cde51e30ab087bce71e2a9e3a`.
- This report is committed separately; the delivery response records the final remote SHA.
- Normative local HEAD and separately checked remote main: `5f7dc8d51309eee92310883ad39f1bf4b96e566d`.
- Both working trees were initially clean. The fetched Wire main remained compatible before commit.
- Only pde-wire was modified; pde-skill and neighboring packages were not changed.
- The explicit S4 task accepts S3 and previous increments and authorizes commit/push to main.

Read the project conventions, applicable AGENTS hierarchy, normative pde-skill,
concepts, Wire v1/security/conformance and the schemas (including canonical Counter),
required code/architecture/verification documentation, prior S3 evidence and actual
source, declarations, package metadata, Composition Root and consumer tests.
Authority remains Skeleton → Contracts → Components → Implementation → Experience.
No normative discrepancy or architectural blocker was found.

Changed files:

```text
src/Rules.mjs
rules.d.mts
types.d.ts
package.json
test/unit/Rules.test.mjs
test/integration/rules.test.mjs
test/package/artifact.test.mjs
test/package/consumer.mjs
test/package/consumer.mts
ctx/docs/code/contracts.md
ctx/docs/code/state-time.md
ctx/docs/code/di.md
ctx/docs/code/overview.md
ctx/docs/code/testing.md
ctx/docs/architecture/decisions.md
ctx/docs/verification/product/wire-conformance.md
ctx/agent/2026-10-20-s4-rules-sequence-replay.md
```

PASS: README.md, AGENTS.md, .gitignore, package-lock.json, test/Composition.mjs and
all prior production modules (Security/Crypto/Codec/Logical/Raw/Definition/Json/Schema)
are unchanged. No new runtime dependency, production import, Container, clock,
storage, transport, coordinator, scope selector, lock or background task was added.

## Public API and Actual Direct Resolution

PASS: src/Rules.mjs exposes exactly two synchronous named functions:

- advanceReplay({state,sequence}) → ReplayState.
- allocateSequence({state}) → {sequence,state}.

Public /rules import maps to that module, with rules.d.mts referencing canonical root
types. Root remains type-only. There is no default export, producer wrapper,
__deps__ metadata or future S5/S6 export.

PASS: the existing sole Composition Root resolves Pde_Wire_Rules as the actual ESM
namespace; Pde_Wire_Rules__advanceReplay and Pde_Wire_Rules__allocateSequence are
identical to its named functions. No `$` producer invocation or collaborator lookup
is required. Installed consumer verifies identity with the real public /rules import.
Public readonly ReplayState, SequenceState, AllocatedSequence, input records and
callable types have canonical global aliases. Types reject Number/BigInt wire seq,
string allocator counters, mutation, Promise results and absent future/default exports.

## Replay Invariants and Exact Results

PASS: top and bitmap must be BigInt; -1<=top<=2^64−1, 0<=bitmap<=2^256−1.
Empty top=-1 requires bitmap=0. Initialized windows require bit zero, and when top<255
no bit above top can be set. Every historical boundary from top=0 through top=254
has both a valid bitmap and a bitmap representing a negative sequence tested.
The state is validated before wire sequence values.

PASS: sequence must be a complete canonical uint64 decimal primitive string. Length
is bounded to 20 before regex/BigInt conversion. No Number conversion occurs.
Trailing line terminators, whitespace, leading zeros, sign, fraction/exponent,
non-ASCII digits, overflow and other value types reject. The end assertion rejects
final line terminators rather than relying on JavaScript `$` behavior.

| Case | Exact observed result |
| --- | --- |
| R01: empty → 2 | top=2, bitmap=1 |
| R01: then 0 | top=2, bitmap=5 |
| R01: then 1 | top=2, bitmap=7 |
| R01: duplicate 1 | REPLAY_REJECTED, state untouched |
| R02: empty → 257 | top=257, bitmap=1 |
| R02: then 2 (distance 255) | top=257, bitmap=2^255+1 |
| R02: then 1 or 0 | REPLAY_REJECTED, state untouched |
| R02: then 256 | top=257, bitmap=2^255+3 |
| R02: duplicate 256 | REPLAY_REJECTED |
| Jump 0→1 | top=1, bitmap=3 |
| Jump 0→255 | top=255, bitmap=2^255+1 |
| Jump 0→256 / 257 / MAX | top=incoming, bitmap=1 |
| Full 256-bit window, advance by one | bitmap remains exactly 2^256−1 |
| MAX top, then MAX−1 and MAX−255 | top=MAX, bitmap=2^255+3 |
| MAX top, then MAX−256 | REPLAY_REJECTED |
| MAX+1 wire sequence | MALFORMED |

PASS: delta>=256 directly evicts history; actual transition shifts are at most 255
bits. No large-jump-dependent allocation or enormous intermediate shift is performed.
Every successful proposal is a new frozen record; every input remains untouched.

## Allocation and Error Classification

PASS: next=0→sequence "0", next=1; next=1→"1", next=2;
next=MAX−1→MAX−1 string, next=MAX; next=MAX→MAX string, next=null.
Further calls using the returned null state reject SEQUENCE_EXHAUSTED repeatedly.
No wrap, reset, implicit session initialization or hidden allocation registry exists.
Two successive-state traces allocate 1,000 values from zero and the final 1,000
uint64 values respectively, comparing every exact decimal and checking uniqueness.
Returned result and nested state are fresh frozen objects.

| Failure | Observed code |
| --- | --- |
| Invalid/missing/extra/hidden/symbol/accessor wrapper/state fields, custom prototype, invalid counter type/range or bitmap invariants | INVALID_INPUT |
| Present non-string/noncanonical/overflow wire seq | MALFORMED |
| Duplicate or distance>=256 | REPLAY_REJECTED |
| next=null | SEQUENCE_EXHAUSTED |

PASS: errors are ordinary Error instances carrying code, with fixed bounded
`Wire rules: <code>` messages and no input, internal state, crypto material or cause.
Existing public error codes are preserved. Descriptor-only capture invokes no
submitted getter, toString, valueOf or toJSON hook. Plain and null-prototype records
are accepted. Hostile Proxies are excluded by the existing trusted-local-caller
contract; this is not a sandbox for malicious in-process code.

Repeated calculations with the same uncommitted supplied state deliberately return
equivalent fresh proposals. Separate caller scopes have no shared state. Preventing
reuse requires the host to preserve and atomically commit the correct returned state.

## Independent Oracle and Security Integration

PASS: a bounded test-only Set model retains accepted BigInt values within 255 of
the highest accepted value. It does not copy the production bitmap shift algorithm.
Production bits are compared to that set using bounded division/remainder decoding.
Five fixed traces (increasing, decreasing, out of order/duplicates, large jumps and
near-MAX exhaustion) plus four seeded 1,500-step traces cover 8,320 transitions.
Seeds: 1, 42, 305419896, 4294967295. Every decision and exact retained set is compared;
rejections and successes preserve the supplied state. No production fuzzing exists.

PASS: four integration tests use the real Security S3 product, actual Ed25519
signatures and Direct Rules exports. The test host verifies first, extracts the
authenticated invocation.request seq, and calculates a proposal from selected state.
Valid duplicate delivery against a successively supplied state rejects. A valid
signed MAX advances the mathematical window. An invalid MAX signature rejects
VERIFICATION_FAILED before any replay calculation; a valid low sequence still works.
Unverified framing, validly signed malformed seq and unsupported lv return no
proposal and leave the calculation count zero. No production ingress coordinator
was implemented. Context applicability, host race exclusion and atomicity are not
proved by this ordering harness.

## Executed Validation and Installed Artifact

Actual binaries:

- Current: /home/ag/.nvm/versions/node/v24.19.0/bin/node → v24.19.0.
- Floor: /tmp/pde-s1-min/node_modules/node-linux-x64/bin/node → v24.0.0.

| Actual command/scope | Result |
| --- | --- |
| Node 24.19.0 npm ci | PASS; 12 packages installed, 13 audited, zero vulnerabilities reported |
| Node 24.19.0 npm test with PDE_WIRE_MIN_NODE set to actual floor binary | PASS; 280 unit + 410 integration + 1 installed-package = 691 tests, zero failures |
| Node 24.0.0 entire npm test pipeline | PASS; same 691 tests, zero failures |
| Focused Rules + Security/Rules integration | PASS; 52 unit + 4 integration tests |
| Node 24.19.0 npm run typecheck | PASS; strict noEmit |
| Node 24.0.0 node node_modules/typescript/bin/tsc -p jsconfig.json --noEmit | PASS |
| npm pack --dry-run --json, Node 24.19.0, cache under /tmp | PASS; exactly 21 files |
| teqfw-platform . | PASS; exit 0, valid:true, violations:[], default .mjs topology, no exclusions |
| teqfw-esm-validator src --profile type-regular | PASS; exit 0, valid:true, violations:[] |
| adsm-ctx validate | PASS with warnings; exit 0, 0 errors, 26 anchor-validation warnings |
| git diff --check and staged diff check | PASS |
| Protected files, previous runtime and lockfile diff; normative clean-state checks | PASS |

Full pipelines completed with observed exit 0. Logs: /tmp/pde-s4-current.log,
/tmp/pde-s4-min.log, /tmp/pde-s4-ci.log, /tmp/pde-s4-adsm-final.log.
Pack inventory: /tmp/pde-s4-pack.json; shasum 03509fff115f95b5ce221da6524fa85d484f9c93.
Temporary logs are not package artifacts.

PASS: each full pipeline packs the real tarball, installs it into a fresh independent
host and exercises real TeqFW namespace discovery and /rules Direct identities.
The consumer runs R01/R02, MAX allocation/exhaustion, exact BigInt states, immutable
outputs, untouched inputs and existing private-path restrictions. Installed package
is not a symlink; the lockfile records a real archive install and unchanged registry
dependencies, with no sibling checkout dependency. All previous Raw/Codec/Definition/
Crypto/Security checks remain, including fourteen positive signed fixtures, eight
negatives and S3 derivations. Strict NodeNext compilation passes with and without
exactOptionalPropertyTypes, using installed declarations and no source analysis.
Current pipeline additionally executes that same installed consumer on Node 24.0.0;
the floor pipeline runs all groups under the minimum executable.

PASS: artifact inventory adds only src/Rules.mjs and rules.d.mts to the previous 19
files. Tests, fixtures, normative sibling files and reports are not shipped. No npm
publication was performed.

Initial ESM validation rejected Parameters<...>[0] in JSDoc as an unsupported generic
wrapper. Named canonical input aliases replaced it; both tsc and the validator pass.
An initial sandboxed node --test invocation only reported the file-level wrapper;
that was not counted as complete test evidence. Escalated runs exposed and executed
all actual subtests, and the reported counts come from those full completed runs.
No outstanding FAIL or BLOCKED item remains.

## Deferred Owner Obligations and Review Boundary

DEFERRED / NOT TESTED at actual Gate/Desk integration:

- R03: shared multiworker sender allocation and exactly one receiver reservation/
  logical handoff; serialization against session invalidation and atomic state commit.
- R04: production expected-key/current-context selection and applicability recheck;
  package integration proves signature/schema/version-before-calculation only.
- R05: actual state loss/rollback invalidates the session, never recreates an empty
  window/allocator for the same session; fresh mutual authentication preserves only
  independently valid relationship continuity.
- R06: transport reconnect preserves necessary counters/windows or invalidates the
  session; it never resets counters or replays Invocation.
- R07: bounded original result-only context retains the original window, rejects
  new work/old authority, and cannot survive account deletion at Gate.
- R08: lost monotonic epochs, suspension and clock uncertainty require qualified
  host handling/fresh authentication; S4 provides no time calculations or recovery.

Documentation explicitly separates library arithmetic, authenticated/context-correct
selection (Security/S5/host) and actual atomic commit/handoff. A pure replay transition
is not a replay reservation. Independent locks in separate workers are insufficient
for the same session. Mode-dependent initial counters, inferred protocol/observation
domains and failed-send sequence consumption remain host obligations.

All remaining Rules context/evidence functions, Snapshot comparison and time helpers
are proposed/unimplemented; no S5/S6 behavior was introduced. No complete R03–R08,
host lifecycle, concurrency or full Wire v1 conformance is claimed.

BLOCKED: none. S4 is ready for separate architectural/code audit; this report does
not independently declare S4 accepted.
