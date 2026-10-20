# C1 — Post-A1 Security and Performance Corrections

Date: 2026-10-20. Package: `@flancer32/pde-wire`, version 0.1.0.

## Summary

**CORRECTIONS COMPLETE — READY FOR INDEPENDENT REVIEW.**

A1-01 is corrected by explicit canonical nonidentity prime-subgroup qualification
of Ed25519 public keys before native import/signature verification. A1-02 is
corrected by a call-local identity Set for successful schema meta-validation.
A1-03's protected README, context routing and declaration comment are corrected.
The signing profile, host authority boundaries and Node >=24.0.0 requirement remain.
This corrective iteration does not independently accept the package.

Starting Wire HEAD/local origin/main/server main was
`b8fd4b62b3ca6b887e11a5a8740618f1bfd5d80b`; worktree was clean on main.
The read-only normative sibling remained at
`5f7dc8d51309eee92310883ad39f1bf4b96e566d`.
The original [A1 report](2026-10-20-post-s6-comprehensive-audit.md) and its
reproducers are unchanged. Both defects were reproduced before editing.

Implementation/documentation commits preceding this evidence commit:

- `bd6e426714543e732b6706d2d33bf8f083cdd16e` — Crypto, regressions and declaration metadata/comment.
- `2147a2b1bf81287908781cf68c84e4f877f629f0` — Definition memoization and regressions.
- `a416449894336dc25ed220732f6ecd5cdc3a868f` — README and current context correction.

[Verification evidence](2026-10-20-post-a1-corrections/verification.json) records
actual runtime versions, commands, exits, installed-consumer diagnostics, packed
inventory, dependency integrities and source hashes. The fourth commit contains
this report, portable corpus runners and measured evidence.

## A1-01

### Cause and acceptance policy

The shape-only JWK guard admitted `A = 01 || 00^31`. With `R = A`, `S = 0`,
the minimum native provider accepted two artificial Hello signatures without a
private-key operation. Current Node rejected them; availability was not qualification.

The selected policy is **canonical encoding, on-curve, nonidentity, prime subgroup**:
strictly decode 32 bytes with ZIP215 disabled, require `A != identity`, and require
`[L]A = identity`, where `L` is Ed25519's prime subgroup order.
Since the full group has order `8L`, the last two requirements admit exactly order-L
points: all nonzero torsion and all mixed-order points fail. Strict decoding also
rejects y >= p, nonexistent square roots and x=0 with sign bit 1. This is an
algorithmic policy over the complete point space, not a finite denylist.

Technical bases:

- [RFC 8032 §§5.1.3–5.1.5](https://www.rfc-editor.org/rfc/rfc8032.html#section-5.1.3)
  defines strict point decoding and standard key generation from the prime-order base.
- [ZIP 215](https://zips.z.cash/zip-0215) explains verifier disagreement and deliberately
  permits encodings/weak keys unsuitable for this PDE possession policy. Wire does not adopt ZIP215.
- [libsodium point validation](https://doc.libsodium.org/advanced/point-arithmetic)
  provides an established canonical/non-small-order/main-subgroup policy; its notes
  also warn against treating historical mixed-order checks as sufficient.
- Pinned [Noble Edwards source](https://github.com/paulmillr/noble-curves/blob/2.4.0/src/abstract/edwards.ts)
  implements strict decoding and full `[L]A` testing. The installed JavaScript was inspected.
- PDE [C06](https://github.com/flancer32/pde-skill/blob/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill/references/protocols/wire-v1-conformance.md#encoding-and-cryptography)
  and [possession requirements](https://github.com/flancer32/pde-skill/blob/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill/references/contracts/trust-establishment.md#required-guarantees)
  require consistent rejection rather than a platform-dependent verified result.

Ordinary generated Ed25519 keys remain accepted. This narrows unsafe local key
inputs without changing `alg:Ed25519`, JWS fields, message bytes or native signing.
It does not prove Person approval, account binding or authority.

### Placement, dependency and errors

[WebCrypto.publicKey](../../src/Runtime/WebCrypto.mjs) qualifies once per public
`signCompact`/`verifyCompact` call, before JOSE import or signing. Post-sign binding
uses the already qualified JWK. Security sign/verify delegate to those operations;
`deriveSession` verifies all three exact Compacts through them. No duplicate point
check is inserted at Security/Logical levels.

`thumbprint()` retains RFC 7638 identity calculation for a structurally valid JWK,
including an unusable point. A calculable identifier is not possession or a
qualified key. Logical Codec checks structure only. Thus the unchanged audit
reproducer still runs and now reports rejection at the actual verification boundary.
Alternative Crypto providers must satisfy the same fail-closed qualification contract.

WebCrypto/JOSE supplies no portable prime-subgroup inspection. Native import was
experimentally insufficient; a blacklist omits mixed-order points; implementing
field arithmetic/scalar multiplication in Wire would create sensitive custom crypto.
Exact `@noble/curves` **2.4.0**, with exact transitive `@noble/hashes` **2.4.0**, is
therefore justified for public-point inspection only. Both are MIT/native ESM,
compatible with the Node floor, and pinned by lockfile integrity. Noble signing,
verification, hashing and key generation are never used by production Wire.
The smaller noble-ed25519 rewrite was considered; its [security notes](https://github.com/paulmillr/noble-ed25519#security)
disclaim an independent audit of the rewrite. Noble-curves [reports full 2.3.0 and earlier
Edwards reviews](https://github.com/paulmillr/noble-curves/blob/2.4.0/README.md#security); this is provenance, not a certification of Wire or every 2.4.0 byte.
The [2.4.0 changelog](https://github.com/paulmillr/noble-curves/blob/2.4.0/CHANGELOG.md)
and selected installed APIs were inspected.

DI adds `npm:@noble/curves/ed25519.js__ed25519` to the existing producer metadata.
Existing host selection policy still works. **Manual producer construction now
must pass `ed25519` alongside `webCrypto` and `jose`**; declarations and the strict
installed consumer cover that additive dependency. Crypto/Security operation
signatures, exports and valid-key protocol behavior remain unchanged.

Unsafe local JWKs reject with `INVALID_INPUT`. Unexpected subgroup failures are
`PROVIDER_UNAVAILABLE`. JOSE completed false remains `SIGNATURE_INVALID`; native
exceptions retain S1.2 provider classification, and unsupported import capability
rejects `UNSUPPORTED`. A completed negative post-sign binding is local `INVALID_INPUT`.
Alternative-provider `VERIFICATION_FAILED` remains available. Errors expose only
fixed descriptions/code, with no native cause, key, Compact or payload.

### Vectors and runtime results

The committed public-point fixture contains all 8 canonical torsion points,
7 `BASE + nonzero torsion` mixed-order points, all 38 out-of-range y encodings
(both sign bits for p through 2^255-1), 2 negative-zero encodings and 2 off-curve
encodings: **57 negative keys**. Fixture construction/provenance is recorded in JSON.
Tests exercise each through public Crypto sign/verify and real Security
sign/verify/deriveSession, rather than only a validator helper.

Both original Hello payloads, fourteen positive Wire vectors, corrupt/malformed
signatures, existing S+L C06 cases, wrong signing/public pairs, fresh nonextractable
keys and provider failures pass the regressions on both Node versions.
The unchanged [pinned Wycheproof corpus](https://github.com/C2SP/wycheproof/blob/7a325932231bd7a724c791c8b0d65ea4d6d2f435/testvectors_v1/ed25519_test.json)
adds 88 valid/63 invalid raw native checks, SHA-256
`752d2ea7d7c6cf4736381b6cbacb61f8182b126ab7cd9b058f00c50084975536`.
Raw corpus messages are not JWS signing inputs; their native checks are explicitly
separate from real public JWS/Security evidence.

| Runtime | Original Hello before (both payloads) | After (both) | Shared corpus |
| --- | --- | --- | --- |
| Node 24.0.0 / OpenSSL 3.0.16 | ACCEPTED | INVALID_INPUT | 222/222 agree |
| Node 24.19.0 / OpenSSL 3.5.7 | SIGNATURE_INVALID | INVALID_INPUT | 222/222 agree |
| Chromium 153.0.8010.12 | Not measured before | 57 unsafe keys rejected by public provider | 222/222 agree |
| Firefox | Not installed | NOT QUALIFIED | Not run |
| WebKit/Safari | Not installed | NOT QUALIFIED | Not run |

[Complete matrix](2026-10-20-post-a1-corrections/crypto-matrix.json): 57 public-provider
negatives + 14 positive JWS + 151 raw native checks, zero mismatches. Node Security's
original Hello and all 57-key paths additionally run in the ordinary 938-test suite.
Chromium used standard WebCrypto in a secure localhost context and also passed
fresh nonextractable signing/binding. Existing Playwright tooling/browser binaries
were reused without installing browser infrastructure or package dependencies.
This is bounded Crypto qualification, not complete browser Security/DI, CSP,
Gate/Desk/Office or every-version qualification. No Node branch was added to production.

## A1-02

The O(N)-sized target was revalidated for each of N pointers into an unknown keyword.
[Schema](../../src/Internal/Schema.mjs) now records successful checks in a local Set,
created inside the individual qualification call. The root and distinct targets
remain independently checked. Failed validation aborts and is never cached as success.
No state survives the call, crosses Definitions or changes Ajv injection.

The unchanged counted reproducer now returns **2, 2, 2** meta calls for N=1,2,100,
versus **2, 3, 101** before. Unit tests additionally count actual collaborator calls
for distinct equal-valued objects, mixed good/bad targets and repeated independent
calls. Real Ajv tests preserve complete documents/extensions and repeated malformed
rejection. Local refs, unsupported refs, embedded $id and anchors retain their checks.

The differential harness runs the original baseline Schema (hash checked) against
current production Schema through actual Definition/Json/Ajv components: all 16
original vectors plus 12 additional cases, repeated twice, **56 equal complete
results/error outcomes per Node runtime**. No source data is changed. `issues` and
normative `REFERENCE_UNSUPPORTED` behavior remain identical.

Fresh current-runtime measurements with the unchanged audit reproducer, medians
of three calls in milliseconds (same session, real Ajv):

| N | JSON bytes | Before | After | Reduction |
| --- | ---: | ---: | ---: | ---: |
| 100 | 4,550 | 154.051 | 6.178 | 24.9x |
| 200 | 9,050 | 421.962 | 7.823 | 53.9x |
| 400 | 18,050 | 1680.123 | 14.906 | 112.7x |

After correction, N=800/1600 medians are 28.513/62.977 ms on current Node and
30.900/62.334 ms on minimum Node in that reproducer. The separately warmed benchmark
is faster (see JSON). These observations plus the call-count proof remove the
confirmed quadratic mechanism. They do not prove every arbitrary overlapping
schema graph has linear total cost or impose a protocol wall-time limit.
[Before/after and differential evidence](2026-10-20-post-a1-corrections/reproductions.json)
retains individual samples and results. No global cache, timeout, retry, worker,
submitted-schema compiler, remote loading, sorting or mutation is introduced.

## Performance

These are **measurements on this VM**, not deployment latency guarantees. No PDE
application encryption exists: measurements cover signatures, hashes, JWS, canonical
Snapshot data and Definition qualification. JWS payload remains readable to intermediaries;
host HTTPS/TLS protects transport segments.

Conditions: Linux x64, AMD EPYC Processor (with IBPB), 4 logical CPUs; actual Node
24.0.0/OpenSSL 3.0.16 and Node 24.19.0/OpenSSL 3.5.7, npm 11.17.0. Dependencies and
production components are real. Standard Limits are 2,000,000 bytes, depth 100,
1,000,000 tokens. Operations ran sequentially, without another benchmark or network.
Signing-key generation/import, fixtures and process startup are outside operation timers.
DI/container/product initialization is timed separately after harness imports.

Warm small/moderate operations: 20 warmups, 200 samples. Large: 5 warmups, 40 samples.
Snapshot: 20/200. Definitions: 5 warmups, 30 samples through N=400, 12 samples for
N=800/1600. Same key and rotation over 8 fresh independent identities are both measured.
[Full benchmarks](2026-10-20-post-a1-corrections/benchmarks.json) retain mean, median,
p95, min/max and standard deviation, sizes, counts, conditions and all cold samples.
No expensive measurements are imported by standard tests.

Small Logical size is 636 bytes, Compact 1,050 bytes. Cells below are median / p95 ms:

| Operation | Node 24.0.0 | Node 24.19.0 |
| --- | ---: | ---: |
| `subtle.sign` | 0.122 / 0.170 | 0.112 / 0.163 |
| `subtle.verify` | 0.223 / 0.282 | 0.218 / 0.302 |
| `jose.importJWK` | 0.033 / 0.073 | 0.018 / 0.035 |
| `point.qualification` | 1.595 / 2.212 | 1.640 / 2.264 |
| `jws.encodeDecode` | 0.016 / 0.037 | 0.016 / 0.037 |
| `postSign.binding` | 0.372 / 0.511 | 0.352 / 0.510 |
| `crypto.signCompact` | 2.121 / 2.467 | 2.335 / 3.156 |
| `crypto.verifyCompact` | 1.957 / 2.624 | 2.009 / 3.019 |
| `security.signLogical` | 2.393 / 2.919 | 2.486 / 3.346 |
| `security.verifySignature` | 2.303 / 2.825 | 2.290 / 2.902 |
| `security.compactHash` | 0.091 / 0.167 | 0.086 / 0.159 |
| `crypto.sha256` | 0.056 / 0.103 | 0.066 / 0.119 |
| `jcs.canonicalize` (484-byte Snapshot) | 0.014 / 0.034 | 0.016 / 0.038 |
| `security.snapshotDigest` (484-byte Snapshot) | 0.239 / 0.317 | 0.222 / 0.291 |
| `codec.checkDefinition` (simple, 116 bytes) | 0.034 / 0.052 | 0.033 / 0.049 |

`jws.encodeDecode` isolates JOSE base64url encode/decode of all three segments,
without signature verification. `postSign.binding` measures the exact JOSE
import+compactVerify work used inside the production post-sign helper; it excludes
another point qualification, as production already qualified once. Point qualification
is timed separately using the same pinned operations as the public guard.

Cold experiments use five fresh Node child processes: first measured call for each
operation after fixture/DI setup. Earlier operations can warm shared native/library
internals; these are first-use observations, not isolated instruction-level profiles.
Median first-use operation times, ms:

| Operation | Node 24.0.0 | Node 24.19.0 |
| --- | ---: | ---: |
| `subtle.sign` | 0.656 | 1.022 |
| `subtle.verify` | 0.371 | 1.981 |
| `crypto.signCompact` | 6.798 | 11.337 |
| `security.signLogical` | 7.682 | 8.124 |
| `security.verifySignature` | 5.219 | 4.879 |
| `security.snapshotDigest` | 10.177 | 11.587 |

Cold container+product resolution after harness imports: current Node median
126.807 ms (115.517–138.697), minimum 146.342 ms (138.160–167.008).
Container discovery and product/Ajv setup have separate fields in the evidence.
Node startup and fixture loading are excluded from those totals.

Payload growth, warm medians, ms:

| Logical / Compact bytes | Sign minimum | Sign current | Verify minimum | Verify current |
| --- | ---: | ---: | ---: | ---: |
| 636 / 1,050 | 2.393 | 2.486 | 2.303 | 2.290 |
| 8,828 / 11,973 | 2.913 | 2.912 | 2.712 | 2.736 |
| 262,780 / 350,576 | 24.321 | 22.660 | 19.514 | 17.946 |

Answers to the measurement questions:

1. Native signing is approximately **4.5% current / 5.1% minimum** of small-message
   signLogical median. These ratios compare separately measured medians; they are
   engineering estimates of attribution, not an instrumented breakdown of one call.
2. Post-sign import+verification is approximately **14.2% / 15.6%**. It remains mandatory.
3. Repeated import costs **0.019 / 0.033 ms** for the same key and **0.016 / 0.026 ms**
   with eight rotating identities. Even perfect import caching removes only around
   1% of this signing path; it is not the dominant cost.
4. Both supported Node versions have the same general cost scale. Cold startup and
   tails vary; these samples do not establish a universal winner or statistical
   performance guarantee. The former security difference is removed by qualification.
5. A 256 KiB payload raises full signing to roughly 23–24 ms and verification to
   18–20 ms. Native signing alone is about 1.2–1.3 ms. Strict JSON, copies/framing,
   base64 and hashing contribute to the full path; large-message UI budgets need
   host-specific measurement before selecting limits.
6. The N=400 audit Definition dropped from 1680.123 to 14.906 ms, about **113x**;
   call counts and scaling, rather than an absolute deadline, establish the correction.
7. **No imported-key cache is justified now by these measurements.** Public-point
   qualification (about 1.6 ms) dominates small-message crypto cost. Keep the simple
   secure path for independent review; only a measured host bottleneck would justify
   a separate bounded proposal. Such a future provider cache must use exact canonical
   public identity, per-instance scope and a memory bound, preserve qualification,
   and carry no account/authority meaning. No cache optimization is implemented here.

## A1-03

The authorized protected changes are:

- [README](../../README.md): implemented Security/Rules, actual host limitations,
  plaintext JWS/no confidentiality, and opaque Transit only at Communication Codec.
- [Code routing](../docs/code/AGENTS.md) and
  [architecture routing](../docs/architecture/AGENTS.md): current implemented/accepted
  surfaces, correct navigation, separate pending C1 review and host qualification.
- [Crypto declaration](../../crypto-webcrypto.d.mts): actual S1.2 false/provider-error
  classification, unsafe-key INVALID_INPUT and alternative-provider uncertainty.

Targeted current context updates describe the new point policy/dependency/DI field,
local schema memoization, provenance and pending independent review. Root AGENTS.md,
.gitignore, prior A1 history, normative resources and sibling repositories were not changed.

## Verification

All final commands returned exit 0 on **both actual Node binaries**:

| Command | Result on each runtime |
| --- | --- |
| `npm ci --cache /tmp/pde-c1-npm-cache --no-audit --no-fund` | Fresh locked install; 14 packages; no version/lock drift |
| `npm test` with actual `PDE_WIRE_MIN_NODE` | 408 unit + 529 integration + 1 package = **938**, zero fail/skip/cancel/todo |
| `npm run typecheck` | Strict source/declarations pass |
| `npm pack --dry-run --json` | Same 21 files; 48,718 packed / 208,318 unpacked bytes |
| `teqfw-platform .` | valid:true, no violations; ten source/unit pairs; no exclusions |
| `teqfw-esm-validator src --profile type-regular` | valid:true, no violations |
| `adsm-ctx validate` | 0 errors, 27 anchor-validation warnings |
| `git diff --check` | No whitespace errors |

The independent consumer installs a real tarball in a fresh temporary npm host,
with real TeqFW DI 2.11.0 and no symlink/sibling resolution. It executes all surfaces,
new identity-key rejection and 14 original valid/8 negative Wire vectors on both
current and minimum Node. Strict NodeNext consumption has allowJs/checkJs false,
skipLibCheck false, types:[], and repeats with exactOptionalPropertyTypes.
The new dependency resolves from installed producer metadata. Tarball SHA-1 is
`a5a2f0d2253b8180e56becf445aa27c677c5d498`; full inventory is in verification.json.
Tests, audit artifacts, deterministic private fixtures and protocol-authoring schemas
remain excluded from npm. No npm publication or version increment occurred.

One new local anchor raises ADSM's historical 26 warnings to 27. Every warning is
the validator's declared inability to verify anchors, not a missing-file assertion.
The independent [link checker](2026-10-20-post-a1-corrections/check-links.py) resolves
files and anchors including this report; its final output is recorded in verification.json.

Transient verification issues were resolved, not counted as passes: sandbox child
process restrictions hid individual test reporting and blocked spawnSync; all full
checks/benchmarks reran with working process permissions. ESM validation initially
rejected a qualified JSDoc import expression; the canonical global type alias now
passes both validators and strict installed type checks. No final command fails.

Reproduce from the repository root, substituting actual executable paths as needed:

```bash
export PDE_WIRE_MIN_NODE=/tmp/pde-s1-min/node_modules/node-linux-x64/bin/node
export PATH=/home/ag/.nvm/versions/node/v24.19.0/bin:$PATH
npm ci
npm test
npm run typecheck
npm pack --dry-run --json
teqfw-platform .
teqfw-esm-validator src --profile type-regular
adsm-ctx validate
git diff --check
# Repeat the same commands with the minimum binary's directory first in PATH.
node ctx/agent/2026-10-20-post-s6-audit/reproduce.mjs
node ctx/agent/2026-10-20-post-s6-audit/schema-count.mjs
node ctx/agent/2026-10-20-post-s6-audit/schema-cost.mjs
node ctx/agent/2026-10-20-post-a1-corrections/crypto-matrix.mjs
node ctx/agent/2026-10-20-post-a1-corrections/benchmark.mjs
# Export baseline source read-only for complete-result differential checks:
git show b8fd4b62b3ca6b887e11a5a8740618f1bfd5d80b:src/Internal/Schema.mjs > /tmp/pde-schema-before.mjs
node ctx/agent/2026-10-20-post-a1-corrections/schema-comparison.mjs /tmp/pde-schema-before.mjs
python3 ctx/agent/2026-10-20-post-a1-corrections/check-links.py
```

Run the crypto/Definition probes and benchmark with each Node binary. The optional
Chromium runner accepts paths to existing playwright-core/index.mjs and Chromium;
it serves only public test assets locally and closes its server/browser afterward.
The portable crypto-vectors.mjs runner itself has no Node APIs, imports, private
material or network and can be called with another actual browser Crypto product.

## Residual Risks

Firefox and WebKit/Safari remain NOT QUALIFIED. Chromium results qualify only the
named Crypto slice/version; whole-browser DI, bundling, CSP/Ajv and actual host
interactions need their own evidence. Alternative Crypto providers must enforce
the point policy and qualify native signature semantics independently. Dependency
updates require source/corpus requalification. A bounded corpus is not a proof of
every native verifier input or complete C06 interoperability with independent endpoints.

Hosts still own current Person/Operator/Grant authorization, pinned/proposed-key
selection, authenticated transport, atomic replay reservation with invalidation,
Snapshot/Permission consistency, real clock continuity/bounds and sole Invocation
handoff without automatic retry. The package creates none of those state/effect
owners. Real Gate/Desk/Office and cross-package conformance remain separate work.

The measurable public-point cost and 256 KiB full-message cost should inform actual
host budgets. No import-cache, encryption, ECDH, new Wire field/version, DI system,
authority store, recovery service or background processing was added. Rules, Codec,
Raw, Security and Logical production implementations are unchanged. Consumers that
manually construct WebCrypto must add the declared Noble dependency.

## Conclusion

**CORRECTIONS COMPLETE — READY FOR INDEPENDENT REVIEW.**

All three A1 corrections have implementation and fresh bounded evidence. Both
supported Node runtimes reject the original artificial signature identically,
valid signatures remain accepted, and the repeated-target quadratic mechanism is
removed without changing Definition results. Independent review and host/runtime
acceptance remain with their respective owners.
