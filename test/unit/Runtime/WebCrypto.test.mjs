import test from 'node:test';
import assert from 'node:assert/strict';
import * as jose from 'jose';
import {ed25519} from '@noble/curves/ed25519.js';
import WebCrypto, {__deps__} from '../../../src/Runtime/WebCrypto.mjs';
import {compose} from '../../Composition.mjs';
import {vectors, publicJwk, signingKey} from '../../CryptoFixtures.mjs';
const producer = async (module = jose) => (await compose({substitutions: [
    ['Pde_Wire_Api_WebCrypto', crypto], ['npm:jose', {...module}],
]})).get('Pde_Wire_Runtime_WebCrypto$');
const code = expected => error => {
    assert.equal(error.code, expected);
    assert.equal(error.message, `Wire crypto: ${expected}`);
    assert.equal(error.cause, undefined);
    return true;
};

test('frozen metadata and explicit compatible host capabilities', async () => {
    assert(Object.isFrozen(__deps__)); assert(Object.isFrozen(__deps__.default));
    assert.equal(__deps__.default.jose, 'npm:jose');
    assert.throws(() => WebCrypto({webCrypto: {}, jose, ed25519}), code('UNSUPPORTED'));
    assert.throws(() => WebCrypto({webCrypto: null, jose, ed25519}), code('PROVIDER_UNAVAILABLE'));
    await assert.rejects(producer({}), code('PROVIDER_UNAVAILABLE'));
});

test('qualifies the public point once per sign/verify call before invoking JOSE', async () => {
    let qualifications = 0, imports = 0;
    const subject = WebCrypto({webCrypto: crypto, jose: {...jose,
        async importJWK(...args) { imports++; return jose.importJWK(...args); }},
        ed25519: {...ed25519, Point: class extends ed25519.Point {
            static fromBytes(...args) { qualifications++; return ed25519.Point.fromBytes(...args); }
        }}});
    const args = {publicJwk: publicJwk('gate'), compact: vectors.records[0].compact};
    await subject.verifyCompact(args);
    assert.equal(qualifications, 1); assert.equal(imports, 1);
    await subject.signCompact({publicJwk: args.publicJwk, key: await signingKey('gate'),
        payloadBytes: new Uint8Array([1]), protectedHeader: {alg: 'Ed25519', typ: 'pde+jws'}});
    assert.equal(qualifications, 2); assert.equal(imports, 2);
    await assert.rejects(subject.verifyCompact({...args, publicJwk: {...args.publicJwk,
        x: Buffer.from('01' + '00'.repeat(31), 'hex').toString('base64url')}}), code('INVALID_INPUT'));
    assert.equal(imports, 2);
});

test('missing point qualification capability and unexpected subgroup failures fail closed', async () => {
    assert.throws(() => WebCrypto({webCrypto: crypto, jose, ed25519: {}}), code('PROVIDER_UNAVAILABLE'));
    const subject = WebCrypto({webCrypto: crypto, jose, ed25519: {...ed25519,
        Point: class extends ed25519.Point {
            static fromBytes() {return {is0: () => false, isTorsionFree() {throw new Error('sensitive');}};}
        }}});
    await assert.rejects(subject.verifyCompact({compact: vectors.records[0].compact,
        publicJwk: publicJwk('gate')}), code('PROVIDER_UNAVAILABLE'));
});

test('SHA-256 known answers, independent output and synchronous input snapshot', async () => {
    const subject = await producer();
    for (const [input, expected] of [
        ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
        ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad']]) {
        const bytes = new TextEncoder().encode(input);
        const pending = subject.sha256({bytes}); bytes.fill(0);
        const output = await pending;
        assert.equal(Buffer.from(output).toString('hex'), expected); assert.equal(output.length, 32);
        output.fill(0);
        assert.equal(Buffer.from(await subject.sha256({bytes: new TextEncoder().encode(input)})).toString('hex'), expected);
    }
    for (const input of [null, {}, {bytes: []}, {bytes: Object.create(Uint8Array.prototype)}, {bytes: new Uint8Array(new SharedArrayBuffer(8))}]) {
        await assert.rejects(subject.sha256(input), code('INVALID_INPUT'));
    }
});

test('randomness validates boundaries and splits the Web Crypto quota', async () => {
    const subject = await producer();
    for (const length of [0, 1, 32, 65536, 65537, 2 ** 24]) assert.equal(subject.randomBytes({length}).length, length);
    const a = subject.randomBytes({length: 32}), b = subject.randomBytes({length: 32});
    assert.notDeepEqual(a, b); assert.notEqual(a.buffer, b.buffer);
    for (const length of [-1, 1.5, NaN, Infinity, '32', 2 ** 24 + 1, Number.MAX_SAFE_INTEGER]) {
        assert.throws(() => subject.randomBytes({length}), code('INVALID_INPUT'));
    }
});

test('exact public JWK, compatible key handle and explicit algorithm', async () => {
    const subject = await producer(), key = await signingKey('gate');
    const args = {payloadBytes: new Uint8Array([0, 255, 128]), key,
        protectedHeader: {alg: 'Ed25519', typ: 'pde+jws'}, publicJwk: publicJwk('gate')};
    for (const bad of [{...args.publicJwk, d: 'secret'}, {...args.publicJwk, crv: 'X25519'},
        {...args.publicJwk, x: args.publicJwk.x + '='}, {...args.publicJwk, x: 'A'.repeat(42) + 'B'}]) {
        await assert.rejects(subject.signCompact({...args, publicJwk: bad}), code('INVALID_INPUT'));
        await assert.rejects(subject.verifyCompact({compact: vectors.records[0].compact, publicJwk: bad}), code('INVALID_INPUT'));
    }
    for (const bad of [null, {}, {...args.publicJwk, d: 'secret'},
        (await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify'])).publicKey,
        (await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign', 'verify'])).privateKey]) {
        await assert.rejects(subject.signCompact({...args, key: bad}), code('INVALID_INPUT'));
    }
    for (const header of [{alg: 'EdDSA', typ: 'pde+jws'}, {alg: 'none'},
        {alg: 'Ed25519', typ: 'pde+jws', b64: false}, {alg: 'Ed25519', typ: 'pde+jws', crit: []}]) {
        await assert.rejects(subject.signCompact({...args, protectedHeader: header}), code('UNSUPPORTED'));
    }
    const pending = subject.signCompact(args); args.payloadBytes.fill(42); args.protectedHeader.alg = 'none';
    const compact = await pending;
    assert.deepEqual(await subject.verifyCompact({compact, publicJwk: args.publicJwk}), new Uint8Array([0, 255, 128]));
    await assert.rejects(subject.signCompact({...args, protectedHeader: {alg: 'Ed25519', typ: 'pde+jws'}, publicJwk: publicJwk('desk')}), code('INVALID_INPUT'));
});

test('JOSE collaborator errors are bounded; verification pins explicit algorithms and original Compact', async () => {
    const compact = vectors.records[0].compact;
    let calls = 0;
    const subject = await producer({...jose, async compactVerify(received, key, options) {
        assert.equal(received, compact); assert.deepEqual(options, {algorithms: ['Ed25519']});
        calls++; return {payload: new Uint8Array([7])};
    }});
    assert.deepEqual(await subject.verifyCompact({compact, publicJwk: publicJwk('gate')}), new Uint8Array([7]));
    assert.equal(calls, 1);
    for (const [error, expected] of [[new Error('secret native state'), 'PROVIDER_UNAVAILABLE'],
        [new DOMException('Ed25519 unavailable', 'NotSupportedError'), 'UNSUPPORTED'],
        [Object.assign(new Error('sensitive'), {code: 'ERR_JOSE_ALG_NOT_ALLOWED'}), 'UNSUPPORTED'],
        [Object.assign(new Error('sensitive'), {code: 'ERR_JWS_INVALID'}), 'MALFORMED']]) {
        const broken = await producer({...jose, async importJWK() { throw error; }});
        await assert.rejects(broken.verifyCompact({compact, publicJwk: publicJwk('gate')}), code(expected));
    }
    await assert.rejects(subject.verifyCompact({compact: 5, publicJwk: publicJwk('gate')}), code('INVALID_INPUT'));
});

test('native false and injected provider exceptions remain distinct with sanitized errors', async () => {
    const subject = await producer(), subtle = crypto.subtle;
    const compact = vectors.records[0].compact;
    const nativeVerify = subtle.verify, nativeDigest = subtle.digest, nativeSign = subtle.sign;
    const nativeRandom = crypto.getRandomValues;
    try {
        subtle.digest = async () => { throw new Error('sensitive provider details'); };
        await assert.rejects(subject.sha256({bytes: new Uint8Array()}), code('PROVIDER_UNAVAILABLE'));
        subtle.digest = async () => new ArrayBuffer(31);
        await assert.rejects(subject.sha256({bytes: new Uint8Array()}), code('PROVIDER_UNAVAILABLE'));
        Object.getPrototypeOf(crypto).getRandomValues = () => { throw new Error('entropy unavailable'); };
        assert.throws(() => subject.randomBytes({length: 32}), code('PROVIDER_UNAVAILABLE'));
        subtle.sign = async () => { throw new Error('signing unavailable'); };
        await assert.rejects(subject.signCompact({payloadBytes: new Uint8Array([1]), key: await signingKey('gate'),
            publicJwk: publicJwk('gate'), protectedHeader: {alg: 'Ed25519', typ: 'pde+jws'}}), code('PROVIDER_UNAVAILABLE'));
        const imported = await jose.importJWK(publicJwk('gate'), 'Ed25519');
        subtle.sign = nativeSign;
        const observed = [];
        let verifyCalls = 0;
        for (const result of [false, new DOMException('provider unavailable', 'OperationError'),
            new DOMException('not proof of unsupported capability', 'NotSupportedError'), new Error('sensitive'), undefined, null, 0]) {
            subtle.verify = async () => { verifyCalls++; if (result !== false) throw result; return false; };
            await assert.rejects(jose.compactVerify(compact, imported, {algorithms: ['Ed25519']}), error => {
                assert.equal(Object.hasOwn(error, 'cause'), result !== false);
                observed.push({code: error.code, message: error.message, cause: error.cause}); return true;
            });
            await assert.rejects(subject.verifyCompact({compact, publicJwk: publicJwk('gate')}), code(result === false ? 'SIGNATURE_INVALID' : 'PROVIDER_UNAVAILABLE'));
            assert.equal(observed.at(-1).cause, result === false ? undefined : result);
        }
        assert.equal(verifyCalls, 14);
        await assert.rejects(subject.signCompact({payloadBytes: new Uint8Array([1]), key: await signingKey('gate'),
            publicJwk: publicJwk('gate'), protectedHeader: {alg: 'Ed25519', typ: 'pde+jws'}}), code('PROVIDER_UNAVAILABLE'));
        assert.equal(verifyCalls, 15);
        assert.equal(observed[0].cause, undefined);
        assert.equal(observed[1].cause.name, 'OperationError');
        subtle.verify = async () => false;
        await assert.rejects(subject.signCompact({payloadBytes: new Uint8Array([1]), key: await signingKey('gate'),
            publicJwk: publicJwk('gate'), protectedHeader: {alg: 'Ed25519', typ: 'pde+jws'}}), code('INVALID_INPUT'));
        assert.equal(observed[0].code, 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED');
    } finally {
        subtle.verify = nativeVerify; subtle.digest = nativeDigest; subtle.sign = nativeSign;
        Object.getPrototypeOf(crypto).getRandomValues = nativeRandom;
    }
});

test('native invalid signature and wrong public key reject without verified output', async () => {
    const subject = await producer();
    const compact = vectors.records[0].compact;
    const parts = compact.split('.');
    const signature = Buffer.from(parts[2], 'base64url');
    signature[0] ^= 1;
    parts[2] = signature.toString('base64url');
    await assert.rejects(subject.verifyCompact({compact: parts.join('.'), publicJwk: publicJwk('gate')}), code('SIGNATURE_INVALID'));
    await assert.rejects(subject.verifyCompact({compact, publicJwk: publicJwk('desk')}), code('SIGNATURE_INVALID'));
    assert.deepEqual(await subject.verifyCompact({compact, publicJwk: publicJwk('gate')}),
        new Uint8Array(Buffer.from(parts[1], 'base64url')));
});
