# Proposed TeqFW and Direct Integration

- Path: `ctx/docs/code/di.md`
- Changed: `20261019`

**PROPOSED — awaiting human architectural approval.** PDE names/exports below are proposed; upstream DI behavior is a verified external contract.

## Upstream Contract

Reviewed `@teqfw/di 2.11.0` published skill and upstream current main [commit](https://github.com/teqfw/di/commit/6dff7bbb1015d5a3d16e9828c5f5505e5845e2c0), [usage](https://github.com/teqfw/di/blob/6dff7bbb1015d5a3d16e9828c5f5505e5845e2c0/skills/teqfw-di/references/usage.md), [identifiers](https://github.com/teqfw/di/blob/6dff7bbb1015d5a3d16e9828c5f5505e5845e2c0/skills/teqfw-di/references/dependency-id.md) and [extensions](https://github.com/teqfw/di/blob/6dff7bbb1015d5a3d16e9828c5f5505e5845e2c0/skills/teqfw-di/references/extensions.md).
Use explicit export-scoped __deps__, default producers and host policy before first resolution. Container construction/mappings and test mode are upstream APIs, not invented bindings/registries. Recheck the selected version before implementation.

## Namespace and Tokens

Recommend metadata `teqfw.fw.di.namespaces:[{prefix:'Pde_Wire_',path:'src',ext:'.mjs'}]` in a later approved manifest change.
Codec/Rules export named pure functions and an optional frozen default convenience object. Direct injection without export/lifecycle selection yields the whole module namespace, not its default object, under the reviewed DI contract. They need no Container, dependency metadata or singleton construction. Security is a constructor with explicit Crypto dependency; WebCrypto is a replaceable runtime-boundary adapter.

| Consumer specifier | Meaning / composition |
| --- | --- |
| `Pde_Wire_Codec`, `Pde_Wire_Rules` | Whole ESM module namespaces with named functions as-is, no lifecycle marker; use explicit export selection when selecting a single function/default object. |
| `Pde_Wire_Security$` | Container-scoped Security product, no per-request state/key custody. |
| `Pde_Wire_Api_Crypto$` | Proposed provider contract; host preprocessor selects `Pde_Wire_Runtime_WebCrypto$` or its provider. No physical permissive placeholder module. |
| `Pde_Wire_Api_WebCrypto` | Host-supplied qualified Crypto object via substitution to a host named export (e.g. Host_Wire__webCrypto) or explicit producer product. No unselected module namespace is treated as Crypto. Missing binding fails. |
| `npm:jose` | JOSE module namespace as-is for the adapter, selected pinned npm resolution by the host. |

```js
// Proposed src/Security.mjs dependency declaration.
export const __deps__ = {
    default: {crypto: 'Pde_Wire_Api_Crypto$'},
};
export default function Security({crypto}) {
    this.verifySignature = async function (input) {
        // Full validation/signature contract belongs to contracts.md.
    };
}
```

```js
// Proposed src/Runtime/WebCrypto.mjs dependency declaration.
export const __deps__ = {
    default: {webCrypto: 'Pde_Wire_Api_WebCrypto', jose: 'npm:jose'},
};
```

Method bodies are intentionally absent: these are documentation excerpts, not implementation. Private pure helpers may use static internal imports at the package boundary; provider selection must not be bypassed by importing a concrete sibling service. External npm imports belong in the selected adapters/composition boundary. No DI dependency is needed merely for metadata.

## Direct JavaScript Consumption

```js
import Security from '@flancer32/pde-wire/security';
import WebCrypto from '@flancer32/pde-wire/crypto/webcrypto';
import {decodeCommunication} from '@flancer32/pde-wire/codec';
import * as rules from '@flancer32/pde-wire/rules';
import * as jose from 'jose';

const cryptoProvider = new WebCrypto({webCrypto: globalThis.crypto, jose});
const security = new Security({crypto: cryptoProvider});
const message = decodeCommunication({bytes, limits});
const record = await security.verifySignature({compact, publicJwk, limits});
// The host now supplies current context/delivery and owns atomic reservation.
const scope = rules.checkLogicalContext({record, context, delivery});
```

For this adapter, webCrypto must equal globalThis.crypto because JOSE uses the runtime global; arbitrary injected SubtleCrypto is not supported. This example assumes the host has qualified that crypto object; availability alone is insufficient. Node hosts may explicitly import webcrypto from node:crypto in their own Composition Root. Independent consumers can pass any conforming Crypto object and use the pure functions without TeqFW.

## Host Composition

A Node application can use only the public `@teqfw/di/node/registry/package` and `/node/registry/namespace` exports to discover package mappings; convert to `{prefix,target,defaultExt}` and configure Container before first get. Browser applications supply pinned URL-backed roots or a verified bundle; neither Node registry belongs in browser-reachable code.
Production provider substitution uses the host's current DI preprocessor before module loading, preserving export/lifecycle identity. Do not invent a bindings option, use test register in production or assume the namespace alone supplies a cryptographic capability. A host-supplied WebCrypto producer must have no dependency on the token it substitutes.
No Wire-owned Container/start/stop/capability registry or app Composition Root is proposed. Qualified time and session access are explicit function inputs, not mandatory DI services. The host may inject its own clock/state owner into its own components without imposing those contracts on Wire.

## Types and Tests

Canonical future aliases include `Pde_Wire_Security`, `Pde_Wire_Security__Class`, `Pde_Wire_Api_Crypto`, and structural DTO aliases in root types.d.ts. `$` never appears in static aliases. Named export aliases follow `Namespace_Module__Export`. Keep npm/Node type expressions inline at use sites. Consumer compiler programs include used dependency type maps and referenced sources; runtime namespace discovery does not configure TypeScript.
Direct construction with deterministic fake providers tests behavior. Separate actual Container composition tests check default/named as-is selection, scoped products, host preprocessor substitution and missing-binding failure. DI correctness does not prove key security, clock continuity, host atomicity or browser/account isolation.
