# PDE Wire

`@flancer32/pde-wire` is a shared PDE Wire library implementing the legacy v1
profile and the current v2 Gate-local Invocation timeout profile for Gate, Desk and Office
implementations. It supplies reusable wire-format checks; it is not itself a Gate,
Desk, Office, transport or authorization service.

## Implemented functionality

- Strict bounded Raw JSON parsing: UTF-8, JSON grammar, decoded duplicate member
  names, Unicode and numeric-domain checks before information is lost to parsing.
- Structural encoding and decoding of all **23 normative `cv:1` communication
  message kinds** and versioned `cv:2` preparation/cancellation messages, including closed nested structures and applicable conditional fields.
- Structural encoding and decoding of all **12 normative unsigned `lv:1` logical
  message kinds** plus v2 Session handshake and Invocation request shapes, including complete Snapshot Definitions and Resource JSON values.
- Complete Definition preservation and bounded Draft 2020-12 schema qualification,
  with explicit reporting of valid data that requires translation or semantic review.
- Canonical Digest, UUID, Code and Origin validation, safe-integer Millis checks,
  and opaque Compact JWS framing checks. The v2 Invocation request contains no
  start timestamp or timeout; the library does not decide Invocation lifetime.
- Explicit byte, depth and token limits, detached deeply immutable decoded data,
  TeqFW dependency injection and public TypeScript declarations.

Raw is internal infrastructure used by Codec, not an independently exported public
npm runtime API.

| Layer | Supported kinds |
| --- | --- |
| Communication: Channel | `channel.hello`, `channel.ready`, `channel.identity.query`, `channel.identity`, `channel.key` |
| Communication: Office | `office.connected`, `office.attach`, `office.attached`, `office.registry.query`, `office.registry`, `office.signout`, `office.signedout` |
| Communication: Transit/preparation | `gate.transit`, `office.transit`, `channel.transit`, `gate.prepare`, `office.prepared`, `gate.prepared`, `gate.prepare.cancel` |
| Communication: Evidence/admin | `office.not-forwarded`, `office.observation`, `communication.unsupported`, `admin.request`, `admin.evidence` |
| Logical: Session/trust | `session.hello`, `session.challenge`, `session.confirm`, `trust.acceptance` |
| Logical: Snapshot | `snapshot.revision`, `snapshot.publish`, `snapshot.accepted` |
| Logical: Invocation/evidence | `invocation.request`, `invocation.result`, `relationship.status`, `gate.observation`, `desk.observation` |

Version selection is explicit. `cv:2` applies to `gate.prepare`,
`gate.prepare.cancel`, `office.prepared` and `gate.prepared`; other communication
kinds remain `cv:1`. `lv:2` applies to the three Session handshake messages and
`invocation.request`; other logical messages retain their `lv:1` shapes.
The v2 Invocation request has no propagated age or timeout, and the v2 handshake
has no cross-endpoint clock readings. This library validates shapes and security
evidence; it never starts or enforces an Invocation timer.

## Public API and TeqFW integration

The public ESM module `@flancer32/pde-wire/codec` exports five named TeqFW producers
and their `__deps__` metadata. Resolve callable products through these DI identifiers:

| Producer | Callable product identifier |
| --- | --- |
| `decodeCommunication` | `Pde_Wire_Codec__decodeCommunication$` |
| `encodeCommunication` | `Pde_Wire_Codec__encodeCommunication$` |
| `decodeLogical` | `Pde_Wire_Codec__decodeLogical$` |
| `encodeLogical` | `Pde_Wire_Codec__encodeLogical$` |
| `checkDefinition` | `Pde_Wire_Codec__checkDefinition$` |

An imported producer expects injected collaborators; it is not the decoder or
encoder itself. The resolved synchronous products use these signatures:

```js
decodeCommunication({bytes, limits}); // -> SupportedCommunicationMessage
encodeCommunication({message, limits}); // -> Uint8Array
decodeLogical({bytes, limits}); // -> SupportedLogicalMessage
encodeLogical({message, limits}); // -> Uint8Array
checkDefinition({definition, limits}); // -> {definition, support, issues}
```

The package root provides types only, including `SupportedCommunicationMessage`,
`SupportedLogicalMessage`, `DefinitionCheck`, `Limits` and the distinct
producer/product types. It has no runtime entry point.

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

## Definition qualification

`checkDefinition` returns the complete detached, deeply frozen `{format, document}`
wrapper with `support: 'baseline'` or `'translator-required'` and sorted `issues`.
The baseline `urn:pde:definition:json-schema:1` requires a nonempty description,
an object Draft 2020-12 input schema with root `type: 'object'`, and optionally an
object output schema, constraints and annotations. Output retains its actual type;
unknown data stays intact. Other formats require a translator.

Qualification checks fixed meta-schemas, core keyword placement, URI/regex syntax,
local references, resource identifiers/anchors and vocabulary support. Required
unknown vocabularies, unsupported references/assertions and document extensions
are reported explicitly. No external schema is fetched or submitted schema compiled
into an instance validator. `baseline` certifies neither faithful MCP projection,
satisfiability nor Resource argument/result validity.

## Resource limits

All five callable products require an explicit `Limits` object:

```js
{maxBytes, maxDepth, maxTokens}
```

Each value must be a positive safe integer; there are no defaults. Limits bound
UTF-8 bytes, container nesting depth and JSON lexical tokens. The root object has
depth 1; punctuation and property names count as tokens. Equality with a limit passes.
Failures throw ordinary errors with a bounded message and a `code` of
`INVALID_INPUT`, `MALFORMED`, `UNSUPPORTED` or `LIMIT_EXCEEDED`.
Definition's unsupported valid semantics return `translator-required` issues.
Ceilings bound represented data, not total process heap or elapsed time. Local
object key enumeration has its own allocation cost; Ajv's recursive meta-validation
may reach a runtime stack ceiling and return `LIMIT_EXCEEDED` below host maxima.

## Requirements

- Node.js `>=24.0.0` and native ESM.
- Native JavaScript `.mjs` with JSDoc; declaration-only `.d.ts` / `.d.mts` types.
  Type checking uses `tsc --noEmit`; there is no TypeScript transpilation or build step.
- TeqFW DI integration in the consuming host for runtime component resolution.
- Apache-2.0 license; see [LICENSE](LICENSE).

Direct runtime dependencies are:

| Dependency | Version |
| --- | --- |
| `@noble/curves` | `2.4.0` |
| `ajv` | `8.20.0` |
| `ajv-formats` | `3.0.1` |
| `canonicalize` | `5.1.0` |
| `jose` | `6.2.13` |

`@teqfw/di` (2.11.0), TypeScript and `@types/node` are development/test dependencies; the consuming
host installs its DI runtime and discovers the package's `Pde_Wire_` namespace.
No `.env` configuration or environment loader is required.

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

Security implements Ed25519 Compact JWS signing/verification, hashing, thumbprints,
session/authorization derivations and Snapshot digests. Rules implements replay and
sequence calculations, handshake/session/communication context checks, result evidence
checks, Snapshot comparison and conservative time calculations.

The library supplies no real transport connection (HTTP/SSE/postMessage), persistent
Gate/Desk/Office state, host authorization, atomic replay reservation, Snapshot
application, Permission effects, Resource execution or MCP projection. Hosts own these
effects and the current authority needed to perform them. Full cross-package/runtime
conformance remains unqualified.

JWS signs Payload without encrypting it. Gate/Office intermediaries can read message
contents; Wire v1 provides no end-to-end confidentiality. Hosts provide HTTPS/TLS
encryption on transport segments.

**Complete structural `cv:1` / `lv:1` coverage is not full PDE Wire v1 conformance.**
A structurally valid message is not thereby authenticated or authorized. Transit
JWS strings remain opaque to the Communication Codec; endpoints use Security to
verify their headers, payloads and signatures.

## Further documentation

These repository links also work from the published package; `ctx/` is not packaged.

- [Codec and Logical contracts](https://github.com/flancer32/pde-wire/blob/87b2c404623e2814dad61bc3685af73fb01cd3d8/ctx/docs/code/codec.md).
- [Definition qualification](https://github.com/flancer32/pde-wire/blob/87b2c404623e2814dad61bc3685af73fb01cd3d8/ctx/docs/code/definition.md).
- [Raw JSON and exact limits](https://github.com/flancer32/pde-wire/blob/87b2c404623e2814dad61bc3685af73fb01cd3d8/ctx/docs/code/raw.md).
- [TeqFW integration](https://github.com/flancer32/pde-wire/blob/87b2c404623e2814dad61bc3685af73fb01cd3d8/ctx/docs/code/di.md).
- [Testing and evidence boundaries](https://github.com/flancer32/pde-wire/blob/87b2c404623e2814dad61bc3685af73fb01cd3d8/ctx/docs/code/testing.md).
- [Normative-source provenance](https://github.com/flancer32/pde-wire/blob/87b2c404623e2814dad61bc3685af73fb01cd3d8/ctx/docs/architecture/sources.md).

### Selective verification

`npm run verify:fast` exercises real DI/Wire encoding, signing, verification and Resource round trip. `npm run verify` remains full L1. Select integration and deep checks by the [canonical verification policy](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/verification-and-compatibility.md); see [local commands and limits](https://github.com/flancer32/pde-wire/blob/main/ctx/docs/code/testing.md). Standards follow the [modern-first strategy](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/implementation/teqfw.md#modern-first-external-standards).
