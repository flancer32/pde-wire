import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../Composition.mjs';
import {examples} from '../Fixtures.mjs';

const limits = {maxBytes: 100000, maxDepth: 40, maxTokens: 10000};
const dialect = 'https://json-schema.org/draft/2020-12/schema';
const core = 'https://json-schema.org/draft/2020-12/vocab/core';
const validation = 'https://json-schema.org/draft/2020-12/vocab/validation';
const container = await compose();
const check = await container.get('Pde_Wire_Codec__checkDefinition$');
const encode = await container.get('Pde_Wire_Codec__encodeLogical$');
const decode = await container.get('Pde_Wire_Codec__decodeLogical$');
const bytes = value => new TextEncoder().encode(JSON.stringify(value));
const plain = value => JSON.parse(JSON.stringify(value));
const definitionFor = (field, schema) => ({format: 'urn:pde:definition:json-schema:1',
    document: {description: 'Vocabulary placement', input: {type: 'object'}, [field]: {type: 'object', ...schema}}});
const snapshotFor = definition => {
    const message = structuredClone(examples['snapshot.publish']);
    message.snapshot.operations = [{code: 'read', definition}];
    return message;
};
const malformed = run => assert.throws(run, error => {
    assert.equal(error.code, 'MALFORMED');
    assert.equal(error.message, 'Wire Definition schema: MALFORMED');
    assert.equal(Object.hasOwn(error, 'cause'), false);
    assert.deepEqual(Object.keys(error), ['code']);
    return true;
});

// Independent inventory of the existing recognized schema positions, including
// reserved legacy positions and contentSchema. Do not traverse arbitrary JSON.
const positions = [
    ...['$defs', 'definitions', 'properties', 'patternProperties', 'dependentSchemas', 'dependencies']
        .map(key => [key, child => ({[key]: {x: child}})]),
    ...['allOf', 'anyOf', 'oneOf', 'prefixItems'].map(key => [key, child => ({[key]: [child]})]),
    ...['additionalProperties', 'unevaluatedProperties', 'propertyNames', 'contains',
        'items', 'unevaluatedItems', 'not', 'if', 'then', 'else', 'contentSchema']
        .map(key => [key, child => ({[key]: child})]),
];

for (const [name, wrap] of positions) for (const field of ['input', 'output']) for (const required of [true, false]) {
    test(`vocabulary placement rejects ${field}/${name}/${required} through all public paths`, () => {
        const definition = definitionFor(field, wrap({$vocabulary: {[validation]: required}}));
        malformed(() => check({definition, limits}));
        const message = snapshotFor(definition);
        malformed(() => encode({message, limits}));
        malformed(() => decode({bytes: bytes(message), limits}));
    });
}

for (const field of ['input', 'output']) {
    test(`empty/unknown vocabularies and anchors cannot bypass ${field} placement`, () => {
        for (const child of [{$vocabulary: {}}, {$vocabulary: {'urn:unknown:required': true}},
            {$anchor: 'local', $vocabulary: {[validation]: false}},
            {$dynamicAnchor: 'local', $vocabulary: {[validation]: true}}]) {
            malformed(() => check({definition: definitionFor(field, {properties: {x: child}}), limits}));
        }
    });

    // Core 4.3.5 / 8.2.1 / 9.3: embedded resources are processed independently,
    // just as when extracted into standalone documents; $anchor is not a boundary.
    for (const id of [null, 'https://example.invalid/embedded', 'embedded']) {
        test(`vocabulary support at ${field} resource root ${id ?? 'document'} is preserved`, () => {
            for (const required of [true, false]) for (const name of [validation, 'urn:unknown:vocabulary',
                'https://json-schema.org/draft/2020-12/vocab/format-assertion']) {
                const resource = {$vocabulary: {[core]: true, [name]: required},
                    ...(required ? {$schema: dialect} : {}),
                    ...(id === null ? {} : {$id: id}),
                    $anchor: 'local', $ref: '#local'};
                const schema = id === null ? resource : {$defs: {embedded: resource}};
                const definition = definitionFor(field, schema);
                const before = JSON.stringify(definition);
                const result = check({definition, limits});
                const issues = !required || name === validation ? [] : name.endsWith('/format-assertion') ?
                    ['ASSERTION_UNSUPPORTED', 'VOCABULARY_UNSUPPORTED'] : ['VOCABULARY_UNSUPPORTED'];
                assert.deepEqual(result.issues, issues);
                assert.equal(result.support, issues.length ? 'translator-required' : 'baseline');
                assert.equal(JSON.stringify(result.definition), before);
                const message = snapshotFor(definition);
                assert.deepEqual(plain(decode({bytes: encode({message, limits}), limits})), message);
                assert.equal(JSON.stringify(definition), before);
            }
        });
    }

    test(`vocabulary placement follows nested ${field} resource boundaries`, () => {
        const child = {$vocabulary: {[core]: true, [validation]: true}};
        const resource = {$id: 'embedded', $schema: dialect, properties: {x: child}};
        const definition = () => definitionFor(field, {$defs: {embedded: resource}});
        malformed(() => check({definition: definition(), limits}));
        child.$id = 'inner';
        assert.equal(check({definition: definition(), limits}).support, 'baseline');
        delete child.$id;
        // A parent $id never makes its ordinary descendants resource roots.
        const message = snapshotFor(definition());
        malformed(() => encode({message, limits}));
        malformed(() => decode({bytes: bytes(message), limits}));
    });

    test(`vocabulary text remains opaque in ${field} annotation and extension data`, () => {
        const opaque = {$vocabulary: {'not a vocabulary URI': 'not a boolean'},
            $id: 'not a URI', properties: {x: {$vocabulary: null}}};
        const definition = definitionFor(field, {default: opaque, examples: [opaque],
            const: opaque, enum: [opaque], 'x-extension': {allOf: [opaque]}});
        definition.document.annotations = {schema: opaque};
        const result = check({definition, limits});
        assert.equal(result.support, 'baseline');
        assert.deepEqual(plain(result.definition), definition);
        assert.notEqual(result.definition.document[field].default, opaque);
        assert(Object.isFrozen(result.definition.document[field].default));
        const message = snapshotFor(definition);
        assert.deepEqual(plain(decode({bytes: encode({message, limits}), limits})), message);
    });
}

for (const [name, message] of [['decodeCommunication', examples['channel.hello']],
    ['decodeLogical', examples['session.confirm']]]) {
    const product = await container.get(`Pde_Wire_Codec__${name}$`);
    const encoded = bytes(message);
    const invalid = run => assert.throws(run, error => {
        assert.equal(Object.getPrototypeOf(error), Error.prototype);
        assert.equal(error.code, 'INVALID_INPUT');
        assert.equal(error.message, 'Wire raw JSON: INVALID_INPUT');
        assert.equal(Object.hasOwn(error, 'cause'), false);
        assert.deepEqual(Object.keys(error), ['code']);
        return true;
    });

    test(`${name} normalizes forged and unsupported byte views without hooks`, () => {
        let calls = 0;
        const hook = () => {calls++; throw new Error('private caller data');};
        const forged = Object.create(Uint8Array.prototype);
        for (const key of ['buffer', 'byteOffset', 'byteLength', Symbol.toStringTag, Symbol.toPrimitive]) {
            Object.defineProperty(forged, key, {get: hook});
        }
        forged.valueOf = hook;
        forged.toString = hook;
        const detached = encoded.slice();
        structuredClone(detached.buffer, {transfer: [detached.buffer]});
        const detachedSubview = encoded.slice().subarray(1);
        structuredClone(detachedSubview.buffer, {transfer: [detachedSubview.buffer]});
        for (const view of [Object.create(Uint8Array.prototype), forged, detached, detachedSubview,
            new Uint8Array(new SharedArrayBuffer(encoded.length)),
            new Uint8Array(new ArrayBuffer(encoded.length, {maxByteLength: encoded.length + 1})),
            Buffer.from(encoded), new (class extends Uint8Array {})(encoded),
            new DataView(encoded.buffer), new Uint8ClampedArray(encoded), new Int8Array(encoded),
            {valueOf: hook, toString: hook, [Symbol.toPrimitive]: hook}]) {
            invalid(() => product({bytes: view, limits}));
        }
        assert.equal(calls, 0);
    });

    test(`${name} accepts genuine views and subarrays using intrinsic accessors`, () => {
        let calls = 0;
        const hook = () => {calls++; throw new Error('private caller data');};
        const padded = new Uint8Array(encoded.length + 2);
        padded.fill(255);
        padded.set(encoded, 1);
        for (const view of [encoded.slice(), padded.subarray(1, -1), new Uint8Array(padded.buffer, 1, encoded.length)]) {
            const before = view.slice();
            for (const key of ['buffer', 'byteOffset', 'byteLength', 'length', Symbol.toStringTag, Symbol.toPrimitive]) {
                Object.defineProperty(view, key, {get: hook});
            }
            Object.defineProperty(padded.buffer, 'resizable', {get: hook, configurable: true});
            assert.deepEqual(plain(product({bytes: view, limits})), message);
            assert.deepEqual(new Uint8Array(before), new Uint8Array([...view]));
        }
        assert.equal(calls, 0);
    });
}
