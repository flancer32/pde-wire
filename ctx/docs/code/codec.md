# Implemented Four-Kind Communication Codec

- Path: `ctx/docs/code/codec.md`
- Changed: `20261019`

## Capability Boundary and Public Contract

`@flancer32/pde-wire/codec` publishes named dependency-bearing producers
`decodeCommunication` and `encodeCommunication`, with no default export.
Their synchronous callable products are:

```js
decodeCommunication({bytes, limits}); // -> ChannelCommunicationMessage
encodeCommunication({message, limits}); // -> Uint8Array
```

Only `cv:1` and the following four closed objects are implemented:

| Kind / normative $defs entry | Exact required own fields |
| --- | --- |
| channel.hello | kind, cv, channel |
| channel.ready | kind, cv, channel |
| channel.identity.query | kind, cv, channel, query |
| channel.identity | kind, cv, channel, query, desk |

This is a subset of the 22-kind CommunicationMessage schema. It cannot establish
complete cv:1 interoperability for a Gate, Office or Desk. No other kind is partly
handled, forwarded, repaired or automatically answered. Structural validation
establishes no channel readiness, identity, trust, authorization or delivery.
Definition checking, signatures, JWS, Crypto/JCS, replay/session Rules, routing,
transport, storage and remaining 18 kinds are unimplemented.

## Shape, Scalars and Data

Internal/Communication exposes fixed private checks shared through DI by both
Codec producers. Its correspondence test checks all four complete schema entries,
required/property lists, additionalProperties:false and scalar references against
[the exact reviewed source](../architecture/sources.md#codec-artifact-snapshot).
No runtime schema compiler, Ajv, generic registry or second schema language exists.

kind is the exact selected string and cv is numeric 1. channel/query are exactly
43 ASCII base64url characters encoding 32 bytes, without padding; the final sextet
has zero low two bits (one of AEIMQUYcgkosw048). This fully enforces canonical
encoding, not just the schema's lexical prefilter. desk matches the exact lowercase
8-4-4-4-12 hexadecimal UUID shape. No version or variant restriction is added;
canonical v1/v4/v7 and other schema-permitted nibbles are accepted.

Every required property must be an enumerable own data property. Additional string,
symbol and nonenumerable properties reject; accessors and custom prototypes reject
without execution. Ordinary current-realm and null-prototype records are supported.
Unsupported outbound values never reach JSON.stringify. The validator first checks
the complete field inventory and values, then constructs a frozen null-prototype
record of the same scalar data. No data is dropped, normalized, coerced or defaulted.
Caller messages and received byte views remain untouched; decoded results are detached
and immutable, output bytes are fresh caller-owned arrays. Hostile Proxies/compromised
intrinsics are outside the trusted in-process call model, as in the Raw contract.

Decode invokes [Raw](raw.md) exactly once, preserving its byte/JSON/Unicode/number/
duplicate evidence checks, then validates the closed protocol object. Raw continues
to accept extensions in arbitrary JSON; Codec rejects protocol extras. Encode checks
the outbound object directly and serializes only the fresh scalar record: no caller
toJSON hooks, reparsing cycle or JCS. Supported complete data survives encode/decode;
member order and whitespace have no canonicalization or byte reproduction promise.

## Limits and Errors

limits requires own data maxBytes/maxDepth/maxTokens positive safe integers, without
defaults. Decode uses Raw's exact conventions. Encode depth is exactly 1, so every
valid positive maxDepth permits it; invalid zero depth is INVALID_INPUT. A flat
n-member object has 4n+1 tokens (13, 17 or 21). Equality with limits passes. Encode
checks tokens before serialization and actual UTF-8 output length before return.
The closed scalar lengths bound its serialization independently of caller ceilings.

Errors are ordinary Error objects with fixed bounded messages and code, no cause or
raw data. Invalid wrappers/missing local bytes/message/limits or invalid ceilings
are INVALID_INPUT. Invalid bytes/JSON or implemented-kind fields are MALFORMED.
A nonempty well-formed string kind plus a safe-integer cv identifies dispatch:
cv other than 1 or an unimplemented kind is UNSUPPORTED; this does not assert that
unknown data conforms to any unimplemented schema. For an unsupported kind it means
only that this implementation does not handle that kind. It proves no cryptographic
authentication, sender/channel trust or validity for processing by another component.
Raw parsing success does not validate that kind's required fields or full structure.
No version negotiation, automatic fallback or validation of the remaining 18 kinds
is performed. Missing/non-string/empty kind, missing/wrong-type/noninteger cv and invalid container shape are MALFORMED.
LIMIT_EXCEEDED identifies explicit byte/depth/token ceilings. Checks fail at the
first observed failure; a raw ceiling may precede a later shape/version error.

## DI, Exports and Types

`Pde_Wire_Codec__decodeCommunication$` injects raw=Pde_Wire_Internal_Raw$ and
communication=Pde_Wire_Internal_Communication. `Pde_Wire_Codec__encodeCommunication$`
injects only the same communication namespace; unused Raw injection/reparse is avoided.
Export-scoped frozen __deps__ metadata is the single wiring mechanism. Real host
Composition Roots resolve these products; no application-owned Preprocessor is needed.
Singleton returns one callable per Container, Transient ($$) returns fresh callables,
and Direct selected exports are producers, not decoders/encoders.

Root types.d.ts remains canonical and type-only. It declares the exact four-kind
ChannelCommunicationMessage union, scalar aliases, Limits, WireFailure and distinct
callable/producer types with structural collaborator contracts. codec.d.mts describes
only the codec runtime subpath and references root declarations; no private source
analysis is required. Runtime exports are only codec; Raw and the validator remain
closed npm paths, as do unimplemented Security/Rules/Crypto. Schemas/provenance and
examples are authoring/test resources excluded from the tarball: fixed checks require
no runtime artifacts. See [tests](testing.md) for independent consumer qualification.
