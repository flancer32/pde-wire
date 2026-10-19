import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../../Composition.mjs';
import {examples, kinds, limits, digest} from '../../Fixtures.mjs';

const subject = async () => (await compose()).get('Pde_Wire_Internal_Communication');
for (const kind of kinds) {
    test(`${kind}: full normative data, exact fields, types and detached immutable result`, async () => {
        const {validate} = await subject();
        const message = {...examples[kind]};
        const original = {...message};
        const result = validate(message);
        assert.deepEqual({...result}, message);
        assert.notEqual(result, message);
        assert(Object.isFrozen(result));
        assert.equal(Object.getPrototypeOf(result), null);
        for (const field of Object.keys(message)) {
            const missing = {...message}; delete missing[field];
            assert.throws(() => validate(missing), {code: 'MALFORMED'});
            for (const value of [undefined, null, true, {}, [], 1n, Symbol('x'), () => 1,
                ...(field === 'cv' ? ['1', 1.5] : [0, 1])]) {
                assert.throws(() => validate({...message, [field]: value}), {code: 'MALFORMED'});
            }
        }
        for (const key of ['extension', 'query', 'desk', '__proto__', 'toJSON', 'constructor', Symbol('extra')]) {
            if (Object.hasOwn(message, key)) continue;
            assert.throws(() => validate({...message, [key]: digest}), {code: 'MALFORMED'});
        }
        assert.deepEqual(message, original);
    });
}
test('all canonical Digest sextets are accepted; every nonzero low pad bit is rejected', async () => {
    const {validate} = await subject();
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    for (const field of ['channel', 'query']) {
        for (let index = 0; index < alphabet.length; index++) {
            const message = {...examples['channel.identity'], [field]: '_'.repeat(42) + alphabet[index]};
            if (index % 4) assert.throws(() => validate(message), {code: 'MALFORMED'});
            else assert.equal(validate(message)[field], message[field]);
        }
        for (const value of ['', 'A'.repeat(42), 'A'.repeat(44), 'A'.repeat(43) + '=',
            '+' + 'A'.repeat(42), '/' + 'A'.repeat(42), 'A'.repeat(42) + '\n', 'A'.repeat(42) + '雪']) {
            assert.throws(() => validate({...examples['channel.identity'], [field]: value}), {code: 'MALFORMED'});
        }
    }
});
test('canonical UUIDs allow every version and variant nibble in the normative lexical profile', async () => {
    const {validate} = await subject();
    for (const version of '0123456789abcdef') {
        for (const variant of '0123456789abcdef') {
            const desk = `abcdef01-abcd-${version}abc-${variant}abc-0123456789ab`;
            assert.equal(validate({...examples['channel.identity'], desk}).desk, desk);
        }
    }
    for (const desk of ['abcdef01-abcd-7abc-8abc-0123456789ab'.toUpperCase(),
        '11111111111141118111111111111111', '11111111_1111-4111-8111-111111111111',
        'g1111111-1111-4111-8111-111111111111', examples['channel.identity'].desk + '\n', '', null]) {
        assert.throws(() => validate({...examples['channel.identity'], desk}), {code: 'MALFORMED'});
    }
});
test('unsupported cv and kinds remain distinct from malformed control structures', async () => {
    const {validate} = await subject();
    for (const cv of [0, -1, 2, 24, Number.MAX_SAFE_INTEGER]) {
        assert.throws(() => validate({...examples['channel.hello'], cv}), {code: 'UNSUPPORTED'});
    }
    for (const cv of ['1', null, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
        assert.throws(() => validate({...examples['channel.hello'], cv}), {code: 'MALFORMED'});
    }
    for (const message of [examples['office.attach'], examples['channel.transit'],
        {kind: 'future.message', cv: 1}, {kind: 'constructor', cv: 1}, {kind: '__proto__', cv: 1}]) {
        assert.throws(() => validate(message), {code: 'UNSUPPORTED'});
    }
    for (const message of [null, [], 1, true, 'text', {}, {kind: '', cv: 1}, {kind: '\ud800', cv: 1}]) {
        assert.throws(() => validate(message), {code: 'MALFORMED'});
    }
});
test('no getter, inherited field, hidden field or serialization hook can run or be silently dropped', async () => {
    const {validate} = await subject();
    let reads = 0;
    for (const key of ['kind', 'cv', 'channel', 'query', 'desk', 'extension']) {
        const message = {...examples['channel.identity']};
        Object.defineProperty(message, key, {get() {reads++; return digest;}, enumerable: true});
        assert.throws(() => validate(message), {code: 'MALFORMED'});
    }
    const hook = {...examples['channel.hello'], toJSON() {reads++; return examples['channel.hello'];}};
    const hidden = Object.defineProperty({...examples['channel.hello']}, 'hidden', {value: 1});
    const hiddenRequired = Object.defineProperty({...examples['channel.hello']}, 'channel', {value: digest, enumerable: false});
    const inherited = Object.assign(Object.create({channel: digest}), {kind: 'channel.hello', cv: 1});
    for (const message of [hook, hidden, hiddenRequired, inherited, new Date(),
        Object.assign(Object.create({toJSON() {reads++;}}), examples['channel.hello'])]) {
        assert.throws(() => validate(message), {code: 'MALFORMED'});
    }
    const nullPrototype = Object.assign(Object.create(null), examples['channel.hello']);
    assert.equal(validate(nullPrototype).channel, digest);
    assert.equal(reads, 0);
});
test('explicit limits reject unsafe local representations without reading accessors', async () => {
    const {readLimits} = await subject();
    assert.deepEqual(readLimits(limits), limits);
    assert.notEqual(readLimits(limits), limits);
    let reads = 0;
    for (const key of Object.keys(limits)) {
        for (const value of [undefined, 0, -1, 1.5, '1', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
            assert.throws(() => readLimits({...limits, [key]: value}), {code: 'INVALID_INPUT'});
        }
        const missing = {...limits}; delete missing[key];
        assert.throws(() => readLimits(missing), {code: 'INVALID_INPUT'});
        const accessor = Object.defineProperty({...limits}, key, {get() {reads++; return 1;}});
        assert.throws(() => readLimits(accessor), {code: 'INVALID_INPUT'});
    }
    for (const value of [null, undefined, 1, [], Object.create(limits)]) {
        assert.throws(() => readLimits(value), {code: 'INVALID_INPUT'});
    }
    assert.equal(reads, 0);
});
