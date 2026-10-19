# Strict Raw JSON Increment — Execution Evidence

Date: 2026-10-19. Repository: flancer32/pde-wire, branch main.
Initial HEAD: b616c09c391fd2ef6381f37fc695a0a36adc41db; origin/main matched after fetch.
Normative read-only baseline: pde-skill 5f7dc8d51309eee92310883ad39f1bf4b96e566d;
GitHub main was checked and matched. No other PDE repository was modified.

## Implementation and Selection

One production module: src/Internal/Raw.mjs, resolved as Pde_Wire_Internal_Raw$.
A lexical guard checks evidence/limits before one full native JSON materialization;
individual string tokens are decoded natively for names, escapes and Unicode.
Momoa 3.3.13 was installed/reviewed and removed: installed dist/momoa.js tokenize()
constructs its entire array; the incremental Tokenizer is not exported. Its AST
parser is recursive. The alternative avoids private APIs, ASTs and extra scanners.
No runtime npm dependency, Ajv, JOSE, JCS or future capability module was added.
@teqfw/di 2.11.0 is the sole new development dependency; npm lockfile records its
registry URL and integrity alongside TypeScript 5.9.3, Node declarations 24.19.2 and
undici-types 7.24.6. Production metadata retains Node >=24.0.0 and Apache-2.0.

The exact arguments, supported byte buffers, limits, numeric interpretation,
immutable JSON ownership and three fixed failure codes are documented in
../docs/code/raw.md. Huge exponent classification uses linear scanning/saturation,
not exponent-sized BigInt/string expansion. Native grammar is not reimplemented.
The Raw component has no collaborator; empty __deps__ is intentionally omitted under
the platform convention. No production static/dynamic runtime imports exist.
One test Composition Root discovers package metadata and supports pre-get test
substitutions. Actual namespace, Direct, singleton/transient and scope behavior pass.

## Executed Checks

Runtime: Node 24.19.0; separate actual Node 24.0.0 floor binary installed under /tmp.

- npm ci: exit 0, four development packages installed; audit reported 0 vulnerabilities.
- npm test: exit 0; 84 unit + 3 integration + 1 packed-consumer tests passed, no skips.
- Node 24.0.0 unit/integration execution: 87/87 passed, no skips.
- PDE_WIRE_MIN_NODE=<actual 24.0.0 binary> npm test: all 88 passed; installed consumer
  explicitly reported “Installed Raw consumer passed on v24.0.0”.
- npm run typecheck: exit 0, strict production JSDoc/root type map.
- Independent packed consumer: exit 0 on Node 24.19.0 and 24.0.0. Installed actual
  tarball plus registry DI into /tmp, no sibling dependencies/source copy. Shared
  Composition Root resolved installed Raw and real positive/negative cases. Strict
  NodeNext JsonValue import passed with allowJs/checkJs false, skipLibCheck false,
  no ambient types. Private paths/future capability subpaths/root runtime rejected.
- npm pack --dry-run --json: exit 0; exactly six files: package.json, types.d.ts,
  src/Internal/Raw.mjs, README.md, CHANGELOG.md, LICENSE. No fixtures/helpers/env file.
- teqfw-platform .: exit 0, valid true, no violations; .mjs mapping, no exclusions.
- teqfw-esm-validator src --profile type-regular: exit 0, valid true, no violations.
- adsm-ctx validate: exit 0, 0 errors, 7 deferred anchor-validation warnings.
- Separate local documentation link/anchor inspection: 75 checked, 0 failures,
  including all seven warned anchors.
- git diff --check: exit 0. Protected root AGENTS.md/README.md/.gitignore unchanged.
- Local extracted fixture hashes and source vectors.json SHA-256 matched provenance;
  five unsigned JSON segments only, copied upstream license, no keys/signatures.
- Other four repositories retained their original HEADs and clean working trees.

Sandbox child-process restrictions required executing node:test and the ESM CLI
outside the sandbox. Early checks found/fixed an invalid test-only export selector,
missing consumer package name and JSDoc/empty dependency metadata. No failed check
was waived. The first floor-binary installer hit npm allow-scripts inheritance;
installing the explicit node-linux-x64 24.0.0 binary with ignore-scripts succeeded.

## Scope Audit

The Raw cases exercise grammar, UTF-8/BOM/Unicode, scoped decoded duplicates, unsafe
exact integers and rounded numeric domain, byte/depth/token ceilings, getter-free
local arguments, frozen detached values and safe special own properties. Tests use
80,000-digit exponent/lexeme cases and depth 12,000 with iterative freezing.
Unknown Resource fields and protocol-looking properties retain complete data without
schema or authority interpretation. No caller data is mutated or error payload echoed.
Only raw portions/preparation of W01/W03/W04 are evidenced. Codec, Definition/schema,
Compact/base64url, signatures/Security/Crypto/JCS, replay/Rules, host effects, browser
qualification and full Wire conformance remain intentionally unimplemented.
No outstanding requirement within the dedicated Raw increment remains unverified.
