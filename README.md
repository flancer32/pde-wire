# PDE Wire

Portable PDE Wire v4 protocol representation and complete-message EdDSA JWS integrity. No component business logic, framework host or runtime npm dependencies.

The package root is type-only. Resolve protocol components through the `Pde_Wire_` TeqFW DI namespace; `Pde_Wire_Wire__createWire` creates the portable Wire service from an injected crypto provider. Component dependencies use export-scoped `__deps__`; named ESM exports selected by DI are not package runtime entrypoints.

Use only already approved public keys at verification. `inspect(compact)` is untrusted routing data. `correlate(result, request)` checks the full request context and identifiers. Endpoint applications still own current trust, account/attachment freshness, enrollment, replay rejection and authorization. Signatures do not supply those decisions.

Keys are nonextractable; persist the CryptoKey through a runtime-owned custody capability. No old wire versions or compatibility APIs are supported. The current Node-only `@flancer32/pde-wire/delivery/browser-assets` export returns a closed browser source asset map; browser delivery is a distinct boundary. The portable service imports no Node code.

Canonical protocol: [PDE Wire](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/protocols/wire.md). Public contracts are in `types.d.ts`. Run `npm test` and `npm run typecheck`; repository context documents other proportional checks.
