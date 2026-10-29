# Implemented Strict Raw JSON Boundary

- Path: `ctx/docs/code/raw.md`
- Changed: `20261020`

## Contract and Ownership

`src/Internal/Raw.mjs`, DI identity `Pde_Wire_Internal_Raw$`, implements synchronous
`raw.parse({bytes, limits}) -> JsonValue`. It is internal infrastructure, not Codec.
The package root is type-only and exports JsonValue plus the implemented Codec
vocabulary; no runtime npm subpath exposes Raw. A host discovers the packaged `Pde_Wire_` namespace.

`bytes` must be an ordinary current-realm `Uint8Array` over a nonshared,
nonresizable, attached ordinary `ArrayBuffer`. Subviews are supported; Buffer,
subclasses, DataView and SharedArrayBuffer are rejected. The synchronous operation
reads the supplied byte view without mutation and returns independently allocated
JSON. No async boundary requires an input copy. Input descriptors are read without
executing getters; standard intrinsic typed-array/buffer accessors avoid caller
property overrides. Hostile Proxies or compromised in-process intrinsics are outside
the trust model; this is not a sandbox.

`limits` has required own data properties `maxBytes`, `maxDepth`, `maxTokens`, each a
positive safe integer. No default or hidden universal payload maximum exists.
Byte length is checked before fatal UTF-8 decoding; a leading UTF-8 BOM rejects.
Container depth counts root array/object as 1 and scalar root as 0. Tokens are each
brace, bracket, colon, comma, string (including each property name), number, boolean
or null, excluding the four JSON whitespace characters. Thus `{"a":[true,null]}`
is 9 tokens and depth 2. Equality with every limit is accepted.

## Strategy and Exact Behavior

A dedicated iterative lexical guard checks depth/tokens, original number lexemes,
well-formed decoded strings and per-object decoded-name Sets. Escaped-equivalent
names duplicate; sibling objects have independent Sets. String-token decoding uses
native `JSON.parse` to check escapes and preserve exact decoded names. The guard
has no member/value/comma/colon grammar state: the single complete `JSON.parse`
materialization checks the full document grammar, including trailing commas,
comments and missing separators. There is no handwritten full JSON parser or AST.

All exact integer lexemes outside ±9007199254740991 reject before conversion,
including decimal fractions ending in zeros and exponent notation. Classification
uses significant decimal digits and a saturated exponent, never exponent-sized
BigInt or zero-string expansion. Saturation at input-length plus a small comparison
margin cannot change integer/range classification: no decimal point in that input
can offset a larger exponent. Work/storage remain linear in the bounded input.
Finite binary64 fractions are accepted with ordinary binary64 rounding, not an
invented decimal-precision or fixed exponent-length restriction. For example
`9007199254740991.1` is not an exact integer and rounds to the safe maximum; it is
accepted. `9007199254740991.5` rounds to an unsafe integer and rejects under the
restricted resulting JSON value domain. `1e-4000` underflows to zero and is accepted;
`1e309` overflows and rejects. This interprets the upstream restricted I-JSON/binary64
number domain and implemented JsonValue contract together; no arbitrary absolute bound
is applied to genuine supported fractions. Exact larger integers belong in strings.

The optional internal second parse argument integerFields selects decoded root
property names whose numeric tokens must denote exact nonnegative safe integers.
This reuses the existing decimal/exponent classification before conversion:
1.00000000000000001 and 1e-4000 reject in selected fields,
but remain accepted in ordinary Raw parsing. Escaped and empty field names work identically;
selection applies only to root object members, never root-array items or nested Resource numbers.
Selectors must be an array of own string data entries; holes, accessors and other
entry types are INVALID_INPUT. Caller collection methods are never invoked.

The optional third argument integersOnly requires every numeric token to denote an
exact signed safe integer. Codec uses parse(input, [], true): all communication
numbers are protocol integers, including cv and the fixed supported array. Negative
integer versions remain available for UNSUPPORTED dispatch; the structural validator
rejects negative Millis. Raw's default Resource-number policy is unchanged. Neither
numeric policy interprets protocol names or schemas. A supplied integersOnly must
be boolean. There is no second raw parse, schema dispatch, clock access or generic
parser framework.

Native materialization preserves own data properties named `__proto__`, `constructor`
and `prototype`; it does not perform assignment to inherited setters. Every returned
object/array is deeply frozen using an iterative worklist. Scalars retain native
JSON semantics, including negative zero. There is no Unicode normalization, key
filtering, array sorting, schema/default processing or interpretation of kind/cv/lv,
authority or Permission. Unknown Resource fields and extensions remain complete.

## Failures and Scope

A normal `Error` has a bounded fixed message `Wire raw JSON: <code>` and code:
`INVALID_INPUT` for local argument misuse, `MALFORMED` for invalid bytes, grammar or
numeric/Unicode/duplicate data, `LIMIT_EXCEEDED` for caller byte/depth/token ceilings.
No untrusted text, parser cause, raw bytes or Payload is attached. Checks fail on the
first observed failure; malformed inputs that also cross a ceiling can report that
ceiling first. Processing is bounded by supplied limits, not a wall-time promise.

Codec must still check message versions/shapes/closed fields, canonical scalars and
Definition semantics. Security must still check exact JWS segments, headers, expected
signer and signatures. Raw does not check base64url. The versioned Codec checks Digest/UUID/Code/Origin/Millis, opaque JWS framing, nested MountViews/Routes and preparation conditions; S2 reuses Raw for protected headers and Codec for signed payloads. JCS derivations and replay calculations are implemented in Security/Rules, outside Raw; authority and host effects remain host-owned. Raw tests cover lexical portions/preparation of W01/W03/W04 only;
there is no full Wire conformance claim.


## Selected Signed Root Integers

The optional fourth parse argument `signedIntegerFields` selects root numeric
members requiring exact signed safe integer tokens. It uses the same bounded
lexical classification as unsigned selectors; an unsigned selector wins if both
select the same field. Selector arrays require own string data entries, with no
getters/collection methods. Root arrays and nested values are not selected.
Logical decode selects lv here so negative integer versions reach UNSUPPORTED
rather than being conflated with malformed numbers. Its Millis fields use the
existing nonnegative selectors. The default Resource policy and Communication's
all-number integer policy remain unchanged; no second parse occurs.


## Snapshot Operation Timeout Selector

The private parse signature adds a fifth boolean snapshotTimeouts=false option.
Logical decode enables it along with unsigned root Millis and signed root lv selectors.
The same lexical scanner tracks only root object → snapshot object → operations array
→ direct Operation object. Only timeoutMs numeric tokens in that last scope receive
exact nonnegative safe-integer classification before binary64 conversion. Decoded
escaped-equivalent member names select the same scope; array/object paths, dotted
keys and Definition/Resource subtrees cannot impersonate it. No full grammar/AST or
second parser is added. Native JSON.parse remains the grammar owner.

Root startMs/timeoutMs/timeMs extend the existing unsigned selector list for the
legacy v1 shapes and observation messages; v2 Invocation requests omit startMs and
timeoutMs. Generic Raw
numbers, all Communication policies, Definition numbers and Resource arguments/data
retain the established I-JSON/binary64 domain. Tokens 1.00000000000000001,
9007199254740993, 9007199254740991.1 and 1e-4000 cannot pass protocol integer checks;
permitted Resource rounding/underflow behavior is unchanged. Exact integral decimal/
exponent values and negative zero remain structurally valid. Raw still parses received
logical bytes once and returns detached immutable data under entire-message ceilings.
