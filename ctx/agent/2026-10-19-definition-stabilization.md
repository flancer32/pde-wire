# Definition Stabilization Corrections

- Date: 2026-10-19
- Scope: the two reviewed Definition findings only; no public API/type/dependency changes.
- Initial Wire local and authenticated GitHub main: `ed530037f467181ae1b8a35facd9ebb0a8baa29e`.
- Normative local and authenticated GitHub main: [5f7dc8d51309eee92310883ad39f1bf4b96e566d](https://github.com/flancer32/pde-skill/commit/5f7dc8d51309eee92310883ad39f1bf4b96e566d).
- Both worktrees started clean. Wire `git fetch origin main` and `git merge --ff-only origin/main` reported already up to date.
- Delivery is explicitly authorized: normal commit/push on main, no npm publication. The containing commit identifies this report; final matching local/GitHub HEAD and commit URL are reported after push.

## Findings, Reproduction and Causes

Before production edits, real DI returned baseline for `#/custom` targeting a
schema-shaped unknown keyword, `#/default` targeting an annotation object, and
`#/$defs/child/$defs/x` crossing an embedded child's `$id`. The resolver checked
target shape/meta-validity without tracking vocabulary-defined schema positions or
whether a pointer crossed resource identity boundaries. It then interpreted unknown
targets as additional schemas, giving implementation-specific behavior baseline status.

A controlled ownKeys spy confirmed that an oversized array reached Reflect.ownKeys
before limit rejection (a sparse example reported MALFORMED after enumeration).
The detach loop enumerated all array keys before consulting length/count budgets.
The new regression suite was run against the original production code: 156 tests,
141 passing and 15 failing (13 integration policy cases, one Schema unit case,
one pre-enumeration array case). After correction, all 156 targeted tests passed.
The maximum-length sparse array test uses bounded instrumentation which fails before
actual enumeration on old code; it does not allocate billions of elements or time execution.

## Standards and Selected Policy

- [Core 4.3.5 and 8.2.1](https://json-schema.org/draft/2020-12/draft-bhutton-json-schema-01#section-8.2.1): `$id` establishes a separate schema resource and base URI.
- [Core 5](https://json-schema.org/draft/2020-12/draft-bhutton-json-schema-01#section-5) and [8.2.2–8.2.3](https://json-schema.org/draft/2020-12/draft-bhutton-json-schema-01#section-8.2.2): pointer fragments, resource-local anchors, `$ref` and the initial resolution of `$dynamicRef`.
- [Core 9.4.2](https://json-schema.org/draft/2020-12/draft-bhutton-json-schema-01#section-9.4.2): schema positions come from recognized keywords; unknown/nonschema structures have undefined or implementation-specific reference behavior.
- [Core 9.2.1](https://json-schema.org/draft/2020-12/draft-bhutton-json-schema-01#section-9.2.1): implementations may decline noncanonical pointers crossing embedded resource boundaries.
- [Official Test Suite optional/refOfUnknownKeyword.json](https://github.com/json-schema-org/JSON-Schema-Test-Suite/blob/55719286c33ae0d1823bfb65fea10338a19bc37c/tests/draft2020-12/optional/refOfUnknownKeyword.json) was inspected: arbitrary root/subschema keywords, escaped keyword names, and examples data. These optional instance-validation expectations do not establish portable baseline qualification; the new checker cases conservatively require translation.
- [optional/unknownKeyword.json](https://github.com/json-schema-org/JSON-Schema-Test-Suite/blob/55719286c33ae0d1823bfb65fea10338a19bc37c/tests/draft2020-12/optional/unknownKeyword.json) confirms that `$id` under unknown structures is not a resource identifier. Its identifier-isolation scenario informed a regression.
- [ref.json](https://github.com/json-schema-org/JSON-Schema-Test-Suite/blob/55719286c33ae0d1823bfb65fea10338a19bc37c/tests/draft2020-12/ref.json) was inspected for ordinary/escaped pointers, applicator paths, recursion, embedded IDs and anchor scopes. These are comparison evidence, not a claim of executing the entire upstream instance suite.
- PDE authority remains the unchanged sibling skill's Wire v1, conformance, schemas and sixteen Definition vectors. Its fragment-only baseline restriction is narrower than general-purpose JSON Schema resolution.

The correction tracks schema/map/list/dependencies/data positions along pointers.
Recognized object and boolean subschemas, standard applicator paths, `$defs`, supported
legacy locations and recognized anchors remain supported. A meta-valid object or
boolean reached outside schema positions returns REFERENCE_UNSUPPORTED; no identifiers
or anchors are discovered in unknown data. Noncanonical pointers crossing `$id`
return the same issue even when ending at the embedded root. Fragments originating
inside embedded resources still resolve locally. Canonical nonfragment references
remain unsupported under the existing PDE restriction, even if the resource is bundled.
Invalid escaping/tokens, missing/scalar/array targets and invalid target meta-data
remain MALFORMED. This distinguishes conservative PDE support policy from mandatory
general JSON Schema rejection. Complete data is retained without rewriting, fetching,
flattening or normalization. Optional array/string/etc. output behavior is preserved.

## Allocation Correction

Before array key enumeration, length proves conservative lower bounds: nonempty
arrays require at least 2n+1 bytes and tokens; empty arrays require two. After the
single standard object key enumeration, counts prove 5n+1 bytes and 4n+1 tokens
(two for empty objects), before output/child-task allocation and descriptor reads.
Division against remaining safe-integer budgets avoids count multiplication overflow.
Exact existing charges still determine acceptance; charge checks precede accumulation.
Equality, depth, Unicode escapes/UTF-8, numbers, repeated shared acyclic subtrees,
detachment, deep immutability and descriptor-only access are preserved. Feasible
holes, decorations and accessors still reject without executing caller code.
Object enumeration remains an allocation; these guarantees do not bound total heap
usage or wall time. Hostile Proxies/modified intrinsics remain outside the caller model.

## Executed Verification

Environment: Node 24.11.0, npm 11.19.1; existing exact floor binary
`/tmp/pde-wire-audit-node24/node_modules/node/bin/node` reports v24.0.0.

| Command | Result |
| --- | --- |
| `npm ci --cache /tmp/pde-wire-definition-npm-cache` | Exit 0; 10 packages, zero vulnerabilities. |
| `NODE_OPTIONS=--test-isolation=none node --test --test-reporter=tap test/unit/Internal/Definition.test.mjs test/unit/Internal/Schema.test.mjs test/integration/definition.test.mjs` | Exit 0; 156/156 after correction. |
| `NODE_OPTIONS=--test-isolation=none npm_config_cache=/tmp/pde-wire-definition-npm-cache PDE_WIRE_MIN_NODE=/tmp/pde-wire-audit-node24/node_modules/node/bin/node npm test` | Exit 0; 175 unit + 158 integration + 1 package = 334; no failures/skips. |
| `PATH=/tmp/pde-wire-audit-node24/node_modules/node/bin:$PATH NODE_OPTIONS=--test-isolation=none npm_config_cache=/tmp/pde-wire-definition-npm-cache npm test` | Exit 0; same 334 tests on exact Node 24.0.0. |
| `npm run typecheck` | Exit 0; strict production checkJs/NodeNext. |
| `npm_config_cache=/tmp/pde-wire-definition-npm-cache npm pack --dry-run --json` | Exit 0; unchanged 13-file inventory, 21,389 packed / 77,913 unpacked bytes. |
| `teqfw-platform .` | Exit 0; valid:true, no violations. |
| `teqfw-esm-validator src --profile type-regular` | Exit 0; valid:true, no violations. |
| `adsm-ctx validate` | Exit 0; zero errors, ten pre-existing unvalidated-anchor warnings. |
| `git diff --check` | Exit 0; complete diff rechecked before commit. |

The historical 297 total becomes 334: four added unit tests and 33 net integration
tests (34 focused cases replace one previously permissive positive). The existing
packed-consumer test additionally exercises ambiguity, annotations, noncanonical
resources, recognized references, preservation and pre-enumeration rejection on
24.11.0 and 24.0.0. It independently installs a real tarball plus @teqfw/di,
blocks fetch before resolving Definition, and compiles public declarations with
strict NodeNext, allowJs/checkJs false, skipLibCheck false, types [], with
exactOptionalPropertyTypes both off/on. Existing Raw/Communication regressions,
real TeqFW resolution, private export restrictions and fixed resource hashes pass.
All sixteen normative vectors pass in source and installed consumers; cmp confirms
exact unchanged normative bytes and the existing SHA-256 remains
`e8a0deb413945b06f8e4f46ea95cab96cfc3356738d64478d44cb972ed045ca4`.

## Exact Changed Files

- `src/Internal/Definition.mjs`
- `src/Internal/Schema.mjs`
- `test/unit/Internal/Definition.test.mjs`
- `test/unit/Internal/Schema.test.mjs`
- `test/integration/definition.test.mjs`
- `test/package/artifact.test.mjs`
- `test/package/consumer.mjs`
- `ctx/docs/code/definition.md`
- `ctx/docs/code/testing.md`
- `ctx/agent/2026-10-19-definition-stabilization.md`

## Assessment and Remaining Limits

Both findings are corrected with focused implementation changes and reproduced
regressions. Definition is ready for final independent acceptance of this bounded
checker increment. No complete JSON Schema implementation interoperability or full
Wire v1 conformance is claimed. Unchanged limitations: recursive Ajv meta-validation
can return LIMIT_EXCEEDED on runtime stack exhaustion; fixed-meta initialization
requires code generation and browser/CSP remains unqualified. Actual instance
validation, external projection, authenticated storage/export, authority, Snapshot,
security/crypto, host effects and independent endpoint exchange remain outside scope.
Public exports/types, DI architecture, production dependencies, Raw/Communication
source, normative repository/fixtures and protected root files are unchanged.
