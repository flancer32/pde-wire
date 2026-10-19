import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../../Composition.mjs';
import {jsonLimits} from '../../Fixtures.mjs';

const limits = {maxBytes: 1000000, maxDepth: 20000, maxTokens: 1000000};
const make = () => ({format: 'urn:pde:definition:json-schema:1',
    document: {description: 'Read', input: {type: 'object'}}});
const setup = async (schema = () => {}) => {
    const c = await compose({substitutions: [['npm:ajv-formats__default', {get: () => value => /^[a-z][a-z0-9+.-]*:.+$/i.test(value)}],['Pde_Wire_Internal_Schema$', schema],
        ['Pde_Wire_Internal_Communication', {readLimits: value => {
            for (const key of ['maxBytes', 'maxDepth', 'maxTokens']) {
                if (!Number.isSafeInteger(value?.[key]) || value[key] <= 0) {
                    throw Object.assign(new Error('limits'), {code: 'INVALID_INPUT'});
                }
            }
            return value;
        }}]]});
    return c.get('Pde_Wire_Internal_Definition$');
};

test('Definition checks baseline fields, preserves extensions and only delegates actual schemas', async () => {
    const calls = [];
    const check = await setup((schema, issues) => {calls.push(schema); issues.add('VOCABULARY_UNSUPPORTED');});
    const definition = make();
    definition.document.output = {type: 'array', items: {type: 'integer'}};
    definition.document.constraints = ['Second', 'First'];
    definition.document.annotations = {unknown: {nested: [2, 1]}};
    definition.document['x-policy'] = {nested: [false, null, 'é😀\n\u0001"\\']};
    const before = JSON.stringify(definition);
    const result = check({definition, limits});
    assert.equal(calls.length, 2);
    assert.deepEqual(JSON.parse(JSON.stringify(result.definition)), definition);
    assert.notEqual(result.definition, definition);
    assert.notEqual(result.definition.document.input, definition.document.input);
    assert.equal(JSON.stringify(definition), before);
    assert.equal(result.support, 'translator-required');
    assert.deepEqual(result.issues, ['EXTENSION_REVIEW_REQUIRED', 'VOCABULARY_UNSUPPORTED']);
    const pending = [result];
    while (pending.length) {
        const value = pending.pop();
        if (value && typeof value === 'object') { assert(Object.isFrozen(value)); pending.push(...Object.values(value)); }
    }
    definition.document.annotations.unknown.nested.push(3);
    assert.deepEqual(result.definition.document.annotations.unknown.nested, [2, 1]);
});

test('other formats preserve arbitrary JSON values without invoking the schema checker', async () => {
    const check = await setup(() => assert.fail('foreign format interpreted'));
    for (const document of [null, false, 0.5, 'data', [], {nested: [3, 1]}]) {
        const result = check({definition: {format: 'urn:example:other:1', document}, limits});
        assert.equal(result.support, 'translator-required');
        assert.deepEqual(result.issues, ['FORMAT_UNSUPPORTED']);
        assert.deepEqual(JSON.parse(JSON.stringify(result.definition.document)), document);
    }
});

const malformed = [
    undefined, null, [], {}, {format: 'urn:example:x'}, {document: {}},
    {format: 'relative', document: {}}, {format: '', document: {}},
    {...make(), extra: true}, {...make(), document: []},
    {...make(), document: {description: '', input: {type: 'object'}}},
    {...make(), document: {description: 'x'}},
    {...make(), document: {description: 'x', input: true}},
    {...make(), document: {description: 'x', input: {type: ['object']}}},
    {...make(), document: {...make().document, output: false}},
    {...make(), document: {...make().document, annotations: []}},
    {...make(), document: {...make().document, constraints: ['']}},
    {...make(), document: {...make().document, constraints: [1]}},
];
for (const [index, definition] of malformed.entries()) test(`reject malformed Definition ${index}`, async () => {
    const check = await setup(() => assert.fail('malformed wrapper delegated'));
    assert.throws(() => check({definition, limits}), {code: 'MALFORMED'});
});

test('rejects accessors, hooks, prototypes, cycles and non-I-JSON without running caller code', async () => {
    const check = await setup();
    let reads = 0;
    const accessor = {get secret() {reads++; return 'secret';}};
    const hook = {toJSON() {reads++; return {};}};
    const cycle = {}; cycle.self = cycle;
    const array = []; array.push(array);
    const hidden = {}; Object.defineProperty(hidden, 'secret', {value: 1});
    const symbol = {[Symbol('secret')]: 1};
    const customArray = []; Object.setPrototypeOf(customArray, null);
    for (const value of [accessor, hook, cycle, array, hidden, symbol, new Date(), new Number(1),
        Object.create({inherited: 1}), customArray, [undefined], Array(1), undefined, 1n,
        NaN, Infinity, 9007199254740992, '\ud800', {'\udfff': 1}]) {
        const definition = {format: 'urn:example:other:1', document: value};
        assert.throws(() => check({definition, limits}), {code: 'MALFORMED'});
    }
    for (const input of [null, undefined, {}, {definition: make()},
        {get definition() {reads++;}, limits}, {definition: make(), get limits() {reads++;}}]) {
        assert.throws(() => check(input), {code: 'INVALID_INPUT'});
    }
    assert.equal(reads, 0);
});

test('exact independent lexical ceilings, shared values and own special keys', async () => {
    const check = await setup();
    const shared = {ordered: [2, 1], text: 'é😀\n\u0001"\\'};
    const definition = {format: 'urn:example:other:1', document: JSON.parse('{"__proto__":{"safe":true},"constructor":3}')};
    definition.document.a = shared; definition.document.b = shared;
    const exact = jsonLimits(definition);
    const result = check({definition, limits: exact});
    assert.equal(result.definition.document.__proto__.safe, true);
    assert.notEqual(result.definition.document.a, result.definition.document.b);
    for (const key of Object.keys(exact)) {
        assert.throws(() => check({definition, limits: {...exact, [key]: exact[key] - 1}}), {code: 'LIMIT_EXCEEDED'});
    }
});

test('iterative copying supports deep metadata and rejects depth/size/work ceilings', async () => {
    const check = await setup();
    const document = {}; let next = document;
    for (let index = 0; index < 12000; index++) next = next.child = {};
    const definition = {format: 'urn:example:other:1', document};
    assert.equal(check({definition, limits}).support, 'translator-required');
    assert.throws(() => check({definition, limits: {...limits, maxDepth: 12001}}), {code: 'LIMIT_EXCEEDED'});
    const huge = {format: 'urn:example:x', document: Array(100000).fill(0)};
    assert.throws(() => check({definition: huge, limits: {...limits, maxTokens: 100}}), {code: 'LIMIT_EXCEEDED'});
    assert.throws(() => check({definition: {format: 'urn:example:x', document: 'x'.repeat(10000)},
        limits: {...limits, maxBytes: 100}}), {code: 'LIMIT_EXCEEDED'});
});


test('array length proves impossible ceilings before key enumeration', async (t) => {
    const check = await setup();
    // A sparse maximum-length array allocates no enormous element list. The spy is
    // test-only instrumentation of a plain array, not support for hostile Proxies.
    const document = Array(0xffffffff);
    const original = Reflect.ownKeys;
    let enumerations = 0;
    t.mock.method(Reflect, 'ownKeys', value => {
        if (value === document) { enumerations++; assert.fail('oversized array enumerated'); }
        return original(value);
    });
    const definition = {format: 'urn:example:other:1', document};
    for (const ceiling of [{maxBytes: 100}, {maxTokens: 30}]) {
        assert.throws(() => check({definition, limits: {...limits, ...ceiling}}), {code: 'LIMIT_EXCEEDED'});
    }
    assert.equal(enumerations, 0);
});

test('array/object exact ceilings preserve nested Resource data and shared accounting', async () => {
    const check = await setup();
    const shared = {text: '雪😀\n\u0001"\\', numbers: [0, -0, 0.5, 1e-7, Number.MAX_SAFE_INTEGER]};
    for (const document of [[], [0], [0, 0], [shared, [null, true, shared]],
        Object.fromEntries(Array.from({length: 100}, (_, index) => [`p${index}`, [0, shared]]))]) {
        const definition = {format: 'urn:example:other:1', document};
        const exact = jsonLimits(definition);
        const result = check({definition, limits: exact});
        assert.equal(JSON.stringify(result.definition), JSON.stringify(definition));
        assert(Object.isFrozen(result.definition.document));
        for (const key of Object.keys(exact)) assert.throws(() => check({definition,
            limits: {...exact, [key]: exact[key] - 1}}), {code: 'LIMIT_EXCEEDED'});
        if (Array.isArray(document) && document.length === 2 && document[0] === shared) {
            assert.notEqual(result.definition.document[0], result.definition.document[1][2]);
            assert(Object.isFrozen(result.definition.document[1][2].numbers));
        }
    }
});

test('feasible sparse/decorated/accessor arrays reject and nested arrays obey depth', async () => {
    const check = await setup();
    let reads = 0;
    const accessor = [0]; Object.defineProperty(accessor, '0', {get() {reads++; return 0;}});
    const hidden = [0]; Object.defineProperty(hidden, '0', {enumerable: false});
    for (const document of [Array(2), Object.assign([0], {extra: true}), accessor, hidden]) {
        assert.throws(() => check({definition: {format: 'urn:example:x', document}, limits}), {code: 'MALFORMED'});
    }
    assert.equal(reads, 0);
    const definition = {format: 'urn:example:x', document: [[[[0]]]]};
    const exact = jsonLimits(definition);
    assert(check({definition, limits: exact}));
    assert.throws(() => check({definition, limits: {...exact, maxDepth: exact.maxDepth - 1}}), {code: 'LIMIT_EXCEEDED'});
});

test('wide object lower bounds reject before reading member descriptors', async (t) => {
    const check = await setup();
    const document = Object.fromEntries(Array.from({length: 50}, (_, index) => [`p${index}`, 0]));
    const original = Object.getOwnPropertyDescriptor;
    let reads = 0;
    t.mock.method(Object, 'getOwnPropertyDescriptor', (value, key) => {
        if (value === document) reads++;
        return original(value, key);
    });
    for (const ceiling of [{maxBytes: 200}, {maxTokens: 200}]) {
        assert.throws(() => check({definition: {format: 'urn:example:x', document},
            limits: {...limits, ...ceiling}}), {code: 'LIMIT_EXCEEDED'});
    }
    assert.equal(reads, 0);
});
