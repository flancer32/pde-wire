import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import Ajv from 'ajv/dist/2020.js';
import {compose} from '../Composition.mjs';
import {examples, digest, limits, bytes, jsonLimits} from '../Fixtures.mjs';
import {logicalKinds, helloMatrix, logicalVariants} from '../LogicalFixtures.mjs';

const schema = JSON.parse(await fs.readFile(new URL('../../resources/wire-v1/schemas.json', import.meta.url), 'utf8'));
// Compile the actual upstream definitions, not a second hand-written shape model.
const ajv = new Ajv({strict: false, validateFormats: false});
ajv.addSchema(schema);
const oracle = kind => ajv.compile({$ref: `${schema.$id}#/$defs/${kind}`});
const setup = async () => {
    const container = await compose();
    return {container, decode: await container.get('Pde_Wire_Codec__decodeLogical$'),
        encode: await container.get('Pde_Wire_Codec__encodeLogical$')};
};
const plain = value => JSON.parse(JSON.stringify(value));
const rejects = ({decode, encode}, message, code = 'MALFORMED') => {
    assert.throws(() => encode({message, limits}), {code});
    assert.throws(() => decode({bytes: bytes(JSON.stringify(message)), limits}), {code});
};
for (const kind of logicalKinds) {
    test(`${kind}: exact source example, independent schema oracle, immutable detached round trip`, async () => {
        const {decode, encode} = await setup();
        const sample = structuredClone(examples[kind]);
        const before = structuredClone(sample);
        assert.equal(oracle(kind)(sample), true);
        const encoded = encode({message: sample, limits});
        const result = decode({bytes: encoded, limits});
        assert.deepEqual(plain(result), before);
        assert.deepEqual(sample, before);
        assert.notEqual(result, sample);
        assert(Object.isFrozen(result));
        for (const key of Object.keys(sample)) if (sample[key] && typeof sample[key] === 'object') {
            assert.notEqual(result[key], sample[key]);
            assert(Object.isFrozen(result[key]));
            assert.throws(() => {result[key].extra = true;}, TypeError);
        }
        assert.throws(() => {result.kind = 'changed';}, TypeError);
        encoded.fill(0);
        sample.gate = 'changed';
        if (sample.gateKey) sample.gateKey.x = 'changed';
        if (sample.deskKey && typeof sample.deskKey === 'object') sample.deskKey.x = 'changed';
        if (sample.initialGrants) sample.initialGrants.push('changed');
        assert.deepEqual(plain(result), before);
        const reversed = Object.fromEntries(Object.entries(before).reverse());
        assert.deepEqual(plain(decode({bytes: bytes(JSON.stringify(reversed, null, 2)), limits})), before);
    });
    test(`${kind}: every required property, closed fields and wrong types reject`, async () => {
        const codec = await setup();
        const sample = examples[kind];
        for (const key of Object.keys(sample)) {
            const missing = {...sample}; delete missing[key];
            assert.equal(oracle(kind)(missing), false);
            rejects(codec, missing);
            const wrong = {...sample, [key]: typeof sample[key] === 'number' ? '1' : 42};
            assert.equal(oracle(kind)(wrong), false);
            rejects(codec, wrong);
        }
        for (const extra of ['cv', 'sender', 'body', 'd', '__proto__', 'constructor', 'prototype']) {
            const message = Object.fromEntries([...Object.entries(sample), [extra, null]]);
            assert.equal(oracle(kind)(message), false);
            rejects(codec, message);
        }
        for (const lv of [null, '1', true, {}, [], 1.5]) rejects(codec, {...sample, lv});
        for (const lv of [-1, 0, 3, Number.MAX_SAFE_INTEGER]) rejects(codec, {...sample, lv}, 'UNSUPPORTED');
    });
}
for (const sample of helloMatrix()) {
    const label = ['mode', 'establishment', 'priorAuthorization', 'deskKey'].map(k => `${k}=${sample[k] === null ? 'null' : k === 'mode' ? sample[k] : 'Digest'}`).join(', ');
    test(`Hello normative conditional matrix: ${label}`, async () => {
        const codec = await setup();
        const valid = oracle('session.hello')(sample);
        if (valid) assert.deepEqual(plain(codec.decode({bytes: codec.encode({message: sample, limits}), limits})), sample);
        else rejects(codec, sample);
    });
}
test('all variants meet exact independent byte/depth/token ceilings; equality passes and one below rejects', async () => {
    const {decode, encode} = await setup();
    for (const message of logicalVariants()) {
        assert.equal(oracle(message.kind)(message), true);
        const before = structuredClone(message);
        const exact = jsonLimits(message);
        const encoded = encode({message, limits: exact});
        assert.equal(encoded.length, exact.maxBytes);
        assert.deepEqual(plain(decode({bytes: encoded, limits: exact})), message);
        assert.deepEqual(message, before);
        for (const key of Object.keys(exact)) if (exact[key] > 1) {
            const smaller = {...exact, [key]: exact[key] - 1};
            assert.throws(() => encode({message, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
            assert.throws(() => decode({bytes: encoded, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
        }
    }
});
test('every Digest role and JWK x enforce alphabet, exact length and all 64 terminal sextets', async () => {
    const codec = await setup();
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const samples = logicalVariants().slice(0, 7);
    for (const sample of samples) {
        const paths = Object.keys(sample).filter(key => sample[key] === digest).map(key => [key]);
        for (const key of ['gateKey', 'deskKey']) if (sample[key]?.x) paths.push([key, 'x']);
        for (const path of paths) {
            const changed = value => {
                const m = structuredClone(sample);
                if (path.length === 2) m[path[0]][path[1]] = value; else m[path[0]] = value;
                return m;
            };
            for (let i = 0; i < alphabet.length; i++) {
                const m = changed('_'.repeat(42) + alphabet[i]);
                if (i % 4) rejects(codec, m);
                else assert.deepEqual(plain(codec.decode({bytes: codec.encode({message: m, limits}), limits})), m);
            }
            for (const value of ['', digest.slice(1), digest + 'A', digest + '=', '+' + digest.slice(1), '/' + digest.slice(1), digest + '\n', ' ' + digest, '雪'.repeat(43), 32]) rejects(codec, changed(value));
        }
    }
});
test('JWK exact PublicJWK oracle and no security inference from unrelated or all-zero keys', async () => {
    const codec = await setup();
    for (const [kind, field] of [['session.hello', 'gateKey'], ['session.challenge', 'deskKey']]) {
        const sample = examples[kind];
        const jwk = sample[field];
        for (const invalid of [null, [], 'key', {...jwk, kty: 'EC'}, {...jwk, crv: 'X25519'},
            ...['d', 'kid', 'use', 'alg', 'extra'].map(k => ({...jwk, [k]: 'forbidden'})),
            ...Object.keys(jwk).map(k => Object.fromEntries(Object.entries(jwk).filter(([key]) => key !== k)))]) {
            const m = {...sample, [field]: invalid};
            assert.equal(oracle(kind)(m), false);
            rejects(codec, m);
        }
        const m = {...sample, [field]: {...jwk, x: '_'.repeat(42) + '8'}};
        assert.deepEqual(plain(codec.decode({bytes: codec.encode({message: m, limits}), limits})), m);
    }
});
test('UUIDs accept all schema textual versions and variants, reject case and noncanonical text', async () => {
    const codec = await setup();
    for (const kind of logicalKinds) for (const field of ['account', 'desk']) {
        for (const version of '0123456789abcdef') for (const variant of '08cf') {
            const value = `abcdef01-abcd-${version}abc-${variant}abc-0123456789ab`;
            const message = {...examples[kind], [field]: value};
            assert.equal(oracle(kind)(message), true);
            assert.equal(codec.decode({bytes: codec.encode({message, limits}), limits})[field], value);
        }
        for (const value of ['', 'ABCDEF01-abcd-7abc-8abc-0123456789ab', examples[kind][field] + '\n',
            '11111111111141118111111111111111', '{' + examples[kind][field] + '}', 'urn:uuid:' + examples[kind][field]]) rejects(codec, {...examples[kind], [field]: value});
    }
});
test('Millis root selectors reject exact fractions/unsafe exponent integers before rounding without global integer policy', async () => {
    const {container, decode, encode} = await setup();
    const raw = await container.get('Pde_Wire_Internal_Raw$');
    for (const [kind, key] of [['session.hello', 'g1Ms'], ['session.challenge', 'd2Ms'], ['session.challenge', 'd3Ms'], ['session.confirm', 'g4Ms']]) {
        const sample = examples[kind];
        for (const [lexeme, value] of [['0', 0], ['-0', -0], ['1e3', 1000], ['1.00', 1], ['9007199254740991', Number.MAX_SAFE_INTEGER], ['90071992547409910e-1', Number.MAX_SAFE_INTEGER]]) {
            const text = JSON.stringify(sample).replace(`"${key}":1000`, `"${key}":${lexeme}`);
            assert.equal(decode({bytes: bytes(text), limits})[key], value);
            assert.equal(encode({message: {...sample, [key]: value}, limits}) instanceof Uint8Array, true);
        }
        for (const lexeme of ['1.00000000000000001', '1e-4000', '9007199254740991.1', '9007199254740993',
            '9007199254740992.0', '90071992547409910e1', '-1', '0.1', '1e309']) {
            const text = JSON.stringify(sample).replace(`"${key}":1000`, `"${key}":${lexeme}`);
            assert.throws(() => decode({bytes: bytes(text), limits}), {code: 'MALFORMED'});
        }
        const escaped = JSON.stringify(sample).replace(`"${key}":1000`, `"\\u${key.charCodeAt(0).toString(16).padStart(4, '0')}${key.slice(1)}":1.00000000000000001`);
        assert.throws(() => decode({bytes: bytes(escaped), limits}), {code: 'MALFORMED'});
        for (const value of [NaN, Infinity, -Infinity, 1.5, -1, Number.MAX_SAFE_INTEGER + 1, null, '1000', 0n]) {
            assert.throws(() => encode({message: {...sample, [key]: value}, limits}), {code: 'MALFORMED'});
        }
    }
    for (const lexeme of ['1.00000000000000001', '1e-4000', '9007199254740991.1']) {
        assert.throws(() => decode({bytes: bytes(JSON.stringify(examples['session.confirm']).replace('"lv":1', `"lv":${lexeme}`)), limits}), {code: 'MALFORMED'});
    }
    assert.deepEqual(raw.parse({bytes: bytes('{"resource":[1.5,1e-4000]}'), limits}, ['lv', 'g1Ms']), {resource: [1.5, 0]});
    // No timestamp correlation/monotonic-clock decision in this codec.
    const m = {...examples['session.challenge'], d2Ms: Number.MAX_SAFE_INTEGER, d3Ms: 0};
    assert.equal(decode({bytes: encode({message: m, limits}), limits}).d3Ms, 0);
});
test('Counter validates uint64 string domain; Grants preserve strict ASCII order and empty surface', async () => {
    const codec = await setup();
    const sample = examples['trust.acceptance'];
    assert.equal(sample.seq, '1'); // Retain the nonnormative example unchanged.
    for (const seq of ['0', '1', '9007199254740993', '18446744073709551615']) {
        const message = {...sample, seq};
        assert.equal(codec.decode({bytes: codec.encode({message, limits}), limits}).seq, seq);
    }
    for (const seq of ['', '00', '01', '-0', '-1', '+1', '1.0', '1e1', ' 1', '1 ', '1\n', '١',
        '18446744073709551616', '99999999999999999999', '1'.repeat(1000), 0, 1, null, true]) rejects(codec, {...sample, seq});
    for (const initialGrants of [[], ['a'], ['a', 'a0', 'a_', 'aa', 'z'], ['a'.repeat(32)]]) {
        const message = {...sample, initialGrants};
        assert.deepEqual(codec.decode({bytes: codec.encode({message, limits}), limits}).initialGrants, initialGrants);
    }
    for (const initialGrants of [null, {}, 'a', ['a', 'a'], ['z', 'a'], ['a_', 'a0'], [''], ['A'], ['1a'],
        ['a-b'], ['a\n'], ['a '], ['雪'], ['a'.repeat(33)], [1], [null], [[]]]) rejects(codec, {...sample, initialGrants});
});
test('strict byte ingress, duplicates, encoding, bounded errors and unsupported remainder fail closed', async () => {
    const codec = await setup();
    const text = JSON.stringify(examples['session.hello']);
    const invalid = ['{', 'null', '[]', text + '{}', text.replace('"lv":1', '"lv":1,"\\u006cv":1'),
        text.replace('"kty":"OKP"', '"kty":"OKP","\\u006bty":"OKP"'),
        text.replace('"mode":"new"', '"mode":"\\ud800"'), text.replace('"lv":1', '"lv":01'), text.slice(0, -1) + ',}'];
    for (const input of [...invalid.map(bytes), new Uint8Array([0xff]), new Uint8Array([0xef, 0xbb, 0xbf, ...bytes(text)])]) {
        assert.throws(() => codec.decode({bytes: input, limits}), error => {
            assert.equal(error.code, 'MALFORMED');
            assert.match(error.message, /^Wire (logical|raw JSON): MALFORMED$/);
            assert.deepEqual(Object.keys(error), ['code']);
            assert.equal(error.cause, undefined);
            return true;
        });
    }
    for (const bytes of [text, {}, [], null]) assert.throws(() => codec.decode({bytes, limits}), {code: 'INVALID_INPUT'});
    const remaining = schema.$defs.LogicalMessage.oneOf.map(v => v.$ref.slice('#/$defs/'.length)).filter(k => !logicalKinds.includes(k));
    assert.equal(remaining.length, 8);
    for (const kind of remaining) rejects(codec, {kind, lv: 1});
    for (const kind of ['future.logical', 'channel.hello']) rejects(codec, {kind, lv: 1}, 'UNSUPPORTED');
    rejects(codec, {...examples['session.hello'], kind: 'session.confirm'});
    // Unsupported dispatch does not pretend to validate a future kind's shape.
    rejects(codec, {kind: 'future.logical', lv: 1, ...Object.fromEntries(Array.from({length: 30}, (_, i) => ['field' + i, i]))}, 'UNSUPPORTED');
});
test('source manifest pins exact full schemas/examples with exact source provenance', async () => {
    const manifest = JSON.parse(await fs.readFile(new URL('../../resources/wire-v1/source.json', import.meta.url), 'utf8'));
    for (const name of ['schemas.json', 'examples.json']) {
        const entry = manifest.find(e => e.path.endsWith('/' + name));
        assert.equal(entry.commit, '13b4828c0046b2cc329f8e0c0c2355f52bdbf374');
        const data = await fs.readFile(new URL('../../' + entry.destination, import.meta.url));
        assert.equal(createHash('sha256').update(data).digest('hex'), entry.sha256);
    }
});
test('real named DI producers, lifetimes and independent Containers coexist with all previous capabilities', async () => {
    const {container, decode, encode} = await setup();
    const namespace = await container.get('Pde_Wire_Codec');
    assert.equal(namespace.decodeLogical, await container.get('Pde_Wire_Codec__decodeLogical'));
    assert.equal(namespace.encodeLogical, await container.get('Pde_Wire_Codec__encodeLogical'));
    assert.notEqual(namespace.decodeLogical, decode);
    assert.notEqual(namespace.encodeLogical, encode);
    assert.equal(await container.get('Pde_Wire_Codec__decodeLogical$'), decode);
    assert.equal(await container.get('Pde_Wire_Codec__encodeLogical$'), encode);
    assert.notEqual(await container.get('Pde_Wire_Codec__decodeLogical$$'), decode);
    assert.notEqual(await container.get('Pde_Wire_Codec__encodeLogical$$'), encode);
    const other = await setup();
    assert.notEqual(other.decode, decode);
    assert.notEqual(other.encode, encode);
    for (const name of ['decodeCommunication', 'encodeCommunication', 'checkDefinition']) {
        assert.equal(typeof await container.get(`Pde_Wire_Codec__${name}$`), 'function');
    }
});
