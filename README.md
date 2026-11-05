# PDE Wire

Portable PDE v3 protocol representation and complete-message EdDSA JWS integrity. No component business logic, framework host or runtime npm dependencies.

**Target State:** resolve Wire runtime components through their package-owned TeqFW DI namespace and inject dependencies with export-scoped `__deps__`. The current package manifest still exposes a runtime component entrypoint; consumers and tests must move to DI. Named ESM exports selected by DI and type-only package exports remain valid.

Use only already approved public keys at verification. `inspect(compact)` is untrusted routing data. `correlate(result, request)` checks the full request context and identifiers. Endpoint applications still own current trust, account/attachment freshness, enrollment, replay rejection and authorization. Signatures do not supply those decisions.

Keys are nonextractable; persist the CryptoKey through a runtime-owned custody capability. No old wire versions or compatibility APIs are supported. The current Node-only `@flancer32/pde-wire/delivery/browser-assets` export returns a closed browser source asset map; browser delivery is a distinct boundary. The portable service imports no Node code.

Canonical protocol: [PDE Wire](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/protocols/wire.md). Public contracts are in `types.d.ts`. Run `npm test` and `npm run typecheck`; repository context documents other proportional checks.
