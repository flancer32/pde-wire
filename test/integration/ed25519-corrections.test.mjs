import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compose} from '../Composition.mjs';
import {vectors, publicJwk, signingKey} from '../CryptoFixtures.mjs';

const points = JSON.parse(await fs.readFile(new URL('../fixtures/ed25519-public-points.json', import.meta.url)));
const container = await compose({cryptoProvider: true});
const provider = await container.get('Pde_Wire_Api_Crypto$');
const security = await container.get('Pde_Wire_Security$');
const limits = {maxBytes: 100000, maxDepth: 100, maxTokens: 10000};
const encoded = value => Buffer.from(value).toString('base64url');
const artificialSignature = encoded(Buffer.from('01' + '00'.repeat(63), 'hex'));
const weakJwk = hex => ({kty: 'OKP', crv: 'Ed25519', x: encoded(Buffer.from(hex, 'hex'))});
const sanitized = code => error => {
    assert.equal(error.code, code);
    assert.equal(Object.hasOwn(error, 'cause'), false);
    assert.deepEqual(Object.keys(error), ['code']);
    assert.match(error.message, new RegExp(`^Wire (crypto|security): ${code}$`));
    return true;
};

for (const point of points.cases) {
    test(`public Crypto and Security reject ${point.name} (${point.reason})`, async () => {
        const publicJwk = weakJwk(point.hex);
        // RFC 7638 identity calculation is deliberately not proof of key validity.
        const gate = await security.thumbprint({publicJwk});
        const message = {...vectors.records.find(item => item.name === 'hello').payload,
            gate, gateKey: publicJwk};
        const compact = [encoded(JSON.stringify({alg: 'Ed25519', typ: 'pde+jws', kid: gate})),
            encoded(JSON.stringify(message)), artificialSignature].join('.');
        await assert.rejects(provider.verifyCompact({compact, publicJwk}), sanitized('INVALID_INPUT'));
        await assert.rejects(security.verifySignature({compact, publicJwk, limits}), sanitized('INVALID_INPUT'));
        await assert.rejects(provider.signCompact({payloadBytes: new TextEncoder().encode(JSON.stringify(message)),
            protectedHeader: {alg: 'Ed25519', typ: 'pde+jws', kid: gate},
            key: await signingKey('gate'), publicJwk}), sanitized('INVALID_INPUT'));
        await assert.rejects(security.signLogical({message, key: await signingKey('gate'), publicJwk, limits}),
            sanitized('INVALID_INPUT'));
        await assert.rejects(security.deriveSession({hello: compact, challenge: compact, confirm: compact,
            gateKey: publicJwk, deskKey: publicJwk, limits}), sanitized('INVALID_INPUT'));
    });
}

for (const g1Ms of [1000, 2000]) {
    test(`A1-01 original Hello g1Ms=${g1Ms} cannot produce VerifiedLogical`, async () => {
        const publicJwk = weakJwk('01' + '00'.repeat(31));
        const gate = await security.thumbprint({publicJwk});
        const message = {...vectors.records.find(item => item.name === 'hello').payload, gate, gateKey: publicJwk, g1Ms};
        const compact = [encoded(JSON.stringify({alg: 'Ed25519', typ: 'pde+jws', kid: gate})),
            encoded(JSON.stringify(message)), artificialSignature].join('.');
        await assert.rejects(security.verifySignature({compact, publicJwk, limits}), sanitized('INVALID_INPUT'));
    });
}

test('fresh nonextractable keys, correct signatures, wrong pair and corrupt signatures through Security', async () => {
    const keys = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
    const exported = await crypto.subtle.exportKey('jwk', keys.publicKey);
    const publicJwk = {kty: 'OKP', crv: 'Ed25519', x: exported.x};
    assert.equal(keys.privateKey.extractable, false);
    const gate = await security.thumbprint({publicJwk});
    const message = {...vectors.records.find(item => item.name === 'hello').payload, gate, gateKey: publicJwk};
    const compact = await security.signLogical({message, key: keys.privateKey, publicJwk, limits});
    assert.equal((await security.verifySignature({compact, publicJwk, limits})).message.gate, gate);
    await assert.rejects(security.signLogical({message, key: await signingKey('gate'), publicJwk, limits}),
        sanitized('INVALID_INPUT'));
    const parts = compact.split('.'), signature = Buffer.from(parts[2], 'base64url');
    signature[0] ^= 1; parts[2] = signature.toString('base64url');
    await assert.rejects(security.verifySignature({compact: parts.join('.'), publicJwk, limits}),
        sanitized('SIGNATURE_INVALID'));
    await assert.rejects(security.verifySignature({compact: parts.slice(0, 2).join('.'), publicJwk, limits}),
        sanitized('MALFORMED'));
});

test('all original positive Wire vectors still produce verified records', async () => {
    for (const record of vectors.records) {
        const verified = await security.verifySignature({compact: record.compact, publicJwk: publicJwk(record.signer), limits});
        assert.equal(verified.messageHash, record.sha256);
    }
});

test('pinned Wycheproof raw Ed25519 corpus remains correct on native WebCrypto', async () => {
    // Raw signature messages are not JWS signing inputs: this is native-provider
    // corpus evidence, alongside the real public JWS/Security tests above.
    const bytes = await fs.readFile(new URL('../fixtures/ed25519-wycheproof.json', import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),
        '752d2ea7d7c6cf4736381b6cbacb61f8182b126ab7cd9b058f00c50084975536');
    const corpus = JSON.parse(bytes), totals = {valid: 0, invalid: 0};
    for (const group of corpus.testGroups) {
        const publicJwk = weakJwk(group.publicKey.pk);
        const key = await crypto.subtle.importKey('jwk', publicJwk, 'Ed25519', false, ['verify']);
        for (const record of group.tests) {
            let actual = false;
            try {actual = await crypto.subtle.verify('Ed25519', key,
                Buffer.from(record.sig, 'hex'), Buffer.from(record.msg, 'hex'));} catch {}
            assert.equal(actual, record.result === 'valid', `Wycheproof tcId=${record.tcId}`);
            totals[record.result]++;
        }
    }
    assert.deepEqual(totals, {valid: 88, invalid: 63});
});
