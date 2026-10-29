import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compose} from '../Composition.mjs';
import {vectors, publicJwk, signingKey} from '../CryptoFixtures.mjs';
import Security, {__deps__} from '@flancer32/pde-wire/security';
import {CompactSign} from 'jose';

const limits = {maxBytes: 100000, maxDepth: 100, maxTokens: 10000};
const bytes = value => new TextEncoder().encode(value);
const b64 = value => Buffer.from(value).toString('base64url');
const hash = value => createHash('sha256').update(value).digest('base64url');
const header = {alg: 'Ed25519', typ: 'pde+jws', kid: vectors.keys.gate.thumbprint};
const setup = async () => {
    const container = await compose({cryptoProvider: true});
    return {container, security: await container.get('Pde_Wire_Security$')};
};
const signed = async (payload, protectedHeader = header, signer = 'gate') => new CompactSign(
    typeof payload === 'string' ? bytes(payload) : payload).setProtectedHeader(protectedHeader).sign(await signingKey(signer));
// Independent raw signing permits deliberately invalid/duplicate protected-header bytes.
const signedRaw = async (payload, protectedText) => {
    const input = b64(bytes(protectedText)) + '.' + b64(typeof payload === 'string' ? bytes(payload) : payload);
    return input + '.' + b64(new Uint8Array(await crypto.subtle.sign('Ed25519', await signingKey('gate'), bytes(input))));
};
const frozen = value => {
    if (value && typeof value === 'object') {
        assert(Object.isFrozen(value)); for (const child of Object.values(value)) frozen(child);
    }
};
for (const record of vectors.records) test(`S2 frozen ${record.name}: exact signature, payload, thumbprint and Compact hash`, async () => {
    const {container, security} = await setup();
    assert.equal((await container.get('Pde_Wire_Security')).default, Security);
    assert(Object.isFrozen(__deps__)); assert(Object.isFrozen(__deps__.default));
    const publicKey = publicJwk(record.signer);
    const result = await security.verifySignature({compact: record.compact, publicJwk: publicKey, limits});
    assert.equal(result.compact, record.compact);
    assert.deepEqual(JSON.parse(JSON.stringify(result.message)), record.payload);
    assert.deepEqual(result.header, JSON.parse(Buffer.from(record.compact.split('.')[0], 'base64url')));
    assert.deepEqual(result.payloadBytes, new Uint8Array(Buffer.from(record.compact.split('.')[1], 'base64url')));
    assert.equal(result.messageHash, record.sha256); assert.equal(result.messageHash, hash(record.compact));
    assert.equal(result.signerKey, vectors.keys[record.signer].thumbprint);
    frozen(result.message); frozen(result.header); assert(Object.isFrozen(result));
    result.payloadBytes.fill(0);
    assert.deepEqual(JSON.parse(JSON.stringify((await security.verifySignature({compact: record.compact, publicJwk: publicKey, limits})).message)), record.payload);
    const key = await signingKey(record.signer);
    const produced = await security.signLogical({message: record.payload, key, publicJwk: publicKey, limits});
    assert.deepEqual(JSON.parse(Buffer.from(produced.split('.')[1], 'base64url')), record.payload);
    assert.equal(await security.signLogical({message: record.payload, key, publicJwk: publicKey, limits}), produced);
    // Exact fixture reproduction uses its original bytes; Codec may choose another member order.
    const capability = await container.get('Pde_Wire_Api_Crypto$');
    assert.equal(await capability.signCompact({payloadBytes: new Uint8Array(Buffer.from(record.compact.split('.')[1], 'base64url')),
        protectedHeader: result.header, key, publicJwk: publicKey}), record.compact);
    assert.equal((await security.verifySignature({compact: produced, publicJwk: publicKey, limits})).compact, produced);
});
for (const record of vectors.negatives) test(`S2 negative fixture ${record.name}`, async () => {
    const {security} = await setup();
    const code = record.name === 'invalid-signature' ? 'SIGNATURE_INVALID' : record.name === 'deprecated-algorithm' ? 'UNSUPPORTED' : 'MALFORMED';
    await assert.rejects(security.verifySignature({compact: record.compact, publicJwk: publicJwk('gate'), limits}), {code});
});

test('fresh nonextractable key, independent Containers and complete Resource round trip', async () => {
    const first = await setup(), second = await setup(); assert.notEqual(first.security, second.security);
    const keys = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
    assert.equal(keys.privateKey.extractable, false);
    const exported = await crypto.subtle.exportKey('jwk', keys.publicKey);
    const jwk = {kty: exported.kty, crv: exported.crv, x: exported.x};
    const gate = hash(JSON.stringify({crv: 'Ed25519', kty: 'OKP', x: jwk.x}));
    const message = {...vectors.records.find(record => record.payload.kind === 'invocation.request').payload,
        gate, arguments: JSON.parse('{"custom":{"__proto__":[0.25,"Ж😀",null]},"lv":1.5}')};
    const compact = await first.security.signLogical({message, key: keys.privateKey, publicJwk: jwk, limits});
    const result = await second.security.verifySignature({compact, publicJwk: jwk, limits});
    assert.deepEqual(JSON.parse(JSON.stringify(result.message)), message);
    assert.equal(result.signerKey, gate); assert.equal(result.messageHash, hash(compact));
    frozen(result.message);
    await assert.rejects(first.security.signLogical({message, key: await signingKey('gate'), publicJwk: jwk, limits}), {code: 'INVALID_INPUT'});
});

test('valid signatures cannot bypass strict header, UTF-8, duplicate or Logical validation', async () => {
    const {security} = await setup();
    const payload = JSON.stringify(vectors.records[0].payload);
    const malformed = [payload.replace('"lv":1', '"lv":1,"lv":1'), payload.replace('"lv":1', '"lv":1,"\\u006cv":1'),
        payload.replace('"lv":1', '"lv":9007199254740993'), payload.replace('"lv":1', '"lv":1.00000000000000001'),
        payload.replace('"lv":1', '"lv":1e309'), payload.replace('"kind":"session.hello"', '"kind":"\\ud800"'),
        payload.replace('"lv":1', '"lv":1,"extra":true'), payload.replace('"lv":1,', ''),
        payload.replace('"gateKey":{', '"gateKey":{"extra":1,'), bytes('\ufeff' + payload), new Uint8Array([0xff])];
    for (const invalid of malformed) await assert.rejects(security.verifySignature({compact: await signed(invalid), publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
    await assert.rejects(security.verifySignature({compact: await signed(payload.replace('"lv":1', '"lv":3')), publicJwk: publicJwk('gate'), limits}), {code: 'UNSUPPORTED'});
    const headerText = JSON.stringify(header);
    for (const text of [headerText.replace('"alg":', '"alg":"Ed25519","alg":'),
        headerText.replace('"alg":', '"\\u0061lg":"Ed25519","alg":'), '\ufeff' + headerText,
        headerText.replace('"kid":', '"bad":"\\ud800","kid":')]) {
        await assert.rejects(security.verifySignature({compact: await signedRaw(payload, text), publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
    }
    for (const extra of [{extra: 'value'}, {crit: ['kid']}, {b64: false}, {jku: 'https://invalid.example'},
        {x5u: 'https://invalid.example'}, {jwk: publicJwk('gate')}, {x5c: []}, {zip: 'DEF'}]) {
        await assert.rejects(security.verifySignature({compact: await signedRaw(payload, JSON.stringify({...header, ...extra})), publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
    }
    for (const alg of ['none', 'EdDSA']) await assert.rejects(security.verifySignature({compact: await signedRaw(payload, JSON.stringify({...header, alg})), publicJwk: publicJwk('gate'), limits}), {code: 'UNSUPPORTED'});
    for (const h of [{...header, kid: vectors.keys.desk.thumbprint}, {alg: header.alg, kid: header.kid}, {...header, typ: 1}]) {
        await assert.rejects(security.verifySignature({compact: await signedRaw(payload, JSON.stringify(h)), publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
    }
    await assert.rejects(security.verifySignature({compact: await signed(payload, {...header, typ: 'JWT'}), publicJwk: publicJwk('gate'), limits}), {code: 'UNSUPPORTED'});
    // Same protected fields and payload meaning, different valid bytes/order: accept original string.
    const reordered = await signedRaw(JSON.stringify(Object.fromEntries(Object.entries(vectors.records[0].payload).reverse())),
        JSON.stringify({kid: header.kid, typ: header.typ, alg: header.alg}));
    assert.equal((await security.verifySignature({compact: reordered, publicJwk: publicJwk('gate'), limits})).compact, reordered);
    const parts = vectors.records[0].compact.split('.');
    parts[1] = b64(bytes(JSON.stringify(Object.fromEntries(Object.entries(vectors.records[0].payload).reverse()))));
    await assert.rejects(security.verifySignature({compact: parts.join('.'), publicJwk: publicJwk('gate'), limits}), {code: 'SIGNATURE_INVALID'});
});

test('Compact rejects padding, alphabet, framing, signature sizes and unused pad bits in every segment', async () => {
    const {security} = await setup();
    const original = vectors.records[0].compact;
    const parts = original.split('.');
    const invalid = ['', 'a.b.c', original + '.x', parts.slice(0, 2).join('.'), parts[0] + '..' + parts[2],
        '.' + parts.slice(1).join('.'), original + '\n', original + ' ', original + 'é'];
    for (let index = 0; index < 3; index++) {
        for (const suffix of ['=', '*', '\r', '+', '/']) {
            const changed = [...parts]; changed[index] += suffix; invalid.push(changed.join('.'));
        }
        const changed = [...parts]; changed[index] = 'A'; invalid.push(changed.join('.'));
        // AB and AAB have nonzero unused bits independent of original segment lengths.
        for (const segment of ['AB', 'AAB']) { const copy = [...parts]; copy[index] = segment; invalid.push(copy.join('.')); }
    }
    for (const size of [0, 1, 63, 65]) { const copy = [...parts]; copy[2] = b64(new Uint8Array(size)); invalid.push(copy.join('.')); }
    for (const compact of invalid) await assert.rejects(security.verifySignature({compact, publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
});

test('local JWKs are exact, getter-free and canonical; wrong explicit key cannot be selected by kid', async () => {
    const {security} = await setup(); let reads = 0;
    for (const jwk of [{...publicJwk('gate'), d: 'private'}, {...publicJwk('gate'), extra: true},
        {...publicJwk('gate'), crv: 'X25519'}, {...publicJwk('gate'), kty: 'EC'},
        {...publicJwk('gate'), x: publicJwk('gate').x + '='}, {...publicJwk('gate'), x: 'A'.repeat(42) + 'B'},
        {kty: 'OKP', crv: 'Ed25519', get x() {reads++; return publicJwk('gate').x;}}]) {
        await assert.rejects(security.verifySignature({compact: vectors.records[0].compact, publicJwk: jwk, limits}), {code: 'INVALID_INPUT'});
    }
    assert.equal(reads, 0);
    await assert.rejects(security.verifySignature({compact: vectors.records[0].compact, publicJwk: publicJwk('desk'), limits}), {code: 'MALFORMED'});
    // A valid wrong key with its matching kid reaches primitive verification and returns SIGNATURE_INVALID.
    const parts = vectors.records[0].compact.split('.'); parts[0] = b64(bytes(JSON.stringify({...header, kid: vectors.keys.desk.thumbprint})));
    await assert.rejects(security.verifySignature({compact: parts.join('.'), publicJwk: publicJwk('desk'), limits}), {code: 'SIGNATURE_INVALID'});
});

test('fixed Gate identity, embedded keys and revision view constrain signing and verification', async () => {
    const {security} = await setup();
    for (const kind of ['session.hello', 'session.confirm', 'snapshot.accepted', 'invocation.request']) {
        const message = structuredClone(vectors.records.find(record => record.payload.kind === kind)?.payload || vectors.records[0].payload);
        if (message.kind !== kind) continue;
        message.gate = vectors.keys.desk.thumbprint;
        await assert.rejects(security.signLogical({message, key: await signingKey('gate'), publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
        await assert.rejects(security.verifySignature({compact: await signed(JSON.stringify(message)), publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
    }
    for (const kind of ['session.hello', 'session.challenge']) {
        const record = vectors.records.find(record => record.payload.kind === kind);
        const message = structuredClone(record.payload); message[kind === 'session.hello' ? 'gateKey' : 'deskKey'] = publicJwk(record.signer === 'gate' ? 'desk' : 'gate');
        await assert.rejects(security.signLogical({message, key: await signingKey(record.signer), publicJwk: publicJwk(record.signer), limits}), {code: 'MALFORMED'});
    }
});

test('exact complete byte/depth/token ceilings, input mutation and getter rejection', async () => {
    const {security} = await setup(); const record = vectors.records[0];
    const payload = record.payload;
    const tokenCount = text => text.match(/"(?:[^"\\]|\\.)*"|[{}\[\]:,]|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g).length;
    const exact = {maxBytes: record.compact.length, maxDepth: 2, maxTokens: tokenCount(JSON.stringify(payload))};
    assert.equal((await security.verifySignature({compact: record.compact, publicJwk: publicJwk('gate'), limits: exact})).compact, record.compact);
    const key = await signingKey('gate');
    assert.equal(await security.signLogical({message: payload, key, publicJwk: publicJwk('gate'), limits: exact}), record.compact);
    for (const name of Object.keys(exact)) {
        const bound = {...exact, [name]: exact[name] - 1};
        await assert.rejects(security.verifySignature({compact: record.compact, publicJwk: publicJwk('gate'), limits: bound}), {code: 'LIMIT_EXCEEDED'});
        await assert.rejects(security.signLogical({message: payload, key, publicJwk: publicJwk('gate'), limits: bound}), {code: 'LIMIT_EXCEEDED'});
    }
    for (const name of Object.keys(limits)) for (const value of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '10']) {
        await assert.rejects(security.verifySignature({compact: record.compact, publicJwk: publicJwk('gate'), limits: {...limits, [name]: value}}), {code: 'INVALID_INPUT'});
    }
    let reads = 0;
    for (const input of [{get compact() {reads++;}, publicJwk: publicJwk('gate'), limits},
        {compact: record.compact, get publicJwk() {reads++;}, limits}, {compact: record.compact, publicJwk: publicJwk('gate'), get limits() {reads++;}}]) {
        await assert.rejects(security.verifySignature(input), {code: 'INVALID_INPUT'});
    }
    const message = structuredClone(payload); message.toJSON = () => {reads++;};
    await assert.rejects(security.signLogical({message, key, publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
    assert.equal(reads, 0);
    const mutable = structuredClone(payload), jwk = {...publicJwk('gate')}, mutableLimits = {...limits};
    const pending = security.signLogical({message: mutable, key, publicJwk: jwk, limits: mutableLimits});
    mutable.gate = 'bad'; mutable.gateKey.x = 'bad'; jwk.x = 'bad'; mutableLimits.maxBytes = 1;
    assert.equal(await pending, record.compact);
});

test('all twelve kinds and direction-specific revision views use only determinable identity checks', async () => {
    const {examples} = await import('../Fixtures.mjs');
    const {security} = await setup();
    const gateKinds = ['session.hello', 'session.confirm', 'snapshot.accepted', 'invocation.request', 'gate.observation'];
    const kinds = ['session.hello', 'session.challenge', 'session.confirm', 'trust.acceptance', 'snapshot.revision',
        'snapshot.publish', 'snapshot.accepted', 'invocation.request', 'invocation.result', 'relationship.status', 'gate.observation', 'desk.observation'];
    for (const kind of kinds) {
        const message = structuredClone(examples[kind]); message.gate = vectors.keys.gate.thumbprint;
        if (kind === 'session.hello') message.gateKey = publicJwk('gate');
        if (kind === 'session.challenge') message.deskKey = publicJwk('desk');
        const signers = kind === 'relationship.status' ? ['gate', 'desk'] : [gateKinds.includes(kind) || kind === 'snapshot.revision' && message.view === 'accepted' ? 'gate' : 'desk'];
        for (const signer of signers) {
            const compact = await security.signLogical({message, key: await signingKey(signer), publicJwk: publicJwk(signer), limits});
            assert.deepEqual(JSON.parse(JSON.stringify((await security.verifySignature({compact, publicJwk: publicJwk(signer), limits})).message)), message);
        }
        if (gateKinds.includes(kind)) {
            const wrong = {...message, gate: vectors.keys.desk.thumbprint};
            await assert.rejects(security.signLogical({message: wrong, key: await signingKey('gate'), publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
            await assert.rejects(security.verifySignature({compact: await signed(JSON.stringify(wrong)), publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
        }
    }
    for (const view of ['current', 'accepted']) {
        const message = {...examples['snapshot.revision'], gate: vectors.keys.gate.thumbprint,
            revision: '0', contentHash: vectors.derived.contentHash, view};
        const signer = view === 'accepted' ? 'gate' : 'desk';
        const compact = await security.signLogical({message, key: await signingKey(signer), publicJwk: publicJwk(signer), limits});
        assert.equal((await security.verifySignature({compact, publicJwk: publicJwk(signer), limits})).message.view, view);
        if (view === 'accepted') {
            await assert.rejects(security.signLogical({message, key: await signingKey('desk'), publicJwk: publicJwk('desk'), limits}), {code: 'MALFORMED'});
            await assert.rejects(security.verifySignature({compact: await signed(JSON.stringify(message), {...header, kid: vectors.keys.desk.thumbprint}, 'desk'), publicJwk: publicJwk('desk'), limits}), {code: 'MALFORMED'});
        }
    }
    // Embedded challenge key comparison applies on ingress too.
    const challenge = {...vectors.records.find(record => record.name === 'challenge').payload, deskKey: publicJwk('gate')};
    await assert.rejects(security.verifySignature({compact: await signed(JSON.stringify(challenge),
        {...header, kid: vectors.keys.desk.thumbprint}, 'desk'), publicJwk: publicJwk('desk'), limits}), {code: 'MALFORMED'});
});

test('signed header JSON obeys explicit depth/token ceilings and invalid UTF-8; outbound values stay descriptor-safe', async () => {
    const {security} = await setup(); const payload = JSON.stringify(vectors.records[0].payload);
    const deepHeader = {...header, extra: [[[]]]};
    await assert.rejects(security.verifySignature({compact: await signedRaw(payload, JSON.stringify(deepHeader)),
        publicJwk: publicJwk('gate'), limits: {...limits, maxDepth: 2}}), {code: 'LIMIT_EXCEEDED'});
    const tokenHeader = {...header, extra: Array(100).fill(null)};
    await assert.rejects(security.verifySignature({compact: await signedRaw(payload, JSON.stringify(tokenHeader)),
        publicJwk: publicJwk('gate'), limits: {...limits, maxTokens: 20}}), {code: 'LIMIT_EXCEEDED'});
    const parts = vectors.records[0].compact.split('.'); parts[0] = b64(new Uint8Array([0xff]));
    await assert.rejects(security.verifySignature({compact: parts.join('.'), publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
    const request = vectors.records.find(record => record.payload.kind === 'invocation.request').payload;
    let reads = 0;
    for (const value of [new Uint8Array(new SharedArrayBuffer(1)), new Uint8Array(1),
        {get secret() {reads++;}}, {toJSON() {reads++;}}, Object.create({inherited: true})]) {
        await assert.rejects(security.signLogical({message: {...request, arguments: value},
            key: await signingKey('gate'), publicJwk: publicJwk('gate'), limits}), {code: 'MALFORMED'});
    }
    assert.equal(reads, 0);
});


test('S1.2 native verification provider failures survive Security verification and post-sign binding', async () => {
    const {security} = await setup();
    const key = await signingKey('gate');
    const publicKey = publicJwk('gate');
    const nativeVerify = crypto.subtle.verify;
    try {
        crypto.subtle.verify = async () => { throw new Error('private provider diagnostic'); };
        for (const operation of [
            () => security.verifySignature({compact: vectors.records[0].compact, publicJwk: publicKey, limits}),
            () => security.signLogical({message: vectors.records[0].payload, key, publicJwk: publicKey, limits}),
        ]) {
            await assert.rejects(operation(), error => {
                assert.equal(error.code, 'PROVIDER_UNAVAILABLE');
                assert.equal(Object.hasOwn(error, 'cause'), false);
                assert(!error.message.includes('private provider diagnostic'));
                return true;
            });
        }
    } finally { crypto.subtle.verify = nativeVerify; }
});
