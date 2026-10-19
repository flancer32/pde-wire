# Package Validation

- Path: `ctx/docs/code/testing.md`
- Changed: `20261019`

## Commands

Use Node 24+ from the package root:

```bash
npm ci
npm test
npm run typecheck
npm pack --dry-run --json
teqfw-platform .
teqfw-esm-validator src --profile type-regular
adsm-ctx validate
git diff --check
```

`npm test` runs unit, integration and independent packed-consumer groups;
`npm run test:package` can run the installed artifact check separately. Installation
in the temporary host may need registry access; package runtime needs no network.
The temporary directory is deleted in finally. Supply `PDE_WIRE_MIN_NODE` as the
absolute path to a Node 24.0.0 binary to run the same installed consumer on the
accepted floor as well as the current Node executable. This is explicit verification,
not a second compatibility framework or a silent required runtime download.

## Ownership and Coverage

Source/unit mappings (no exclusions):

- src/Internal/Raw.mjs → test/unit/Internal/Raw.test.mjs.
- src/Internal/Communication.mjs → test/unit/Internal/Communication.test.mjs.
- src/Codec.mjs → test/unit/Codec.test.mjs.
 Unit tests resolve the actual subject through `test/Composition.mjs`.
Raw has no injectable collaborator. Codec unit tests register explicit Raw/Communication doubles before first resolution and test only Codec; validator unit tests resolve its actual namespace. Actual collaborating subjects are exercised at integration level.
The one configurable Composition Root uses public NamespaceRegistry/Container APIs,
real package metadata, fresh Containers and optional registrations in test mode before
first get. Actual singleton/transient/direct resolution and isolated Containers are
checked in integration; no abstract boundary requires a host Preprocessor.

Positive/negative unit cases cover scalar/container JSON, Unicode/escapes, unknown
fields, same-name sibling members, unsafe integer/fraction/exponent spellings,
overflow, finite fractional rounding and underflow, exact byte/depth/token ceilings,
malformed grammar/UTF-8/BOM, decoded duplicate names at depth, special data properties,
detachment, deep freezing, nonmutation and getter-free local argument validation.
Large-exponent and deeply nested deterministic cases exercise bounded lexical work
and iterative freezing. Public errors have fixed code/messages without input/cause.

Integration reuses five exact unsigned negative JSON segments with checked hashes;
[source provenance](../architecture/sources.md#raw-test-fixture-subset) describes the
small test-only derivative. It has no dependency on a sibling checkout.

The package test packs the actual artifact, asserts its exact file inventory,
installs that tarball plus TeqFW DI 2.11.0 into a new temporary host, copies only the
shared test Composition Root/consumer entries and normative examples, then resolves installed Raw and both Codec producer products. Public codec imports are compared to DI Direct identities; products are exercised through real DI.
It verifies real positive/negative behavior, immutable extension data, no symlink,
private-subpath rejection and absence of fake public capabilities. Root JsonValue, exact four-kind channel and seven-kind Office unions, combined eleven-kind
SupportedCommunicationMessage, readonly MountView/limits/error vocabulary and distinct Codec producer/product
types plus public codec imports compile under strict NodeNext, allowJs/checkJs false, skipLibCheck false and
no ambient types. The compiler executable belongs to development tools; its input
program resolves only installed consumer declarations. No production source is copied.

`typecheck` checks strict production src and root types. Test infrastructure runs as
native JavaScript rather than pulling the DI host's source/type graph into Wire's
production compiler program. ES2024 checking and real Node 24.0.0 consumer execution
qualify the selected language/platform APIs; no Node 26 requirement is introduced.

## Evidence Boundaries

[Raw](raw.md) implements lexical/encoding portions of W01/W03/W04 only. Unsigned
fixtures do not establish validly signed W03 rejection. The eleven-kind [Codec](codec.md) adds complete selected closed shapes, independent cv dispatch, canonical Digest pad bits/UUIDs/Code/Origin, nested closed MountViews, no-accessor serialization, round trips and exact output ceilings. All 64 final Digest sextets, every schema-permitted UUID version/variant nibble and explicit v1/v4/v7 real round trips are covered. The other eleven communication kinds/logical schema, Compact/base64url segments, Definition, signatures, Crypto, JCS, replay and host effects remain future work. The [conformance specification](../verification/product/wire-conformance.md)
owns the complete allocation; successful package tests do not establish full Wire
conformance, browser interoperability, production clock quality or host authority.
Actual run evidence belongs under ctx/agent, separate from this durable specification.


## Office Registry Coverage

Both directions cover every added kind and all eleven normative examples through
real DI. MountView matrices include empty/one/multiple entries, duplicate entries
and array order, IPv6/nondefault ports, exact Code lengths, missing/extra/hidden/
symbol fields, getters/hooks, holes and prototype-pollution attempts. No authority
or state-transition oracle is inferred from valid DTOs. Independent lexical token
counting plus Raw checks exact byte/depth/token boundaries for nested output.
Schema-driven integration reads committed $defs and recursively exercises required
fields, scalar references and closed objects; URL canonicality and Digest pad bits
are additional normative prose checks. Existing artifact hashes remain asserted.
The packed consumer exercises all eleven kinds, a nonempty ordered Registry with
duplicates, exact nested ceilings, private-path restrictions and NodeNext kind
narrowing after decoder-union widening, on the current runtime and optional floor.
