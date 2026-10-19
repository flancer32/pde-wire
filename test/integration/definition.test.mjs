import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compose} from '../Composition.mjs';
import {jsonLimits} from '../Fixtures.mjs';

const limits = {maxBytes: 2000000, maxDepth: 20000, maxTokens: 1000000};
const make = (input = {type: 'object'}, extra = {}) => ({format: 'urn:pde:definition:json-schema:1',
    document: {description: 'Read', input, ...extra}});
const c = await compose();
const check = await c.get('Pde_Wire_Codec__checkDefinition$');
const vectors = JSON.parse(await fs.readFile(new URL('../fixtures/wire-v1/definition-vectors.json', import.meta.url)));
const failures = new Set(['missing-description', 'missing-input', 'empty-description', 'invalid-schema',
    'unsupported-dialect', 'unresolved-local-ref', 'nonobject-input', 'invalid-constraints']);
const issuesById = {'other-format': ['FORMAT_UNSUPPORTED'], 'external-ref': ['REFERENCE_UNSUPPORTED'],
    'unknown-vocabulary': ['VOCABULARY_UNSUPPORTED'], 'semantic-extension': ['EXTENSION_REVIEW_REQUIRED']};
assert.equal(vectors.cases.length, 16);
for (const vector of vectors.cases) test(`Definition vector ${vector.id}: shape=${vector.shape}, project=${vector.project}`, () => {
    const run = () => check({definition: vector.definition, limits});
    if (failures.has(vector.id)) assert.throws(run, {code: 'MALFORMED'});
    else {
        const result = run();
        assert.deepEqual(JSON.parse(JSON.stringify(result.definition)), vector.definition);
        assert.deepEqual(result.issues, issuesById[vector.id] ?? []);
        assert.equal(result.support, result.issues.length ? 'translator-required' : 'baseline');
        // project is an adapter boundary, not checkDefinition's acceptance predicate.
        if (vector.id === 'unsupported-output-projection') assert.equal(result.definition.document.output.type, 'array');
    }
});

test('normative Definition vectors retain complete exact source bytes and provenance', async () => {
    const manifest = JSON.parse(await fs.readFile(new URL('../../resources/wire-v1/source.json', import.meta.url)));
    const entry = manifest.find(item => item.destination === 'test/fixtures/wire-v1/definition-vectors.json');
    assert.equal(entry.commit, '5f7dc8d51309eee92310883ad39f1bf4b96e566d');
    assert.equal(entry.path, 'skills/pde-skill/references/protocols/wire-v1/definition-vectors.json');
    assert.equal(entry.license, 'Apache-2.0');
    assert.equal(entry.sha256, 'e8a0deb413945b06f8e4f46ea95cab96cfc3356738d64478d44cb972ed045ca4');
    assert.equal(createHash('sha256').update(await fs.readFile(new URL('../fixtures/wire-v1/definition-vectors.json', import.meta.url))).digest('hex'), entry.sha256);
});

const invalid = [
    {required: 'key'}, {required: ['key', 'key']}, {type: ['object', 'object']},
    {type: 'bogus'}, {minimum: '1'}, {multipleOf: 0}, {maxLength: -1}, {maxProperties: 1.5},
    {exclusiveMaximum: true}, {enum: 1}, {allOf: []}, {anyOf: [3]}, {not: null},
    {properties: {x: {minItems: -1}}}, {items: []}, {prefixItems: []}, {uniqueItems: 1},
    {dependentRequired: {x: [1]}}, {dependentSchemas: {x: 3}}, {unevaluatedItems: 1},
    {contains: []}, {minContains: -1}, {propertyNames: 'string'},
    {$defs: {x: {properties: {y: {required: false}}}}},
    {$vocabulary: {'relative': true}}, {$vocabulary: {'urn:example:vocab': 'yes'}},
    {$anchor: 'bad anchor'}, {$id: 'urn:example:foo#fragment'}, {$ref: 'not a URI'},
    {$ref: '#/%GG'}, {pattern: '['}, {patternProperties: {'[': true}},
    {$schema: 'http://json-schema.org/draft-07/schema#'},
    {properties: {x: {$schema: 'https://example.invalid/dialect'}}},
    {$ref: '#/description', description: 'not a schema'},
    {$ref: '#/$defs/missing'}, {$ref: '#/$defs/a~3b'}, {$ref: '#anchor'},
    {$defs: {a: {$anchor: 'same'}, b: {$anchor: 'same'}}},
    {$id: 'https://example.invalid/root', $defs: {a: {$id: 'child'}, b: {$id: './child'}}},
    {properties: {x: {$schema: 'https://json-schema.org/draft/2020-12/schema'}}},
];
for (const [index, schema] of invalid.entries()) test(`real Draft 2020-12 invalid schema ${index}`, () => {
    const definition = make({type: 'object', ...schema});
    assert.throws(() => check({definition, limits}), error => {
        assert.equal(error.code, 'MALFORMED');
        assert.match(error.message, /^Wire Definition(?: schema)?: MALFORMED$/);
        assert.equal(error.cause, undefined);
        return true;
    });
});

const valid = [
    {$id: 'https://example.invalid/root', $defs: {a: {$id: 'a', $anchor: 'same'}, b: {$id: 'b', $anchor: 'same'}}},
    {enum: []}, // 2020-12 recommends nonempty enum; its meta-schema permits empty arrays.
    {$schema: 'https://json-schema.org/draft/2020-12/schema'},
    {properties: {x: true, y: false}, unevaluatedProperties: false},
    {allOf: [{if: {required: ['x']}, then: {properties: {x: {type: 'string'}}}, else: true}]},
    {properties: {x: {type: 'array', prefixItems: [true, {type: 'number'}], items: false,
        contains: {const: 1}, minContains: 0, maxContains: 2, unevaluatedItems: false}}},
    {$ref: '#/$defs/a~1b~0c', $defs: {'a/b~c': {type: 'object'}}},
    {$ref: '#/$defs/%C3%A9', $defs: {'é': true}},
    {$ref: '#anchor', $defs: {value: {$anchor: 'anchor', type: 'object'}}},
    {$dynamicRef: '#node', $dynamicAnchor: 'node', properties: {child: {$dynamicRef: '#node'}}},
    {$ref: '#', properties: {child: {$ref: '#'}}},
    {$id: 'https://example.invalid/root', $defs: {child: {$id: 'child', $ref: '#', $anchor: 'local'}}},
    {$ref: '#/custom', custom: {type: 'object', $ref: '#'}},
    {$vocabulary: {'urn:example:optional': false}},
    {title: 'Title', default: {anything: [3, 2]}, examples: [{example: 1}],
        'x-comment': {not: 'not a schema'}, format: 'unknown-annotation'},
    {properties: {value: {contentEncoding: 'base64', contentMediaType: 'application/json', contentSchema: true}}},
];
for (const [index, schema] of valid.entries()) test(`real Draft 2020-12 valid schema ${index}`, () => {
    const definition = make({type: 'object', ...schema});
    const before = JSON.stringify(definition);
    const result = check({definition, limits});
    assert.equal(result.support, 'baseline');
    assert.equal(JSON.stringify(result.definition), before);
    assert.equal(JSON.stringify(definition), before);
});

for (const output of [{}, {type: 'array', items: {type: 'integer'}}, {type: 'string'},
    {type: ['null', 'number']}, {anyOf: [true, false]}]) test(`actual output type preserved: ${JSON.stringify(output)}`, () => {
    const result = check({definition: make(undefined, {output}), limits});
    assert.equal(result.support, 'baseline');
    assert.deepEqual(JSON.parse(JSON.stringify(result.definition.document.output)), output);
});

test('unsupported references and required assertions are explicit and never loaded', () => {
    for (const ref of ['https://example.invalid/schema', 'urn:example:schema', '../output',
        'file:///etc/passwd', 'data:application/json,%7B%7D', '', 'input#/$defs/x']) {
        const result = check({definition: make({type: 'object', $ref: ref}), limits});
        assert.deepEqual(result.issues, ['REFERENCE_UNSUPPORTED']);
    }
    const result = check({definition: make({type: 'object', $vocabulary: {
        'https://json-schema.org/draft/2020-12/vocab/format-assertion': true,
    }, format: 'email'}), limits});
    assert.deepEqual(result.issues, ['ASSERTION_UNSUPPORTED', 'VOCABULARY_UNSUPPORTED']);
    assert.deepEqual(check({definition: make({type: 'object', nullable: true}), limits}).issues, ['ASSERTION_UNSUPPORTED']);
});

test('reference targets at unknown locations receive real meta-validation', () => {
    assert.throws(() => check({definition: make({type: 'object', $ref: '#/custom', custom: {required: 'x'}}), limits}), {code: 'MALFORMED'});
});

test('real DI isolation and simultaneous Communication/Definition products', async () => {
    const other = await compose();
    const next = await other.get('Pde_Wire_Codec__checkDefinition$');
    assert.notEqual(next, check);
    const encode = await other.get('Pde_Wire_Codec__encodeCommunication$');
    const decode = await other.get('Pde_Wire_Codec__decodeCommunication$');
    const message = {kind: 'communication.unsupported', cv: 1, layer: 'logical', supported: [1]};
    assert.equal(decode({bytes: encode({message, limits}), limits}).kind, message.kind);
    assert.equal(next({definition: make(), limits}).support, 'baseline');
});

test('actual Definition path honors exact byte/depth/token boundaries and local limits descriptors', () => {
    const definition = make({type: 'object', properties: {x: {type: 'array', items: {type: 'string'}}}},
        {annotations: {text: 'é😀\n\u0001"\\', array: [3, 2, null]}});
    const exact = jsonLimits(definition);
    assert.equal(check({definition, limits: exact}).support, 'baseline');
    for (const key of Object.keys(exact)) assert.throws(() => check({definition,
        limits: {...exact, [key]: exact[key] - 1}}), {code: 'LIMIT_EXCEEDED'});
    let reads = 0;
    for (const invalid of [undefined, {}, {maxBytes: 0, maxTokens: 1, maxDepth: 1},
        {get maxBytes() {reads++;}, maxTokens: 1, maxDepth: 1}]) {
        assert.throws(() => check({definition, limits: invalid}), {code: 'INVALID_INPUT'});
    }
    assert.equal(reads, 0);
});

test('wide schemas and recursive references have bounded processing without compilation', () => {
    const properties = Object.fromEntries(Array.from({length: 5000}, (_, index) => [`p${index}`, {$ref: '#'}]));
    const definition = make({type: 'object', properties});
    assert.equal(check({definition, limits}).support, 'baseline');
    assert.throws(() => check({definition, limits: {...limits, maxTokens: 100}}), {code: 'LIMIT_EXCEEDED'});
    let schema = {};
    for (let index = 0; index < 6000; index++) schema = {not: schema};
    assert.throws(() => check({definition: make({type: 'object', ...schema}), limits}), {code: 'LIMIT_EXCEEDED'});
});

test('output is independently qualified and cannot reference the input schema', () => {
    assert.throws(() => check({definition: make(undefined, {output: {required: 'secret-field'}}), limits}), {code: 'MALFORMED'});
    assert.throws(() => check({definition: make({type: 'object', $defs: {value: true}},
        {output: {$ref: '#/$defs/value'}}), limits}), {code: 'MALFORMED'});
    assert.deepEqual(check({definition: make(undefined,
        {output: {$ref: 'input#/$defs/value'}}), limits}).issues, ['REFERENCE_UNSUPPORTED']);
    const result = check({definition: make(), limits});
    assert(!Object.hasOwn(result.definition.document, 'output'));
});

test('wrapper URI syntax and invalid core URI data fail without exposing the submitted source', () => {
    for (const format of ['urn:example:secret value', 'urn:example:%GG', 'urn:example:value\n']) {
        assert.throws(() => check({definition: {format, document: {}}, limits}), {code: 'MALFORMED'});
    }
    for (const $id of ['secret value', 'urn:example:%GG', 'https://[invalid-host']) {
        assert.throws(() => check({definition: make({type: 'object', $id}), limits}), {code: 'MALFORMED'});
    }
});
