import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../Composition.mjs';

const limits = {maxBytes: 10000, maxDepth: 10, maxTokens: 1000};
const jwk = {kty: 'OKP', crv: 'Ed25519', x: 'A'.repeat(43)};
const signer = 'A'.repeat(43);
const header = {alg: 'Ed25519', typ: 'pde+jws', kid: signer};
const payload = new TextEncoder().encode('{"kind":"relationship.status"}');
const compact = [JSON.stringify(header), new TextDecoder().decode(payload), null]
    .map((value, index) => Buffer.from(index === 2 ? new Uint8Array(64) : value).toString('base64url')).join('.');
const message = Object.freeze({kind: 'relationship.status', gate: 'unrelated Gate identity', extra: Object.freeze([1])});
const setup = async (overrides = {}) => {
    const calls = [];
    const collaborators = {
        crypto: {sha256: async input => {calls.push(['hash', input.bytes.slice()]); return new Uint8Array(32);},
            verifyCompact: async input => {calls.push(['verify', input]); return payload.slice();},
            signCompact: async input => {calls.push(['sign', input]); return compact;}},
        decodeLogical: input => {calls.push(['decode', input]); return message;},
        encodeLogical: input => {calls.push(['encode', input]); return payload.slice();},
        raw: {parse: input => {calls.push(['header', input]); return header;}},
        logical: {validateSnapshot() {throw new Error('unexpected S3 call');}, validateAuthorization() {throw new Error('unexpected S3 call');}},
        jcs() {throw new Error('unexpected S3 call');},
        ...overrides,
    };
    const container = await compose({substitutions: [
        ['Pde_Wire_Api_Crypto$', collaborators.crypto],
        ['Pde_Wire_Codec__decodeLogical$', collaborators.decodeLogical],
        ['Pde_Wire_Codec__encodeLogical$', collaborators.encodeLogical],
        ['Pde_Wire_Internal_Raw$', collaborators.raw],
        ['Pde_Wire_Internal_Logical$', collaborators.logical],
        ['npm:canonicalize__default', collaborators.jcs],
    ]});
    return {subject: await container.get('Pde_Wire_Security$'), calls, collaborators};
};
const input = () => ({compact, publicJwk: jwk, limits});
const signInput = () => ({message, key: {}, publicJwk: jwk, limits});
const sanitized = code => error => {
    assert.equal(Object.getPrototypeOf(error), Error.prototype);
    assert.equal(error.code, code); assert.equal(error.message, 'Wire security: ' + code);
    assert.equal(Object.hasOwn(error, 'cause'), false); assert.deepEqual(Object.keys(error), ['code']);
    return true;
};

test('verification delegates original Compact once and decodes only authenticated exact payload', async () => {
    const {subject, calls} = await setup();
    const result = await subject.verifySignature(input());
    assert.deepEqual(calls.map(([name]) => name), ['header', 'hash', 'verify', 'decode', 'hash']);
    assert.equal(calls[2][1].compact, compact); assert.notEqual(calls[2][1].publicJwk, jwk);
    assert.equal(new TextDecoder().decode(calls[1][1]), '{"crv":"Ed25519","kty":"OKP","x":"' + jwk.x + '"}');
    assert.deepEqual(calls[3][1].bytes, payload); assert.deepEqual(calls[4][1], new TextEncoder().encode(compact));
    assert.equal(result.message, message); assert.equal(result.signerKey, signer);
    assert.deepEqual(result.payloadBytes, payload); assert.notEqual(result.payloadBytes, payload);
    assert.deepEqual(Object.keys(subject).sort(), ['compactHash', 'deriveAuthorization', 'deriveSession', 'nonce', 'signLogical', 'snapshotDigest', 'thumbprint', 'verifySignature']);
});
test('signing encodes once before hashing or signing and checks returned header/payload without reserialization', async () => {
    const {subject, calls} = await setup();
    assert.equal(await subject.signLogical(signInput()), compact);
    assert.deepEqual(calls.map(([name]) => name), ['encode', 'hash', 'header', 'sign', 'header']);
    const request = calls.find(([name]) => name === 'sign')[1];
    assert.deepEqual(request.protectedHeader, header); assert.deepEqual(request.payloadBytes, payload);
    assert(Object.isFrozen(request.protectedHeader));
});
for (const code of ['INVALID_INPUT', 'MALFORMED', 'UNSUPPORTED', 'LIMIT_EXCEEDED', 'VERIFICATION_FAILED', 'SIGNATURE_INVALID', 'PROVIDER_UNAVAILABLE']) {
    test(`preserves sanitized ${code} from Crypto and produces no partial verified result`, async () => {
        const {subject, calls} = await setup({crypto: {sha256: async () => new Uint8Array(32), verifyCompact: async () => {
            throw Object.assign(new Error('secret payload/key/provider stack'), {code, cause: 'secret'});
        }}});
        await assert.rejects(subject.verifySignature(input()), sanitized(code));
        assert.equal(calls.some(([name]) => name === 'decode'), false);
    });
}
test('known parser/encoder failures preserve codes while unexpected exceptions fail closed', async () => {
    for (const phase of ['raw', 'decodeLogical', 'encodeLogical']) {
        for (const code of ['MALFORMED', 'LIMIT_EXCEEDED', undefined]) {
            const thrower = () => {throw Object.assign(new Error('secret'), code ? {code} : {});};
            const {subject} = await setup({[phase]: phase === 'raw' ? {parse: thrower} : thrower});
            await assert.rejects(phase === 'encodeLogical' ? subject.signLogical(signInput()) : subject.verifySignature(input()), sanitized(code || 'PROVIDER_UNAVAILABLE'));
        }
    }
});
test('mismatching, shared, resizable, detached and accessor-shadowed Crypto byte outputs fail or copy safely', async () => {
    const variants = [new Uint8Array([1]), new Uint8Array(new SharedArrayBuffer(payload.length)),
        new Uint8Array(new ArrayBuffer(payload.length, {maxByteLength: 1000})), Object.create(Uint8Array.prototype)];
    const detached = payload.slice(); structuredClone(detached.buffer, {transfer: [detached.buffer]}); variants.push(detached);
    for (const value of variants) {
        const {subject, calls} = await setup({crypto: {sha256: async () => new Uint8Array(32), verifyCompact: async () => value}});
        await assert.rejects(subject.verifySignature(input()), sanitized('PROVIDER_UNAVAILABLE'));
        assert.equal(calls.some(([name]) => name === 'decode'), false);
    }
    let reads = 0;
    const shadowed = payload.slice();
    for (const name of ['buffer', 'byteLength', 'byteOffset']) Object.defineProperty(shadowed, name, {get() {reads++; throw new Error('secret');}});
    shadowed[Symbol.iterator] = () => {throw new Error('secret');};
    const {subject} = await setup({crypto: {sha256: async () => new Uint8Array(32), verifyCompact: async () => shadowed}});
    assert.deepEqual((await subject.verifySignature(input())).payloadBytes, payload); assert.equal(reads, 0);
});
test('SHA-256 collaborator must return exactly 32 ordinary unshared bytes', async () => {
    for (const value of [new Uint8Array(31), new Uint8Array(33), new Uint8Array(new SharedArrayBuffer(32)), {}, null]) {
        const {subject} = await setup({crypto: {sha256: async () => value}});
        await assert.rejects(subject.verifySignature(input()), sanitized('PROVIDER_UNAVAILABLE'));
        await assert.rejects(subject.signLogical(signInput()), sanitized('PROVIDER_UNAVAILABLE'));
    }
});
test('wrong kid and malformed header stop before Crypto verification', async () => {
    for (const value of [{...header, kid: 'E'.repeat(42) + 'A'}, {...header, extra: 'secret'}, {...header, alg: 'none'}, null]) {
        const {subject, calls} = await setup({raw: {parse: () => value}});
        await assert.rejects(subject.verifySignature(input()));
        assert.equal(calls.some(([name]) => name === 'verify'), false);
    }
});
test('invalid local descriptors and ceilings execute no getter, serializer or Crypto', async () => {
    const {subject, calls} = await setup(); let reads = 0;
    for (const wrapper of [undefined, null, 1, {}, {compact, publicJwk: jwk},
        {get compact() {reads++;}, publicJwk: jwk, limits},
        {compact, publicJwk: jwk, limits: {maxBytes: 1, maxDepth: 1, get maxTokens() {reads++;}}}]) {
        await assert.rejects(subject.verifySignature(wrapper), sanitized('INVALID_INPUT'));
    }
    for (const name of ['message', 'key', 'publicJwk', 'limits']) {
        const wrapper = signInput(); Object.defineProperty(wrapper, name, {get() {reads++;}});
        await assert.rejects(subject.signLogical(wrapper), sanitized('INVALID_INPUT'));
    }
    assert.equal(reads, 0); assert.equal(calls.length, 0);
});
test('size and canonical framing rejection happens before Raw, SHA or Crypto', async () => {
    const {subject, calls} = await setup();
    await assert.rejects(subject.verifySignature({...input(), compact: 'A'.repeat(limits.maxBytes + 1)}), sanitized('LIMIT_EXCEEDED'));
    for (const value of ['A.A.A', 'AA.AA.' + 'A'.repeat(86) + '=', 'AA.AA.' + 'A'.repeat(85) + 'B', 'AA..' + 'A'.repeat(86)]) {
        await assert.rejects(subject.verifySignature({...input(), compact: value}), sanitized('MALFORMED'));
    }
    assert.equal(calls.length, 0);
});
test('awaited signing captures all validated input scalars, limits and payload before caller mutation', async () => {
    let release; const waiting = new Promise(resolve => {release = resolve;});
    let encoded;
    const {subject} = await setup({encodeLogical: () => (encoded = payload.slice()), crypto: {
        sha256: async () => {await waiting; return new Uint8Array(32);},
        signCompact: async request => {assert.deepEqual(request.payloadBytes, payload); return compact;},
    }});
    const request = signInput(); request.message = {...message}; request.publicJwk = {...jwk}; request.limits = {...limits};
    const pending = subject.signLogical(request);
    // Encoder products are copied too: collaborators/callers cannot mutate bytes during hashing.
    encoded.fill(0); request.message.kind = 'session.hello'; request.publicJwk.x = 'bad'; request.limits.maxBytes = 1;
    release(); assert.equal(await pending, compact);
});
test('provider returned Compact must meet output profile and retain the encoded payload', async () => {
    for (const output of ['bad', compact + ' ', compact.replace(compact.split('.')[1], 'e30'), compact.replace(compact.split('.')[2], 'AA')]) {
        const {subject} = await setup({crypto: {sha256: async () => new Uint8Array(32), signCompact: async () => output}});
        await assert.rejects(subject.signLogical(signInput()));
    }
});

test('signature provider failures and native exceptions retain bounded codes on outbound signing', async () => {
    for (const code of ['VERIFICATION_FAILED', 'SIGNATURE_INVALID', 'PROVIDER_UNAVAILABLE', 'UNSUPPORTED', undefined]) {
        const {subject} = await setup({crypto: {sha256: async () => new Uint8Array(32), signCompact: async () => {
            throw Object.assign(new Error('secret key handle and native stack'), code ? {code} : {});
        }}});
        await assert.rejects(subject.signLogical(signInput()), sanitized(code || 'PROVIDER_UNAVAILABLE'));
    }
});
test('header and payload canonical pad-bit validation completes before any collaborator', async () => {
    const {subject, calls} = await setup();
    for (const index of [0, 1, 2]) for (const value of ['AB', 'AAB']) {
        const parts = compact.split('.'); parts[index] = value;
        await assert.rejects(subject.verifySignature({...input(), compact: parts.join('.')}), sanitized('MALFORMED'));
    }
    const parts = compact.split('.'); parts[2] = parts[2].slice(0, -1) + 'B';
    await assert.rejects(subject.verifySignature({...input(), compact: parts.join('.')}), sanitized('MALFORMED'));
    assert.equal(calls.length, 0);
});

const s3Setup = async (overrides = {}) => {
    const calls = [];
    const data = Object.freeze({initialGrants: Object.freeze(['a']), gate: signer});
    const snapshot = Object.freeze({operations: Object.freeze([])});
    const collaborators = {
        crypto: {sha256: async ({bytes}) => {calls.push(['hash', bytes.slice()]); return new Uint8Array(32);},
            randomBytes: input => {calls.push(['random', input]); return new Uint8Array(32).fill(255);}},
        logical: {validateSnapshot: (value, limits) => {calls.push(['snapshot', value, limits]); return snapshot;},
            validateAuthorization: value => {calls.push(['authorization', value]); return data;}},
        jcs: value => {calls.push(['jcs', value]); return '{"qualified":true}';},
        ...overrides,
    };
    return {...await setup(collaborators), calls, collaborators};
};
const auth = () => ({gate: signer, account: 'uuid', desk: 'uuid', gateKey: signer, deskKey: signer,
    establishment: signer, authorizationNonce: signer, initialGrants: ['a']});

test('S3 domains contain one zero byte and JCS sees only qualified collaborators', async () => {
    const {subject, calls} = await s3Setup();
    const input = {snapshot: {untrusted: true}, limits};
    const output = await subject.snapshotDigest(input);
    assert.deepEqual(calls.map(([name]) => name), ['snapshot', 'jcs', 'hash']);
    assert.notEqual(calls[1][1], input.snapshot); assert(Object.isFrozen(calls[1][1]));
    assert.deepEqual(calls[2][1], new TextEncoder().encode('PDE3-WIRE1/snapshot\0{"qualified":true}'));
    assert.deepEqual(output.canonicalBytes, new TextEncoder().encode('{"qualified":true}'));
    assert(Object.isFrozen(output));
    calls.length = 0;
    assert.deepEqual(await subject.deriveAuthorization(auth()), {approvalHash: signer, authorization: signer});
    assert.deepEqual(calls.map(([name]) => name), ['authorization', 'jcs', 'hash', 'jcs', 'hash']);
    assert.equal(new TextDecoder().decode(calls[2][1]), 'PDE3-WIRE1/approval\0{"qualified":true}');
    assert.equal(new TextDecoder().decode(calls[4][1]), 'PDE3-WIRE1/authorization\0{"qualified":true}');
});
test('S3 no canonicalizer or hash executes on failed input qualification', async () => {
    for (const code of ['MALFORMED', 'LIMIT_EXCEEDED', 'UNSUPPORTED', 'INVALID_INPUT']) {
        const {subject, calls} = await s3Setup({logical: {validateSnapshot() {throw {code, message: 'secret'};},
            validateAuthorization() {throw {code, message: 'secret'};}}});
        await assert.rejects(subject.snapshotDigest({snapshot: {}, limits}), sanitized(code));
        await assert.rejects(subject.deriveAuthorization(auth()), sanitized(code));
        assert.deepEqual(calls, []);
    }
});
test('S3 sanitizes JCS and SHA faults, invalid canonicalizer output and malformed provider bytes', async () => {
    for (const failure of [new Error('secret payload and internal paths'), {code: 'NOT_WIRE', message: 'secret'}]) {
        const {subject} = await s3Setup({jcs() {throw failure;}});
        await assert.rejects(subject.snapshotDigest({snapshot: {}, limits}), sanitized('PROVIDER_UNAVAILABLE'));
        await assert.rejects(subject.deriveAuthorization(auth()), sanitized('PROVIDER_UNAVAILABLE'));
    }
    for (const output of [undefined, null, 1, {}, '\ud800']) {
        const {subject} = await s3Setup({jcs: () => output});
        await assert.rejects(subject.snapshotDigest({snapshot: {}, limits}), sanitized('PROVIDER_UNAVAILABLE'));
    }
    for (const bytes of [new Uint8Array(31), new Uint8Array(33), new Uint8Array(new SharedArrayBuffer(32)),
        new Uint8Array(new ArrayBuffer(32, {maxByteLength: 64})), new Uint16Array(32)]) {
        const {subject} = await s3Setup({crypto: {sha256: async () => bytes}});
        await assert.rejects(subject.snapshotDigest({snapshot: {}, limits}), sanitized('PROVIDER_UNAVAILABLE'));
        await assert.rejects(subject.compactHash({compact, limits}), sanitized('PROVIDER_UNAVAILABLE'));
        await assert.rejects(subject.thumbprint({publicJwk: jwk}), sanitized('PROVIDER_UNAVAILABLE'));
    }
    const {subject} = await s3Setup({crypto: {sha256: async () => {throw new Error('secret native cause');}}});
    for (const operation of [() => subject.compactHash({compact, limits}), () => subject.thumbprint({publicJwk: jwk}),
        () => subject.deriveAuthorization(auth()), () => subject.snapshotDigest({snapshot: {}, limits})]) {
        await assert.rejects(operation(), sanitized('PROVIDER_UNAVAILABLE'));
    }
});
test('nonce delegates exactly 32 bytes and returns canonical independent strings', async () => {
    const {subject, calls} = await s3Setup();
    assert.equal(await subject.nonce(), Buffer.alloc(32, 255).toString('base64url'));
    assert.equal(await subject.nonce(), Buffer.alloc(32, 255).toString('base64url'));
    assert.deepEqual(calls, [['random', {length: 32}], ['random', {length: 32}]]);
    const detached = new Uint8Array(32); structuredClone(detached.buffer, {transfer: [detached.buffer]});
    for (const output of [new Uint8Array(31), new Uint8Array(33), new Uint8Array(new SharedArrayBuffer(32)),
        new Uint8Array(new ArrayBuffer(32, {maxByteLength: 64})), new Uint16Array(32), detached, Buffer.alloc(32), null]) {
        const {subject} = await s3Setup({crypto: {randomBytes: () => output}});
        await assert.rejects(subject.nonce(), sanitized('PROVIDER_UNAVAILABLE'));
    }
    for (const failure of [new Error('native secret'), {code: 'PROVIDER_UNAVAILABLE', message: 'secret'}, {code: 'UNSUPPORTED'}]) {
        const {subject} = await s3Setup({crypto: {randomBytes() {throw failure;}}});
        await assert.rejects(subject.nonce(), sanitized(failure.code || 'PROVIDER_UNAVAILABLE'));
    }
});
test('Snapshot canonical output is independent of provider byte mutation', async () => {
    const {subject} = await s3Setup({crypto: {sha256: async ({bytes}) => {bytes.fill(0); return new Uint8Array(32);}}});
    const result = await subject.snapshotDigest({snapshot: {}, limits});
    assert.equal(new TextDecoder().decode(result.canonicalBytes), '{"qualified":true}');
});
