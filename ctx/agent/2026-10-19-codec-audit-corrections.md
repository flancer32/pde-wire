# Wire v1 Structural Codec: Audit Corrections

- Execution date: 2026-10-19, UTC.
- Corrective baseline: **87b2c404623e2814dad61bc3685af73fb01cd3d8**.
- Underlying audited implementation: `21a44cae7b5bf126c468b1d397e519460b19c128`.
- Normative source: [pde-skill 5f7dc8d51309eee92310883ad39f1bf4b96e566d](https://github.com/flancer32/pde-skill/tree/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill).
- Required scope: close A01, A02 and A03 from the [independent audit](2026-10-19-codec-independent-audit.md), retaining its historical contents.

**Result: all three findings are closed within the implemented structural scope.**
The structural foundation is ready for final acceptance before the separate
Security/Crypto/Rules phase. This record does not establish full Wire v1 conformance.

## Initial State and Original Reproductions

Local and authenticated remote `main` matched the two baseline revisions above;
all five workspace working trees were clean. `git fetch origin` followed by
`git merge --ff-only origin/main` reported already current for pde-wire. Only
pde-wire is writable. The explicit corrective task authorizes README editing,
commit and normal push to main, but no npm publication.

Before changing production code, ran the unchanged temporary audit harness:

```bash
node /tmp/pde-wire-independent-audit.mjs
```

It exited 1: **5,580 cases, 5,573 passes, seven failures**. The failures were exactly
the original forged Uint8Array case and six vocabulary-placement cases:
input/output × required true/false, plus Snapshot encode and decode. Log:
`/tmp/pde-corrections-baseline-adversarial.json`.

Both standalone Bash reproducers were extracted unchanged from the audit report
and executed against this baseline. A01 returned
`{"support":"baseline","issues":[]}`; A02 leaked a native TypeError with no code.
This confirms the defects in current code independently of the old report's claims.

## Corrections and Normative Reasoning

### A01: Vocabulary Placement

The existing recognized-schema walk already establishes an initial resource root
and switches resource/anchor scope when it encounters `$id`. It checked `$schema`
placement but assessed `$vocabulary` values/support at every visited schema object.
Meta-schema validity alone did not enforce the prose location rule.

`src/Internal/Schema.mjs` now rejects `$vocabulary` unless the current node is its
resource's root, after the existing `$id` processing. Empty declarations also reject
in ordinary subschemas. Vocabulary support/value checks run unchanged at permitted
locations. The shared qualifier automatically applies the correction to public
checkDefinition and both Logical Snapshot paths; Definition/Logical need no edit.

The selected interpretation follows these Draft 2020-12 rules together:

- [Core 8.1.2](https://json-schema.org/draft/2020-12/json-schema-core#section-8.1.2)
  prohibits vocabulary declarations in subschemas.
- [Core 4.3.5](https://json-schema.org/draft/2020-12/json-schema-core#section-4.3.5)
  distinguishes a resource's top-level schema from ordinary descendants;
  [Core 8.2.1](https://json-schema.org/draft/2020-12/json-schema-core#section-8.2.1)
  makes a recognized nested `$id` a distinct resource boundary.
- [Core 9.3](https://json-schema.org/draft/2020-12/json-schema-core#section-9.3)
  requires independent resource processing, including vocabulary support. An embedded
  resource therefore retains root behavior when bundled or extracted. `$anchor` and
  `$dynamicAnchor` alone do not establish a new resource.
- Core 8.1.2's instruction to ignore vocabulary declarations during ordinary
  instance evaluation does not authorize prohibited authored positions. This API
  qualifies schema data; it does not evaluate Resource instances.

Only existing recognized schema positions are visited. Annotation/extension JSON
does not become a schema because it contains `$vocabulary`, `$id` or applicator-like
names. No remote loading, second validator, dialect/reference rewrite or vocabulary
inheritance policy was added. Input and output retain independent resource scopes.

### A02: Byte-View Brand Failures

The strict prototype checks admitted `Object.create(Uint8Array.prototype)`, while
the intrinsic buffer getter performing the real TypedArray brand check was outside
Raw's catch. The native TypeError escaped before view construction.

`src/Internal/Raw.mjs` now encloses the intrinsic buffer/resizable/offset/length reads,
ordinary buffer check and fresh view construction in the existing INVALID_INPUT
boundary. Rejection produces an ordinary Error with exactly
`code: 'INVALID_INPUT'`, `message: 'Wire raw JSON: INVALID_INPUT'`, and no own cause.
Intrinsic accessors still bypass caller overrides; no coercion was introduced.
Byte-size and malformed UTF-8/JSON failures retain their existing classification.

### A03: Published README

The old README reflected an earlier two-producer increment and claimed no runtime
dependencies or implemented Logical/Definition capability. It now describes all
five producers and their DI callable identifiers, the type-only root, all 22/12
message kinds, complete Definition preservation/qualification and its limits,
actual Ajv dependencies, consuming-host DI, native ESM/Node 24+, JSDoc/declaration-only
TypeScript, no transpilation, explicit ceilings and Apache-2.0 licensing.

It explicitly lists unimplemented Security/JWS, Crypto, authorization, replay/live
Rules, Snapshot/Permission effects, Resource execution, MCP, transport and runtime
interoperability. Its six further-documentation URLs identify existing files at the
immutable baseline commit in GitHub, usable outside the checkout. No package-local
ctx link remains. LICENSE remains available inside the package.

## Committed Regression Coverage

`test/integration/audit-corrections.test.mjs` adds **100 tests**, using real public
TeqFW products without substitutions:

- 84 placement tests: all 21 recognized map/list/single/legacy positions × input/output
  × true/false. Each tests checkDefinition, Snapshot encode and Snapshot decode with
  the exact sanitized MALFORMED contract.
- 12 schema controls: empty/unknown declarations; anchors without resource boundaries;
  document roots and absolute/relative embedded IDs with and without explicit dialect;
  known/unknown/format-assertion vocabulary support; nested resource descendants;
  opaque default/examples/const/enum, extension fields and Definition annotations.
  Round trips verify complete data preservation and detached immutable metadata.
- Four byte tests across both public decoders: forged prototypes, hook-bearing fake
  objects, genuine views/subarrays with overridden accessors, detached views/subviews,
  shared/resizable buffers, Buffer, subclasses, DataView and other TypedArrays.
  Hook counts stay zero; rejected inputs have fixed errors and no cause. Valid view
  bytes remain unchanged.

The first run of this new test file exposed two harness mistakes: the normative
Snapshot example has an empty operations array, and decoded records intentionally
use null prototypes. The fixture now supplies an explicit Operation, and content
comparisons use plain JSON while keeping identity/freeze/error checks separate.
No production behavior or normative expectation was changed for those mistakes.

The installed `test/package/consumer.mjs` also tests original vocabulary failures,
embedded-resource positive controls, both fake-view decoder paths, and packaged
README producer/dependency/link consistency. The artifact test requires its new
success marker on both runtime versions. All sixteen original Definition vectors,
reference/dialect tests and prior Raw/Communication/Logical tests remain intact.

## Reproduction Results After Correction

The unchanged first standalone audit script now throws
`Wire Definition schema: MALFORMED`, code MALFORMED. Its uncaught throw makes that
historical script exit 1, which is the intended rejection; committed assertions and
the unchanged audit harness verify the expected throw successfully. The second
script prints:

```json
{"name":"Error","code":"INVALID_INPUT","message":"Wire raw JSON: INVALID_INPUT"}
```

The full temporary harness still has SHA-256
`6433ea07b0cddf8efae6694c922f34b56e8b3db67a290e817abce3350f169207`.
Its inventory and expectations were not edited. Each corrected run has exactly
the original counts and **5,580 passes, zero failures**, closing all seven original
failed expectations:

| Subject | Runtime | Log |
| --- | --- | --- |
| Source | 24.11.0 | `/tmp/pde-corrections-source-adversarial.json` |
| Independently installed tarball | 24.11.0 | `/tmp/pde-corrections-installed-adversarial.json` |
| Same installed tarball | 24.0.0 | `/tmp/pde-corrections-node240-adversarial.json` |

The `/tmp` harness/oracles are optional local evidence, not a portable dependency.
The committed integration tests and package consumer reproduce the required
corrective expectations on another machine with normal project dependencies.

## Complete Verification

Node 24.11.0 and actual `/tmp/pde-wire-audit-node24/node_modules/node/bin/node`
24.0.0; npm 11.19.1; TypeScript 5.9.3; @types/node 24.19.2; TeqFW DI 2.11.0.
Dependencies/versions, exports, callable signatures and compiler configuration
are unchanged. Validators: teqfw-platform 0.1.0, ESM validator 0.15.0, ADSM 0.4.0.

All commands below exited 0 unless the historical rejected reproduction is
explicitly described above. Commands run from pde-wire. npm uses the writable
cache `/tmp/pde-wire-independent-audit-npm-cache`; package installation commands
were run with network permission, and the ESM wrapper with its required spawn permission.

| Command / check | Result |
| --- | --- |
| `node --test --test-reporter=tap test/integration/audit-corrections.test.mjs` | 100/100 new tests pass. |
| `npm test` with `PDE_WIRE_MIN_NODE=/tmp/pde-wire-audit-node24/node_modules/node/bin/node` | **195 unit + 334 integration + 1 package = 530 passes**, zero failures/skips. Package consumer runs on 24.11.0 and 24.0.0. `/tmp/pde-corrections-tests.log`. |
| `PATH=/tmp/pde-wire-audit-node24/node_modules/node/bin:$PATH npm test` | Entire suite and compiler host on actual 24.0.0: **530 passes**, zero failures/skips. `/tmp/pde-corrections-node240-tests.log`. |
| `npm run typecheck` | Strict production checkJs/NodeNext `tsc --noEmit` passes. `/tmp/pde-corrections-typecheck.log`. |
| Installed TypeScript consumers | NodeNext, allowJs/checkJs false, types:[], skipLibCheck:false; exactOptionalPropertyTypes off/on pass under both full-suite runtimes. |
| `npm pack --dry-run --json` | 15 files, 28,385 packed / 112,172 unpacked bytes. `/tmp/pde-corrections-pack-dry.json`. |
| `npm pack --json --ignore-scripts --pack-destination /tmp/pde-wire-corrections-host` | Real tarball produced and installed independently with DI; no workspace symlink. |
| `node /tmp/pde-wire-independent-audit.mjs` | 5,580/5,580 source cases pass. |
| `node /tmp/pde-wire-independent-audit.mjs /tmp/pde-wire-corrections-host` | 5,580/5,580 installed cases pass. |
| `/tmp/pde-wire-audit-node24/node_modules/node/bin/node /tmp/pde-wire-independent-audit.mjs /tmp/pde-wire-corrections-host` | 5,580/5,580 installed minimum-runtime cases pass. |
| `teqfw-platform .` | valid:true, violations:[]; seven mirrored source/unit components retained. |
| `teqfw-esm-validator src --profile type-regular` | valid:true, violations:[]. |
| `adsm-ctx validate` | Zero errors; the same 19 pre-existing local-anchor warnings. All 19 target headings independently confirmed. `/tmp/pde-corrections-adsm.log`. |
| `git diff --check` | Pass; also rechecked on the staged delivery. |

The extra host was installed with:

```bash
npm install --prefix /tmp/pde-wire-corrections-host \
  --cache /tmp/pde-wire-independent-audit-npm-cache \
  --ignore-scripts --no-audit --no-fund \
  /tmp/pde-wire-corrections-host/flancer32-pde-wire-0.1.0.tgz @teqfw/di@2.11.0
```

It contains normal host metadata and an unchanged copy of test/Composition.mjs.
All fifteen installed package files byte-match their current source, with no test,
context or sibling runtime dependency. Tarball SHA-256:
`212545d869e6bbc2dd2a1a8accefe42e42909a06689d10a1d368912630022ea4`.
README's 34 kinds, five exports/DI identifiers and two runtime dependencies were
compared with actual fixtures, exports and metadata; all six immutable documentation
targets exist in the authenticated baseline commit.

## Provenance, Limits and Acceptance

All normative bytes remain equal to the pinned read-only source and manifest:

| Artifact | Unchanged SHA-256 |
| --- | --- |
| schemas.json | `5bc4eb55221cdd3360dcf253328fd8c47f8e0e019647a2b6bb6c4251ced78b43` |
| examples.json | `ccaf62975e65106ce7780cbe9d8f02b4c395d18f33852aad58bf1739418a67ed` |
| definition-vectors.json | `e8a0deb413945b06f8e4f46ea95cab96cfc3356738d64478d44cb972ed045ca4` |

All eight fixed Ajv meta-resource hashes match the unchanged source manifest in
both source and installed host. The independent audit report remains byte-identical,
SHA-256 `b8cd01ff60e96c9834477a2d96c1439cd0033d705445a6b10d9e50a81334571c`.

Residual limits N01–N03 remain: local key enumeration is not bounded total heap;
Ajv has a recursive runtime stack ceiling; unsigned evidence/examples confer no
authenticated identity, authorization or effects. Hostile Proxies/modified intrinsics,
browser/CSP, transport exchange, exhaustive fuzzing and full conformance remain
unqualified. No Security/Crypto/Rules implementation or interface was added.

The intended delivery consists only of README, two localized production corrections,
the new integration regression file, installed consumer/assertion updates and this
report. No dependency, declaration, schema, resource ceiling, serialization/order,
normative artifact, sibling, AGENTS.md or .gitignore change is included. Delivery is
an authorized non-force commit/push to main, with remote HEAD rechecked immediately
before committing; the final commit URL is provided in the delivery response.

**A01 closed; A02 closed; A03 closed. Recommend final structural acceptance.**
