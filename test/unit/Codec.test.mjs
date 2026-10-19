import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../Composition.mjs';
import {examples, kinds, limits, bytes, jsonLimits} from '../Fixtures.mjs';

const setup = async (raw, communication) => compose({substitutions: [
    ['Pde_Wire_Internal_Raw$', raw], ['Pde_Wire_Internal_Communication', communication],
]});
test('decoder invokes the substituted Raw once with original input, then validates its complete result', async () => {
    const input = {bytes: bytes('not actually parsed by the fake'), limits};
    const parsed = {extension: 'retained by Raw'};
    const result = Object.freeze({...examples['channel.hello']});
    const calls = [];
    const c = await setup({parse: (value, fields, integersOnly) => {
        assert.deepEqual(fields, []); assert.equal(integersOnly, true); calls.push(['raw', value]); return parsed;
    }}, {
        validate: value => {calls.push(['validate', value]); return result;},
    });
    const decode = await c.get('Pde_Wire_Codec__decodeCommunication$');
    assert.equal(decode(input), result);
    assert.deepEqual(calls, [['raw', input], ['validate', parsed]]);
    assert.equal(calls[0][1], input);
    assert.equal(calls[1][1], parsed);
});
for (const code of ['INVALID_INPUT', 'MALFORMED', 'LIMIT_EXCEEDED']) {
    test(`decoder preserves ${code} Raw failure and never calls validation`, async () => {
        let calls = 0;
        const error = Object.assign(new Error('bounded'), {code});
        const c = await setup({parse: () => {calls++; throw error;}}, {validate: () => assert.fail('validation after Raw failure')});
        const decode = await c.get('Pde_Wire_Codec__decodeCommunication$');
        assert.throws(() => decode({bytes: bytes('{}'), limits}), value => value === error);
        assert.equal(calls, 1);
    });
}
test('encoder validates before serialization and never calls Raw or mutates input', async () => {
    const calls = [];
    const c = await setup({parse: () => assert.fail('encoder must not reparse')}, {
        readLimits: value => {assert.equal(value, limits); return limits;},
        validate: (value, ceilings) => {assert.equal(ceilings, limits); calls.push(value); return Object.freeze(Object.assign(Object.create(null), value));},
    });
    const encode = await c.get('Pde_Wire_Codec__encodeCommunication$');
    for (const kind of kinds) {
        const message = Object.freeze({...examples[kind]});
        const output = encode({message, limits});
        assert(output instanceof Uint8Array);
        assert.deepEqual(JSON.parse(new TextDecoder().decode(output)), message);
        assert.equal(calls.at(-1), message);
        assert(Object.isFrozen(message));
    }
});
test('encoder rejects local wrapper accessors without invoking them', async () => {
    const c = await setup({}, {validate: () => assert.fail(), readLimits: () => assert.fail()});
    const encode = await c.get('Pde_Wire_Codec__encodeCommunication$');
    let reads = 0;
    for (const input of [undefined, null, 1, [], {}, {message: {}},
        {get message() {reads++; return {};}, limits}, {message: {}, get limits() {reads++; return limits;}}]) {
        assert.throws(() => encode(input), {code: 'INVALID_INPUT'});
    }
    assert.equal(reads, 0);
});
test('encoder passes explicit ceilings to validation and guards the final byte length', async () => {
    const c = await setup({}, {readLimits: value => value,
        validate: (value, ceilings) => {assert(ceilings); return Object.assign(Object.create(null), value);}});
    const encode = await c.get('Pde_Wire_Codec__encodeCommunication$');
    for (const kind of kinds) {
        const message = examples[kind];
        const length = bytes(JSON.stringify(message)).length;
        const exact = jsonLimits(message);
        assert.equal(encode({message, limits: exact}).length, length);
        for (const ceiling of [{...exact, maxBytes: length - 1}]) {
            assert.throws(() => encode({message, limits: ceiling}), {code: 'LIMIT_EXCEEDED'});
        }
    }
});
test('encoder preserves explicit validator errors, without encoding the rejected value', async () => {
    const error = Object.assign(new Error('bounded'), {code: 'UNSUPPORTED'});
    const c = await setup({}, {readLimits: value => value, validate: () => {throw error;}});
    const encode = await c.get('Pde_Wire_Codec__encodeCommunication$');
    assert.throws(() => encode({message: {toJSON: () => assert.fail()}, limits}), value => value === error);
});

test('Definition producer injects exactly its checker and preserves product failures', async () => {
    const input = {definition: {}, limits};
    const result = Object.freeze({definition: {}, support: 'baseline', issues: []});
    let calls = 0;
    const c = await compose({substitutions: [['Pde_Wire_Internal_Definition$', value => {
        calls++; assert.equal(value, input); return result;
    }]]});
    const producer = await c.get('Pde_Wire_Codec__checkDefinition');
    const check = await c.get('Pde_Wire_Codec__checkDefinition$');
    assert.notEqual(producer, check);
    assert.equal(check(input), result);
    assert.equal(calls, 1);
    assert.equal(await c.get('Pde_Wire_Codec__checkDefinition$'), check);
    assert.notEqual(await c.get('Pde_Wire_Codec__checkDefinition$$'), check);
    const error = Object.assign(new Error('bounded'), {code: 'MALFORMED'});
    const other = await compose({substitutions: [['Pde_Wire_Internal_Definition$', () => {throw error;}]]});
    const fail = await other.get('Pde_Wire_Codec__checkDefinition$');
    assert.throws(() => fail(input), value => value === error);
});

test('logical decode injects Raw once, selects only root protocol integers, then validates the same value', async () => {
    const input = {bytes: bytes('not parsed by double'), limits};
    const parsed = {resource: [1.5]};
    const output = Object.freeze({...examples['session.confirm']});
    const calls = [];
    const c = await compose({substitutions: [
        ['Pde_Wire_Internal_Raw$', {parse: (value, fields, integersOnly, signedFields, snapshotTimeouts) => {
            assert.equal(value, input);
            assert.deepEqual(fields, ['g1Ms', 'd2Ms', 'd3Ms', 'g4Ms', 'startMs', 'timeoutMs', 'timeMs']);
            assert.equal(integersOnly, false);
            assert.deepEqual(signedFields, ['lv']);
            assert.equal(snapshotTimeouts, true);
            calls.push('raw'); return parsed;
        }}], ['Pde_Wire_Internal_Logical$', {validate: value => {
            assert.equal(value, parsed); calls.push('logical'); return output;
        }}],
    ]});
    const decode = await c.get('Pde_Wire_Codec__decodeLogical$');
    assert.equal(decode(input), output);
    assert.deepEqual(calls, ['raw', 'logical']);
});
test('logical decode preserves Raw failures and stops before structural validation', async () => {
    for (const code of ['INVALID_INPUT', 'MALFORMED', 'LIMIT_EXCEEDED']) {
        const error = Object.assign(new Error('bounded'), {code});
        let calls = 0;
        const c = await compose({substitutions: [
            ['Pde_Wire_Internal_Raw$', {parse: () => {calls++; throw error;}}],
            ['Pde_Wire_Internal_Logical$', {validate: () => assert.fail()}],
        ]});
        const decode = await c.get('Pde_Wire_Codec__decodeLogical$');
        assert.throws(() => decode({bytes: bytes('{}'), limits}), value => value === error);
        assert.equal(calls, 1);
    }
});
test('logical encode checks wrapper descriptors and injected ceilings before serializing the validated result', async () => {
    const message = {toJSON() {assert.fail('caller serialization');}};
    const data = Object.freeze({...examples['session.confirm']});
    const calls = [];
    const c = await compose({substitutions: [
        ['Pde_Wire_Internal_Raw$', {parse: () => assert.fail('no reparse')}],
        ['Pde_Wire_Internal_Logical$', {
            readLimits: value => {assert.equal(value, limits); calls.push('limits'); return limits;},
            validate: (value, ceilings) => {assert.equal(value, message); assert.equal(ceilings, limits); calls.push('validate'); return data;},
        }],
    ]});
    const encode = await c.get('Pde_Wire_Codec__encodeLogical$');
    let reads = 0;
    for (const input of [null, [], {}, {message}, {message, get limits() {reads++;}}, {get message() {reads++;}, limits}]) {
        assert.throws(() => encode(input), {code: 'INVALID_INPUT'});
    }
    assert.equal(reads, 0);
    assert.deepEqual(calls, []);
    assert.deepEqual(JSON.parse(new TextDecoder().decode(encode({message, limits}))), data);
    assert.deepEqual(calls, ['limits', 'validate']);
});
test('logical encode preserves validator failures and guards final encoded bytes', async () => {
    const error = Object.assign(new Error('bounded'), {code: 'UNSUPPORTED'});
    const c = await compose({substitutions: [['Pde_Wire_Internal_Logical$', {
        readLimits: value => value, validate: () => {throw error;},
    }]]});
    const encode = await c.get('Pde_Wire_Codec__encodeLogical$');
    assert.throws(() => encode({message: {}, limits}), value => value === error);
    const other = await compose({substitutions: [['Pde_Wire_Internal_Logical$', {
        readLimits: value => value, validate: () => examples['session.confirm'],
    }]]});
    const bounded = await other.get('Pde_Wire_Codec__encodeLogical$');
    assert.throws(() => bounded({message: {}, limits: {...limits, maxBytes: 1}}), {code: 'LIMIT_EXCEEDED'});
});
