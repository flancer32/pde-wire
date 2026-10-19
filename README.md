# PDE Wire

`@flancer32/pde-wire` is a shared PDE Wire v1 library for Gate, Desk and Office
implementations. It supplies reusable wire-format checks; it is not itself a Gate,
Desk, Office, transport or authorization service.

## Implemented functionality

- Strict bounded Raw JSON parsing: UTF-8, JSON grammar, decoded duplicate member
  names, Unicode and numeric-domain checks before information is lost to parsing.
- Structural encoding and decoding of all **22 normative `cv:1` communication
  message kinds**, including closed nested structures and applicable conditional fields.
- Canonical Digest, UUID, Code and Origin validation, safe-integer Millis checks,
  and opaque Compact JWS framing checks.
- Explicit byte, depth and token limits, detached deeply immutable decoded data,
  TeqFW dependency injection and public TypeScript declarations.

Raw is internal infrastructure used by Codec, not an independently exported public
npm runtime API.

## Public API and TeqFW integration

The public ESM module `@flancer32/pde-wire/codec` exports two named TeqFW producers:
`decodeCommunication` and `encodeCommunication`. Resolve their callable products
through these DI identifiers:

| Producer | Callable product identifier |
| --- | --- |
| `decodeCommunication` | `Pde_Wire_Codec__decodeCommunication$` |
| `encodeCommunication` | `Pde_Wire_Codec__encodeCommunication$` |

An imported producer expects injected collaborators; it is not the decoder or
encoder itself. The resolved synchronous products use these signatures:

```js
decodeCommunication({bytes, limits}); // -> SupportedCommunicationMessage
encodeCommunication({message, limits}); // -> Uint8Array
```

The package root provides types only, including `SupportedCommunicationMessage`,
`Limits` and the distinct producer/product types. It has no runtime entry point.

At a Node.js host Composition Root, discover the installed package namespace and
resolve the products using the existing TeqFW registry conventions:

```js
import Container from '@teqfw/di';
import NamespaceRegistry from '@teqfw/di/node/registry/namespace';
import fs from 'node:fs/promises';
import path from 'node:path';

const mappings = await new NamespaceRegistry({fs, path, appRoot: process.cwd()}).build();
const container = new Container({
    namespaces: mappings.map(({prefix, dirAbs, ext}) => ({prefix, target: dirAbs, defaultExt: ext})),
});
const decodeCommunication = await container.get('Pde_Wire_Codec__decodeCommunication$');
const encodeCommunication = await container.get('Pde_Wire_Codec__encodeCommunication$');

// Host-chosen example bounds, not protocol defaults.
const limits = {maxBytes: 4096, maxDepth: 1, maxTokens: 100};
const bytes = encodeCommunication({
    message: {kind: 'channel.hello', cv: 1, channel: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'},
    limits,
});
const message = decodeCommunication({bytes, limits});
```

Run this in the consuming host with Wire and `@teqfw/di` installed. Decode accepts
an ordinary `Uint8Array`; encode returns fresh caller-owned bytes.

## Resource limits

Both callable products require an explicit `Limits` object:

```js
{maxBytes, maxDepth, maxTokens}
```

Each value must be a positive safe integer; there are no defaults. Limits bound
UTF-8 bytes, container nesting depth and JSON lexical tokens. The root object has
depth 1; punctuation and property names count as tokens. Equality with a limit passes.
Failures throw ordinary errors with a bounded message and a `code` of
`INVALID_INPUT`, `MALFORMED`, `UNSUPPORTED` or `LIMIT_EXCEEDED`.

## Requirements

- Node.js `>=24.0.0` and native ESM.
- TeqFW DI integration in the consuming host for runtime component resolution.
- Apache-2.0 license; see [LICENSE](LICENSE).

The package declares no runtime npm dependencies. `@teqfw/di`, TypeScript and
`@types/node` are development/test dependencies; the consuming host supplies its DI
runtime. No `.env` configuration or environment loader is required.

## Development

```bash
npm ci
npm test
npm run typecheck
```

`npm test` runs unit, real-DI integration and installed npm-package consumer checks.
Run the groups separately with `npm run test:unit`, `npm run test:integration` or
`npm run test:package`. The package consumer check may require npm registry access.

## Current limitations

Definition checking, logical message Codec, JWS signature verification, Security
and Crypto, replay/session Rules, and runtime communication-context validation are
unimplemented. HTTP/SSE/postMessage transport and actual cross-component
interoperability are also unimplemented and unqualified.

**Complete structural `cv:1` message coverage is not full PDE Wire v1 conformance.**
A structurally valid message is not thereby authenticated or authorized. Transit
JWS strings remain opaque; their headers, payloads and signatures are not verified.

## Further documentation

- [Codec contract and supported message kinds](ctx/docs/code/codec.md).
- [Raw JSON contract and exact limits](ctx/docs/code/raw.md).
- [TeqFW integration](ctx/docs/code/di.md).
- [Testing and evidence boundaries](ctx/docs/code/testing.md).
- [Normative-source provenance](ctx/docs/architecture/sources.md).
