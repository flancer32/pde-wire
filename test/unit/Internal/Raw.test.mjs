import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../../Composition.mjs';

const encoder = new TextEncoder();
const limits = {maxBytes: 1_000_000, maxDepth: 100, maxTokens: 100_000};
/** @param {string} text @param {Partial<typeof limits>} [changes] */
async function parse(text, changes = {}) {
    const raw = await (await compose()).get('Pde_Wire_Internal_Raw$');
    return raw.parse({bytes: encoder.encode(text), limits: {...limits, ...changes}});
}
/** @param {string} text @param {string} [code] @param {Partial<typeof limits>} [changes] */
async function rejects(text, code = 'MALFORMED', changes = {}) {
    await assert.rejects(parse(text, changes), {code, message: `Wire raw JSON: ${code}`});
}

for (const text of [
    'null', 'true', 'false', '""', '"雪😀é"', '"\\uD83D\\uDE00"',
    '0', '-0', '1.25', '-12.75', '1e-7', '5e-324', '1e-4000',
    '9007199254740991', '-9007199254740991', '90071992547409910e-1',
    '9007199254740991.000', '9007199254740990.5', '9007199254740991.1',
    '[]', '{}', '[{},[],[null,true,1]]',
    '{"a":[{"b":"c"}],"extension":{"customAttribute":true}}',
    '{"a\\\"b":1,"a\\\\b":2,"\\u0000":3}',
    '{"kind":"unknown","cv":999,"lv":null,"authority":false,"Permission":[]}',
    '{"é":1,"e\\u0301":2}', '[{"a":1},{"a":2}]',
]) {
    test(`accept ${text}`, async () => assert.deepEqual(await parse(text), JSON.parse(text)));
}
for (const text of [
    '', ' ', 'undefined', 'NaN', 'Infinity', '+1', '01', '-01', '1.', '.1', '1e', '1e+',
    'true false', 'nullx', '[1,]', '{"a":1,}', '/*x*/null', '//x\nnull',
    '[}', '{]', '{', ']', '"unterminated', '"\\x00"', '"\\uZZZZ"', '"raw\nline"',
    '{"a" 1}', '{"a":1 "b":2}', '{a:1}', '[1 2]', '[,]', '"\\"',
    '{"a":1,"a":2}', '{"lv":1,"l\\u0076":2}',
    '{"outer":[{"inner":{"x":1,"x":2}}]}', '{"\\uD83D\\uDE00":1,"😀":2}',
    '"\\ud800"', '"\\udfff"', '"\\ud800x"', '"\\ud800\\ud800"', '{"\\udfff":0}',
    '9007199254740992', '9007199254740993', '-9007199254740993',
    '9007199254740993.0', '90071992547409930e-1', '9.007199254740993e15',
    '9007199254740991.5', '1e309', '-1e309', '1e100',
]) {
    test(`reject ${JSON.stringify(text)}`, async () => rejects(text));
}

test('exact byte, depth and lexical token boundaries', async () => {
    const text = '{"a":[true,null]}'; // { string : [ true , null ] } = 9 tokens, depth 2.
    assert.deepEqual(await parse(text, {maxBytes: text.length, maxDepth: 2, maxTokens: 9}), {a: [true, null]});
    await rejects(text, 'LIMIT_EXCEEDED', {maxBytes: text.length - 1});
    await rejects(text, 'LIMIT_EXCEEDED', {maxDepth: 1});
    await rejects(text, 'LIMIT_EXCEEDED', {maxTokens: 8});
    assert.equal(await parse(' 1 \n', {maxTokens: 1, maxDepth: 1}), 1);
    assert.equal(await parse('"雪"', {maxBytes: 5}), '雪');
    await rejects('"雪"', 'LIMIT_EXCEEDED', {maxBytes: 4});
    assert.deepEqual(await parse('[]', {maxDepth: 1, maxTokens: 2}), []);
    await rejects('[[]]', 'LIMIT_EXCEEDED', {maxDepth: 1});
});

test('deep inputs are bounded before materialization; freezing is iterative', async () => {
    const depth = 12_000;
    const text = '['.repeat(depth) + '0' + ']'.repeat(depth);
    await rejects(text, 'LIMIT_EXCEEDED', {maxDepth: 10});
    let value = await parse(text, {maxDepth: depth});
    for (let i = 0; i < depth; i++) { assert(Object.isFrozen(value)); value = value[0]; }
    assert.equal(value, 0);
    await rejects('[0,'.repeat(30_000), 'LIMIT_EXCEEDED', {maxTokens: 3});
});

test('numeric work is linear in lexeme size, including huge exponents', async () => {
    const huge = '9'.repeat(80_000);
    await rejects(`1e${huge}`);
    await rejects(`-1e+${huge}`);
    assert.equal(await parse(`1e-${huge}`), 0);
    assert.equal(await parse(`0e${huge}`), 0);
    assert.equal(await parse(`1e${'0'.repeat(80_000)}`), 1);
    await rejects(`1${'0'.repeat(80_000)}e-1`);
    assert.equal(await parse(`0.${'0'.repeat(80_000)}1e80001`), 1);
});

test('safe own properties, complete values, isolation, deep freezing and input ownership', async () => {
    const raw = await (await compose()).get('Pde_Wire_Internal_Raw$');
    const text = '{"__proto__":{"polluted":true},"constructor":{"prototype":{"x":1}},"prototype":[],"extension":{"z":[1,{"x":2}]}}';
    const bytes = encoder.encode(text);
    const before = bytes.slice();
    const value = raw.parse({bytes, limits});
    assert.deepEqual(bytes, before);
    assert.equal(Object.getPrototypeOf(value), Object.prototype);
    assert(Object.hasOwn(value, '__proto__'));
    assert.equal(Object.getOwnPropertyDescriptor(value, '__proto__').get, undefined);
    assert.equal(Object.prototype['polluted'], undefined);
    assert(Object.isFrozen(value.extension.z[1]));
    assert.throws(() => { value.extension.z[1].x = 9; }, TypeError);
    bytes.fill(0);
    const other = raw.parse({bytes: before, limits});
    assert.deepEqual(value, other);
    assert.notEqual(value, other);
    assert.notEqual(value.extension, other.extension);
});

test('invalid local arguments never invoke user getters or conversion methods', async () => {
    const raw = await (await compose()).get('Pde_Wire_Internal_Raw$');
    let calls = 0;
    const getter = {get bytes() { calls++; throw Error('secret'); }, limits};
    const limitGetter = {get maxBytes() { calls++; return 20; }, maxDepth: 2, maxTokens: 2};
    for (const input of [null, undefined, {}, getter, {bytes: encoder.encode('0'), limits: limitGetter}]) {
        assert.throws(() => raw.parse(input), {code: 'INVALID_INPUT'});
    }
    for (const bad of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '10', null]) {
        for (const key of Object.keys(limits)) {
            assert.throws(() => raw.parse({bytes: encoder.encode('0'), limits: {...limits, [key]: bad}}), {code: 'INVALID_INPUT'});
        }
    }
    for (const bytes of ['0', [48], new DataView(new ArrayBuffer(1)), Buffer.from('0'),
        new (class extends Uint8Array {})([48]), new Uint8Array(new SharedArrayBuffer(1)),
        new Uint8Array(new ArrayBuffer(1, {maxByteLength: 10}))]) {
        assert.throws(() => raw.parse({bytes, limits}), {code: 'INVALID_INPUT'});
    }
    const detached = new Uint8Array([48]);
    structuredClone(detached.buffer, {transfer: [detached.buffer]});
    assert.throws(() => raw.parse({bytes: detached, limits}), {code: 'INVALID_INPUT'});
    const bytes = encoder.encode('0');
    Object.defineProperty(bytes, 'byteLength', {get() { calls++; return 100; }});
    Object.defineProperty(bytes.buffer, 'resizable', {get() { calls++; return true; }});
    assert.equal(raw.parse({bytes, limits}), 0);
    assert.equal(calls, 0);
});

test('malformed UTF-8, overlong sequences, encoded surrogates, truncation and BOM', async () => {
    const raw = await (await compose()).get('Pde_Wire_Internal_Raw$');
    for (const bytes of [[0x80], [0xc0, 0xaf], [0xe2, 0x82], [0xed, 0xa0, 0x80],
        [0xf4, 0x90, 0x80, 0x80], [0xef, 0xbb, 0xbf, 48], [0x22, 0xff, 0x22]]) {
        assert.throws(() => raw.parse({bytes: new Uint8Array(bytes), limits}), {code: 'MALFORMED'});
    }
    assert.equal(raw.parse({bytes: encoder.encode('"\ufeff"'), limits}), '\ufeff');
    const padded = new Uint8Array([255, 48, 255]);
    assert.equal(raw.parse({bytes: padded.subarray(1, 2), limits}), 0);
});

test('optional exact root integer fields retain numeric evidence without changing Resource numbers', async () => {
    const raw = await (await compose()).get('Pde_Wire_Internal_Raw$');
    const exact = text => raw.parse({bytes: encoder.encode(text), limits}, ['time']);
    for (const token of ['0', '-0', '1.0', '10e-1', '9007199254740991']) {
        assert.equal(exact(`{"time":${token}}`).time, Number(token));
    }
    for (const token of ['-1', '1.5', '1.00000000000000001', '1e-4000', '-1e-4000', '9007199254740991.1']) {
        assert.throws(() => exact(`{"time":${token}}`), {code: 'MALFORMED'});
    }
    assert.equal(exact('{"nested":{"time":1.00000000000000001},"other":1e-4000}').nested.time, 1);
    assert.throws(() => exact('{"\\u0074ime":1.00000000000000001}'), {code: 'MALFORMED'});
});

test('selected integer names apply only to root object members, including the empty name', async () => {
    const raw = await (await compose()).get('Pde_Wire_Internal_Raw$');
    const selected = text => raw.parse({bytes: encoder.encode(text), limits}, ['']);
    assert.deepEqual(selected('[-1,1.5,1e-4000]'), [-1, 1.5, 0]);
    assert.deepEqual(selected('{"nested":{"":1.5},"array":[1.5]}'), {nested: {'': 1.5}, array: [1.5]});
    assert.throws(() => selected('{"":1.00000000000000001}'), {code: 'MALFORMED'});
});

test('numeric policy arguments never execute caller accessors or collection methods', async () => {
    const raw = await (await compose()).get('Pde_Wire_Internal_Raw$');
    const input = {bytes: encoder.encode('{"time":1}'), limits};
    let reads = 0;
    const selectors = Object.defineProperty(['time'], 'includes', {get() {reads++; return () => false;}});
    assert.equal(raw.parse(input, selectors).time, 1);
    const accessor = Object.defineProperty(['time'], '0', {get() {reads++; return 'time';}});
    for (const policy of [null, 'time', {}, [1], new Array(1), accessor]) {
        assert.throws(() => raw.parse(input, policy), {code: 'INVALID_INPUT'});
    }
    for (const policy of [null, 1, 'true', {}]) {
        assert.throws(() => raw.parse(input, [], policy), {code: 'INVALID_INPUT'});
    }
    assert.equal(reads, 0);
});

test('integer-only numeric policy preserves exact signed integers without restricting ordinary Resource JSON', async () => {
    const raw = await (await compose()).get('Pde_Wire_Internal_Raw$');
    const integers = text => raw.parse({bytes: encoder.encode(text), limits}, [], true);
    for (const token of ['-1', '-0', '0e99999', '1.0', '10e-1', '-90071992547409910e-1']) {
        assert.equal(integers(token), Number(token));
        assert.equal(integers(`{"nested":[${token}]}`).nested[0], Number(token));
    }
    for (const token of ['0.5', '1.00000000000000001', '0.999999999999999999', '1e-4000', '-1e-4000']) {
        assert.throws(() => integers(`{"nested":[${token}]}`), {code: 'MALFORMED'});
        assert.equal(raw.parse({bytes: encoder.encode(token), limits}), Number(token));
    }
});

test('decimal and exponent classification agrees with an independent bounded BigInt rational oracle', async () => {
    const raw = await (await compose()).get('Pde_Wire_Internal_Raw$');
    const maximum = 9007199254740991n;
    const coefficients = [0n, 1n, 10n, 125n, maximum - 1n, maximum, maximum + 1n, maximum * 10n + 1n];
    for (const coefficient of coefficients) for (const decimals of [0, 1, 3, 18]) {
        const digits = coefficient.toString().padStart(decimals + 1, '0');
        const mantissa = decimals ? digits.slice(0, -decimals) + '.' + digits.slice(-decimals) : digits;
        for (let exponent = -4; exponent <= 4; exponent++) for (const negative of [false, true]) {
            const text = `${negative ? '-' : ''}${mantissa}e${exponent}`;
            // Bounded rational arithmetic uses neither production's significant-digit
            // trimming nor its exponent saturation/comparison strategy.
            const numerator = coefficient * 10n ** BigInt(Math.max(0, exponent));
            const denominator = 10n ** BigInt(decimals + Math.max(0, -exponent));
            const integral = numerator % denominator === 0n;
            const safe = !integral || numerator / denominator <= maximum;
            const binary = Number(text);
            const ordinary = safe && Number.isFinite(binary) && (!Number.isInteger(binary) || Number.isSafeInteger(binary));
            for (const integersOnly of [false, true]) {
                const call = () => raw.parse({bytes: encoder.encode(text), limits}, [], integersOnly);
                if (ordinary && (!integersOnly || integral)) assert.equal(call(), binary, text);
                else assert.throws(call, {code: 'MALFORMED'}, text);
            }
        }
    }
});

test('signed root integer selectors preserve version dispatch and do not constrain nested Resource fractions', async () => {
    const container = await compose();
    const raw = await container.get('Pde_Wire_Internal_Raw$');
    const limits = {maxBytes: 10000, maxDepth: 10, maxTokens: 1000};
    const input = text => ({bytes: new TextEncoder().encode(text), limits});
    for (const text of ['-1', '0', '1.00', '1e3', '-9007199254740991']) {
        assert.equal(raw.parse(input(`{"lv":${text},"resource":{"lv":1.5}}`), [], false, ['lv']).lv, Number(text));
    }
    for (const text of ['1.00000000000000001', '1e-4000', '9007199254740991.1', '-9007199254740993', '1e999999']) {
        assert.throws(() => raw.parse(input(`{"\\u006cv":${text}}`), [], false, ['lv']), {code: 'MALFORMED'});
    }
    assert.throws(() => raw.parse(input('{"lv":-1}'), ['lv'], false, ['lv']), {code: 'MALFORMED'});
    assert.deepEqual(raw.parse(input('[1.5,{"lv":0.5}]'), [], false, ['lv']), [1.5, {lv: 0.5}]);
    let reads = 0;
    for (const fields of [null, {}, [1], Array(1), Object.defineProperty(['lv'], '0', {get() {reads++;}})]) {
        assert.throws(() => raw.parse(input('{}'), [], false, fields), {code: 'INVALID_INPUT'});
    }
    assert.equal(reads, 0);
});

test('Snapshot lexical selector is confined to the exact object/array scope and decoded names', async () => {
    const raw = await (await compose()).get('Pde_Wire_Internal_Raw$');
    const scoped = text => raw.parse({bytes: encoder.encode(text), limits}, [], false, [], true);
    for (const token of ['0', '-0', '1.0', '10e-1', '9007199254740991']) {
        assert.equal(scoped(`{"snapshot":{"operations":[{"timeoutMs":${token}}]}}`).snapshot.operations[0].timeoutMs, Number(token));
    }
    for (const token of ['-1', '0.5', '1.00000000000000001', '1e-4000', '9007199254740993', '9007199254740991.1']) {
        for (const text of [`{"snapshot":{"operations":[{"timeoutMs":0},{"timeoutMs":${token}}]}}`,
            `{"snap\\u0073hot":{"operati\\u006fns":[{"timeou\\u0074Ms":${token}}]}}`]) {
            assert.throws(() => scoped(text), {code: 'MALFORMED'});
        }
    }
    for (const text of [
        '{"arguments":{"snapshot":{"operations":[{"timeoutMs":0.5}]}}}',
        '{"snapshot":{"operations":[{"definition":{"document":{"timeoutMs":0.5}}}]}}',
        '{"snapshot":{"operations":[[{"timeoutMs":0.5}]]}}',
        '{"snapshot":{"operations":{"timeoutMs":0.5}}}',
        '{"snapshot.operations":[{"timeoutMs":0.5}]}',
        '[{"snapshot":{"operations":[{"timeoutMs":0.5}]}}]',
        '{"snapshot":{"operations":[{"timeoutMs":0,"other":[{"timeoutMs":0.5}]}]},"data":{"timeoutMs":0.5}}',
    ]) assert.deepEqual(scoped(text), JSON.parse(text));
    assert.throws(() => raw.parse({bytes: encoder.encode('{}'), limits}, [], false, [], 1), {code: 'INVALID_INPUT'});
});
