# Implemented Definition Qualification

- Path: `ctx/docs/code/definition.md`
- Changed: `20261020`

## Public Contract

`@flancer32/pde-wire/codec` exports the named producer `checkDefinition`.
Inject `Pde_Wire_Codec__checkDefinition$` to obtain the synchronous callable:

```js
checkDefinition({definition, limits}); // -> DefinitionCheck
```

`OperationDefinition = {readonly format:string, readonly document:JsonValue}`.
`DefinitionCheck` is deeply readonly `{definition, support, issues}`; support is
`baseline` or `translator-required`. The complete detached, deeply frozen wrapper
is returned in either successful category. No caller data is changed, defaulted,
coerced, stripped, executed or normalized. Root package exports remain type-only.
The declaration accepts unknown Definition input because validation is the boundary.

The wrapper has exactly two own enumerable data members, format and document.
Format must satisfy the normative scheme pattern and absolute URI syntax; it is
never fetched. Document may be any I-JSON value for another format. Baseline format
`urn:pde:definition:json-schema:1` requires an object with nonempty description,
object input schema with root type object, optional object output schema, optional
array of nonempty constraints, and optional annotations object. Other document
members remain intact. Output preserves its actual schema type; omission stays
omission. Boolean subschemas work; baseline input/output roots must be objects.

## Schema Qualification and Semantic Support

Internal/Schema uses injected Ajv 8.20.0 to compile only its fixed bundled 2020-12
meta-schema graph once per product. Submitted input/output schemas are validated as
data, never compiled or used to validate Resource instances. Ajv's meta-schema mode
disables format assertions; explicit ajv-formats 3.0.1 URI/URI-reference checks
supplement core fields and vocabulary identifiers. ECMA Unicode regex syntax is
checked without evaluating patterns against Resource data. No loadSchema or fetch
hook is configured. There is no generated-validator artifact or new schema engine.

Omitted $schema means 2020-12. Explicit $schema must equal exactly
https://json-schema.org/draft/2020-12/schema and belong to a schema resource root;
a foreign dialect is MALFORMED, matching the normative wrapper restriction and
unsupported-dialect fixture. Meta-schema validation includes nested applicators,
unevaluated/content schemas and keyword value types. Reserved legacy keywords
receive the constraints present in the official meta-schema. Known non-baseline
assertions such as nullable/discriminator and legacy recursive semantics require
translation; arbitrary unknown keywords are retained as annotations, not presumed
assertions. Required unknown vocabularies are explicitly reported, including
format-assertion; optional unknown vocabularies do not imply assertion support.

An iterative pass resolves fragment JSON Pointers, percent encoding, anchors and
dynamic-anchor declarations within each input/output document. Embedded $id resource
boundaries use Ajv's configured maintained URI resolver; duplicate resolved resource
identifiers and ambiguous anchors reject. Input and output never resolve into each
other. Only vocabulary-defined subschema positions qualify as baseline targets:
$defs, standard applicator maps/lists/single schemas, supported legacy locations,
and anchors declared at recognized schema positions. Pointer traversal tracks these
positions independently of target object shape, including boolean subschemas.
Reference cycles do not cause traversal recursion. A valid
reference is not evidence of finite or satisfiable instance evaluation.

Non-fragment references, including relative/cross-document/absolute references,
return REFERENCE_UNSUPPORTED without loading anything. Invalid fragment syntax,
missing targets and invalid/nonschema targets are MALFORMED. A target object or
boolean outside recognized schema positions is meta-checked; if valid, the complete
Definition returns translator-required with REFERENCE_UNSUPPORTED. This includes
unknown-keyword structures, annotation data (default/examples/enum), and schema-map
containers themselves. Unknown structures do not acquire schema identifiers or
anchors through references. Unknown keywords without such references remain annotations.

Within each input/output Schema qualification call, successful meta-validation is
memoized by target identity in a local Set. Repeated pointers to the same target
therefore do not repeat its full meta-validation. Different target objects remain
independent, malformed targets still abort, and support/issues are unchanged.
Nothing survives a qualification call or crosses between Definitions. The original
data is never sorted, rewritten or stored in a product/global cache.

Pointers crossing an embedded $id boundary also return REFERENCE_UNSUPPORTED,
including a pointer ending at that embedded resource root. Fragments originating
inside an embedded resource resolve against its own root/anchors normally. Nonfragment
canonical references to embedded resources retain the PDE fragment-only restriction;
being bundled does not widen the public reference policy. Missing/invalid targets
still reject before an unsupported qualification is returned.

This is a conservative PDE interoperability policy, not a claim that general JSON
Schema requires rejection. [Core 9.4.2](https://json-schema.org/draft/2020-12/draft-bhutton-json-schema-01#section-9.4.2)
describes unknown/nonschema locations as undefined or implementation-specific;
[Core 9.2.1](https://json-schema.org/draft/2020-12/draft-bhutton-json-schema-01#section-9.2.1)
permits declining noncanonical cross-resource pointers. Resource identity and anchor
scope follow [Core 8.2](https://json-schema.org/draft/2020-12/draft-bhutton-json-schema-01#section-8.2).
The checker does not inline, rewrite or simplify references or nested schemas.

Issues are sorted, deduplicated stable identifiers with no source text:

| Issue | Meaning |
| --- | --- |
| FORMAT_UNSUPPORTED | Complete foreign-format Definition needs a translator. |
| VOCABULARY_UNSUPPORTED | Required vocabulary is outside the baseline implemented vocabulary inventory. |
| ASSERTION_UNSUPPORTED | Explicit known non-baseline assertion semantics require interpretation. |
| REFERENCE_UNSUPPORTED | Nonfragment, ambiguous/non-schema-position, or noncanonical cross-resource reference semantics need translation. |
| EXTENSION_REVIEW_REQUIRED | Unknown document members require semantic review. |

DIALECT_UNSUPPORTED is not an output issue: explicit foreign baseline dialects reject
as MALFORMED, so no unused issue variant is published.

Every unknown document member is conservatively reported for review. Unknown
annotations/hints remain intact without projection certification. Human-readable
constraints retain their original order and remain adapter/host obligations.
`baseline` means this schema qualification found no additional unsupported semantics;
it does not certify faithful MCP projection, satisfiability, authorization, actual
argument/result validity, authenticated storage or complete D01 conformance.

## Ownership, Ceilings and Errors

Internal/Definition delegates to the shared Internal/Json iterative descriptor-only copy, rejecting cycles,
accessors, hooks, unsupported prototypes, sparse/decorated arrays, symbols,
nonenumerable members, unsafe integers, nonfinite numbers and malformed Unicode.
Null-prototype records and own __proto__/constructor keys are preserved safely.
Shared acyclic source subtrees are copied independently. Hostile Proxies and modified
intrinsics remain outside the existing trusted in-process caller model.

Required Limits use the existing positive safe maxBytes/maxDepth/maxTokens fields.
Bytes are the exact compact JSON UTF-8 serialization size; tokens and container
depth follow Raw's lexical definitions. Equality passes. Before enumerating array
keys, its own data length proves minimum bytes/tokens: 2n+1 for nonempty arrays,
2 for empty arrays. After ordinary object own-key enumeration, counts prove minimum
5n+1 bytes and 4n+1 tokens (2 for empty objects), before allocating output/child tasks
or inspecting member descriptors. Division against remaining safe-integer budgets
avoids overflow. These are conservative lower bounds; exact existing lexical charges
still decide acceptance. Feasible arrays still undergo hole/decoration/descriptor checks.
Ceilings may precede malformed-data errors on impossible structures. Object key
enumeration itself remains a standard allocation; there is no total-heap guarantee.
The checker does not serialize caller objects or invoke toJSON. Meta-validation
work is bounded by host input ceilings, not a wall-time guarantee. Ajv's recursive
meta-validator can reach the runtime stack ceiling on deeply nested schemas; this
returns LIMIT_EXCEEDED, even when the host permits that structural depth. Iterative
unknown metadata copying supports much greater depth. Hosts should select practical
ceilings; no new universal protocol maximum is imposed.

INVALID_INPUT denotes invalid call/limits descriptors; MALFORMED denotes invalid
I-JSON, wrapper, baseline or schema/reference data; LIMIT_EXCEEDED denotes a resource
ceiling. Unsupported valid data returns translator-required rather than throwing
UNSUPPORTED. Fixed bounded errors contain no submitted content, native cause,
validation paths or Ajv internals. Fail-fast precedence may report a ceiling first.


## Snapshot Reuse

The private named qualify producer injects Schema$ and URI formats, accepting only
trusted detached I-JSON from an owning boundary. The public Definition$ product first
detaches through Internal/Json, then qualifies once. Logical Snapshot publication
detaches the entire message once, then uses the same qualifier once per Operation.
It preserves translator-required Definitions without treating projection support as
Snapshot validity. The public checkDefinition API and its support/issues are unchanged.
