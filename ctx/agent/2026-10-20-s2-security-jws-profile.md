# S2 Security JWS Profile — implementation evidence

Date: 2026-10-20. Candidate for ChatGPT review and human architectural acceptance.
This report does not independently accept S2 or claim full Wire v1 conformance.
The explicit S2 task accepts the prior structural Codec, S1 and S1.1 increments.

## Revisions and boundaries

- Actual starting SHA: edaf1f881e2e8e3b84d9951132171388dd1de537.
- Final implementation SHA: a9328dc816f96f7eaefc3279e35b0cc25bd8727e.
- Implementation: https://github.com/flancer32/pde-wire/commit/a9328dc816f96f7eaefc3279e35b0cc25bd8727e.
- Branch main; origin https://github.com/flancer32/pde-wire.git. Initial working tree
  was clean. Fetch and authoritative remote main inspection matched the stated
  baseline before editing and again before committing. No incompatible upstream
  revision or unrelated worktree changes were found.
- Normative read-only pde-skill revision: 5f7dc8d51309eee92310883ad39f1bf4b96e566d.
  Fetch/remote inspection matched the required baseline; its files were not edited.
- The report is delivered in a subsequent documentation-only commit, so its own
  self-hash is not embedded here. Final verified remote SHA is supplied in the handoff.
- Authorized pde-wire files only. Protected root README.md, AGENTS.md and .gitignore,
  existing Codec/Raw/Logical/Json/Definition/Crypto implementations, dependency pins
  and package-lock.json are unchanged. jose remains 6.2.12. No npm publication,
  forced push, new production dependency or neighboring repository edit.

## Public API, composition and implementation

PASS: @flancer32/pde-wire/security exports the default Security DI producer and frozen
__deps__ metadata. Its frozen product exposes exactly these two async operations:

```js
await security.signLogical({message, key, publicJwk, limits}); // Compact string
await security.verifySignature({compact, publicJwk, limits}); // VerifiedLogical
```

The producer identity/product is Pde_Wire_Security$; Direct module resolution exposes
the same default producer as the public subpath. Exact collaborators are:

| Dependency | DI identity |
| --- | --- |
| crypto | Pde_Wire_Api_Crypto$ |
| decodeLogical | Pde_Wire_Codec__decodeLogical$ |
| encodeLogical | Pde_Wire_Codec__encodeLogical$ |
| raw | Pde_Wire_Internal_Raw$ |

PASS: the proposed dependency set is sufficient with no deviation. One new production
module src/Security.mjs owns framing, profile checks and result composition. It imports
no production dependency directly, owns no Container and injects no JOSE/JCS module.
The same sole test Composition Root supplies normal host Crypto policy and real DI;
unit tests substitute the four collaborators, never the subject.

Root types.d.ts and security.d.mts describe Security, SecurityProducer,
SecurityDependencies, SignLogicalInput, VerifySignatureInput, ProtectedHeader and
VerifiedLogical using the actual SupportedLogicalMessage union. Producer/product
aliases remain distinct. Root is type-only; private and aggregate paths remain closed.
The abstract Crypto declaration now refers to the package-owned closed ProtectedHeader
instead of JOSE's open header type. This is a narrow type correction; accepted Crypto
runtime behavior, including mandatory post-sign private/public binding, is unchanged.

## Byte profile, keys and limits

PASS: complete Compact length is checked before split/decoding. Exactly three nonempty
segments must use the ASCII base64url alphabet without padding/whitespace. Remainder
one is impossible; remainder two must have four zero unused bits, remainder three
two zero unused bits. These checks precede atob, so permissive platform decoding
cannot silently repair input. The signature segment is exactly 86 canonical characters,
therefore exactly 64 bytes. There is no general encoding framework or normalization.

Protected bytes go through the existing strict Raw parser under explicit maxBytes,
maxDepth and maxTokens. Only alg=Ed25519, typ=pde+jws and canonical 32-byte kid are
accepted. Member order is unrestricted; duplicate/escaped-equivalent names reject.
All extra headers, remote keys, none/EdDSA aliases, detached payloads and profile
overrides reject. The caller's public JWK is exact OKP/Ed25519/x, canonical 32 bytes,
with no d/extra/accessor/hidden/symbol members. It is copied before any await.

PASS: the narrow private RFC 7638 helper hashes exactly UTF-8
{"crv":"Ed25519","kty":"OKP","x":"<canonical x>"} with injected SHA-256, then
base64url encodes the 32-byte result. Both frozen Gate and Desk thumbprints match.
The derived key binds outbound kid, inbound expected kid and signerKey. Received kid
never selects a key, account or relationship. No public derivation API or general
RFC 8785 canonicalizer is implemented.

Outbound Logical validation/serialization uses encodeLogical once before the first
await; Security captures only the validated identity scalars and copies bytes. It
checks the generated header through Raw and preflights complete output size before
Crypto signing, then validates the provider-returned framing/header/kid/payload.
Caller message structure and arbitrary Resource content remain complete. Ordinary
Codec member ordering is allowed: both Acceptance fixtures order seq/authorization
differently from the Codec; the generated valid signatures are deterministic over
Codec bytes, while exact fixture reproduction separately uses original fixture bytes.
No fixed JSON order, sequence, time, ID or nonce is imposed or generated.

Inbound processing validates framing/header, binds explicit key/kid, verifies the
unchanged received Compact once through Crypto, compares returned payload bytes
exactly, then calls the Logical decoder once, checks determinable identities and
hashes ASCII exact Compact. Every required check completes before a result exists.
Public results are frozen records with deeply frozen Raw/Codec protocol structures;
payloadBytes is a detached, caller-owned mutable copy. Shared/resizable/detached
collaborator byte arrays reject; intrinsic buffer access ignores getter shadows.
There is no key registry, authentication brand or serialized authority token.

Positive safe-integer limits are required, detached and never defaulted. Complete
Compact and individual JSON bytes have maxBytes checks; Raw/Codec retain their exact
depth/token behavior. Equality passes; one less fails. Oversized input is rejected
before expensive decoding/parsing, and generated oversized Compact is not signed.
No universal payload maximum or weakened Codec ceiling is introduced.

## Identity boundary

PASS: Gate-only Hello, Confirm, snapshot.accepted, invocation.request,
gate.observation and snapshot.revision with view=accepted require gate=signerKey.
Hello gateKey and Challenge deskKey must match the explicit signing/verification JWK.
Both revision views and all twelve Logical kinds run through real DI round trips.

DEFERRED to S5/hosts: externally pinned Desk identity, requested relationship.status
direction, full relationship tuple/session/authorization and other checks requiring
trusted records. Fixed Desk messages carry no independent trusted Desk key in S2
inputs; role is not guessed from UUID, kid or gate inequality. view=current is the
Desk direction; view=accepted determines the Gate binding check. No authority
parameter or fake role inference has been added.

A verified signature proves possession of a particular private key and structural
validity only. It establishes no approved identity, Person consent, current Grants,
valid relationship/session, replay acceptance, invocation authority or execution.

## Frozen fixtures and additional cases

PASS: all fourteen frozen positives verify their original Compact, strict header,
exact payload bytes and Logical structure; signerKey matches the correct explicit
Gate/Desk thumbprint and messageHash equals the exact fixture SHA-256. Every original
fixture signature is deterministically reproduced with nonextractable fixture handles.
S2 sign/verify independently round trips all fourteen payloads and all twelve kinds.
Fresh nonextractable generated Ed25519 keys and independent Containers also pass.
Existing complete fixture provenance/hash assertions remain unchanged and green.

| Positive fixture | Result |
| --- | --- |
| hello, challenge, confirm, acceptance | PASS (each) |
| snapshot, request, result | PASS (each) |
| continue.hello, continue.challenge, continue.confirm, continue.acceptance | PASS (each) |
| existing.hello, existing.challenge, existing.confirm | PASS (each) |

| Negative fixture | Observed S2 result |
| --- | --- |
| duplicate-payload-key | PASS rejection, MALFORMED through strict Logical/Raw |
| escaped-duplicate-key | PASS rejection, MALFORMED through strict Logical/Raw |
| duplicate-header-key | PASS rejection, MALFORMED through strict Raw header |
| unsafe-integer | PASS rejection, MALFORMED |
| lone-surrogate | PASS rejection, MALFORMED |
| gate-identity-mismatch | PASS rejection, MALFORMED with explicit Gate key |
| deprecated-algorithm | PASS rejection, UNSUPPORTED |
| invalid-signature | PASS rejection, VERIFICATION_FAILED |

PASS additional coverage: validly signed malformed payload/header JSON, escaped
header duplicates, unsafe integer/exponent/fraction lexemes, nonfinite overflow,
UTF-8/BOM/surrogates, unknown/missing/nested Logical fields and lv; unknown headers,
crit/b64:false/jku/x5u/jwk/x5c/zip; signed none/EdDSA, wrong/missing typ, wrong kid/key,
wrong JWK curve/private/extra fields; equivalent newly signed header/payload order;
padded/invalid alphabet/whitespace/pad bits in all segments, impossible lengths,
extra/missing/detached segments and non-64-byte signatures; reordered unsigned
payload mutation; exact limits; getter/hook/descriptor/shared-memory rejection and
caller mutation across awaits. Unit doubles explicitly return mismatching payloads
and bad digest/buffer outputs; none can produce VerifiedLogical.

## Errors and S1.1

PASS: INVALID_INPUT, MALFORMED, UNSUPPORTED and LIMIT_EXCEEDED remain distinct at
the responsible boundary. Wrong kid is MALFORMED before Crypto; a different explicit
key with matching kid and a bad signature reaches Crypto and is VERIFICATION_FAILED.
Known collaborator codes are preserved in new bounded Wire security code-only errors,
including SIGNATURE_INVALID from a capable alternative Crypto. Unexpected exceptions
and invalid collaborator bytes fail closed with PROVIDER_UNAVAILABLE. No native
cause, provider message/stack, payload, Compact or key appears in public error data.

PASS: current JOSE bad signatures, changed signed bytes and post-sign key mismatch
retain VERIFICATION_FAILED; no confirmed peer fault or provider outage is inferred.
S1.1 false-versus-OperationError fault-injection regressions and independently known
SHA/sign/random provider-failure tests remain green. Accepted JOSE diagnostic
uncertainty remains; upstream issue https://github.com/panva/jose/issues/908 is not
claimed fixed. No second verification probe, global Crypto replacement, adapter patch,
new provider, retry or recovery mechanism was added.

## Executed commands and installed artifact

Actual runtimes:

- /home/ag/.nvm/versions/node/v24.19.0/bin/node: v24.19.0.
- /tmp/pde-s1-min/node_modules/node-linux-x64/bin/node: v24.0.0.

For current runs PATH begins the current Node installation; for minimum runs it
begins the minimum binary directory and then current installation for npm. Both
complete pipelines actually execute on the stated binaries, beyond engine metadata.

| Command | Final observed outcome |
| --- | --- |
| npm ci, current Node | PASS, 11 installed packages, audit zero vulnerabilities |
| npm test, Node 24.19.0, PDE_WIRE_MIN_NODE set to actual 24.0.0 | PASS, 221 unit + 369 integration + 1 installed-package = 591 tests; zero failures; installed host additionally executes on 24.0.0 |
| npm test, Node 24.0.0 | PASS, 221 unit + 369 integration + 1 installed-package = 591 tests; zero failures |
| npm run typecheck | PASS on both actual Node versions; strict noEmit |
| npm pack --dry-run --json | PASS, exact 19-file inventory |
| teqfw-platform . | PASS, valid:true, violations:[], .mjs mapping, no exclusions |
| teqfw-esm-validator src --profile type-regular | PASS, valid:true, violations:[] |
| adsm-ctx validate | PASS with warnings: zero errors, 23 local-link anchors not validated by the tool |
| git diff --check and staged diff check | PASS |
| Protected/existing source/lockfile diff checks | PASS, unchanged |

Logs: /tmp/pde-s2-current.log, /tmp/pde-s2-min.log, /tmp/pde-s2-focused.log,
/tmp/pde-s2-pack.json and /tmp/pde-s2-adsm.log. They are local run aids, not runtime
or published-package dependencies. Pack dry-run uses npm_config_cache=/tmp/pde-s2-npm-cache.

PASS installed-package evidence: the actual npm pack tarball is installed into a
fresh independent directory with @teqfw/di 2.11.0 and checked for absence of symlinks.
The unchanged sole Composition Root discovers installed namespace metadata and selects
actual Crypto via ordinary host policy. Security default producer identity/resolution,
fresh-key Logical signing/verification, all fourteen frozen positives/eight negatives,
validly signed malformed JSON, changed signature, exact hash/header/key/payload fields,
freezing and byte detachment pass. Existing Codec/Crypto/Definition consumers remain.
Private/root/aggregate subpaths stay unavailable. Strict installed NodeNext noEmit
with allowJs/checkJs false and skipLibCheck false passes in both optional-property
modes. Runtime resolves installed packages only, not source/sibling checkouts.

The exact 19 files are the previous 17-file package plus src/Security.mjs and
security.d.mts. No test, fixture, report, sibling file or context ships in the tarball.

Initial verification corrections: FAIL expectations comparing null-prototype Codec
records directly with plain fixture objects, and assuming identical member order for
both Acceptance signatures; corrected assertions compare complete data and exact
original versus Codec-serialized bytes separately. FAIL first typecheck/ESM checks
for missing helper JSDoc/parameter types and unsupported inline/computed JSDoc forms;
corrected to simple canonical namespace aliases. Final original checks and regressions
passed. No normative fixture or existing implementation was changed to make tests pass.

## Conformance allocation and remaining work

| Group | Evidence and qualification |
| --- | --- |
| W01 | PASS library subset: fourteen signed positive payloads and all twelve Logical kinds; full host/independent endpoint behavior NOT TESTED |
| W02 | PASS library rejection subset for headers/schema/version/identity; owner/replay side-effect integration NOT TESTED |
| W03 | PASS library signed-malformed boundary: all duplicate fixtures and additional validly signed raw attacks reject; host ingress/effects NOT TESTED |
| W04 | PASS tested encoding/lexeme/limit subset, backed by unchanged Raw/Codec regressions; deployment/browser/full corpus qualification NOT TESTED |
| C01 | PASS fourteen exact Compact signatures/payloads/hashes and both thumbprints, deterministic/fresh keys; independent implementations and other S3 derivations DEFERRED |
| C02 | PASS bad signature/key/bytes rejection and accepted uncertainty; host replay/authority integration NOT TESTED |
| C03 | PASS tested closed profile/key/framing/algorithm cases; browser/provider/key-custody qualification NOT TESTED |
| C04 | PASS original-byte verification and reordered unsigned mutation rejection; actual relay/independent transport NOT TESTED |

No unresolved architectural discrepancy or implementation blocker was found.
DEFERRED: public S3 compactHash/thumbprint/session/authorization/Snapshot/JCS/nonce
services; S4 replay/sequence calculations; S5 trusted context/direction/relationship
checks. Host authority, consent, current Grants, sessions, atomic replay, transports,
storage, clock qualification and execution remain outside this bounded increment.
No full Wire v1 conformance or automatic S2 acceptance follows from green checks.

## Changed files

- src/Security.mjs
- security.d.mts
- types.d.ts
- package.json
- test/unit/Security.test.mjs
- test/integration/security.test.mjs
- test/package/artifact.test.mjs
- test/package/consumer.mjs
- test/package/consumer.mts
- ctx/docs/architecture/decisions.md
- ctx/docs/code/codec.md
- ctx/docs/code/contracts.md
- ctx/docs/code/di.md
- ctx/docs/code/overview.md
- ctx/docs/code/raw.md
- ctx/docs/code/testing.md
- ctx/docs/verification/product/wire-conformance.md
- ctx/agent/2026-10-20-s2-security-jws-profile.md (this subsequent report)
