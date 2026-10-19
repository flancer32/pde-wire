# Implementation Constraints

- Path: `ctx/docs/code/overview.md`
- Changed: `20261019`

Refines [architecture](../architecture/overview.md); describes required conventions for future code, not existing components.

- Use native JavaScript `.mjs` under `src/` with JSDoc; do not introduce TypeScript production source or a mandatory transpiler.
- Use PascalCase module/namespace segments and a principal default export for constructed services; pure utilities and named producers use named exports without default collections. Select the namespace before publishing metadata.
- Ordinary implementation/consumer modules have no static ESM imports, including internal, npm, runtime-provider and generated-helper dependencies. No dynamic-import bypass or hidden lookup. Static imports belong only in application Composition Roots.
- Dependency-free pure utilities have named exports without a duplicate default object; dependency-bearing named producers return functions with injected dependencies.
- Declare injected dependencies explicitly through export-scoped `__deps__`; constructors or named producers receive them. A host resolves contracts and selects implementations; components do not create containers or import concrete sibling services to bypass composition.
- Module-level exported functions use function declarations. Constructor-private helpers use `const` function expressions; container-managed public behavior is attached to `this` inside the constructor.
- Keep one canonical root `types.d.ts`. Use namespace-based static aliases without runtime `$` markers; reserve `__Class` for constructor types. Keep external Node/npm types inline at use sites.
- Consumer compiler programs must include each used dependency's type map and referenced source paths. The current finite-scope template include list is not a universal dependency-discovery rule; review it against the actual graph when dependencies are selected.
- Keep runtime effects and mutable state boundaries explicit. Never log raw invocation JWS, arguments/results, credentials or private keys as diagnostics.
- Do not add wire defaults, acceptance coercion, silent unknown-field removal or message-controlled remote fetches.

Use current version-matched upstream contracts before introducing actual TeqFW or crypto API calls. [Dependency candidates](../environment/dependencies.md) and [DI](di.md) record reviewed concrete proposals; none is approved or implemented. See [testing](testing.md) and the [protocol verification specification](../verification/product/wire-conformance.md).

## Review-Ready Design Map

All executable contracts are **PROPOSED — awaiting human architectural approval**.
Read [contracts](contracts.md) for exports, raw/parsed values, Codec/Security/provider/context/evidence DTOs and failures; [state/time](state-time.md) for pure transitions, atomic-use requirements, Snapshot comparison and integer time; [DI](di.md) for TeqFW composition and explicit host capabilities.
The proposed source map has Codec, Security, Rules and Runtime/WebCrypto public modules with private adapters/generated validators. No source/module inventory exists yet. [Architecture decisions](../architecture/decisions.md) gates implementation and dependency changes.
No production source, executable tests, runtime exports or declaration contracts are added by this documentation task. The manifest now records accepted Node >=24.0.0, Node 24 development types and Apache-2.0; root README and other protected files remain unchanged.
