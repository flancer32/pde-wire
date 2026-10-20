import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compose} from '../Composition.mjs';
import {vectors, publicJwk, signingKey} from '../CryptoFixtures.mjs';
import WebCrypto from '@flancer32/pde-wire/crypto/webcrypto';

test('ordinary host policy resolves the actual producer, explicit Web Crypto and abstract Crypto', async () => {
    const container = await compose({cryptoProvider: true});
    assert.equal((await container.get('Pde_Wire_Runtime_WebCrypto')).default, WebCrypto);
    assert.equal(await container.get('Pde_Wire_Api_WebCrypto'), crypto);
    const subject = await container.get('Pde_Wire_Api_Crypto$');
    assert.equal(subject, await container.get('Pde_Wire_Runtime_WebCrypto$'));
    assert.equal((await subject.sha256({bytes: new Uint8Array()})).length, 32);
    assert.equal(subject.randomBytes({length: 32}).length, 32);
    for (const record of vectors.records) {
        const jwk = publicJwk(record.signer);
        const [header, payload] = record.compact.split('.');
        const expected = new Uint8Array(Buffer.from(payload, 'base64url'));
        assert.deepEqual(await subject.verifyCompact({compact: record.compact, publicJwk: jwk}), expected, record.name);
        assert.equal(Buffer.from(await subject.sha256({bytes: new TextEncoder().encode(record.compact)})).toString('base64url'), record.sha256);
        const key = await signingKey(record.signer); assert.equal(key.extractable, false);
        assert.equal(await subject.signCompact({payloadBytes: expected,
            protectedHeader: JSON.parse(Buffer.from(header, 'base64url')), key, publicJwk: jwk}), record.compact);
        await assert.rejects(subject.verifyCompact({compact: record.compact,
            publicJwk: publicJwk(record.signer === 'gate' ? 'desk' : 'gate')}), {code: 'PROVIDER_UNAVAILABLE'});
    }
    const compact = vectors.records[0].compact;
    for (const index of [0, 1, 2]) {
        const parts = compact.split('.');
        const changed = Buffer.from(parts[index], 'base64url'); changed[Math.floor(changed.length / 2)] ^= 1;
        parts[index] = changed.toString('base64url');
        await assert.rejects(subject.verifyCompact({compact: parts.join('.'), publicJwk: publicJwk('gate')}));
    }
});

test('normative negative allocation preserves validly signed malformed logical bytes for S2', async () => {
    const subject = await (await compose({cryptoProvider: true})).get('Pde_Wire_Api_Crypto$');
    for (const record of vectors.negatives) {
        if (record.name === 'deprecated-algorithm') {
            await assert.rejects(subject.verifyCompact({compact: record.compact, publicJwk: publicJwk('gate')}), {code: 'UNSUPPORTED'});
        } else if (record.name === 'invalid-signature') {
            await assert.rejects(subject.verifyCompact({compact: record.compact, publicJwk: publicJwk('gate')}), {code: 'PROVIDER_UNAVAILABLE'});
        } else {
            const expected = new Uint8Array(Buffer.from(record.compact.split('.')[1], 'base64url'));
            assert.deepEqual(await subject.verifyCompact({compact: record.compact, publicJwk: publicJwk('gate')}), expected, record.name);
        }
    }
});

test('noncanonical Ed25519 S scalar and invalid public point do not verify on the qualified runtime', async () => {
    const subject = await (await compose({cryptoProvider: true})).get('Pde_Wire_Api_Crypto$');
    const parts = vectors.records[0].compact.split('.');
    const signature = Buffer.from(parts[2], 'base64url');
    // RFC 8032 order L; adding L gives an equivalent but noncanonical S >= L.
    const L = (1n << 252n) + 27742317777372353535851937790883648493n;
    let s = 0n; for (let i = 63; i >= 32; i--) s = (s << 8n) + BigInt(signature[i]);
    s += L; for (let i = 32; i < 64; i++) { signature[i] = Number(s & 255n); s >>= 8n; }
    parts[2] = signature.toString('base64url');
    await assert.rejects(subject.verifyCompact({compact: parts.join('.'), publicJwk: publicJwk('gate')}), {code: 'PROVIDER_UNAVAILABLE'});
    await assert.rejects(subject.verifyCompact({compact: vectors.records[0].compact,
        publicJwk: {kty: 'OKP', crv: 'Ed25519', x: Buffer.alloc(32, 255).toString('base64url')}}));
    // Real fresh key handles, independently of deterministic fixture identities.
    const keys = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
    const exported = await crypto.subtle.exportKey('jwk', keys.publicKey);
    const jwk = {kty: exported.kty, crv: exported.crv, x: exported.x};
    const compact = await subject.signCompact({payloadBytes: new Uint8Array([255, 0]),
        protectedHeader: {alg: 'Ed25519', typ: 'pde+jws'}, key: keys.privateKey, publicJwk: jwk});
    assert.deepEqual(await subject.verifyCompact({compact, publicJwk: jwk}), new Uint8Array([255, 0]));
});

test('missing host capability fails closed', async () => {
    await assert.rejects((await compose()).get('Pde_Wire_Runtime_WebCrypto$'));
});

test('fixture provenance and C04 equivalent JSON reserialization preserve the exact-byte distinction', async () => {
    const manifest = JSON.parse(await fs.readFile(new URL('../fixtures/wire-v1/crypto-source.json', import.meta.url), 'utf8'));
    const bytes = await fs.readFile(new URL('../fixtures/wire-v1/vectors.json', import.meta.url));
    assert.equal(manifest.commit, '5f7dc8d51309eee92310883ad39f1bf4b96e566d');
    assert.equal(manifest.sha256, createHash('sha256').update(bytes).digest('hex'));
    const subject = await (await compose({cryptoProvider: true})).get('Pde_Wire_Api_Crypto$');
    const parts = vectors.records[0].compact.split('.');
    const original = JSON.parse(Buffer.from(parts[1], 'base64url'));
    const reordered = Object.fromEntries(Object.entries(original).reverse());
    assert.deepEqual(reordered, original);
    parts[1] = Buffer.from(JSON.stringify(reordered)).toString('base64url');
    assert.notEqual(parts.join('.'), vectors.records[0].compact);
    await assert.rejects(subject.verifyCompact({compact: parts.join('.'), publicJwk: publicJwk('gate')}), {code: 'PROVIDER_UNAVAILABLE'});
    const none = [...parts]; none[0] = Buffer.from('{"alg":"none"}').toString('base64url');
    await assert.rejects(subject.verifyCompact({compact: none.join('.'), publicJwk: publicJwk('gate')}), {code: 'UNSUPPORTED'});
    await assert.rejects(subject.verifyCompact({compact: 'bad framing', publicJwk: publicJwk('gate')}), {code: 'MALFORMED'});
});
