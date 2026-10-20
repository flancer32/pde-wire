# S1 Crypto Provider — implementation evidence and blocking finding

Date: 2026-10-20. **Historical S1 baseline evidence; not an S1 acceptance.**

**S1.1 status update:** the architect approved VERIFICATION_FAILED to preserve JOSE's
uncertainty. The prior diagnostic blocker below is superseded by an accepted
implementation limitation, contingent on S1.1 verification. Historical observations,
classifications and proposed corrections below describe the original baseline only.
See [S1.1 evidence](2026-10-20-s1-1-verification-failure-classification.md) for current
behavior and verification. Upstream issue #908 is not claimed resolved.

## Revisions and workspace

- Workspace: /home/ag/ws/flancer32/pde; changed repository: pde-wire only.
- Starting / actual implementation base: a75ebe56132d61af3243ae7a51fa1cb8f70f0098.
- Final implementation commit: 390147812ef0bc07bf93b9902b7c55ca39742de0.
- The following report-only commit is the delivery tip. Resolve its exact SHA with
  `git log -1 --format=%H -- ctx/agent/2026-10-20-s1-crypto-provider.md`;
  its parent is the final implementation SHA above. A commit cannot contain its own
  hash; the delivery SHA and URL are reported separately in the handoff.
- Branch main; origin https://github.com/flancer32/pde-wire.git; remote HEAD main.
- Both worktrees were clean before changes. Successful fetches confirmed the stated
  Wire base and normative pde-skill 5f7dc8d51309eee92310883ad39f1bf4b96e566d.
  Neither base moved; remote Wire main was checked again before committing.
- pde-skill is read-only and unchanged. Protected README.md, AGENTS.md, .gitignore,
  original Codec declarations and all existing production Codec/Internal sources
  are unchanged. No application sibling was modified. No npm release is made.

## Implementation and public integration

**PASS:** src/Runtime/WebCrypto.mjs supplies all four real operations, through explicit
injected Web Crypto and JOSE. SHA-256 snapshots non-shared Uint8Array bytes and returns
an independent 32-byte result. Ed25519 Compact signing preserves exact payload bytes,
requires alg Ed25519 and typ pde+jws and verifies the result against the explicit exact
public JWK before returning it. Verification gives JOSE the untouched received Compact
string, explicitly imports the supplied key and pins algorithms:['Ed25519'].
No private-key export, remote resolution, registry/cache, persistence or authority
state is introduced. Nonextractable private Ed25519 CryptoKeys with sign usage are
supported; raw private JWKs, public handles, other algorithms and KeyObjects are not.
The abstract SigningKey type is an opaque object, not a compile-time authority proof;
alternative implementations may interpret their own handles.

CSPRNG accepts safe integer lengths 0 through 16777216 and chunks requests into at
most 65536-byte getRandomValues calls. The maximum is an adapter allocation ceiling,
not a normative Wire size limit. No fallback generator exists. Host capability identity
and API availability are checked at construction and each operation entry.

Public runtime path: @flancer32/pde-wire/crypto/webcrypto, default WebCrypto producer,
plus frozen __deps__; no internal helper exports. Root remains type-only; /codec is
preserved. crypto-webcrypto.d.mts references canonical types.d.ts. Public Crypto,
SigningKey, WebCryptoProducer and WebCryptoDependencies separate producer/product.
WireFailureCode adds SIGNATURE_INVALID and PROVIDER_UNAVAILABLE; the blocked adapter
cannot safely emit SIGNATURE_INVALID yet.

DI identities: Pde_Wire_Runtime_WebCrypto$, Pde_Wire_Api_Crypto$ (host-selected abstract
product), Pde_Wire_Api_WebCrypto (explicit host capability), npm:jose (module namespace).
The sole test/Composition.mjs now has optional production-style declarative preprocessor
selection. Its named host capability producer returns the actual global Crypto. The
abstract substitution preserves dependency lifestyle/export/wrappers; host capability
selection explicitly chooses the named singleton export. Version-scoped parsed carrier
fields were checked in installed DI 2.11.0. Integration and installed tests do not use
test registration; unit tests resolve the actual subject through that Composition Root
with collaborator substitutions. No runtime Container dependency was added.

Dependency pins: jose 6.2.12 (MIT, no runtime dependencies), approved for maintained
Ed25519/Compact JWS and Web Crypto. Installed lib/jws_algorithms.js and lib/jws_verify.js
confirm exact Ed25519 and received-segment verification. JOSE uses global crypto;
webCrypto must equal globalThis.crypto. The module never captures it at import time
or assigns that global. Other providers require another implementation of Crypto.
Existing ajv 8.20.0 / ajv-formats 3.0.1 pins and lock entries are preserved.
canonicalize is not installed; JCS belongs to S3.

## Error-classification finding and minimal correction

**BLOCKED:** installed jose/dist/webapi/lib/jws_verify.js verifySignature initializes
verified=false, catches every exception from crypto.subtle.verify without retaining
it, and throws JWSSignatureVerificationFailed when verified is false. The exported
compactVerify path uses this implementation.

Executable fault injection substitutes (a) return false and (b) throw OperationError
at the actual runtime primitive. JOSE emits identical code/message/cause in both cases:
ERR_JWS_SIGNATURE_VERIFICATION_FAILED with no cause. This is observable information
loss; the public API cannot distinguish a bad peer signature from provider malfunction.
It also affects the mandatory post-signing public-key binding verification.

The adapter fails closed and conservatively reports PROVIDER_UNAVAILABLE for this
ambiguous result. Wrong keys, invalid signatures and mismatched signing/public-key
pairs reject, but **the required SIGNATURE_INVALID classification is not satisfied**.
A green regression suite tests this explicit limitation, not successful S1 acceptance.
It would be false to equate JOSE's exception with proven peer fault.

Other errors are bounded Error objects with fixed Wire crypto code-only messages and
no native cause: INVALID_INPUT for arguments/JWK/key-handle shape, UNSUPPORTED for
known unsupported algorithm/capability/environment, MALFORMED for JOSE syntax/framing,
PROVIDER_UNAVAILABLE for primitive/unexpected library failures. Digest/sign/CSPRNG
fault injection verifies sanitized rejection. No payload/private key/native exception
is copied into diagnostic text. All failures reject without returning signed output.

Minimal recommended correction requires architect approval: select an exact maintained
JOSE version/API that propagates primitive verify exceptions separately from a false
signature result, and requalify original tests to expect SIGNATURE_INVALID only for
invalid signatures and PROVIDER_UNAVAILABLE for primitive failures. No library patch,
fork, new dependency, duplicate/custom verification, global wrapping workaround or
preflight crypto probe was introduced. The present required jose 6.2.12 pin prevents
resolving this incompatibility within the authorized implementation scope.

## Normative fixture coverage and deferred obligations

Exact test-only vectors.json is copied from the pinned normative repository's
skills/pde-skill/references/protocols/wire-v1/vectors.json. Its upstream status labels
the fixture contents non-normative and the seeds public; protocol prose/schema remain
authoritative. crypto-source.json pins repository/revision/path/license and SHA-256:
c2ca10dcfb22737abd0d83ad2b6a07aa3463d8ac7963e037df26714f511a3cda.
An executable source-manifest/hash check protects the complete copied bytes.
No fixture is shipped in the npm tarball or used by production source.

| ID | Result and exact boundary |
| --- | --- |
| C01 | PASS subset: all 14 tokens, correct Gate/Desk public keys, exact payload bytes, exact Compact SHA-256 and deterministic reproduction with nonextractable fixture handles. Thumbprints/derivations and independent implementation exchange DEFERRED. |
| C02 | PASS rejection subset: wrong key, signed-input mutations, signature bit changes and private/public mismatch fail closed. Error attribution BLOCKED; no host replay/authority effect claim. |
| C03 | PASS subset: EdDSA/none reject; wrong curve and raw private JWK reject; signing b64/crit overrides reject. Full header closure/kid and other signed profile validation DEFERRED to S2. |
| C04 | PASS package subset: exact original payload/Compact handling; equivalent reordered JSON with unchanged signature rejects. Actual relay qualification DEFERRED. |
| C05 | DEFERRED: JCS cases, thumbprints and domain derivations are S3. SHA-256 primitive known answers pass independently. |
| C06 | PASS representative rejection only: RFC 8032 noncanonical S+L and all-FF encoded public point with fixture signature reject on both tested Node providers. Full established edge corpus, small-order-point behavior and browser/provider agreement NOT TESTED. These cases alone cannot establish complete C06. |
| W03 | DEFERRED to S2: the provider intentionally returns original payload for valid signatures over malformed logical/header JSON. |
| O02 | PASS bounded provider-error subset; no raw native error cause in returned errors. Host observation/privacy integration NOT TESTED. |

All eight negative fixtures are accounted for. deprecated-algorithm is UNSUPPORTED;
invalid-signature rejects with PROVIDER_UNAVAILABLE (classification BLOCKED). The six
cryptographically valid records duplicate-payload-key, escaped-duplicate-key,
duplicate-header-key, unsafe-integer, lone-surrogate and gate-identity-mismatch verify
and return their original payload bytes. S2 strict parser/schema and Security/context
owners must reject them at their own boundary. This is not full W03 compliance.

Fresh generated nonextractable handles additionally exercise sign/verify independent
of fixture seeds. SHA-256 known answers include empty bytes and abc; mutation during
await cannot change the copied input. CSPRNG tests cover zero, 32, quota boundaries,
65537, maximum supported length and invalid numbers/types. Independent outputs are
checked. Unit tests inject JOSE import/verify errors and real Web Crypto faults.

## Commands and observed outcomes

Actual qualified runtimes: Node v24.19.0 (existing nvm installation) and v24.0.0
(isolated node-linux-x64@24.0.0 executable in /tmp/pde-s1-min/node_modules).
The initial shell was v22.12.0; it was used for initial dependency inspection/install,
not claimed as a qualified runtime. No browser runtime is qualified.

For current checks PATH began /home/ag/.nvm/versions/node/v24.19.0/bin.
For minimum checks PATH began /tmp/pde-s1-min/node_modules/node-linux-x64/bin,
then the current Node installation for npm. PDE_WIRE_MIN_NODE was set to the absolute
minimum executable when running the current suite. The binaries' --version outputs
were v24.19.0 and v24.0.0 respectively.

| Command | Observed final outcome |
| --- | --- |
| npm ci | PASS on 24.19.0, 11 packages installed, audit reports zero vulnerabilities. |
| PDE_WIRE_MIN_NODE=/tmp/pde-s1-min/node_modules/node-linux-x64/bin/node npm test | PASS on 24.19.0: 201 unit + 339 integration + 1 installed-package test; installed consumer also executed on 24.0.0. |
| npm test with minimum executable first in PATH | PASS on 24.0.0: 201 unit + 339 integration + 1 installed-package test. |
| npm run typecheck | PASS tsc --noEmit on both 24.19.0 and 24.0.0. |
| npm pack --dry-run --json | PASS: exact 17-file inventory; no test fixtures/context/private helper subpaths in exports. |
| teqfw-platform . | PASS: exit 0, valid:true, violations:[]; default .mjs mapping, no teqfw-platform.json or exclusions. |
| teqfw-esm-validator src --profile type-regular | PASS: exit 0, valid:true, violations:[]. |
| adsm-ctx validate | PASS with warnings: exit 0, errors 0, warnings 20, all unvalidated local-link anchors. |
| git diff --check / staged diff check | PASS. |

Installed-package evidence: npm pack creates an artifact, installs it into a fresh
non-symlink temporary consumer with @teqfw/di 2.11.0, then executes using installed
packages only. The unchanged shared Composition Root discovers installed namespace
metadata. The consumer imports the public provider, confirms its identity under DI,
resolves host-selected abstract Crypto with actual global capability, creates fresh
nonextractable keys, signs/verifies binary bytes, checks known SHA-256 and generates
65537 random bytes. It confirms altered signature rejection and unavailable private,
aggregate/root, Security and Rules exports. Both strict NodeNext declaration modes
(exactOptionalPropertyTypes off/on) pass from the installed artifact with no sibling
or source checkout dependency during consumer execution. Existing Codec consumer
and regression behavior remain covered.

Earlier runs: FAIL under sandbox-only npm pack/validator child processes; rerun with
appropriate tool permissions passed. FAIL first declaration consumer due to duplicate
PublicJwk import, corrected before final runs. FAIL one nondeterministic signature-tail
mutation assertion because replacement could equal the original significant bytes;
corrected to decode signature, flip its first byte and re-encode, then reran both full
suites successfully. Initial minimum-node installer script failed under npm script
policy; installing the platform binary package without scripts succeeded. These are
resolved test/setup failures, not masked runtime qualification results.

## Modified files

- `crypto-webcrypto.d.mts`
- `ctx/docs/architecture/decisions.md`
- `ctx/docs/code/contracts.md`
- `ctx/docs/code/di.md`
- `ctx/docs/code/overview.md`
- `ctx/docs/code/testing.md`
- `ctx/docs/environment/dependencies.md`
- `ctx/docs/verification/product/wire-conformance.md`
- `package-lock.json`
- `package.json`
- `src/Runtime/WebCrypto.mjs`
- `test/Composition.mjs`
- `test/CryptoFixtures.mjs`
- `test/fixtures/wire-v1/crypto-source.json`
- `test/fixtures/wire-v1/vectors.json`
- `test/integration/crypto.test.mjs`
- `test/package/artifact.test.mjs`
- `test/package/consumer.mjs`
- `test/package/consumer.mts`
- `test/unit/Runtime/WebCrypto.test.mjs`
- `types.d.ts`
- `ctx/agent/2026-10-20-s1-crypto-provider.md` (this report).


Only one new production module is necessary: the approved runtime provider. No
internal helper modules or alternate dependency mechanism were added.

## Remaining acceptance state

**BLOCKED:** S1's peer-signature versus provider-failure distinction; requires an
architect-approved dependency/API correction and requalification. No broad Wire v1
conformance, Security, Person approval, trust, session validity, replay acceptance or
authorization follows from successful cryptography.

**DEFERRED:** S2 strict signed JSON/header/logical closure and expected identity/context;
S3 JCS, thumbprints and domain-derived hashes. Security/Rules/live state, host authority,
transport, atomic replay use, clock/storage/browser qualification and independent
endpoint interoperability remain under their existing owners. No planned test is
represented as executed evidence. Useful tested S1 work is preserved for review;
the unresolved blocking requirement must not be promoted to accepted completion.

## Git delivery approval history

The initial normal `git push origin main` was requested after local commits, but
automatic approval review rejected execution. Its stated reason was that writing
the default remote branch is consequential and the attached brief did not constitute
trusted approval for that exact remote side effect. No push workaround was attempted.
At that point the user was asked to explicitly approve the normal push; no remote
delivery was claimed. The implementation and report remained committed locally. This is
separate from the JOSE architectural blocker and does not invalidate the local test
evidence. The exact local delivery SHA is provided in the handoff.

The user subsequently explicitly authorized pushing repositories in this workspace.
The delivery approval blocker is resolved; normal push to origin/main is authorized.
The JOSE architectural blocker remains unresolved. The verified final remote SHA and
commit URL are supplied in the delivery handoff.
