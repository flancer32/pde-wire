# S1.1 Verification Failure Classification — evidence

Date: 2026-10-20. Verified implementation candidate for ChatGPT architectural review
and human acceptance. This report does not independently accept S1 or claim full
Wire v1 conformance.

## Revisions and scope

- Actual starting SHA: ce07a6160e7626d9f177552e36a876ec5a92f08e.
- Final implementation SHA: b1b20b1bc28927f28d3246b59f20557942d35d5c.
- Branch main, origin https://github.com/flancer32/pde-wire.git. Remote main matched
  the starting SHA before modification; the working tree was clean.
- This report is delivered by a subsequent report-only commit. Its SHA and final
  remote commit URL are recorded in the delivery handoff, avoiding a self-hash.
- Normative read-only sibling remains 5f7dc8d51309eee92310883ad39f1bf4b96e566d,
  with a clean working tree. No neighboring repository was modified.
- No changes to protected root files, Codec/Internal production code, package
  metadata, lockfile, dependencies, exports, method signatures or DI identifiers.
  jose remains pinned at 6.2.12. No npm publication or force push.

## Approved classification and behavior

| Code | Meaning / current adapter behavior |
| --- | --- |
| VERIFICATION_FAILED | Verification did not establish a valid signature; available evidence cannot distinguish an invalid signature from a verification-provider failure. Maps ERR_JWS_SIGNATURE_VERIFICATION_FAILED. |
| SIGNATURE_INVALID | Reliable evidence of a completed invalid-signature result; retained in public types for other/future implementations, never emitted by this JOSE adapter. |
| PROVIDER_UNAVAILABLE | Independently observable provider/capability failures retain existing behavior; direct SHA-256, signing and CSPRNG failures are covered. Unexpected library errors retain the existing provider-failure fallback. |
| MALFORMED | Invalid encoding or structure at the responsible boundary. |
| UNSUPPORTED | Unsupported algorithm, profile or runtime capability. |
| INVALID_INPUT | Invalid local API arguments. |
| LIMIT_EXCEEDED | Existing Wire/Codec limits; preserved. |

VERIFICATION_FAILED always rejects and returns no verified payload, trusted context
or successful post-sign Compact result. It establishes no authenticity, peer fault
or provider unavailability and authorizes no automatic retry. Mandatory post-signing
public-key binding still verifies once under the supplied public JWK without exporting
private keys. No diagnostic second verification, custom cryptography, fork, global
Crypto replacement, runtime fault injection or new dependency was introduced.

## Rejection evidence

- A native valid Compact signature is decoded, one signature byte is flipped and
  re-encoded. Verification rejects with VERIFICATION_FAILED. A following valid
  verification returns the original bytes, also checking restored primitive behavior.
- A valid token under a different valid Ed25519 public JWK rejects with that code;
  all fourteen positive records additionally exercise wrong-key rejection.
- Test-only injection at the actual subtle.verify primitive returns false or throws
  DOMException OperationError. JOSE exposes identical error code/message/absent cause.
  The adapter rejects both with exactly VERIFICATION_FAILED and a sanitized code-only
  message, no cause. Exact equality excludes false PROVIDER_UNAVAILABLE or
  SIGNATURE_INVALID claims. Call counts confirm the primitive was reached.
- A mismatched signing private key/public JWK rejects with VERIFICATION_FAILED,
  without returning a Compact string. A valid signing pair with an injected
  verification exception also rejects with that code after successful signing.
- Direct digest failure and invalid digest length, signing failure, CSPRNG failure,
  and missing capabilities retain PROVIDER_UNAVAILABLE. Invalid inputs/key types,
  malformed framing and unsupported algorithms retain their existing rejection classes.

## Positive and installed consumer evidence

All fourteen exact signed vectors with correct Gate/Desk keys verify original payload
bytes and exact Compact hashes and reproduce deterministic signatures using
nonextractable private handles. Fixture provenance/hash assertions remain active.
The six cryptographically valid malformed logical/header/context negatives still
return original bytes for future S2 rejection; no Security scope was added.
Representative noncanonical scalar and invalid point rejections remain covered;
no complete edge corpus, browser qualification or full C06 claim is made.

The real TeqFW Composition Root resolves the provider, explicit global Web Crypto and
host-selected abstract Crypto in integration and installed consumers. The tarball
consumer installs a non-symlink package into a fresh directory with actual DI 2.11.0,
uses fresh real nonextractable keys, verifies binary payloads, hashing, randomness
and altered-signature rejection. Installed declarations include VERIFICATION_FAILED
while retaining the other crypto codes. Strict NodeNext compiles with optional-property
exactness both off and on. Package exports/dependency inventory and absent internal
subpaths remain asserted. Execution depends on installed packages, not sibling checkouts.

## Executed checks

Actual runtimes: /home/ag/.nvm/versions/node/v24.19.0/bin/node and
/tmp/pde-s1-min/node_modules/node-linux-x64/bin/node (v24.0.0).
The latter directory was reused from S1; current available Node 24.x is v24.19.0.

| Command | Observed result |
| --- | --- |
| npm ci, current Node first in PATH | PASS, 11 packages installed, audit 0 vulnerabilities. |
| npm test, Node 24.19.0 | PASS: 202 unit + 339 integration + 1 installed-package test, 0 failures. PDE_WIRE_MIN_NODE additionally executes the installed consumer on 24.0.0. |
| npm test, Node 24.0.0 first in PATH | PASS: 202 unit + 339 integration + 1 installed-package test, 0 failures. |
| npm run typecheck | PASS on both actual Node versions, no emit/transpilation. |
| npm pack --dry-run --json | PASS, same 17-file inventory; no tests, context or fixture material packaged. |
| teqfw-platform . | PASS valid:true, violations:[], no exclusions. |
| teqfw-esm-validator src --profile type-regular | PASS valid:true, violations:[]. |
| adsm-ctx validate | PASS with warnings: 0 errors, 20 unvalidated local-link anchors. |
| git diff --check | PASS before implementation commit and report delivery. |

Full suites retain existing Codec coverage. Logs during execution were stored outside
the repository at /tmp/pde-s11-current.log and /tmp/pde-s11-min.log; package inventory
at /tmp/pde-s11-pack.json. Initial pack dry-run failed because the sandbox made the
default npm cache read-only; rerunning with npm_config_cache=/tmp/pde-s11-npm-cache
passed. The validator initially could not spawn its CLI child (EPERM); the same
command passed with escalation. No failing implementation tests occurred.

## Modified files

- src/Runtime/WebCrypto.mjs
- types.d.ts
- crypto-webcrypto.d.mts
- test/unit/Runtime/WebCrypto.test.mjs
- test/integration/crypto.test.mjs
- test/package/consumer.mjs
- test/package/consumer.mts
- ctx/docs/architecture/decisions.md
- ctx/docs/code/contracts.md
- ctx/docs/code/di.md
- ctx/docs/code/testing.md
- ctx/docs/verification/product/wire-conformance.md
- ctx/agent/2026-10-20-s1-crypto-provider.md (historical baseline marked superseded)
- ctx/agent/2026-10-20-s1-1-verification-failure-classification.md (this report)

## Remaining limitation and review

JOSE 6.2.12 still discards verification exception provenance. This is the approved
accepted implementation limitation, not an unresolved architectural blocker under
S1.1. Safe rejection is verified; precise attribution remains unavailable. Upstream
https://github.com/panva/jose/issues/908 was OPEN with no comments when inspected;
no upstream fix is claimed. Future supported behavior may improve classification
without changing Crypto. No unresolved implementation failures were found.
Security/VerifiedLogical, full header closure, trust, thumbprints/JCS, sessions,
replay, transport and authority remain outside this correction. Progression to S2
requires ChatGPT architectural review and human acceptance of this candidate.
