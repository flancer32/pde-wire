# Source Authority and Provenance

- Path: `ctx/docs/architecture/sources.md`
- Changed: `20261029`

## Authority and Baseline

The canonical specification is the independently distributed, self-contained PDE skill in the upstream `flancer32/pde-skill` repository; an optional local checkout is an authoring source, never an install/runtime prerequisite. Its Skeleton → Contracts → Components → Implementation → Experience hierarchy owns network meaning. This package context refines that authority without creating another protocol specification.

The original Wire v1 baseline was re-inspected on 2026-10-19 at then-current upstream local main/HEAD and authenticated GitHub main commit `77b3e13bf7a09808996dea2cc4be447830225461`; upstream worktree was clean. [Pinned v1 tree](https://github.com/flancer32/pde-skill/tree/77b3e13bf7a09808996dea2cc4be447830225461/skills/pde-skill). That snapshot remains the source of unchanged v1 wire bytes and legacy timing behavior. The 2026-10-29 Gate-only timeout decision and Wire v2 profile are in upstream commit [08da2b42d779dcb698db5faa5523ef6430749763](https://github.com/flancer32/pde-skill/tree/08da2b42d779dcb698db5faa5523ef6430749763) and supersede the old cross-endpoint Invocation timeout only. This revision is the current normative set for timeout ownership and v2 shapes; it preserves v1 schemas for compatibility. The earlier licensed [5f7dc8d](https://github.com/flancer32/pde-skill/commit/5f7dc8d51309eee92310883ad39f1bf4b96e566d) added root/skill LICENSE and the SKILL.md licensing declaration; it did not change protocol bytes. The original seven v1 JSON artifact hashes remain unchanged. The sibling remains the inspected authoring-time source.

| Concern | Pinned source |
| --- | --- |
| Entry and reading map | [SKILL.md](https://github.com/flancer32/pde-skill/blob/08da2b42d779dcb698db5faa5523ef6430749763/skills/pde-skill/SKILL.md) |
| Accepted implementation strategy | [teqfw.md](https://github.com/flancer32/pde-skill/blob/08da2b42d779dcb698db5faa5523ef6430749763/skills/pde-skill/references/implementation/teqfw.md) |
| Shared protocol architecture | [architecture.md](https://github.com/flancer32/pde-skill/blob/08da2b42d779dcb698db5faa5523ef6430749763/skills/pde-skill/references/protocols/architecture.md) |
| Legacy encoding, Snapshot and Admission | [wire-v1.md](https://github.com/flancer32/pde-skill/blob/08da2b42d779dcb698db5faa5523ef6430749763/skills/pde-skill/references/protocols/wire-v1.md) |
| Identity, JWS, trust and replay | [wire-v1-security.md](https://github.com/flancer32/pde-skill/blob/08da2b42d779dcb698db5faa5523ef6430749763/skills/pde-skill/references/protocols/wire-v1-security.md) |
| Legacy browser bindings and preparation | [wire-v1-browser.md](https://github.com/flancer32/pde-skill/blob/08da2b42d779dcb698db5faa5523ef6430749763/skills/pde-skill/references/protocols/wire-v1-browser.md) |
| Legacy v1 implementation conformance | [wire-v1-conformance.md](https://github.com/flancer32/pde-skill/blob/08da2b42d779dcb698db5faa5523ef6430749763/skills/pde-skill/references/protocols/wire-v1-conformance.md) |
| Current Gate-only timeout and v2 shapes | [wire-v2.md](https://github.com/flancer32/pde-skill/blob/08da2b42d779dcb698db5faa5523ef6430749763/skills/pde-skill/references/protocols/wire-v2.md), [message schemas](https://github.com/flancer32/pde-skill/tree/08da2b42d779dcb698db5faa5523ef6430749763/skills/pde-skill/references/protocols/wire-v2) |
| Open upstream mechanisms | [open-design.md](https://github.com/flancer32/pde-skill/blob/08da2b42d779dcb698db5faa5523ef6430749763/skills/pde-skill/references/open-design.md) |

## Baseline Change Review

Previous v1 baseline: [a6e9dc8](https://github.com/flancer32/pde-skill/commit/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc). Selected v1 baseline: [77b3e13](https://github.com/flancer32/pde-skill/commit/77b3e13bf7a09808996dea2cc4be447830225461). Current v2 decision set: [08da2b42d779dcb698db5faa5523ef6430749763](https://github.com/flancer32/pde-skill/commit/08da2b42d779dcb698db5faa5523ef6430749763).
The 2026-10-29 update assigns the one Invocation timeout to Gate, removes propagated Invocation/session/preparation timing from v2 and preserves current Desk authorization, signature and replay checks. The original v1 schemas and seven JSON artifact bytes remain unchanged. Do not infer that unchanged numerical v1 vectors test or qualify Gate's local timer or v2 execution behavior.
All seven hashes below were recomputed from actual files and compared with both Git revisions: unchanged. Source timestamps and a hash identify provenance, not security acceptance.

## Normative Owner Map

All paths below are relative to references/ in the selected pinned skill tree above; this table routes implementation work, without duplicating those contracts.

| Package concern | Required owners |
| --- | --- |
| Purpose/authority | concepts.md, responsibilities.md, authority.md; components/gate.md, components/desk.md, components/office.md. |
| Identity/keys/pending approval | contracts/identity-topology.md, contracts/trust-establishment.md; interactions/trust-establishment.md and interactions/mount-establishment-reconnection.md. |
| Deleted/retained contexts | contracts/desk-mount-lifecycle.md; interactions/mount-reassociation-removal.md; wire-v1-security.md. |
| Snapshot/Definitions/consistent effects | contracts/operation-discovery-exposure.md; interactions/snapshot-synchronization.md; wire-v1.md. |
| Budget/evidence/current execution authority | contracts/invocation-execution.md; interactions/invocation-execution.md, interactions/observation-recovery.md; protocols/invocation-observation.md. |
| Communication/admin/preparation | protocols/architecture.md, protocols/administration.md, protocols/browser.md, protocols/wire-v1-browser.md; components/office.md. |
| Algorithms/exact shapes/conformance | protocols/wire-v1.md, protocols/wire-v1-security.md, protocols/wire-v1-conformance.md and the seven JSON artifacts. |
| First-party platform; remaining network decisions | implementation/teqfw.md, open-design.md. |

Names shortened to wire-v1*.md in the table are under references/protocols/; other entries are under references/. The source is the sole normative owner; contradictions must be resolved upstream rather than selecting the weaker schema/prose rule.

## Artifact Baseline

Schemas own exact shapes; prose owns byte/direction/context/state rules. Fixtures and examples are non-normative. SHA-256 values below identify inspected inputs, not cryptographic approval or runtime conformance.

| Artifact | SHA-256 |
| --- | --- |
| [definition-vectors.json](https://github.com/flancer32/pde-skill/blob/77b3e13bf7a09808996dea2cc4be447830225461/skills/pde-skill/references/protocols/wire-v1/definition-vectors.json) | `e8a0deb413945b06f8e4f46ea95cab96cfc3356738d64478d44cb972ed045ca4` |
| [examples.json](https://github.com/flancer32/pde-skill/blob/77b3e13bf7a09808996dea2cc4be447830225461/skills/pde-skill/references/protocols/wire-v1/examples.json) | `ccaf62975e65106ce7780cbe9d8f02b4c395d18f33852aad58bf1739418a67ed` |
| [preparation-vectors.json](https://github.com/flancer32/pde-skill/blob/77b3e13bf7a09808996dea2cc4be447830225461/skills/pde-skill/references/protocols/wire-v1/preparation-vectors.json) | `605e09daed5085241a11a53d099320b7b4706e7bf7bd17c1dafd9366c7ab4ee5` |
| [schemas.json](https://github.com/flancer32/pde-skill/blob/77b3e13bf7a09808996dea2cc4be447830225461/skills/pde-skill/references/protocols/wire-v1/schemas.json) | `5bc4eb55221cdd3360dcf253328fd8c47f8e0e019647a2b6bb6c4251ced78b43` |
| [semantic-vectors.json](https://github.com/flancer32/pde-skill/blob/77b3e13bf7a09808996dea2cc4be447830225461/skills/pde-skill/references/protocols/wire-v1/semantic-vectors.json) | `4b4919c4a4ac97d2d5567f3127942c41d97c2e6d93a368f57171df9215c3572e` |
| [time-vectors.json](https://github.com/flancer32/pde-skill/blob/77b3e13bf7a09808996dea2cc4be447830225461/skills/pde-skill/references/protocols/wire-v1/time-vectors.json) | `ae2170a835ca225f8164a0fc7197132d7c07b95bc2f4bf59e58654b3a57fc772` |
| [vectors.json](https://github.com/flancer32/pde-skill/blob/77b3e13bf7a09808996dea2cc4be447830225461/skills/pde-skill/references/protocols/wire-v1/vectors.json) | `c2ca10dcfb22737abd0d83ad2b6a07aa3463d8ac7963e037df26714f511a3cda` |

## Local and Platform Sources

Root `README.md`, `package.json`, `jsconfig.json`, `types.d.ts` and root/local instructions establish current scaffold facts. The human's 2026-10-19 scope confirmation establishes shared Wire implementation intent beyond that README.

The installed `adsm-ctx` and `teqfw-platform` skills supplied context structure and platform conventions. Exact provider APIs, versions and compatibility must be checked in selected packages before implementation; no API is claimed from an illustrative application. The upstream strategy's example application and historical PDE versions are not package-boundary authorities.

## Artifact Distribution Policy

**Implementation direction selected by the architect:** in the Codec implementation increment, vendor exact reviewed source bytes into `resources/wire-v1/` with a small source manifest `{repository,commit,path,sha256,destination,license}`. The owner has accepted Apache-2.0 for original PDE material; pde-skill carries the full license at root and inside its independently distributed skill. Include the applicable license copy and preserve copyright/attribution notices with vendored schemas/fixtures. Third-party meta-schemas and dependencies retain their own terms; preserve applicable notices without creating an empty NOTICE placeholder. This is a traceable derived snapshot, not an independently edited normative authority.
Ship the exact runtime-needed schemas, manifest and any justified precompiled validators in the runtime distribution; keep examples/vectors under test fixtures sourced from the same manifest (no fixture seeds/keys in production exports). Installed consumers need no sibling checkout or network. Include fixed 2020-12 meta-schema resources and their provenance locally; $id/format URIs are identifiers, never fetch instructions.
A deliberate maintainer sync accepts an explicit commit, compares normative prose plus artifact changes, verifies hashes, regenerates any selected fixed validators reproducibly and reviews the full diff. No install/runtime fetch or automatic adoption. Rebuild must match committed generated bytes; fixtures are checked against frozen expected values before any intentional regeneration.
Future releases record Wire profile, source commit/hashes, generator/provider versions and compatibility classification. A changed hash or upstream prose requires explicit compatibility review even when lv/cv remain 1. Incompatibility is never hidden by replacing fixtures.

## Architectural Precedent and External Evidence

Read-only Gate API context inspected at [commit 376a29a](https://github.com/flancer32/pde-gate-api/commit/376a29a259c01def09c8ed47df800c886eb8697f). Its tracked context separates accepted semantics, package roles, proposed JS contracts, DI and future tests. Its untracked .agents/ directory was left untouched. Wire follows that distinction, while keeping its own Verification Layer and implementing reusable functionality rather than Gate service contracts. No dependency on Gate API is introduced.
TeqFW DI upstream main was verified at [6dff7bb](https://github.com/teqfw/di/commit/6dff7bbb1015d5a3d16e9828c5f5505e5845e2c0); published 2.11.0 usage/export-scoped metadata was also inspected. Browser Node-registry exclusions and host composition follow that reviewed contract, not a moving README snippet.
[Dependency assessment](../environment/dependencies.md) records registry versions/licenses and primary sources; [DI](../code/di.md) pins the actual usage contract. No external runtime/provider compatibility is declared proven by documentation research.

## Accepted Owned-Material License

The owner selected Apache-2.0 for original pde-wire repository contents, including documentation and future package artifacts; root LICENSE contains the full official text and package.json declares the SPDX identifier and explicitly includes LICENSE in packaging. The pde-skill licensing-only change adds root and distributable skill LICENSE copies plus a concise scope statement, without changing protocol prose, schemas or fixtures. Apache-2.0 is accepted, while the implemented artifact/export mechanisms are recorded below and release readiness remains a separate gate. Unrelated third-party works retain their own terms.

Artifact provenance commits/hashes identify reviewed copied bytes and never replace the GitHub-main manifest policy for live first-party package dependencies. The current licensed main baseline was re-inspected at `5f7dc8d51309eee92310883ad39f1bf4b96e566d`; seven artifact hashes remain the inventory above. No complete artifacts or generated validators are added by Raw; only the test-only extracted subset below is copied.


## Raw Test Fixture Subset

Only test/fixtures/raw-negatives.json is derived from vectors.json at licensed
5f7dc8d51309eee92310883ad39f1bf4b96e566d. It records repository/revision/path,
whole-source SHA-256, derivation, each source case/segment and decoded-byte SHA-256.
Five exact unsigned JSON segments cover duplicate payload/header/escaped names,
unsafe integer and lone surrogate. test/fixtures/LICENSE preserves the upstream
Apache-2.0 terms. No keys, signatures, seven-artifact bundle or runtime schema copy
is needed by Raw; fixture bytes/license remain excluded from npm pack.


## Codec Artifact Snapshot

The twenty-three-kind cv:1 Codec reuses the same licensed reviewed baseline, commit
[5f7dc8d51309eee92310883ad39f1bf4b96e566d](https://github.com/flancer32/pde-skill/commit/5f7dc8d51309eee92310883ad39f1bf4b96e566d),
verified against upstream main before implementation. resources/wire-v1/source.json
records repository, commit, original path, SHA-256, destination and Apache-2.0 license
for each exact unmodified source artifact:

- skills/pde-skill/references/protocols/wire-v1/schemas.json → resources/wire-v1/schemas.json.
- skills/pde-skill/references/protocols/wire-v1/examples.json → test/fixtures/wire-v1/examples.json.

The full schema remains an auditable source snapshot for future expansion, not a
reduced normative fork. resources/wire-v1/LICENSE and test/fixtures/LICENSE retain
the exact upstream terms. No additional third-party resources or NOTICE are needed
for this snapshot. The manifest is for authoring/test provenance; fixed validators
need no schema loading at runtime, so schemas, examples, manifest and fixture license
copies stay outside npm. The owned package LICENSE ships normally. Future runtime
schema/meta-schema work must apply the artifact distribution policy above.

All twenty-three schema entries, MountView/Route and referenced Digest/UUID/Code/Origin/JWS/Millis definitions
are checked in test/integration/codec.test.mjs. A test-only recursive evaluator reads
the committed schema keywords to drive positive/negative correspondence independently
of production field inventories; the [implemented inventory](../code/codec.md)
adds normative prose Digest pad-bit correctness and semantic exact URL.origin
comparison beyond the scalar schemas' lexical prefilters. The Office, transit/preparation and final diagnostic/administrative expansions
change no artifact bytes or provenance; the same licensed revision still owns them.
Independent installed tests copy examples only into their temporary test host; they
never consult sibling source or download protocol artifacts.


## Definition Meta-Schema Resources

The Definition increment re-verifies GitHub main at licensed pde-skill commit
5f7dc8d51309eee92310883ad39f1bf4b96e566d. The unmodified whole definition-vectors.json
is copied to test/fixtures/wire-v1/definition-vectors.json; resources/wire-v1/source.json
records original path, destination, SHA-256 and Apache-2.0 terms. The fixture retains
all sixteen original shape/project/expected values and never ships in production.
No sibling repository or normative schema is changed.

Ajv 8.20.0 supplies eight fixed 2020-12 meta-schema JSON resources under
node_modules/ajv/dist/refs/json-schema-2020-12/{schema.json,meta/*.json}.
resources/json-schema-2020-12/source.json records the package/version, original
package path, installed destination, individual SHA-256 and MIT license for all eight.
That inventory and an Ajv LICENSE copy with unchanged terms ship in Wire; the actual runtime JSON
resources and their original license ship through the exact declared Ajv dependency,
not duplicate first-party copies. The ordinary lockfile fixes package integrity and
its helper graph. Installed consumers compare all eight real resource hashes with
the inventory and resolve the actual fixed meta-validator. No adjacent checkout,
remote schema loader, code generator or install hook is required.

Ajv-formats 3.0.1 supplies maintained URI/URI-reference checks and retains its MIT
license in the installed dependency. The other four Ajv helper packages retain their
own installed MIT licenses. Third-party CommonJS helpers remain library-owned;
first-party production modules contain no static/dynamic imports. No normative
resources are rewritten as a private specification, and no caller schema is compiled.


## C1 Negative Crypto Corpus

The unchanged Wycheproof Ed25519 corpus at
[7a325932](https://github.com/C2SP/wycheproof/blob/7a325932231bd7a724c791c8b0d65ea4d6d2f435/testvectors_v1/ed25519_test.json)
is copied into test/fixtures/ed25519-wycheproof.json. Its provenance manifest records
SHA-256 752d2ea7d7c6cf4736381b6cbacb61f8182b126ab7cd9b058f00c50084975536,
Apache-2.0 and the existing fixture LICENSE copy. All 88 valid/63 invalid raw
signatures are tested as native-provider evidence, separately from JWS tests.
The public-point fixture records its mathematical construction from all eight
Noble torsion encodings, seven mixed-order points and RFC 8032 decoding boundaries.
It contains no private keys. Both corpora are test-only and excluded from npm.
