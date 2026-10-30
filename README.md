# PDE Wire

Portable PDE v3 protocol representation and complete-message EdDSA JWS integrity. No component business logic, framework host or runtime npm dependencies.

```js
import {createWire} from '@flancer32/pde-wire';
const wire = createWire({crypto: globalThis.crypto});
const identity = await wire.createIdentity();
const request = wire.message('discovery.request', {
    gate: identity.id, account: '<account UUID>', office: '<Office UUID>', consumerAccess: '<access ID>'
}, {});
const compact = await wire.sign(request, identity);
const verified = await wire.verify(compact, identity.publicJwk);
```

Use only already approved public keys at verification. `inspect(compact)` is untrusted routing data. `correlate(result, request)` checks the full request context and identifiers. Endpoint applications still own current trust, account/attachment freshness, enrollment, replay rejection and authorization. Signatures do not supply those decisions.

Keys are nonextractable; persist the CryptoKey through a runtime-owned custody capability. No old wire versions or compatibility APIs are supported. The separate Node-only `@flancer32/pde-wire/delivery/browser-assets` export returns a closed browser source asset map. The portable service imports no Node code.

Canonical protocol: [PDE Wire](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/protocols/wire.md). Public contracts are in `types.d.ts`. Run `npm test` and `npm run typecheck`; repository context documents other proportional checks.
