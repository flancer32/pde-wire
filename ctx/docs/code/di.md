# TeqFW Dependency Integration

- Path: `ctx/docs/code/di.md`
- Changed: `20261020`

Current iteration statuses are recorded in [acceptance and next implementation](../architecture/decisions.md): S1–S6.2 are independently ACCEPTED within their bounded package scope, including S6.1 Snapshot Comparison and S6.2 Time Rules. Host integration and full operational conformance remain unproven.

**ACCEPTED:** all ordinary first-party modules receive internal, npm and provider dependencies through TeqFW DI. Static imports are confined to application Composition Roots. **ACCEPTED:** `Pde_Wire_` and replaceable Crypto provider architecture. Current identifiers/provider/export signatures below are implemented and independently ACCEPTED through S6.2; future changes require their own evidence under [decisions](../architecture/decisions.md).

## Verified Upstream Contract

Reviewed published `@teqfw/di 2.11.0` skill and current upstream main [6dff7bb](https://github.com/teqfw/di/commit/6dff7bbb1015d5a3d16e9828c5f5505e5845e2c0), including [usage](https://github.com/teqfw/di/blob/6dff7bbb1015d5a3d16e9828c5f5505e5845e2c0/skills/teqfw-di/references/usage.md), [identifiers](https://github.com/teqfw/di/blob/6dff7bbb1015d5a3d16e9828c5f5505e5845e2c0/skills/teqfw-di/references/dependency-id.md) and [extensions](https://github.com/teqfw/di/blob/6dff7bbb1015d5a3d16e9828c5f5505e5845e2c0/skills/teqfw-di/references/extensions.md).
Without export selection or a lifestyle marker, Direct returns the entire ESM namespace. `__name` selects that named value as-is; `__name$` invokes a named producer once per Container scope. `$` without export selection selects a default producer. Export-scoped `__deps__` uses that producer's export name as its outer key. DI does not infer constructor parameters.
Namespace matching uses the longest prefix, converts remaining underscore-separated segments to the configured path and extension. npm identities are not Teq namespaces. Host policy is configured before first get; preprocessors substitute dependency identities before loading. Runtime modules never call Container.get, discover packages or perform dynamic imports themselves.

## Implemented Tokens and Exports

The selected prefix is `Pde_Wire_`. Installed metadata uses `teqfw.fw.di.namespaces:[{prefix:'Pde_Wire_',path:'src',ext:'.mjs'}]` for Raw, Codec, Communication, Logical, Json, Definition, Schema, Runtime/WebCrypto, Security and Rules. The Codec slice adds the public codec subpath; root remains type-only; /crypto/webcrypto and /security are implemented; S4–S6.2 Rules are implemented with all nine Direct exports.

| Identifier | Resolution and use |
| --- | --- |
| `Pde_Wire_Rules` | Implemented Direct namespace of dependency-free named pure functions. No default collection. |
| `Pde_Wire_Rules__advanceReplay` | Implemented Direct named function; no invocation during injection. |
| `Pde_Wire_Rules__allocateSequence` | Implemented Direct named function; no invocation during injection. |
| `Pde_Wire_Rules__checkHandshakeContext` | Implemented synchronous S5.1 Direct function; no producer invocation. |
| `Pde_Wire_Rules__checkSessionContext` | Implemented synchronous S5.1 Direct function; no producer invocation. |
| `Pde_Wire_Rules__checkCommunicationContext` | Implemented synchronous S5.2 Direct comparison. |
| `Pde_Wire_Rules__checkResult` | Implemented synchronous S5.2 original-attempt evidence comparison. |
| `Pde_Wire_Rules__compareSnapshot` | Implemented synchronous S6.1 same-Authorization comparison and removal proposal. |
| `Pde_Wire_Rules__deskTime` | Implemented synchronous S6.2 conservative Desk numerical decision. |
| `Pde_Wire_Rules__officeTime` | Implemented synchronous S6.2 conservative Office numerical decision. |
| `Pde_Wire_Codec__decodeCommunication$` | Implemented named producer returning the synchronous twenty-two-kind decode function with Raw/Communication injected. |
| `Pde_Wire_Codec__encodeCommunication$` | Implemented named producer returning the synchronous twenty-two-kind encode function with Communication injected. |
| `Pde_Wire_Codec__decodeLogical$` | Implemented named producer returning the synchronous twelve-kind unsigned payload decoder, with Raw$/Internal_Logical$ injected. |
| `Pde_Wire_Codec__encodeLogical$` | Implemented named producer returning the synchronous twelve-kind encoder, with Internal_Logical$/Internal_Json injected. |
| `Pde_Wire_Codec__checkDefinition$` | Implemented named producer injecting Pde_Wire_Internal_Definition$, returning the synchronous Definition callable. |
| `Pde_Wire_Security$` | Implemented default producer product with Crypto, decodeLogical, encodeLogical, Raw, Logical and JCS. No key/session custody. |
| `Pde_Wire_Api_Crypto$` | Contract token mapped by host preprocessor to `Pde_Wire_Runtime_WebCrypto$` or another implementation; no permissive placeholder. |
| `Pde_Wire_Api_WebCrypto` | Explicit qualified host Crypto capability mapped to a host named export or producer product, never an unselected namespace. |
| `npm:jose` | Direct selected JOSE namespace; Momoa was evaluated and removed. |
| `npm:@noble/curves/ed25519.js__ed25519` | C1 public-point qualification only; signature operations remain native. |
| `npm:canonicalize__default` | Direct default function selected explicitly, not invoked as a DI producer. |

Pure Rules functions require no producer metadata. Codec's exported producer is distinct from its returned callable: consumers inject the `$` product rather than calling a namespace producer as a decoder. This avoids a default object and leaves the pure call signatures unchanged. Do not turn pure functions into classes or add duplicate convenience exports.

```js
// Illustrative host component; Security and the two S4 Rules calculations exist.
export const __deps__ = {
    default: {
        security: 'Pde_Wire_Security$',
        decodeCommunication: 'Pde_Wire_Codec__decodeCommunication$',
        rules: 'Pde_Wire_Rules',
    },
};
export default function WireIngress({security, decodeCommunication, rules}) {
    // Injected functions/services implement the contracts in contracts.md.
    // Host ownership and serialized effects remain outside these utilities.
}
```

```js
// Implemented src/Codec.mjs metadata (each object is frozen in source).
export const __deps__ = {
    decodeCommunication: {
        raw: 'Pde_Wire_Internal_Raw$',
        communication: 'Pde_Wire_Internal_Communication',
    },
    decodeLogical: {raw: 'Pde_Wire_Internal_Raw$', logical: 'Pde_Wire_Internal_Logical$'},
    encodeLogical: {logical: 'Pde_Wire_Internal_Logical$', json: 'Pde_Wire_Internal_Json'},
    checkDefinition: {definition: 'Pde_Wire_Internal_Definition$'},
    encodeCommunication: {communication: 'Pde_Wire_Internal_Communication'},
};
```

```js
// Implemented src/Security.mjs (both metadata objects frozen)
export const __deps__ = {
    default: {
        crypto: 'Pde_Wire_Api_Crypto$',
        raw: 'Pde_Wire_Internal_Raw$',
        decodeLogical: 'Pde_Wire_Codec__decodeLogical$',
        encodeLogical: 'Pde_Wire_Codec__encodeLogical$',
        logical: 'Pde_Wire_Internal_Logical$',
        jcs: 'npm:canonicalize__default',
    },
};
```

```js
// Implemented src/Runtime/WebCrypto.mjs (both metadata objects frozen)
export const __deps__ = {
    default: {webCrypto: 'Pde_Wire_Api_WebCrypto', jose: 'npm:jose',
        ed25519: 'npm:@noble/curves/ed25519.js__ed25519'},
};
```

Raw selects a dependency-free lexical guard and omits empty __deps__.
Internal/Definition$ injects Internal/Json, Internal/Definition__qualify$ and Internal/Communication.
The private qualify producer injects Internal/Schema$ and
npm:ajv-formats__default. Internal/Schema$ injects npm:ajv/dist/2020.js__Ajv2020
and npm:ajv-formats__default. These are Direct npm export selections, never `$`
construction of library classes. The Schema producer owns its Ajv instance and fixed
meta-validator; no caller schema is compiled or registered. See [Definition](definition.md).
Runtime Ajv is selected for fixed meta-schema compilation; earlier development-only
generation was an evaluated proposal, not a restriction on this authorized increment.
There are no generated imports, hidden loaders, runtime Containers or service locators.

## Host Composition and Capabilities

Gate, Desk or Office owns the Composition Root, Container, namespace roots and implementation selection. Configure JSON-safe policy/mappings before first get; production substitution uses preprocessors, never test register or an invented bindings option. A producer supplying a host capability must not depend on its own substituted token. Node discovery uses only public `@teqfw/di/node/registry/package` and `/node/registry/namespace`; convert registry output to `{prefix,target,defaultExt}`. Browser composition uses pinned URL-backed roots or a verified bundle/import mapping, with no Node registries. npm resolution must use the host's supported runtime route, never an implicit CDN download.
Standard TextEncoder/TextDecoder/URL/BigInt primitives are platform operations, not module dependencies. The qualified Web Crypto object is explicitly supplied. The first-party JOSE adapter requires `webCrypto === globalThis.crypto` because JOSE 6.2.13 uses that unavoidable runtime global. It rejects mismatch, never captures it at module loading or replaces it. Alternative hardware/crypto uses another injected Crypto implementation. Availability is not qualification.
Wire creates no Container, registry, service locator, global bindings or runtime dynamic-import mechanism. Qualified clocks/state remain explicit inputs, not hidden services. Independent third-party JavaScript implementations may use adapters; TeqFW is our implementation mechanism, not a Wire interoperability condition.

## Types and Verification

Canonical aliases live in root types.d.ts; `$` never appears in static aliases. Named export aliases follow `Namespace_Module__Export`; a producer type and its returned callable type must be distinguished. Public package imports must provide standard NodeNext declarations without source-analysis configuration. Internal JSDoc programs include the type maps/referenced sources they actually use; namespace registration does not configure TypeScript.
Accepted test design: one configurable Composition Root under `test/` discovers the real package namespace and creates a fresh Container for each independent scenario. Resolve the actual production subject by its dependency identifier; isolate collaborators with `enableTestMode()` and `register()` before the first `get()`. Never replace the subject or manually reproduce its graph. Contract/integration tests resolve real collaborating components; real host Preprocessors separately verify Crypto/abstract bindings. Verify namespace/named Direct, named/default producers, Singleton/Transient lifetimes, npm ESM dependencies, independent scopes and fail-closed missing bindings. The Gate Core factory is an established model, not a new Wire runtime service. This infrastructure exists in test/Composition.mjs for Raw, Codec and the shared Communication validator; its optional cryptoProvider mode now exercises ordinary host policy producers.
The installed DI 2.11.0 accepts parsed-identifier policy callbacks, but its skill describes the carrier fields as package-internal. Keep any callback adapter version-scoped and regression-tested for address kind, export/lifestyle/wrapper preservation and registration canonicalization; do not claim an evergreen public DTO schema from a working example.


## Installed Raw Usage

A Node host installs the packed/published Wire artifact and @teqfw/di. At its own
Composition Root, use the public registry; production modules inject the internal
Raw token while this foundation evolves. This token is not a public Codec API.

```js
import Container from '@teqfw/di';
import NamespaceRegistry from '@teqfw/di/node/registry/namespace';
import fs from 'node:fs/promises';
import path from 'node:path';
const mappings = await new NamespaceRegistry({fs, path, appRoot: process.cwd()}).build();
const container = new Container({namespaces: mappings.map(({prefix, dirAbs, ext}) =>
    ({prefix, target: dirAbs, defaultExt: ext}))});
const raw = await container.get('Pde_Wire_Internal_Raw$');
const value = raw.parse({bytes: new TextEncoder().encode('{"extension":true}'),
    limits: {maxBytes: 4096, maxDepth: 16, maxTokens: 1024}});
```

These limits are a host example, not protocol defaults. Namespace discovery accesses
installed package metadata; npm public-subpath encapsulation does not prevent TeqFW
from mapping its documented physical source root. No wildcard exports are needed.


## Installed Codec Usage

With the same host Container above, resolve the public callable products:

```js
const decode = await container.get('Pde_Wire_Codec__decodeCommunication$');
const encode = await container.get('Pde_Wire_Codec__encodeCommunication$');
const limits = {maxBytes: 4096, maxDepth: 1, maxTokens: 100};
const bytes = encode({message: {kind: 'channel.hello', cv: 1,
    channel: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'}, limits});
const message = decode({bytes, limits});
```

The public ESM subpath @flancer32/pde-wire/codec exposes these producer definitions
for standard imports and type inspection. Direct named DI resolution returns the
same producer identity; `$` invokes it with its export-scoped dependencies and returns
the callable. Do not use an imported producer as though it were the decoder itself.
See [Codec](codec.md) for the exact twenty-two-kind capability boundary.


## Installed Logical Usage

Resolve `Pde_Wire_Codec__decodeLogical$` and `Pde_Wire_Codec__encodeLogical$` from the
same host Container. Products synchronously accept `{bytes,limits}` or
`{message,limits}`; imported /codec exports are their producers. Internal/Logical
is a fixed dependency-bearing structural producer, not a public subpath or registry.
All twelve logical kinds are supported at lv:1; see
[the complete structures and Security boundary](logical.md).


Internal/Logical$ injects json=Pde_Wire_Internal_Json and
qualifier=Pde_Wire_Internal_Definition__qualify$. Json exposes bounded detachment and
serialization of trusted graphs; qualifier never duplicates that graph. Public Codec
producer identities and synchronous callable arguments remain unchanged. The internal
Logical token changed from Direct namespace to a producer product because it now has
real collaborators. No second Composition Root, npm subpath or manual graph exists.

## S1 Crypto Host Selection

The default product is Pde_Wire_Runtime_WebCrypto$. Its injected identities are
Pde_Wire_Api_WebCrypto (the actual host Crypto object), npm:jose (namespace), and
npm:@noble/curves/ed25519.js__ed25519 (public-point qualification namespace).
Host policy maps Pde_Wire_Api_Crypto$ to that product, or to an alternative adapter.
The sole test/Composition.mjs demonstrates production-style declarative preprocessors:
Pde_Test_Composition__cryptoPolicy$ selects Runtime_WebCrypto while preserving the
requested export/lifestyle/wrappers; WebCrypto resolves to the named host capability
producer. No test mode/registration is involved in integration or installed consumers.
The version-scoped callback checks addressKind='teq'; host named producer uses
exportName='webCrypto', lifestyle='S'. These carrier fields are checked against
installed DI 2.11.0, not promised as an independent stable DTO API. The installed
consumer copies this Composition Root and resolves real package namespace metadata.
The default public producer and returned Crypto capability remain distinct types.
Verification uses the S1.2 classification in contracts.md; host selection and capability injection are unchanged.


## S2/S3 Security Product

Resolve Pde_Wire_Security$ using the same host Crypto selection. The public
/security default export is the producer; Direct DI returns that same module export.
Its frozen export-scoped metadata contains the six identities above.
canonicalize 5.1.0 is an ESM default function selected Direct by npm:canonicalize__default,
never invoked as a DI producer. Real installed-package tests verify this selection.
No direct JOSE dependency, new preprocessor, Container or service locator exists.
Root types distinguish SecurityProducer/SecurityDependencies from the Security product;
Pde_Wire_Security is the product alias and Pde_Wire_Security__Producer is the producer.
The sole Composition Root resolves real collaborators for integration and installed
consumers, and registers explicit collaborator substitutions for Security unit tests.
S3 implements the six derivations on the same product; S4–S6.2 Rules are implemented with all nine Direct exports.
Internal/Logical exposes private validateSnapshot and validateAuthorization methods.
Snapshot shares Definition qualification with publication; authorization reuses the
existing scalar/Code checks. No new public subpath or generic validation service exists.


## S4 Rules Direct Resolution

Pde_Wire_Rules returns the actual ESM namespace, whose nine exports are advanceReplay,
allocateSequence, checkHandshakeContext, checkSessionContext, checkCommunicationContext, checkResult, compareSnapshot, deskTime and officeTime. Pde_Wire_Rules__advanceReplay and
Pde_Wire_Rules__allocateSequence return those same functions unchanged. Use no `$`:
these functions perform a synchronous calculation when the host explicitly calls
them, rather than producing another injected function. No __deps__ metadata exists.
The /rules import selects that same module through the public package export;
there is no runtime root aggregator. No new Container policy or dependency is needed.
The existing single Composition Root verifies the namespace and all nine named Direct identities locally
and from the independently installed npm artifact.

S5.2 also resolves Pde_Wire_Rules__checkCommunicationContext and Pde_Wire_Rules__checkResult
Direct, without `$` or metadata, identical to /rules named exports. Context acquisition
and result-only state remain consumer responsibilities; no new DI collaborators exist.


## S6.2 Time Direct Surface

The Rules namespace contains nine functions, including deskTime and officeTime. Standard named imports
from @flancer32/pde-wire/rules are identical to Pde_Wire_Rules__deskTime and
Pde_Wire_Rules__officeTime. No producer call, __deps__, default export or collaborator
is introduced. All thirteen time types and global DTO/callable aliases are rooted in
types.d.ts; rules.d.mts resolves the same synchronous callables under strict NodeNext.
Clock samples and justified bounds are explicit input values, never DI clock services.
