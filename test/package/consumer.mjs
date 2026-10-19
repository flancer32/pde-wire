// Installed host entry; runs only from a temporary consumer containing npm packages.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {compose} from './Composition.mjs';
import * as codec from '@flancer32/pde-wire/codec';

const root = process.cwd();
const container = await compose({appRoot: root});
const raw = await container.get('Pde_Wire_Internal_Raw$');
const limits = {maxBytes: 10000, maxDepth: 10, maxTokens: 100};
const parse = text => raw.parse({bytes: new TextEncoder().encode(text), limits});
assert.deepEqual(parse('{"extension":{"customAttribute":true},"__proto__":{"safe":1}}'),
    JSON.parse('{"extension":{"customAttribute":true},"__proto__":{"safe":1}}'));
assert(Object.isFrozen(parse('{"a":[{}]}').a[0]));
assert.equal(parse('9007199254740991'), Number.MAX_SAFE_INTEGER);
for (const text of ['{"a":1,"a":2}', '{"a":1,"\\u0061":2}', '9.007199254740993e15', '"\\ud800"', '[1,]']) {
    assert.throws(() => parse(text), {code: 'MALFORMED'});
}
assert.throws(() => raw.parse({bytes: new Uint8Array([0xff]), limits}), {code: 'MALFORMED'});
assert.throws(() => raw.parse({bytes: new TextEncoder().encode('[[]]'), limits: {...limits, maxDepth: 1}}), {code: 'LIMIT_EXCEEDED'});
for (const subpath of ['src/Internal/Raw.mjs', 'Internal/Raw', 'Internal/Communication', 'src/Codec.mjs', 'package.json',
    'security', 'rules', 'crypto', 'crypto/webcrypto']) {
    await assert.rejects(import(`@flancer32/pde-wire/${subpath}`), {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'});
}
await assert.rejects(import('@flancer32/pde-wire'), {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'});
const pkg = JSON.parse(await fs.readFile('node_modules/@flancer32/pde-wire/package.json', 'utf8'));
assert.deepEqual(pkg.dependencies, undefined);
assert.equal(pkg.engines.node, '>=24.0.0');
assert.equal(pkg.license, 'Apache-2.0');
assert.equal((await fs.lstat('node_modules/@flancer32/pde-wire')).isSymbolicLink(), false);
console.log(`Installed Raw consumer passed on ${process.version}`);

const decode = await container.get('Pde_Wire_Codec__decodeCommunication$');
const encode = await container.get('Pde_Wire_Codec__encodeCommunication$');
assert.equal(codec.decodeCommunication, await container.get('Pde_Wire_Codec__decodeCommunication'));
assert.equal(codec.encodeCommunication, await container.get('Pde_Wire_Codec__encodeCommunication'));
assert.deepEqual(Object.keys(codec).sort(), ['__deps__', 'decodeCommunication', 'encodeCommunication']);
const examples = JSON.parse(await fs.readFile('examples.json', 'utf8'));
for (const kind of ['channel.hello', 'channel.ready', 'channel.identity.query', 'channel.identity']) {
    const message = examples[kind];
    const output = encode({message, limits});
    const result = decode({bytes: output, limits});
    assert.deepEqual({...result}, message);
    assert(Object.isFrozen(result));
    const exact = {maxBytes: output.length, maxDepth: 1, maxTokens: 4 * Object.keys(message).length + 1};
    assert.deepEqual({...decode({bytes: encode({message, limits: exact}), limits: exact})}, message);
    for (const invalid of [{...message, extension: true}, {...message, channel: 'A'.repeat(42) + 'B'}]) {
        assert.throws(() => encode({message: invalid, limits}), {code: 'MALFORMED'});
        assert.throws(() => decode({bytes: new TextEncoder().encode(JSON.stringify(invalid)), limits}), {code: 'MALFORMED'});
    }
    assert.throws(() => encode({message, limits: {...limits, maxBytes: output.length - 1}}), {code: 'LIMIT_EXCEEDED'});
}
for (const version of ['1', '4', '7']) {
    const message = {...examples['channel.identity'], desk: `abcdef01-abcd-${version}abc-8abc-0123456789ab`};
    assert.equal(decode({bytes: encode({message, limits}), limits}).desk, message.desk);
    assert.throws(() => encode({message: {...message, desk: message.desk.toUpperCase()}, limits}), {code: 'MALFORMED'});
}
for (const message of [examples['office.attach'], {...examples['channel.hello'], cv: 2}]) {
    assert.throws(() => encode({message, limits}), {code: 'UNSUPPORTED'});
    assert.throws(() => decode({bytes: new TextEncoder().encode(JSON.stringify(message)), limits}), {code: 'UNSUPPORTED'});
}
for (const text of ['{"kind":"channel.hello","cv":1,"cv":1}', '{"cv":9007199254740993}', '{']) {
    assert.throws(() => decode({bytes: new TextEncoder().encode(text), limits}), {code: 'MALFORMED'});
}
assert.throws(() => decode({bytes: new Uint8Array([0xff]), limits}), {code: 'MALFORMED'});
let reads = 0;
assert.throws(() => encode({message: {...examples['channel.hello'],
    get channel() {reads++; return 'A'.repeat(43);}}, limits}), {code: 'MALFORMED'});
assert.throws(() => encode({message: {...examples['channel.hello'],
    toJSON() {reads++; return examples['channel.hello'];}}, limits}), {code: 'MALFORMED'});
assert.equal(reads, 0);
console.log(`Installed Codec consumer passed on ${process.version}`);
