import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import Ajv from 'ajv/dist/2020.js';
import {compose} from '../Composition.mjs';
import {examples, digest, bytes, jsonLimits} from '../Fixtures.mjs';
import {allLogicalKinds, additionalLogicalKinds} from '../LogicalFixtures.mjs';
const schema = JSON.parse(await fs.readFile(new URL('../../resources/wire-v1/schemas.json', import.meta.url), 'utf8'));
const ajv = new Ajv({strict: false, validateFormats: false}); ajv.addSchema(schema);
const oracle = kind => ajv.compile({$ref: `${schema.$id}#/$defs/${kind}`});
const limits = {maxBytes: 1000000, maxTokens: 1000000, maxDepth: 20000};
const plain = value => JSON.parse(JSON.stringify(value));
const setup = async () => {
    const container = await compose();
    return {container, encode: await container.get('Pde_Wire_Codec__encodeLogical$'), decode: await container.get('Pde_Wire_Codec__decodeLogical$')};
};
const frozen = value => {
    const pending = [value];
    while (pending.length) {
        const item = pending.pop();
        if (item && typeof item === 'object') {assert(Object.isFrozen(item)); pending.push(...Object.values(item));}
    }
};
const round = (c, message) => {
    const exact = jsonLimits(message);
    const before = plain(message);
    const encoded = c.encode({message, limits: exact});
    assert.equal(encoded.length, exact.maxBytes);
    const result = c.decode({bytes: encoded, limits: exact});
    assert.deepEqual(plain(result), before); assert.deepEqual(plain(message), before); frozen(result);
    for (const key of Object.keys(exact)) if (exact[key] > 1) {
        const smaller = {...exact, [key]: exact[key] - 1};
        assert.throws(() => c.encode({message, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
        assert.throws(() => c.decode({bytes: encoded, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
    }
    return result;
};
const rejects = (c, message) => {
    assert.throws(() => c.encode({message, limits}), {code: 'MALFORMED'});
    assert.throws(() => c.decode({bytes: bytes(JSON.stringify(message)), limits}), {code: 'MALFORMED'});
};
const definition = () => ({format: 'urn:pde:definition:json-schema:1', document: {
    description: 'Read', input: {type: 'object', properties: {x: {type: 'number'}}},
    output: {type: 'array', items: {type: 'number'}}, constraints: ['Second', 'First'],
    annotations: {nested: [2, 1]}, 'x-extension': {ordered: [3, 1, 2]}}});
const publish = operations => ({...examples['snapshot.publish'], snapshot: {operations}});
test('Invocation request v2 omits Gate-local timing while v1 remains closed and compatible', async () => {
    const c = await setup();
    const legacy = structuredClone(examples['invocation.request']);
    const {startMs, timeoutMs, ...rest} = legacy;
    const current = {...rest, lv:2};
    round(c, legacy);
    round(c, current);
    rejects(c, {...current, startMs});
    rejects(c, {...current, timeoutMs});
    rejects(c, {...current, lv:1});
});
for (const kind of allLogicalKinds) test(`${kind}: complete normative schema/example correspondence and exact whole-message ceilings`, async () => {
    const c = await setup(); const message = structuredClone(examples[kind]);
    assert(oracle(kind)(message));
    round(c, message);
    // The success example is illustrative unsigned JSON; Gate/none is not
    // authenticated Desk evidence. Neither this test nor Codec establishes truth.
    if (kind === 'invocation.result') {
        assert.equal(message.outcome, 'execution-success');
        assert.equal(message.evidence.origin, 'gate'); assert.equal(message.evidence.effects, 'none');
    }
});
for (const kind of additionalLogicalKinds) test(`${kind}: schema-derived required/optional/closed inventory and scalar domains`, async () => {
    const c = await setup(); const sample = examples[kind]; const spec = schema.$defs[kind];
    for (const key of spec.required) {
        const message = {...sample}; delete message[key]; assert.equal(oracle(kind)(message), false); rejects(c, message);
    }
    for (const key of Object.keys(spec.properties)) {
        const invalid = [null, false, 42, [], {}, 'invalid'].find(value => !oracle(kind)({...sample, [key]: value}));
        // Resource-owned arbitrary JSON has no wrong JSON type.
        if (invalid !== undefined) rejects(c, {...sample, [key]: invalid});
    }
    for (const key of ['extra', '__proto__', 'constructor']) {
        const message = Object.fromEntries([...Object.entries(sample), [key, true]]);
        assert.equal(oracle(kind)(message), false); rejects(c, message);
    }
    for (const seq of ['0', '18446744073709551615']) round(c, {...sample, seq});
    for (const seq of ['01', '18446744073709551616', '1\n', 1]) rejects(c, {...sample, seq});
    for (const gate of ['A'.repeat(42) + 'B', digest + '=', '']) rejects(c, {...sample, gate});
});
test('Snapshot revision nullability matrix follows the independent schema without fabricated signer context', async () => {
    const c = await setup();
    for (const view of ['current', 'accepted']) for (const revision of [null, '0', '18446744073709551615']) for (const contentHash of [null, digest]) {
        const message = {...examples['snapshot.revision'], view, revision, contentHash};
        if (oracle(message.kind)(message)) round(c, message); else rejects(c, message);
    }
    rejects(c, {...examples['snapshot.accepted'], revision: '18446744073709551616'});
});
test('Snapshot Operations preserve complete qualified baseline/foreign/translator-required Definitions and all internal ordering', async () => {
    const c = await setup();
    const check = await c.container.get('Pde_Wire_Codec__checkDefinition$');
    const baseline = definition(); delete baseline.document['x-extension'];
    assert.equal(check({definition: baseline, limits}).support, 'baseline');
    const variants = [baseline, definition(), {format: 'urn:example:native', document: {native: [2, 1], value: 0.5}},
        {...definition(), document: {...definition().document, input: {type: 'object', $ref: 'https://example.invalid/input'}}},
        {...definition(), document: {...definition().document, input: {type: 'object', $vocabulary: {'urn:example:required': true}}}}];
    round(c, publish([]));
    for (const def of variants) {
        assert(check({definition: def, limits}));
        for (const timeout of [undefined, 0, Number.MAX_SAFE_INTEGER]) {
            const operation = {code: 'read', definition: def, ...(timeout === undefined ? {} : {timeoutMs: timeout})};
            const result = round(c, publish([operation]));
            assert.equal(Object.hasOwn(result.snapshot.operations[0], 'timeoutMs'), timeout !== undefined);
            assert.notEqual(result.snapshot.operations[0].definition, def);
        }
    }
    round(c, publish(variants.map((definition, index) => ({code: 'read_' + index, definition}))));
});
test('Snapshot closed nested shapes, canonical Operation order, invalid embedded schema and Timeout domains reject', async () => {
    const c = await setup(); const op = {code: 'read', definition: definition()};
    for (const operations of [null, {}, [op, op], [{...op, code: 'z'}, {...op, code: 'a'}],
        [{...op, extra: 1}], [{definition: definition()}], [{code: 'read'}], [{...op, code: 'a\n'}],
        ...[null, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, '0'].map(timeoutMs => [{...op, timeoutMs}]),
        [{...op, definition: {...definition(), extra: true}}],
        [{...op, definition: {...definition(), document: {description: 'x', input: {type: 'object', required: 3}}}}],
        [{...op, definition: {...definition(), document: {description: '', input: {type: 'object'}}}}]]) rejects(c, publish(operations));
    rejects(c, {...publish([]), snapshot: {operations: [], extra: true}});
});
test('Invocation evidence full outcome/origin/effects/data-presence matrix: schema plus explicit Desk no-effects rule', async () => {
    const c = await setup(); const sample = examples['invocation.result'];
    for (const outcome of schema.$defs['invocation.result'].properties.outcome.enum) {
        for (const origin of schema.$defs.Evidence.properties.origin.enum) for (const effects of schema.$defs.Evidence.properties.effects.enum) {
            for (const present of [false, true]) {
                const message = {...sample, outcome, evidence: {origin, reason: '', effects}};
                delete message.data; if (present) message.data = null;
                const valid = oracle(message.kind)(message) && !(outcome === 'execution-error' && effects === 'none' && origin !== 'desk');
                if (valid) {
                    const result = round(c, message); assert.equal(Object.hasOwn(result, 'data'), present);
                } else rejects(c, message);
            }
        }
    }
});
test('Invocation arbitrary Resource JSON, fractional numbers, protocol-like keys, special own names and Operator omission survive', async () => {
    const c = await setup();
    const resource = JSON.parse('{"__proto__":{"safe":true},"constructor":3,"lv":1.5,"seq":0.25,"timeoutMs":0.75,"snapshot":{"operations":[{"timeoutMs":0.5}]}}');
    resource.ordered = [null, true, false, '雪😀\n\u0001"\\', [0.5, -0.25, 1e-7], {z: 1, a: 2}];
    for (const value of [resource, [], null, false, 0.5, '']) {
        for (const name of [undefined, '', '雪😀\n\u0001"\\']) {
            const request = {...examples['invocation.request'], arguments: value,
                operator: {id: examples['invocation.request'].operator.id, ...(name === undefined ? {} : {name})}};
            const result = round(c, request); assert.equal(Object.hasOwn(result.operator, 'name'), name !== undefined);
            round(c, {...examples['invocation.result'], data: value});
        }
    }
    const message = {...examples['invocation.request'], arguments: resource};
    const result = round(c, message); resource.__proto__.safe = false;
    assert.equal(result.arguments.__proto__.safe, true);
});
for (const kind of ['invocation.request', 'invocation.result']) test(`${kind}: Route, Operator and Evidence closed-shape failures`, async () => {
    const c = await setup(); const sample = examples[kind];
    for (const key of ['route', ...(kind === 'invocation.request' ? ['operator'] : ['evidence'])]) {
        for (const field of Object.keys(sample[key])) {
            const value = {...sample[key]}; delete value[field];
            if (field !== 'name') rejects(c, {...sample, [key]: value});
        }
        rejects(c, {...sample, [key]: {...sample[key], extra: 1}});
        for (const value of [null, [], 1, '']) rejects(c, {...sample, [key]: value});
    }
});
test('Relationship and both Observations preserve open Unicode metadata and enforce certainty/Millis', async () => {
    const c = await setup();
    for (const recognized of [false, null, 1, 'true']) rejects(c, {...examples['relationship.status'], recognized});
    for (const kind of ['gate.observation', 'desk.observation']) {
        for (const certainty of ['confirmed', 'inferred', 'unknown', 'contradictory']) for (const stage of ['', '雪😀é\n\u0000', 'unregistered-stage']) {
            for (const classification of [undefined, '', '分類😀']) for (const timeMs of [0, Number.MAX_SAFE_INTEGER]) {
                const message = {...examples[kind], certainty, stage, timeMs}; delete message.classification;
                if (classification !== undefined) message.classification = classification;
                const result = round(c, message); assert.equal(Object.hasOwn(result, 'classification'), classification !== undefined);
            }
        }
        for (const timeMs of [-1, 0.5, Number.MAX_SAFE_INTEGER + 1, '0', null]) rejects(c, {...examples[kind], timeMs});
        rejects(c, {...examples[kind], certainty: 'certain'});
    }
});
test('Raw scoped numeric evidence rejects rounded protocol integers and escaped-name bypasses without restricting Resource/Definition values', async () => {
    const c = await setup();
    const attacks = ['1.00000000000000001', '9007199254740993', '9007199254740991.1', '1e-4000', '-1', '0.5'];
    for (const [kind, key] of [['invocation.request', 'startMs'], ['invocation.request', 'timeoutMs'], ['gate.observation', 'timeMs'], ['desk.observation', 'timeMs']]) {
        for (const name of [key, '\\u' + key.charCodeAt(0).toString(16).padStart(4, '0') + key.slice(1)]) {
            for (const lexeme of attacks) {
                const message = {...examples[kind], [key]: 0};
                const text = JSON.stringify(message).replace(`"${key}":0`, `"${name}":${lexeme}`);
                assert.throws(() => c.decode({bytes: bytes(text), limits}), {code: 'MALFORMED'});
            }
        }
    }
    for (const names of [['snapshot', 'operations', 'timeoutMs'], ['snap\\u0073hot', 'operati\\u006fns', 'timeou\\u0074Ms']]) {
        for (const lexeme of attacks) {
            const message = publish([{code: 'read', definition: definition(), timeoutMs: 0}]);
            let text = JSON.stringify(message).replace('"timeoutMs":0', `"timeoutMs":${lexeme}`);
            for (const [from, to] of ['snapshot', 'operations', 'timeoutMs'].map((from, i) => [from, names[i]])) text = text.replace(`"${from}":`, `"${to}":`);
            assert.throws(() => c.decode({bytes: bytes(text), limits}), {code: 'MALFORMED'});
        }
    }
    for (const lexeme of ['1.00000000000000001', '1e-4000', '9007199254740991.1', '0.5']) {
        const resource = `{"lv":${lexeme},"timeoutMs":${lexeme},"snapshot":{"operations":[{"timeoutMs":${lexeme}}]},"nested":[[{"startMs":${lexeme}}]]}`;
        for (const [kind, field] of [['invocation.request', 'arguments'], ['invocation.result', 'data']]) {
            const text = JSON.stringify({...examples[kind], [field]: 'REPLACE'}).replace('"REPLACE"', resource);
            assert.deepEqual(plain(c.decode({bytes: bytes(text), limits})[field]), JSON.parse(resource));
        }
        const message = publish([{code: 'read', definition: {format: 'urn:example:native', document: 'REPLACE'}, timeoutMs: 0}]);
        const text = JSON.stringify(message).replace('"REPLACE"', resource);
        assert.deepEqual(plain(c.decode({bytes: bytes(text), limits}).snapshot.operations[0].definition.document), JSON.parse(resource));
    }
    // Exact integral decimal/exponent tokens are valid, including negative zero.
    for (const lexeme of ['-0', '1.0', '1e2', '9007199254740991']) {
        const text = JSON.stringify(publish([{code: 'read', definition: definition(), timeoutMs: 0}])).replace('"timeoutMs":0', `"timeoutMs":${lexeme}`);
        assert.equal(c.decode({bytes: bytes(text), limits}).snapshot.operations[0].timeoutMs, Number(lexeme));
    }
});
test('whole-message limits cover deep/wide Resource graphs, large Operation lists, Unicode and shared acyclic data', async () => {
    const c = await setup();
    let deep = 0.5; for (let i = 0; i < 200; i++) deep = [deep];
    const wide = Object.fromEntries(Array.from({length: 300}, (_, i) => [`field_${i}`, [0.5, '雪😀\n\u0001"\\'.repeat(5)]]));
    const shared = {same: [2, 1]};
    for (const arguments_ of [deep, wide, {a: shared, b: shared}, '雪😀\n\u0000"\\'.repeat(300)]) {
        const result = round(c, {...examples['invocation.request'], arguments: arguments_});
        if (arguments_?.a) assert.notEqual(result.arguments.a, result.arguments.b);
    }
    round(c, publish(Array.from({length: 200}, (_, i) => ({code: 'read_' + String(i).padStart(3, '0'),
        definition: {format: 'urn:example:native', document: [0.5, i]}}))));
});
test('unsafe caller graphs reject hooks, cycles, prototypes, Unicode and non-I-JSON without data leakage', async () => {
    const c = await setup(); let reads = 0;
    const hook = () => {reads++; throw Error('secret-payload');};
    const cycle = {}; cycle.self = cycle;
    const array = []; array.push(array);
    const shared = {x: 1};
    const hazards = [cycle, array, {get secret() {return hook();}}, {toJSON: hook}, Object.create({x: 1}),
        Object.setPrototypeOf([], null), Object.defineProperty({}, 'hidden', {value: 1}), {[Symbol('x')]: 1},
        Object.defineProperty([0], '0', {get: hook}), Array(2), Object.assign([0], {extra: 1}),
        new Date(), new Number(1), undefined, 1n, () => 1, Symbol('x'), NaN, Infinity, 9007199254740992,
        '\ud800', {'\udfff': 1}];
    for (const value of hazards) for (const message of [
        {...examples['invocation.request'], arguments: value}, {...examples['invocation.result'], data: value},
        publish([{code: 'read', definition: {format: 'urn:example:native', document: value}}])]) {
        assert.throws(() => c.encode({message, limits}), error => {
            assert.equal(error.code, 'MALFORMED'); assert(!error.message.includes('secret')); assert.equal(error.cause, undefined); return true;
        });
    }
    const result = round(c, {...examples['invocation.result'], data: {a: shared, b: shared}});
    assert.notEqual(result.data.a, shared); assert.notEqual(result.data.a, result.data.b); assert.equal(reads, 0);
});
test('complete Logical producers coexist with Communication/Definition and fresh Containers have independent products', async () => {
    const a = await setup(); const b = await setup();
    assert.notEqual(a.decode, b.decode); assert.notEqual(a.encode, b.encode);
    for (const id of ['decodeCommunication', 'encodeCommunication', 'checkDefinition']) assert.equal(typeof await a.container.get(`Pde_Wire_Codec__${id}$`), 'function');
    for (const kind of allLogicalKinds) assert.equal(round(a, examples[kind]).kind, round(b, examples[kind]).kind);
});

test('deep Resource arrays encode and decode iteratively beyond the native stringify stack', async () => {
    const c = await setup(); let arguments_ = 0.5;
    for (let i = 0; i < 12000; i++) arguments_ = [arguments_];
    const message = {...examples['invocation.request'], arguments: arguments_};
    const encoded = c.encode({message, limits});
    const result = c.decode({bytes: encoded, limits});
    let item = result.arguments;
    for (let i = 0; i < 12000; i++) {assert(Object.isFrozen(item)); item = item[0];}
    assert.equal(item, 0.5);
    assert.throws(() => c.encode({message, limits: {...limits, maxDepth: 12000}}), {code: 'LIMIT_EXCEEDED'});
});

test('Logical Resource shared JSON failures use sanitized Logical context through real DI', async () => {
    const c = await setup();
    const message = {...examples['invocation.request'], arguments: {context: 'Definition', secret: 'submitted-secret'}};
    const invalid = {...message, arguments: {context: 'Definition', secret: () => 'submitted-secret'}};
    const verify = (run, code) => assert.throws(run, error => {
        assert.equal(error.code, code);
        assert.equal(error.message, `Wire logical: ${code}`);
        assert.equal(Object.hasOwn(error, 'cause'), false);
        assert.deepEqual(Object.keys(error), ['code']);
        return true;
    });
    verify(() => c.encode({message: invalid, limits}), 'MALFORMED');
    const exact = jsonLimits(message);
    const encoded = c.encode({message, limits: exact});
    assert.deepEqual(plain(c.decode({bytes: encoded, limits: exact})), message);
    for (const key of Object.keys(exact)) {
        verify(() => c.encode({message, limits: {...exact, [key]: exact[key] - 1}}), 'LIMIT_EXCEEDED');
    }
});
