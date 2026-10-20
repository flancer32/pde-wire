# S3 Security Derivations Implementation Evidence

Date: 2026-10-20.
Status: PASS — implementation and bounded package qualification; candidate for separate architectural review.
S3 acceptance and full PDE Wire v1 conformance are not claimed.

## Revisions and Authority

- Actual initial local HEAD and fetched origin/main: `54c03e7663cd2fb3734ed3c3687b73e1d6a4a598`.
- Final implementation commit: `466a07b2de9d124896a5ec7a3a0d11c7e9fb4cc7`.
- This evidence record is committed separately; the delivery response identifies its final remote SHA.
- Normative local HEAD and fetched origin/main: `5f7dc8d51309eee92310883ad39f1bf4b96e566d`.
- Both repositories were clean initially. Only pde-wire was modified; pde-skill remains read-only and clean.
- The explicit S3 brief accepts the previous Codec, S1/S1.1 and S2 implementation and authorizes ordinary push to main.
- Protocol authority remains Skeleton → Contracts → Components → Implementation → Experience.

The local pde-skill skill, concepts, Wire v1, security, conformance, schemas and vectors
were inspected together with the existing contracts, DI, Codec, testing, state/time,
architecture, verification specification, S2 report and actual collaborating code.
The schema and vector JSON documents were loaded in full. Byte comparison confirms
the existing local schema and crypto vectors match the pinned normative files.
No normative discrepancy or architectural blocker was found.

## Changed Files

```text
src/Security.mjs
src/Internal/Logical.mjs
types.d.ts
security.d.mts
package.json
package-lock.json
test/integration/security-derivations.test.mjs
test/unit/Security.test.mjs
test/unit/Internal/Logical.test.mjs
test/package/artifact.test.mjs
test/package/consumer.mjs
test/package/consumer.mts
ctx/docs/architecture/decisions.md
ctx/docs/code/codec.md
ctx/docs/code/contracts.md
ctx/docs/code/di.md
ctx/docs/code/overview.md
ctx/docs/code/state-time.md
ctx/docs/code/testing.md
ctx/docs/verification/product/wire-conformance.md
ctx/agent/2026-10-20-s3-security-derivations.md
```

PASS: protected root README.md, AGENTS.md and .gitignore are unchanged.
PASS: Codec, Raw, Json, Definition and WebCrypto runtime source is unchanged.
There are no new runtime modules, npm subpaths, Container, storage or alternate composition roots.

## JCS Dependency Decision

PASS: exact `canonicalize@5.1.0`, Apache-2.0, native ESM, Node >=22, no runtime dependencies.
The published npm metadata and installed package/source/declarations were inspected.
Package exports select `./lib/canonicalize.js`; its actual default export is a function.
The lockfile records the registry tarball and SHA-512 integrity.
Node 24.0.0 and 24.19.0 satisfy its engine requirement.
Sources: https://github.com/erdtman/canonicalize and https://www.rfc-editor.org/rfc/rfc8785.html.

The implementation uses an iterative container stack, default UTF-16 key sorting,
ECMAScript number serialization and well-formed string checks. The package also
supports hooks and permissive non-JSON JavaScript behavior; Security never relies on
those paths. Complete descriptor-only validation/detachment precedes JCS for Snapshots.
Other domain records contain validated scalars and freshly frozen Grants only.
No caller object is first traversed by the canonicalizer, no custom JCS implementation exists.

PASS: all three normative jcsCases match exact canonical strings and SHA-256:

| Case | Expected and observed digest |
| --- | --- |
| ASCII property order | `wphcW6b30qVedo-SSQygk4jpW8TMy5_fEbFfTUL5PnM` |
| ECMAScript numbers | `XDStLwtigi3aao-8ta2QH2n7ochFce4JBj9jJm8G_Fg` |
| UTF-16 supplementary/BMP order | `hElWMwJLCZJ5glB4PnzLAasodWSasi81PxTA1qg4n8I` |

PASS: independent number edges include negative zero, 1e-7/1e-6, 1e20/1e21,
smallest positive and largest finite binary64; strings include controls, escapes,
composed/decomposed Unicode and non-ASCII keys. Lone surrogates, nonfinite numbers
and cycles reject in isolated library checks. Protocol boundaries additionally reject
undefined/functions/symbols/BigInt, unsafe integers, hooks, accessors, custom prototypes,
cycles and byte-backed structures. General JCS 1e30 is tested independently and still
rejects as unsafe integer-valued Wire/Snapshot data; existing Wire restrictions are unchanged.
These tests qualify this use; they are not an independent certification of every JCS implementation edge.

## API, DI and Reuse

PASS: the frozen Security product exposes exactly eight operations:
signLogical, verifySignature, compactHash, thumbprint, deriveSession,
deriveAuthorization, snapshotDigest and nonce.
The existing S2 method bodies and helpers are preserved.

Export-scoped frozen DI metadata:

```text
crypto        Pde_Wire_Api_Crypto$
decodeLogical Pde_Wire_Codec__decodeLogical$
encodeLogical Pde_Wire_Codec__encodeLogical$
raw           Pde_Wire_Internal_Raw$
logical       Pde_Wire_Internal_Logical$
jcs           npm:canonicalize__default
```

PASS: real TeqFW DI resolves the default function directly, without `$` invocation.
Unit tests substitute collaborators before resolving the real Security subject.
Integration and installed consumers use the actual host-selected Crypto/Codec/JCS.
One existing configurable Composition Root remains unchanged.

PASS: compactHash reuses strict canonical framing and hashes exact untouched ASCII;
it accepts an incorrectly signed but well-framed string and makes no signature claim.
Public thumbprint reuses S2's narrow RFC 7638 helper and exact public JWK validator.
No second Compact or thumbprint implementation was introduced.

PASS: deriveSession calls existing S2 verification on each original Compact with
explicit Gate/Desk/Gate keys, then checks kinds, tuple, attempt, transcript references,
embedded keys, Gate identity, continuation/existing Desk pin and local reading order.
Codec retains mode/nullability/version checks. Cross-clock epoch comparison is absent.
All caller inputs are captured before the first await.
The result and readings are frozen; no live state or nonce is consumed.

PASS: deriveAuthorization uses a narrow private Logical method that reuses existing
digest, UUID and Code checks directly, validates gate===gateKey and sorted unique
Grants, and copies/freezes their descriptors. No invented Logical envelope, silent
normalization or Grants service exists. Here gateKey/deskKey are thumbprint strings;
in deriveSession they are PublicJwk objects. Strict declarations preserve that distinction.
The fixture authorizationInput already contains approvalHash, while the public method
requires initialGrants. Tests retain its exact seven binding fields, supply the exact
Acceptance initialGrants, and compare the independently recomputed approvalHash.

PASS: Logical shares a single private Snapshot/Operation/Definition qualifier.
Standalone validateSnapshot detaches bounded JSON once; snapshot.publish already
detached its full message and invokes the same qualifier without another copy.
Mirrored unit regressions prove both paths and one qualifier call per Operation.
Snapshot canonicalBytes is UTF8(JCS(snapshot)) only; domain prefix is excluded.
Returned bytes are detached and mutable within a frozen result record.

PASS: fixed domains use `PDE3-WIRE1/label` followed by one actual zero byte and JCS bytes.
There is no public arbitrary-domain API. Unit tests inspect actual bytes for approval,
authorization and snapshot; real session derivation checks the independent formula.
nonce delegates exactly randomBytes({length:32}), validates ordinary nonshared,
nonresizable, attached Uint8Array output and exact length, then canonical-base64url encodes it.
There is no seed, clock, counter, registry or fallback entropy in production.

## Exact Derivation Results

All following expected/observed comparisons are PASS.

| Value | Expected and observed |
| --- | --- |
| Gate thumbprint | `kPrK_qmxVWaYVA9wwBF6Iuo3vVzz7TxHCTwXBygrS4k` |
| Desk thumbprint | `FtIu-VbGrfe_KB6CH7GNwODB72MNxj_ml11dEvO-7kk` |
| Initial helloHash | `SrQ8MJauuMHAG-4K18mDjmrht6GrEArDIj4TzKNna2A` |
| Initial challengeHash | `iDIw10ABedN27o5hsQum_oZgfDnqNerermDe49uTBU4` |
| Initial confirmHash | `oeBYHTIsKyAtwh2SKo_yIEdlbKIUCHG-3SxkMxSSGWo` |
| Initial session | `YkVbaklI9sSqWO9bjyDfJcVKxJ2abdYjtJGZRGV-RoA` |
| Continued helloHash | `jYpa8cOKeIZBsmOuGzW9KijN2OzuYAvsAa8OvplI4zg` |
| Continued challengeHash | `dArwI0pJnMRB19VsqA9K0xIy5e84l6YdWU_Dq9Pcv8c` |
| Continued confirmHash | `a3GfMWVv4Ngk_zASqs2Q_DHG0JQsMbUfdc6hYC7A-S4` |
| Continued session | `tBloaVFCpUYq8OgC1sRYcPJSWyF4GuWg8XShi-oX6PY` |
| Existing helloHash | `q3FF0GJy79fOPEWHogTfHGF9w4V4UBhCLLChH-QFt0k` |
| Existing challengeHash | `aCAJQgXME-wbSRJdpRTg57VGUetEjwH9yZiMzHCzjL8` |
| Existing confirmHash | `YgpzTLGTgkZlJPgDrHm4apohE-ZJcdNKpSkGFozFaZA` |
| Existing session, independently calculated from fixture hashes | `UxnSRxeSEn0bOrGX9Q7FpVP-lsp2AkX_sMaPWAmDoAY` |
| approvalHash | `y9MQxkuD2uaiU0JoY1U6SdE5RWKcetCyD4GMtvQMZJ0` |
| authorization | `_1fBMNGCoeTFLXc6NKV0avLQIKpGpW9FaZ0CywbOIaU` |
| Snapshot contentHash | `XEaMgEmjVYknRe6lMfVJgPlIHZfxND0e_AtGe384xdk` |

All fourteen exact Compact hashes match their record.sha256 values.
The Snapshot fixture yields exactly 484 canonical UTF-8 bytes, compared to an explicit
expected canonical string as well as the final normative hash. Property permutation
preserves those bytes/hash; internal Definition array/metadata changes alter the hash.
Initial readings: 1000/750/752/1008; continue: 5000/4750/4751/5007;
existing: 8000/7750/7752/8008, in G1/D2/D3/G4 order.
The pinned vectors have no separate derived.existing.session; the existing-session
expectation is calculated independently from the exact fixture hashes and JCS formula.
Fresh independent nonextractable key pairs also yield matching derivations in separate scopes.

## Negative Results and Errors

PASS: individually valid signatures with inconsistent Account/Desk/Gate tuple,
attempt, Hello/Challenge references, continuation Desk pin or timestamp order fail
CONTEXT_MISMATCH. Wrong expected kind and transcript mixing also fail that code.
Wrong signatures/reserialization fail VERIFICATION_FAILED; wrong explicit kid or
embedded key and malformed Logical JSON/mode fail existing MALFORMED checks.
Version mismatch fails UNSUPPORTED. Missing/malformed wrappers, JWKs and limits fail
INVALID_INPUT. Oversized transcripts and exact Snapshot byte/depth/token boundaries
fail LIMIT_EXCEEDED. No failed derivation exposes a partial result.

PASS: authorization rejects invalid digests/UUIDs, JWKs in thumbprint positions,
gate/key inequality, duplicate/unsorted/invalid Codes, holes, accessors and hooks.
Changing valid Grants, establishment, nonce, tuple or keys changes the fingerprint;
unchanged approval input remains identical across distinct fresh sessions.

PASS: Snapshot rejects extra wrappers, reversed/duplicate Codes, invalid timeout,
invalid baseline embedded meta-schema and unsafe I-JSON. Foreign formats, unknown
permitted metadata and internal arrays are preserved. Mutating caller graphs during
a blocked hash cannot affect pending derivations; mutating output bytes cannot affect
future results. Provider mutation of hash input cannot mutate returned canonicalBytes.

PASS: unit Crypto/JCS faults and malformed byte outputs fail safely. Public errors
are fresh fixed code-only errors, with no raw Compact, payload, keys or native cause.
The accepted JOSE 6.2.12 VERIFICATION_FAILED ambiguity remains: neither peer fault nor
provider unavailability is inferred. SIGNATURE_INVALID remains available for capable
alternative providers; it is not emitted by this JOSE adapter.
Real repeated nonce allocations check exact representation and sample independence;
NOT TESTED: deployment entropy certification or statistical quality guarantees.

## Executed Verification

Current binary: `/home/ag/.nvm/versions/node/v24.19.0/bin/node` → v24.19.0.
Minimum binary: `/tmp/pde-s1-min/node_modules/node-linux-x64/bin/node` → v24.0.0.

| Actual command / scope | Result |
| --- | --- |
| npm view canonicalize@5.1.0 version/license/engines/exports/main/type/repository/integrity --json | PASS |
| npm install --save-exact canonicalize@5.1.0 | PASS; exact manifest/lock pin. Initial default shell used Node 22 and warned about this package's Node 24 engine; all qualification uses actual Node 24 binaries. |
| Node 24.19.0: npm ci | PASS; 12 packages installed, 13 audited, zero vulnerabilities reported. |
| Current PATH plus PDE_WIRE_MIN_NODE: npm test | PASS; 228 unit + 406 integration + 1 installed-package = 635 tests; zero failures. |
| Minimum PATH: npm test | PASS; same 635 tests; zero failures, entire pipeline on v24.0.0. |
| Node 24.19.0: npm run typecheck | PASS; strict noEmit. |
| Node 24.0.0: node node_modules/typescript/bin/tsc -p jsconfig.json --noEmit | PASS; strict noEmit. |
| npm pack --dry-run --json, Node 24.19.0, cache under /tmp | PASS; 19 files. |
| teqfw-platform . | PASS; exit 0, valid:true, violations:[]; default .mjs mapping, no exclusions. |
| teqfw-esm-validator src --profile type-regular | PASS; exit 0, valid:true, violations:[]. |
| adsm-ctx validate | PASS with warnings; exit 0, 0 errors, 23 warnings about anchors the validator does not validate. |
| git diff --check and staged diff check | PASS. |
| Protected/unchanged runtime source diff and sibling clean-state checks | PASS. |

Full-run terminal exit codes were checked, not inferred from partial output.
Current log: /tmp/pde-s3-current.log; minimum log: /tmp/pde-s3-min.log.
These temporary logs are not published package artifacts.

Initial focused tests exposed a test using an incorrect baseline Definition format
identifier; its expectation was corrected to the actual normative identifier and the
negative strengthened to exercise an invalid nested schema assertion. The initial
artifact run exposed the old expected dependency list; it was updated for the authorized
canonicalize addition. ESM validation required supported JSDoc Array syntax and a named
private domain type alias. These were corrected and final required checks passed.
The sandbox initially denied the ESM validator's subprocess; its authorized escalated
rerun completed normally. No unresolved FAIL or BLOCKED item remains.

## Installed Artifact

PASS: an actual npm pack tarball is installed under an independent /tmp host directory,
not linked to the checkout. lstat and installed lockfile check absence of a symlink/link.
The host uses real TeqFW 2.11.0 namespace discovery and ordinary Crypto preprocessors.
It resolves exact canonicalize 5.1.0, exercises all six new methods, exact initial
transcript, thumbprints, approval/authorization, canonical Snapshot bytes/hash, frozen
records, detached byte behavior and representative invalid transcript/Grants/Snapshot inputs.
All earlier Raw/Codec/Definition/Crypto/S2 checks, fourteen positives and eight negatives remain.
Strict NodeNext compilation passes with and without exactOptionalPropertyTypes.
Installed consumers run on both actual Node versions, without sibling-repository access.

The expected 19-file package inventory is unchanged. Only runtime source, declarations,
package metadata and existing public/provenance/license files ship. No tests, fixtures,
public deterministic private seeds, context reports or new private npm paths ship.
No npm publication was performed.

## Conformance Allocation and Deferred Work

PASS: bounded U/K evidence supports C05 derivations/JCS, portions of T01–T03/T07–T09
transcript consistency, D01/S01 complete Snapshot hashing, W04 descriptor/limit checks
and O02 error sanitization. Existing S1/S1.1/S2 tests remain successful.
No complete C/T/S/D/W group or full Wire v1 conformance is claimed.

DEFERRED: actual Person approval validity/storage, pending establishment continuity,
Mount creation/deletion, current Grants/Permissions, live nonce consumption, session
activation/invalidation, replay/sequence state, qualified clocks, revision application,
persistent atomicity, transport, Office mediation, Invocation and Resource execution.
DEFERRED: independent implementation exchange, full provider edge corpus, real browser
qualification and deployment entropy/capture/continuity evidence.
No computed fingerprint authorizes its use; hosts independently verify current trusted state.

BLOCKED: none. No architectural decision is required to review this implementation.
Human S3 acceptance remains separate from this evidence record.
