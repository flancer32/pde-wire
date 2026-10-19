# First Communication Codec Slice — Execution Evidence

Date: 2026-10-19. Repository: flancer32/pde-wire; branch main.
Initial HEAD: 4a139664c25ddfdc964618946247b3cb6bde8b91; initial worktree clean.
Remote: https://github.com/flancer32/pde-wire.git; initial fetch/ff already up to date.
This record describes the implementation commit carrying this file.

## Implemented Requirements

- Existing Internal/Raw source and its unit/integration tests and Composition Root are unchanged.
- Codec.mjs exposes only named decodeCommunication/encodeCommunication producers and frozen export-scoped __deps__, no default class/collection.
- Synchronous products accept explicit {bytes,limits}/{message,limits}; decode invokes Raw once. Encoder validates once and serializes without reparsing.
- Shared Internal/Communication private Direct namespace implements exact closed field sets and canonical Digest/UUID checks for channel.hello, channel.ready, channel.identity.query and channel.identity only.
- Digest checks all 256 bits, including the final two zero pad bits; UUID checks lowercase 8-4-4-4-12 hexadecimal text without added version/variant restrictions.
- Required own enumerable data fields only; getters, custom prototypes, extra symbols/nonenumerables and toJSON hooks reject before serialization. Fresh frozen null-prototype output preserves all scalar data. Caller data is not mutated.
- INVALID_INPUT/MALFORMED/UNSUPPORTED/LIMIT_EXCEEDED remain bounded ordinary Error codes; no input/cause is attached. Unsupported dispatch is not certification of an unimplemented schema.
- Both producers inject Communication; only decode injects Raw. No artificial unused encoder parser dependency, static production imports, manual construction, second DI mechanism or runtime npm dependency.
- Root remains type-only. Public codec ESM export has codec.d.mts referencing canonical types.d.ts. ChannelCommunicationMessage promises exactly four kinds; product and producer signatures are distinct.
- Exact full schemas.json/examples.json copied from licensed pde-skill commit 5f7dc8d51309eee92310883ad39f1bf4b96e566d, checked against current remote main. Manifest records source/destination/hash/license; both license copies checked. See resources/wire-v1/source.json.
- Fixed checks require no runtime schema loading. Test/source resources are excluded from npm; no sibling checkout or protocol download is required by tests/installed consumers.
- Affected ADSM context and the existing Codec plan distinguish completed Raw/four-kind increments from the remaining 18 kinds, Definition and future capabilities.

## Verification

Runtime: Node 24.19.0, npm 11.17.0, TypeScript 5.9.3, @types/node 24.19.2,
@teqfw/di 2.11.0. Actual minimum binary: Node 24.0.0.

| Required check | Observed result |
| --- | --- |
| npm ci | Exit 0; four development packages installed, zero vulnerabilities. |
| npm test with PDE_WIRE_MIN_NODE | Exit 0; 101 unit + 13 integration + 1 package = 115 passed; zero failures/skips/cancellations. |
| Node 24.0.0 unit/integration suite | Exit 0; all 114 passed; zero failures/skips/cancellations. |
| npm run typecheck | Exit 0; strict production checkJs/NodeNext. |
| npm pack --dry-run --json | Exit 0; exactly nine files, 10,007 packed bytes / 31,447 unpacked bytes at verification. |
| teqfw-platform . | Exit 0; valid:true, violations:[], three source/unit mappings, no exclusions. |
| teqfw-esm-validator src --profile type-regular | Exit 0; valid:true, violations:[]. |
| adsm-ctx validate | Exit 0; zero errors, eight warnings that the validator did not inspect anchors. |
| Separate local Markdown file/heading checks | All 88 links/anchors verified, zero errors. |
| Exact artifact hashes/license correspondence | Both source copies equal sibling source bytes and manifest SHA-256; license copies match upstream. |
| git diff --check | Exit 0. |

The package test packs actual source and installs the tarball plus registry DI 2.11.0
into a fresh temporary project, with no source symlink or sibling imports. It copies
only the shared Composition Root, consumer entries and test examples. Actual public
codec imports match DI Direct producer identities; both DI products process all four
examples, scalar/closed-field/unsupported/Raw negatives and limits. Private npm paths,
root runtime and placeholder Security/Rules/Crypto paths reject. Existing Raw package
checks remain active. Both installed Raw and Codec consumers pass on Node 24.19.0 and
24.0.0. Strict NodeNext compilation uses allowJs:false, checkJs:false,
skipLibCheck:false, no ambient types, only consumer and installed declarations.

Unit tests substitute Raw/Communication explicitly before resolving actual Codec.
They prove Raw is called once and no reparse occurs on encode. Integration resolves
actual collaborators, distinguishes Raw extensions from closed Codec rejection, checks
immutability, all supported round trips, canonical UUID v1/v4/v7 and Direct/Singleton/
Transient identities. Validator unit cases cover all 64 final base64url sextets and
all 256 UUID version/variant nibble pairs, required/type/extra/accessor/hidden fields.
The full fixed schema correspondence test checks every selected normative property and explicitly rejects all 18 unimplemented normative examples as UNSUPPORTED in both directions.

## Corrections During Execution

An initial npm command used the workspace parent rather than package root; rerun in
pde-wire succeeded. A first integration-file write similarly used an incorrect prefix;
it created no file and was corrected. Sandbox Node test runs reported files only;
all reported body counts above come from unrestricted actual test execution. The ESM
validator rejected inline producer dependency JSDoc; field-by-field deps annotations
were corrected and the full validator rerun passed. No failing check was waived.

## Boundaries and Remaining Work

No complete Wire v1/cv:1 interoperability or conformance claim. The remaining 18
communication kinds, Definition/schema support, JWS/signatures/Crypto/JCS, Rules,
replay/time, Office/channel administration, routing, persistence and authority remain
unimplemented. UUID/digest/shape validation is data validation, never trust, approval,
readiness or delivery evidence. Browser qualification and independent endpoint
interoperability remain future evidence; this task qualifies the Node API floor only.
Hostile in-process Proxies/compromised intrinsics are outside the local call model.
No npm publication or force push is authorized or performed.

Sibling repositories are read-only, unchanged and clean at their initial HEADs:
pde-skill 5f7dc8d51309eee92310883ad39f1bf4b96e566d;
pde-gate-api 9fe7c22b164d098d0068ba53c272436d15f3b18a;
pde-gate-core 94bcc627b87178812b82489e6216c0232450dbab;
pde-desk-echo f068f699e29739a4766ff2f2cfef8f32f0a46d65.
Root AGENTS.md, README.md and .gitignore are unchanged. Runtime dependencies remain zero;
Node >=24.0.0 and Apache-2.0 are preserved.

## Changed Files

- codec.d.mts
- ctx/agent/communication-codec-20261019.md
- ctx/docs/ai-intro.md
- ctx/docs/architecture/decisions.md
- ctx/docs/architecture/overview.md
- ctx/docs/architecture/sources.md
- ctx/docs/architecture/structure.md
- ctx/docs/code/AGENTS.md
- ctx/docs/code/codec.md
- ctx/docs/code/contracts.md
- ctx/docs/code/di.md
- ctx/docs/code/overview.md
- ctx/docs/code/raw.md
- ctx/docs/code/testing.md
- ctx/docs/environment/dependencies.md
- ctx/docs/environment/overview.md
- ctx/docs/filesystem.md
- ctx/docs/verification/product/wire-conformance.md
- package.json
- resources/wire-v1/LICENSE
- resources/wire-v1/schemas.json
- resources/wire-v1/source.json
- src/Codec.mjs
- src/Internal/Communication.mjs
- test/Fixtures.mjs
- test/fixtures/wire-v1/examples.json
- test/integration/codec.test.mjs
- test/package/artifact.test.mjs
- test/package/consumer.mjs
- test/package/consumer.mts
- test/unit/Codec.test.mjs
- test/unit/Internal/Communication.test.mjs
- types.d.ts
