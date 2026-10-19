# Bounded Definition Implementation and Evidence

- Date: 2026-10-19
- Scope: synchronous complete Definition qualification in @flancer32/pde-wire only.
- Initial local and authenticated GitHub main: 78fe9a152077f2c8a554163a4154d5e1a199850f.
- Normative local and authenticated GitHub main: [pde-skill 5f7dc8d51309eee92310883ad39f1bf4b96e566d](https://github.com/flancer32/pde-skill/commit/5f7dc8d51309eee92310883ad39f1bf4b96e566d).
- Both main worktrees started clean; Wire fetch plus merge --ff-only reported already up to date. Authenticated queries before final delivery review still returned both initial SHAs.
- Delivery: explicit Definition task authorizes normal commit and push to main. The containing commit identifies this report; final post-push matching local/GitHub HEAD and commit URL are supplied in the delivery response.

## Accepted Executable Contract

Public /codec named producer checkDefinition, DI Pde_Wire_Codec__checkDefinition$,
returns synchronous checkDefinition({definition,limits}) -> DefinitionCheck.
The root remains type-only. Complete data is detached and deeply frozen; the exact
wrapper is closed and Resource contents remain extensible. Baseline input is a
2020-12 object schema; optional output preserves its real type, including arrays.
No missing output is invented. Callers retain ownership of all original data.

The selected result remains {definition,support:'baseline'|'translator-required',issues}.
DefinitionIssue narrows issues to actual emitted safe identifiers. REFERENCE_UNSUPPORTED
is the only added vocabulary item: external references are not format/dialect failures.
DIALECT_UNSUPPORTED is intentionally not published as an unused result variant:
foreign explicit baseline $schema is MALFORMED, as the normative schema requires.
A declaration takes unknown Definition input to represent the real validation boundary.
No generic result framework or new capability surface was introduced.

## Technology and Qualification

Selected exact runtime dependencies: Ajv 8.20.0, ajv-formats 3.0.1, both MIT.
Ajv's installed sources, meta-schema graph, options and real DI npm exports were
inspected. Only the fixed 2020-12 meta-schema is compiled at construction. Submitted
schemas are data, not compiler inputs, registered schemas or argument validators.
Ajv intentionally disables format checking in built-in meta-schema mode: explicit
maintained URI/URI-reference predicates supplement core members and vocabulary names.
Regex syntax uses Unicode ECMA regular expressions, never matching Resource data.
Ajv's configured fast-uri resolver qualifies embedded resource identifiers without
fetching. No loadSchema, compileAsync, remote fetch or caller-data code generation exists.

Inspected alternative: @hyperjump/json-schema 1.18.0 npm tarball, MIT, native ESM,
2020-12 and explicit vocabularies. Its validate/compile API is asynchronous and uses
shared registration plus @hyperjump/browser retrieval; seven direct dependencies
plus a browser peer are broader than this synchronous fixed-meta path needs.
Ajv standalone generation was evaluated against its helper/bundling and reproducibility
requirements; runtime fixed-meta validation avoids introducing that workflow while
retaining required schema semantics. No general-purpose handwritten engine was built.

Internal/Definition performs iterative descriptor-only copy/accounting. Internal/Schema
performs real meta-validation plus iterative schema/reference/support qualification.
All production modules are .mjs, explicitly injected, without static/dynamic imports,
manual Containers, service locators or global dependency state. Five source modules
have five mirrored single-subject unit modules; no topology exclusions are declared.
Raw and Communication implementation files are unchanged.

## Normative Correspondence and Negative Inputs

All sixteen unmodified Definition vectors have meaningful source integration cases
and are also exercised by the installed consumer. Their shape/project/expected data
are preserved byte-for-byte. Malformed checker cases: missing-description, missing-input,
empty-description, invalid-schema, unsupported-dialect, unresolved-local-ref,
nonobject-input, invalid-constraints. Foreign format, external ref, unknown required
vocabulary and semantic document extension return preserved translator-required data.
Minimal/complete/local-ref and array output projection cases succeed; project:false
is never treated as an automatic checker error. shape:true does not qualify embedded
schema validity. No normative contradiction was found; the proposed foreign-dialect
unsupported wording was corrected to the normative MALFORMED category.

Additional tests qualify all major 2020-12 meta-schema families, invalid keyword
values, nested applicators/unevaluated/content schemas, Pointers/percent encoding/
anchors/dynamic anchors, same-document resource scopes, duplicate resolved IDs and
anchors, output isolation, recursive refs, unsupported required vocabulary and
format-assertion, known non-baseline assertions, optional vocabulary and harmless
annotations. Unknown document members conservatively require review.

Ownership/negative tests cover nested extensions/order, special own keys, shared
acyclic values, caller mutation isolation, deep freezing, accessors/toJSON without
execution, cycles/prototypes/symbols/nonenumerable and sparse/decorated arrays,
unsafe numbers/Unicode, exact independently counted byte/depth/token equality and
one-unit boundaries, 12,000-level metadata, 5,000-property schema and 6,000-level
schema exhaustion. Errors have fixed code/messages and no native cause/source data.

## Provenance and Distribution

The exact normative Definition-vector source SHA-256 is
e8a0deb413945b06f8e4f46ea95cab96cfc3356738d64478d44cb972ed045ca4.
resources/wire-v1/source.json records licensed commit, original path, destination,
hash and Apache-2.0; existing fixture LICENSE applies. cmp with the read-only
normative source confirms exact bytes. The normative schemas and sibling repositories
are unchanged. Existing tests verify all manifest entries and Communication correspondence.

Eight fixed JSON meta-schema resources ship through the pinned Ajv dependency.
Wire ships resources/json-schema-2020-12/source.json with version/path/destination/
SHA-256/license for every resource, plus an Ajv MIT LICENSE copy (only its final blank line removed). The installed
consumer compares all eight actual resource hashes. No redundant normative fork,
generated module, npm install hook or live schema source is needed. Ajv-formats and
the four Ajv helpers retain their MIT licenses in their own installed packages.

Locked helper versions: fast-deep-equal 3.1.3, fast-uri 3.1.8,
json-schema-traverse 1.0.0, require-from-string 2.0.2. Development versions remain
@teqfw/di 2.11.0, TypeScript 5.9.3, @types/node 24.19.2, undici-types 7.24.6.
npm ci installed 10 packages and reported zero vulnerabilities.

Final dry-run artifact: 13 files, 20,756 packed / 75,740 unpacked bytes. It contains
previous nine public/runtime files plus Internal/Definition.mjs, Internal/Schema.mjs,
and the fixed-resource provenance/license pair. Tests, vectors, context and authoring
normative schemas remain excluded. No sibling checkout or network access is used
by Definition runtime behavior. The package test installs an actual tarball with
only the explicit DI test host, confirms a regular non-symlink installation and tests
all vectors, positive/negative API behavior, private export restrictions and real DI.
Ambient fetch is disabled before resolving Definition. Static/source inspection
confirms no remote-loading configuration; this is not a whole-process network sandbox.

## Executed Checks

Environment: Linux x64, Node.js 24.11.0, npm 11.19.1. An existing actual
/tmp/pde-wire-audit-node24/node_modules/node/bin/node binary reports v24.0.0.
No newer patch was substituted for the minimum. NODE_OPTIONS=--test-isolation=none
exposes individual test counts in this environment; repository scripts are unchanged.

| Exact command / environment | Exit and observed evidence |
| --- | --- |
| npm ci | 0; 10 packages installed, 0 vulnerabilities. |
| NODE_OPTIONS=--test-isolation=none npm_config_cache=/tmp/pde-wire-definition-npm-cache PDE_WIRE_MIN_NODE=/tmp/pde-wire-audit-node24/node_modules/node/bin/node npm test | 0; 171 unit + 125 integration + 1 package = 297; zero failures/skips. Installed consumer runs on both 24.11.0 and 24.0.0. |
| PATH=/tmp/pde-wire-audit-node24/node_modules/node/bin:$PATH NODE_OPTIONS=--test-isolation=none npm_config_cache=/tmp/pde-wire-definition-npm-cache npm test | 0; same 297 tests, full source suite, installed consumer and compiler host on actual 24.0.0. |
| npm run typecheck | 0; strict source checking with TypeScript 5.9.3. |
| NODE_OPTIONS=--test-isolation=none npm_config_cache=/tmp/pde-wire-definition-npm-cache PDE_WIRE_MIN_NODE=/tmp/pde-wire-audit-node24/node_modules/node/bin/node npm run test:package | 0; repeated after removal of the unused dialect issue type, installed NodeNext compilation with allowJs:false/checkJs:false, types:[], skipLibCheck:false, exactOptionalPropertyTypes off/on; both runtime consumers pass. |
| npm_config_cache=/tmp/pde-wire-definition-npm-cache npm pack --dry-run --json | 0; exact 13-file inventory and byte sizes above. |
| teqfw-platform . | 0; valid:true, no violations. |
| teqfw-esm-validator src --profile type-regular | 0 after permitted spawn escalation; valid:true, no violations. |
| adsm-ctx validate | 0; 0 errors, 10 anchor-check warnings. All ten actual target headings were independently verified. |
| git diff --check | 0; full patch including this report rechecked before commit. |

Baseline was 137 unit + 39 integration + 1 package = 177 tests. Added: 34 unit
and 86 integration tests = 120, including sixteen fixture cases and 104 additional
cases; the existing package test also gained Definition runtime/type/resource/vector
checks. Mirrored unit scope is Definition 23, Schema 10, plus Codec delegation 1;
Definition integration scope is 86 cases. Existing regression tests remain in the suite.

Tool versions verified from installed global metadata: skill-teqfw-platform 0.1.0,
skill-teqfw-esm-validator 0.15.0, skill-adsm-ctx 0.4.0.
Initial target runs exposed a production qualification gap: URI formats are not
asserted by Ajv's built-in meta mode. They also corrected two test assumptions:
empty enum is allowed by the official 2020-12 meta-schema, and an unescaped brace
in a data URI is malformed. The production URI gap was
fixed with maintained predicates; tests now reflect standards, without editing any
normative fixture. Existing exact Codec export/manifest assertions were extended
for the real new capability/fixture. ESM validation initially exposed producer-name
and JSDoc-form violations, corrected before delivery. A sandboxed ESM spawn failed
with EPERM and a first package pack used a nonwritable default cache (226); permitted
execution and a task-local cache resolved both. The staged full-patch whitespace check also found an upstream final blank line in
the copied MIT license; only that blank line was removed, preserving all terms.
The final staged check passes. No residual failed check is hidden.

## Limits and Conformance

This qualifies Definition checker responsibilities for selected W01/W02/W04 and D01
portions. It does not complete any W01-W04 or D01-D02 group. Existing unsigned Raw
fixtures prepare W03; validly signed boundaries are not implemented. Authenticated
full Gate storage, faithful Desk export, external MCP projection/failure visibility,
Permissions, Snapshot digest/state, replay, authorization and Resource execution
remain host/adapter or future capability obligations. No Security/Crypto/Logical
Codec/Rules/MCP runtime was implemented or exported.

Practical limitations: iterative copy/reference traversal is bounded by host input
ceilings, while Ajv meta-validation is recursive and runtime stack exhaustion becomes
LIMIT_EXCEEDED. Limits do not promise wall-time execution. Fixed-meta initialization
uses Ajv code generation; browser/CSP without unsafe-eval is unqualified. Unknown
schema keywords are annotations absent explicitly required unsupported semantics;
unknown document extensions conservatively require review. checkDefinition does not
prove schema satisfiability, instance validity, projection fidelity or authority.
Hostile Proxies/modified intrinsics remain outside the existing in-process model.

Protected README.md, AGENTS.md and .gitignore are unchanged. No npm publication,
force push, sibling write, source reset or unrelated change is authorized or performed.

## Complete Changed-File Inventory

- `codec.d.mts`
- `ctx/agent/2026-10-19-definition-implementation.md`
- `ctx/docs/architecture/decisions.md`
- `ctx/docs/architecture/overview.md`
- `ctx/docs/architecture/sources.md`
- `ctx/docs/architecture/structure.md`
- `ctx/docs/code/codec.md`
- `ctx/docs/code/contracts.md`
- `ctx/docs/code/definition.md`
- `ctx/docs/code/di.md`
- `ctx/docs/code/overview.md`
- `ctx/docs/code/testing.md`
- `ctx/docs/environment/dependencies.md`
- `ctx/docs/environment/overview.md`
- `ctx/docs/filesystem.md`
- `ctx/docs/verification/product/wire-conformance.md`
- `package-lock.json`
- `package.json`
- `resources/json-schema-2020-12/LICENSE`
- `resources/json-schema-2020-12/source.json`
- `resources/wire-v1/source.json`
- `src/Codec.mjs`
- `src/Internal/Definition.mjs`
- `src/Internal/Schema.mjs`
- `test/fixtures/wire-v1/definition-vectors.json`
- `test/integration/codec.test.mjs`
- `test/integration/definition.test.mjs`
- `test/package/artifact.test.mjs`
- `test/package/consumer.mjs`
- `test/package/consumer.mts`
- `test/unit/Codec.test.mjs`
- `test/unit/Internal/Definition.test.mjs`
- `test/unit/Internal/Schema.test.mjs`
- `types.d.ts`
