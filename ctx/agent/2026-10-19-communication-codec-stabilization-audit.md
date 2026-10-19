# Raw JSON and Communication Codec Stabilization Audit

- Date: 2026-10-19
- Scope: implemented Raw JSON boundary and all 22 structural `cv:1` communication kinds.
- Verdict: the corrected implementation is qualified to begin the separate Definition increment. This is not full Wire v1, browser, security or endpoint interoperability qualification.
- Implementation commit: `e689560bbf13da80afe6da1d0277979c1d09803a` (initial HEAD: `404c3572e9c6c4f22c0851e41735c71da518aca1`).
- Delivery authorization: the human explicitly authorized commit and push after the initial automatic approval rejection. This record is committed separately; its containing commit and the verified GitHub main HEAD are identified in the final delivery response.

## Baseline and Authority

Both repositories started clean on `main`. Authenticated GitHub branch queries before review and before attempted delivery returned the same revisions:

- Implementation: `404c3572e9c6c4f22c0851e41735c71da518aca1`.
- Protocol authority: [pde-skill 5f7dc8d51309eee92310883ad39f1bf4b96e566d](https://github.com/flancer32/pde-skill/tree/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill).
- Relevant owners: [Wire v1 encoding and message catalog](https://github.com/flancer32/pde-skill/blob/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill/references/protocols/wire-v1.md), [browser bindings and administration](https://github.com/flancer32/pde-skill/blob/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill/references/protocols/wire-v1-browser.md), [security boundary](https://github.com/flancer32/pde-skill/blob/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill/references/protocols/wire-v1-security.md), [conformance matrix](https://github.com/flancer32/pde-skill/blob/5f7dc8d51309eee92310883ad39f1bf4b96e566d/skills/pde-skill/references/protocols/wire-v1-conformance.md) and the committed schema snapshot.

Environment: Linux x64, Node.js 24.11.0, npm 11.19.1. Minimum-runtime qualification used an actual Node.js 24.0.0 binary installed temporarily under `/tmp/pde-wire-audit-node24`; other available binaries were 22.14.0 and 24.19.0 and were not substituted for the floor.

Locked development packages: `@teqfw/di 2.11.0`, TypeScript `5.9.3`, `@types/node 24.19.2`, `undici-types 7.24.6`. No production dependency exists or was added. Validator packages: `teqfw-platform 0.1.0`, `skill-teqfw-esm-validator 0.15.0`, `skill-adsm-ctx 0.4.0`.

## Findings

All four findings have targeted corrections and executable regression evidence. No Major finding was established.

| ID | Severity | Component / reproducer | Requirement and actual failure | Root cause / resolution |
| --- | --- | --- | --- | --- |
| A01 | Blocker | Decode any supported example with `cv:1.00000000000000001`; decode the diagnostic with `supported:[1.00000000000000001]`. | Schema `cv:const 1` / `supported:const [1]`, Wire encoding's no-coercion rule and W04 lexical evidence: fractional tokens were accepted as supported integers after rounding. Required: `MALFORMED` before rounding. | Exact-number policy covered only root Millis fields. Codec now selects Raw's generic integer-only numeric policy for the complete communication document. Escaped names and array values are covered; negative exact integer versions still report `UNSUPPORTED`. Fixed. |
| A02 | Minor | `raw.parse(validBytes('[-1,1.5]'), [''])`. | Raw's accepted root-member selector contract: a root array has no named root members, but its numbers were rejected. Required: ordinary Resource-number behavior for array elements. | Empty initial field marker was mistaken for an actual selected object member. Selection now requires a root object. Fixed. |
| A03 | Minor | Pass `null` as the selector list, or an array with an own getter for `includes`. | Local misuse must report bounded `INVALID_INPUT` without invoking caller hooks. Previously null leaked native `TypeError`, and the `includes` getter ran. No hostile Proxy or modified intrinsic was needed. | Unvalidated policy collection and direct caller-method dispatch. Own string data entries are copied into an internal Set; holes/accessors/nonstring entries and a nonboolean mode reject. Caller collection methods are ignored. Fixed. |
| A04 | Minor | Test evaluator: `[1]` with `{type:'array',items:{const:1},maxItems:0}`. | The audit oracle must reject unreviewed relevant schema keywords. Previously it returned true, ignoring the violated constraint beside recognized `type`. | Type/ref early returns lacked a keyword inventory. The evaluator now fails closed on unreviewed keywords, traverses dormant branches/references and evaluates the actual 22-way `CommunicationMessage.oneOf`. Fixed. This is test infrastructure, not a production acceptance defect in the current snapshot. |

Reproducers were executed before correction: numeric-policy/root-selection regressions failed with exit 1; the version reproducer visibly returned `cv:1` / `[1]`; the policy getter counter was 1; the schema guard regression failed with a missing expected exception. Corresponding tests pass after correction.

## Review Coverage and Independent Evidence

| Requirement group | Inspected implementation / executable evidence |
| --- | --- |
| Raw byte boundary | Ordinary Uint8Array and exact subviews; Buffer/subclasses/DataView/shared/resizable/detached rejection; intrinsic buffer accessors; fatal UTF-8, BOM, overlong/surrogate/truncated sequences. Existing Raw unit/integration tests exercise actual DI-resolved production code. |
| JSON grammar and ownership | Native complete grammar plus the iterative lexical guard; duplicate decoded names at every depth, escaped-equivalent names, independent siblings, Unicode/surrogates, root scalars/arrays/objects, safe own `__proto__`/`constructor`, detached values and iterative deep freezing. The 12,000-level accepted-depth case passes. |
| Numbers | Lexeme classification before Number conversion; safe endpoints, decimal/exponent integers, fractional rounding, overflow/underflow, negative zero, huge exponents and selected root fields. Added an independent bounded BigInt rational oracle: 576 decimal/exponent lexemes, checked under both numeric policies (1,152 classifications). Existing 80,000-digit exponent cases remain passing. Ordinary Raw Resource fractions remain accepted. |
| All 22 kinds | Independently inspected every schema's fields, refs, types, closed shapes, arrays and conditionals against the production dispatch. Tests evaluate concrete definitions and the complete normative oneOf for valid/invalid cases. Families are 4 channel, 7 Office connection/registry/signout, 3 transit, 3 preparation, 5 diagnostic/admin. |
| Canonical scalars and same-message constraints | Digest pad bits; UUID without v4-only restrictions; HTTPS URL.origin equality including IPv6/ports; Code length/grammar; closed MountView/Route; route.office equality; prepared status/session/reason; exact Millis; opaque lexical JWS preservation; fixed supported tuple; all four admin operations, forbidden conditional fields, ordered unique Grants and evidence endpoint ownership. Normative prose supplements lexical schemas. |
| Encode and ceilings | Checked own data descriptors, no getters/toJSON/coercion/stripping, detached frozen graphs, no caller mutation. Independent lexical counting of actual JSON/UTF-8 replaces copied production accounting formulas in the installed consumer. Equality and one-unit failures cover nested arrays/routes, Grants, [1], Unicode/escapes, large text and Millis. No resource-accounting defect was reproduced. |
| Errors | Actual boundary tests distinguish INVALID_INPUT, MALFORMED, UNSUPPORTED and LIMIT_EXCEEDED; fixed messages, no untrusted text/native parser causes. Unknown versions/kinds imply only unsupported dispatch. A03 closes the optional-policy local-error gap. |
| API and DI | Source/metadata review and real Container tests establish both named `$` producer identities, collaborator injection, Direct producer/product distinction, Singleton/Transient products and independent Containers. No production static/dynamic dependency imports, manual graph, runtime resolver or placeholder Security/Crypto/Rules exists. Each of 3 source components has its mapped unit module; no exclusions. |
| Public declarations | Type-only root and `/codec` declarations resolve under strict NodeNext with source analysis disabled, no ambient types and skipLibCheck:false. Added exact 22-kind type coverage and retained channel/Office sub-union checks. Readonly nested structures, admin/prepared discrimination and negative fresh-literal cases compile correctly with exactOptionalPropertyTypes both off and on. Two spread-based negative tests were changed to explicit fresh literals because spread/optional-never inference defeated those assertions with that option enabled. |
| Test oracle | Structural array const equality was already correct and is explicitly self-tested. Added reference resolution/sibling constraints, missing optional else behavior, oneOf exclusivity, enum structure, uniqueness and dormant-keyword guards. This remains a finite reviewed-slice evaluator, not a general JSON Schema implementation. |

## Provenance and Packed Artifact

`resources/wire-v1/source.json` was checked for repository, full commit, source path, SHA-256, destination and Apache-2.0 license. Both snapshots exactly equal the corresponding files in the clean pinned source checkout:

| Snapshot | SHA-256 |
| --- | --- |
| `resources/wire-v1/schemas.json` | `5bc4eb55221cdd3360dcf253328fd8c47f8e0e019647a2b6bb6c4251ced78b43` |
| `test/fixtures/wire-v1/examples.json` | `ccaf62975e65106ce7780cbe9d8f02b4c395d18f33852aad58bf1739418a67ed` |

Package LICENSE and both fixture/resource LICENSE copies exactly match the licensed upstream skill text. No normative copy or sibling repository was modified. Examples are test inputs, not the normative shape authority.

The real tarball contains exactly 9 files: `CHANGELOG.md`, `LICENSE`, `README.md`, `codec.d.mts`, `package.json`, `src/Codec.mjs`, `src/Internal/Communication.mjs`, `src/Internal/Raw.mjs`, `types.d.ts`. Dry-run sizes: 13,611 packed / 49,254 unpacked bytes. Schemas, examples, tests, context and skills do not ship and cannot become runtime artifact dependencies.

The installed-consumer test creates an independent temporary npm host, installs the real tarball plus only the declared DI test host, verifies a regular package installation rather than a symlink, discovers namespaces through actual TeqFW metadata and exercises representative positive/negative behavior across all 22 kinds. No source or runtime reference reaches pde-skill or another PDE checkout. Public `/codec` resolves; private paths and the type-only root reject runtime imports. The separate TypeScript tool is the locked development compiler; declaration resolution uses only installed public package files.

## Corrections and Compatibility

- `src/Internal/Raw.mjs`: optional generic integer-only mode, bounded local policy validation and root-object-only named selection.
- `src/Codec.mjs`: one Raw parse with that numeric policy; producer names, injection and callable API remain intact.
- `types.d.ts`: additive optional `integersOnly` collaborator argument; the 22-kind public vocabulary remains unchanged.
- `test/unit/Internal/Raw.test.mjs`, `test/unit/Codec.test.mjs`, `test/integration/codec.test.mjs`: targeted regressions, rational oracle and schema-oracle checks.
- `test/package/artifact.test.mjs`, `consumer.mjs`, `consumer.mts`: installed regressions, independent limits, exact-kind assertions and both optional-property compiler modes.
- `ctx/docs/code/raw.md`, `codec.md`: corrected descriptions of implemented numeric-policy behavior; this report is the single new audit record.

Malformed numeric versions are now rejected; supported valid message behavior and ordinary Resource numbers remain compatible. No production dependency, new protocol semantics, recovery mechanism, CI infrastructure or out-of-scope functionality was introduced.

## Executed Verification

All commands ran from pde-wire. Unless specified, the runtime was Node.js 24.11.0 / npm 11.19.1. Final successful test counts contain zero failures, cancellations or skips.

| Command / environment | Exit / observed result | Scope |
| --- | --- | --- |
| `npm ci` | 0; 4 development packages installed; npm reported 0 vulnerabilities. | Locked development environment. |
| `NODE_OPTIONS=--test-isolation=none PDE_WIRE_MIN_NODE=/tmp/pde-wire-audit-node24/node_modules/node/bin/node npm test` | 0; 137 unit + 39 integration + 1 package = 177 tests. Consumer executes on both 24.11.0 and 24.0.0. | Source and real installed package. |
| `PATH=/tmp/pde-wire-audit-node24/node_modules/node/bin:$PATH NODE_OPTIONS=--test-isolation=none npm test` | 0; same 137 + 39 + 1 tests; installed host reports v24.0.0. | Entire suite and compiler host on the exact minimum runtime. |
| `PDE_WIRE_MIN_NODE=... node --test --test-isolation=none test/package/artifact.test.mjs` | 0; independent installed qualification passes on both runtimes. Later complete suites include the stronger optional-property compilation check. | Real packed package, public declarations and actual DI. |
| `npm run typecheck` | 0; TypeScript 5.9.3, strict NodeNext production JS. Installed declarations separately compile with skipLibCheck:false and exactOptionalPropertyTypes off/on. | Source and separate installed declarations. |
| `npm_config_cache=/tmp/pde-wire-audit-npm-cache npm pack --dry-run --json` | 0; exact 9-file inventory above. | Distribution. |
| `teqfw-platform .` | 0; valid:true, no violations. | Source/unit topology. |
| `teqfw-esm-validator src --profile type-regular` | 0; valid:true, no violations. | All production modules. |
| `adsm-ctx validate` | 0; 0 errors, 9 warnings that link anchors are not validated. All 9 actual local Markdown anchors were separately confirmed to exist. | Cognitive context. |
| `git diff --check` | 0. | Complete worktree patch. |
| Final targeted schema regression after the last oracle assertion adjustment | 0; 1 test passes. | Final test-oracle content. |

Runner note: sandboxed default process-isolated Node output exposed only per-file counts; a deliberately failing temporary sentinel propagated exit 1 correctly. `--test-isolation=none` supplies observable individual test counts without changing repository scripts.

Resolved check failures: ESM validator initially encountered sandbox spawnSync EPERM and passed with authorized escalation. Initial dry-run pack encountered read-only default npm cache (exit 226) and passed with a temporary cache. An intermediate complete suite exited 1 because the added exactOptionalPropertyTypes pass exposed two ineffective spread-based negative assertions; corrected fresh-literal tests pass in both modes. Expected pre-fix regression failures are evidence above, not residual failures.

Automatic approval review initially rejected the first commit command before execution, citing the explicit-request restriction in AGENTS.md. The human subsequently explicitly authorized commit and push. The complete diff and verification results were re-inspected, and both upstream revisions were confirmed unchanged before implementation commit `e689560bbf13da80afe6da1d0277979c1d09803a`. Delivery uses a normal push; its final evidence is the matching local and GitHub main SHA reported to the human. No force-push or npm publication is authorized or required.

## Residual Risks and Decision

- Known unresolved implementation defects found in this bounded audit: none.
- Environmental qualification gaps for the required Raw/Communication checks: none; Node.js 24.0.0 was actually executed.
- Accepted limitations: host-supplied limits are mandatory; malformed-data precedence may report a ceiling first; ordinary Resource numbers use the documented restricted binary64 policy; hostile Proxies/compromised intrinsics remain outside the model. The test evaluator supports only its explicitly reviewed schema slice. TypeScript cannot establish scalar canonicality or runtime ownership, and exact absence checks benefit from exactOptionalPropertyTypes.
- Observation, unchanged: protected root README still describes a scaffold. No permission to edit that protected root file was inferred from the audit; implemented contracts and this record describe actual capabilities.
- Intentionally outside this audit: Definition, logical payload/header Codec, JCS, cryptography/signature verification, replay/session/context Rules, authority and administration effects, transport, physical clocks, browser isolation and independent endpoint interoperability. Lexical transit acceptance or Office evidence shape does not establish signature validity or trusted nonexecution.
- No material normative conflict requiring an architect's semantic decision was established.

The corrected Raw + structural Communication baseline supports starting the separate Definition implementation increment. All confirmed findings are corrected and all available applicable technical checks pass within the stated evidence boundaries.
