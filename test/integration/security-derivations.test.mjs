import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {CompactSign} from 'jose';
import {compose} from '../Composition.mjs';
import {vectors, publicJwk, signingKey} from '../CryptoFixtures.mjs';
import {jsonLimits} from '../Fixtures.mjs';

const limits = {maxBytes: 100000, maxDepth: 100, maxTokens: 10000};
const record = name => vectors.records.find(item => item.name === name);
const snapshot = () => structuredClone(record('snapshot').payload.snapshot);
const authorization = () => {
    const {approvalHash, ...input} = vectors.derived.authorizationInput;
    return {...input, initialGrants: structuredClone(record('acceptance').payload.initialGrants)};
};
const transcript = (prefix = '') => ({hello: record(prefix + 'hello').compact,
    challenge: record(prefix + 'challenge').compact, confirm: record(prefix + 'confirm').compact,
    gateKey: publicJwk('gate'), deskKey: publicJwk('desk'), limits});
const setup = async () => {
    const container = await compose({cryptoProvider: true});
    return {container, security: await container.get('Pde_Wire_Security$')};
};
const hash = text => createHash('sha256').update(text).digest('base64url');
const signed = async (payload, signer) => new CompactSign(new TextEncoder().encode(
    typeof payload === 'string' ? payload : JSON.stringify(payload))).setProtectedHeader({alg: 'Ed25519', typ: 'pde+jws',
    kid: vectors.keys[signer].thumbprint}).sign(await signingKey(signer));
const frozen = value => {assert(Object.isFrozen(value)); for (const child of Object.values(value)) if (child && typeof child === 'object') frozen(child);};

test('v2 handshake binds signed transcript without clock readings and rejects mixed versions', async () => {
    const {security} = await setup();
    const {g1Ms, ...helloFields} = record('hello').payload;
    const {d2Ms, d3Ms, ...challengeFields} = record('challenge').payload;
    const {g4Ms, ...confirmFields} = record('confirm').payload;
    const hello = await signed({...helloFields, lv:2}, 'gate');
    const challenge = await signed({...challengeFields, lv:2, helloHash:hash(hello)}, 'desk');
    const confirm = await signed({...confirmFields, lv:2, helloHash:hash(hello), challengeHash:hash(challenge)}, 'gate');
    const result = await security.deriveSession({...transcript(), hello, challenge, confirm});
    assert.ok(result.session); assert.equal(Object.hasOwn(result, 'readings'), false);
    const mixed = await signed({...record('confirm').payload, helloHash:hash(hello), challengeHash:hash(challenge)}, 'gate');
    await assert.rejects(security.deriveSession({...transcript(), hello, challenge, confirm:mixed}), {code:'CONTEXT_MISMATCH'});
    const forged = confirm.slice(0, -1) + (confirm.endsWith('A') ? 'B' : 'A');
    await assert.rejects(security.deriveSession({...transcript(), hello, challenge, confirm:forged}));
});

for (const signer of ['gate', 'desk']) test(`S3 public ${signer} thumbprint matches RFC 7638 fixture`, async () => {
    const {security} = await setup();
    assert.equal(await security.thumbprint({publicJwk: publicJwk(signer)}), vectors.keys[signer].thumbprint);
});
for (const item of vectors.records) test(`S3 exact Compact hash: ${item.name}`, async () => {
    const {security} = await setup();
    assert.equal(await security.compactHash({compact: item.compact, limits}), item.sha256);
});
test('Compact hash requires framing only and accepts an incorrect signature and non-JSON payload', async () => {
    const {security} = await setup();
    const bad = vectors.negatives.find(item => item.name === 'invalid-signature').compact;
    assert.equal(await security.compactHash({compact: bad, limits}), hash(bad));
    await assert.rejects(security.verifySignature({compact: bad, publicJwk: publicJwk('gate'), limits}), {code: 'SIGNATURE_INVALID'});
    const opaque = 'eA.eQ.' + Buffer.alloc(64).toString('base64url');
    assert.equal(await security.compactHash({compact: opaque, limits}), hash(opaque));
    for (const compact of ['', 'a.b.c', opaque + '=', opaque + '\n', opaque.replace('eA.', 'eB.'), opaque.replace('.eQ.', '.eR.'),
        opaque.slice(0, -1) + 'B', 'eA.eQ.' + Buffer.alloc(63).toString('base64url'), opaque + '.eA', opaque.replace('eA.', '.')]) {
        await assert.rejects(security.compactHash({compact, limits}), {code: 'MALFORMED'});
    }
    assert.equal(await security.compactHash({compact: opaque, limits: {...limits, maxBytes: opaque.length}}), hash(opaque));
    await assert.rejects(security.compactHash({compact: opaque, limits: {...limits, maxBytes: opaque.length - 1}}), {code: 'LIMIT_EXCEEDED'});
});

for (const prefix of ['', 'continue.', 'existing.']) test(`S3 verified ${prefix || 'initial '}session transcript`, async () => {
    const {security, container} = await setup();
    const result = await security.deriveSession(transcript(prefix));
    const expectedHashes = Object.fromEntries(['hello', 'challenge', 'confirm'].map(name => [name + 'Hash', record(prefix + name).sha256]));
    assert.deepEqual(Object.fromEntries(Object.keys(expectedHashes).map(name => [name, result[name]])), expectedHashes);
    const jcs = await container.get('npm:canonicalize__default');
    const expected = hash('PDE3-WIRE1/session\0' + jcs(expectedHashes));
    assert.equal(result.session, expected);
    if (!prefix) assert.equal(result.session, vectors.derived.session);
    if (prefix === 'continue.') assert.equal(result.session, vectors.derived.continuation.session);
    assert.deepEqual(result.readings, {g1Ms: record(prefix + 'hello').payload.g1Ms,
        d2Ms: record(prefix + 'challenge').payload.d2Ms, d3Ms: record(prefix + 'challenge').payload.d3Ms,
        g4Ms: record(prefix + 'confirm').payload.g4Ms});
    frozen(result);
});
test('verified session accepts zero elapsed samples and never compares different clock epochs', async () => {
    const {security} = await setup();
    const h = {...record('hello').payload, g1Ms: 100};
    const hello = await signed(h, 'gate');
    const challenge = await signed({...record('challenge').payload, helloHash: hash(hello), d2Ms: 500000, d3Ms: 500000}, 'desk');
    const confirm = await signed({...record('confirm').payload, helloHash: hash(hello), challengeHash: hash(challenge), g4Ms: 100}, 'gate');
    assert((await security.deriveSession({...transcript(), hello, challenge, confirm})).session);
});
test('all individual signatures may be valid while tuple, attempt, references, pins or readings conflict', async () => {
    const {security} = await setup();
    const alternateUuid = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    const digest = 'A'.repeat(43);
    const changes = [];
    for (const name of ['challenge', 'confirm']) for (const field of ['account', 'desk', 'attempt']) {
        changes.push([name, {[field]: field === 'attempt' ? digest : alternateUuid}]);
    }
    changes.push(['challenge', {gate: vectors.keys.desk.thumbprint}], ['challenge', {helloHash: digest}],
        ['confirm', {helloHash: digest}], ['confirm', {challengeHash: digest}],
        ['challenge', {d2Ms: 101, d3Ms: 100}], ['confirm', {g4Ms: record('hello').payload.g1Ms - 1}]);
    for (const [name, patch] of changes) {
        const signer = name === 'challenge' ? 'desk' : 'gate';
        const compact = await signed({...record(name).payload, ...patch}, signer);
        await security.verifySignature({compact, publicJwk: publicJwk(signer), limits});
        await assert.rejects(security.deriveSession({...transcript(), [name]: compact}), {code: 'CONTEXT_MISMATCH'});
    }
    const continued = {...record('continue.hello').payload, deskKey: vectors.keys.gate.thumbprint};
    const hello = await signed(continued, 'gate');
    const challenge = await signed({...record('continue.challenge').payload, helloHash: hash(hello)}, 'desk');
    const confirm = await signed({...record('continue.confirm').payload, helloHash: hash(hello), challengeHash: hash(challenge)}, 'gate');
    await assert.rejects(security.deriveSession({...transcript('continue.'), hello, challenge, confirm}), {code: 'CONTEXT_MISMATCH'});
    await assert.rejects(security.deriveSession({...transcript(), hello: record('confirm').compact}), {code: 'CONTEXT_MISMATCH'});
    await assert.rejects(security.deriveSession({...transcript(), challenge: record('continue.challenge').compact}), {code: 'CONTEXT_MISMATCH'});
});
test('session rejects wrong signatures, keys, embedded keys, malformed JSON/modes and byte reserialization', async () => {
    const {security} = await setup();
    const base = transcript();
    const parts = base.confirm.split('.'); const sig = Buffer.from(parts[2], 'base64url'); sig[0] ^= 1; parts[2] = sig.toString('base64url');
    await assert.rejects(security.deriveSession({...base, confirm: parts.join('.')}), {code: 'SIGNATURE_INVALID'});
    for (const key of ['gateKey', 'deskKey']) await assert.rejects(security.deriveSession({...base,
        [key]: publicJwk(key === 'gateKey' ? 'desk' : 'gate')}), {code: 'MALFORMED'});
    for (const [name, patch, signer] of [['hello', {gateKey: publicJwk('desk')}, 'gate'],
        ['challenge', {deskKey: publicJwk('gate')}, 'desk'], ['hello', {deskKey: vectors.keys.desk.thumbprint}, 'gate'],
        ['hello', {mode: 'existing', priorAuthorization: null}, 'gate'],
        ['hello', {mode: 'continue', deskKey: null}, 'gate']]) {
        await assert.rejects(security.deriveSession({...base, [name]: await signed({...record(name).payload, ...patch}, signer)}), {code: 'MALFORMED'});
    }
    const malformed = JSON.stringify(record('hello').payload).replace('"lv":1', '"lv":1,"lv":1');
    await assert.rejects(security.deriveSession({...base, hello: await signed(malformed, 'gate')}), {code: 'MALFORMED'});
    const reordered = base.hello.split('.'); reordered[1] = Buffer.from(JSON.stringify(record('hello').payload, null, 2)).toString('base64url');
    await assert.rejects(security.deriveSession({...base, hello: reordered.join('.')}), {code: 'SIGNATURE_INVALID'});
    await assert.rejects(security.deriveSession({...base, hello: await signed({...record('hello').payload, lv: 3}, 'gate')}), {code: 'UNSUPPORTED'});
    await assert.rejects(security.deriveSession({...base, limits: {...limits, maxBytes: 10}}), {code: 'LIMIT_EXCEEDED'});
});
test('fresh independent nonextractable keys produce matching sessions in separate host scopes', async () => {
    const {security: first} = await setup(), {security: second} = await setup();
    const gate = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
    const desk = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
    const exported = async key => {const {kty, crv, x} = await crypto.subtle.exportKey('jwk', key); return {kty, crv, x};};
    const gateKey = await exported(gate.publicKey), deskKey = await exported(desk.publicKey);
    const gateThumb = await first.thumbprint({publicJwk: gateKey});
    const hello = await first.signLogical({message: {...record('hello').payload, gate: gateThumb, gateKey, attempt: await first.nonce(), gateNonce: await first.nonce()},
        key: gate.privateKey, publicJwk: gateKey, limits});
    const h = await first.compactHash({compact: hello, limits});
    const challenge = await first.signLogical({message: {...record('challenge').payload, gate: gateThumb, deskKey,
        attempt: (await first.verifySignature({compact: hello, publicJwk: gateKey, limits})).message.attempt, helloHash: h, deskNonce: await first.nonce()},
        key: desk.privateKey, publicJwk: deskKey, limits});
    const confirm = await first.signLogical({message: {...record('confirm').payload, gate: gateThumb,
        attempt: (await first.verifySignature({compact: hello, publicJwk: gateKey, limits})).message.attempt,
        helloHash: h, challengeHash: await first.compactHash({compact: challenge, limits})}, key: gate.privateKey, publicJwk: gateKey, limits});
    const input = {hello, challenge, confirm, gateKey, deskKey, limits};
    assert.deepEqual(await first.deriveSession(input), await second.deriveSession(input));
});

test('approval and authorization known answers stay stable across fresh transcripts', async () => {
    const {security} = await setup();
    const expected = {approvalHash: vectors.derived.approvalHash, authorization: vectors.derived.authorization};
    assert.deepEqual(await security.deriveAuthorization(authorization()), expected);
    frozen(await security.deriveAuthorization(authorization()));
    const a = await security.deriveSession(transcript()), b = await security.deriveSession(transcript('continue.'));
    assert.notEqual(a.session, b.session);
    assert.deepEqual(await security.deriveAuthorization(authorization()), expected);
    for (const patch of [{initialGrants: []}, {initialGrants: ['other']}, {establishment: 'A'.repeat(43)},
        {authorizationNonce: 'A'.repeat(43)}, {account: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'},
        {desk: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'}, {deskKey: vectors.keys.gate.thumbprint},
        {gate: vectors.keys.desk.thumbprint, gateKey: vectors.keys.desk.thumbprint}]) {
        assert.notEqual((await security.deriveAuthorization({...authorization(), ...patch})).authorization, expected.authorization);
    }
});
test('authorization rejects invalid scalars, key types, Grants order, hooks and array representations', async () => {
    const {security} = await setup(); let reads = 0;
    const hook = () => {reads++; throw new Error('secret');};
    const invalid = [{gate: vectors.keys.desk.thumbprint}, {account: 'A'.repeat(36)}, {desk: ''}, {gateKey: publicJwk('gate')},
        {deskKey: publicJwk('desk')}, {establishment: 'A'.repeat(42) + 'B'}, {authorizationNonce: 'A'.repeat(43) + '='}];
    const cycle = []; cycle.push(cycle);
    for (const initialGrants of [null, {}, ['b', 'a'], ['a', 'a'], ['A'], ['a-b'], ['a'.repeat(33)], [''], [null], [undefined], [1n],
        Array(1), Object.assign([], {extra: true}), Object.setPrototypeOf(['a'], null), cycle,
        Object.defineProperty(['a'], '0', {get: hook}), Object.assign(['a'], {toJSON: hook})]) invalid.push({initialGrants});
    for (const patch of invalid) await assert.rejects(security.deriveAuthorization({...authorization(), ...patch}), {code: 'MALFORMED'});
    assert.equal(reads, 0);
});

test('Snapshot exact canonical bytes/hash, property permutation, detached output and empty catalog', async () => {
    const {security, container} = await setup();
    const jcs = await container.get('npm:canonicalize__default');
    const original = snapshot(); const result = await security.snapshotDigest({snapshot: original, limits});
    assert.equal(result.contentHash, vectors.derived.contentHash);
    const expectedCanonical = '{"operations":[{"code":"native_read","definition":{"document":{"description":"Complete native export","parameters":[{"name":"key","type":"text"}],"resourceSpecific":{"customMetadata":[1,2,3],"policy":"read-only"},"returns":"text"},"format":"urn:example:resource-definition:native:1"}},{"code":"read","definition":{"document":{"description":"Read a synthetic value","input":{"type":"object"},"output":{"type":"object"}},"format":"urn:pde:definition:json-schema:1"},"timeoutMs":10000}]}';
    assert.equal(new TextDecoder().decode(result.canonicalBytes), expectedCanonical);
    assert.equal(jcs(original), expectedCanonical);
    assert.equal(result.contentHash, hash('PDE3-WIRE1/snapshot\0' + jcs(original)));
    assert(Object.isFrozen(result)); assert(result.canonicalBytes instanceof Uint8Array);
    const reverse = value => Array.isArray(value) ? value.map(reverse) : value && typeof value === 'object' ?
        Object.fromEntries(Object.entries(value).reverse().map(([key, child]) => [key, reverse(child)])) : value;
    assert.deepEqual(await security.snapshotDigest({snapshot: reverse(original), limits}), result);
    result.canonicalBytes.fill(0); original.operations[0].definition.document.extra = 'mutation';
    assert.equal((await security.snapshotDigest({snapshot: snapshot(), limits})).contentHash, vectors.derived.contentHash);
    const empty = await security.snapshotDigest({snapshot: {operations: []}, limits});
    assert.equal(new TextDecoder().decode(empty.canonicalBytes), '{"operations":[]}');
});
test('Snapshot validates Operations and full Definitions without sorting or discarding metadata', async () => {
    const {security} = await setup();
    const base = {operations: [{code: 'a', definition: {format: 'urn:example:foreign', document: {ordered: [1, 2], extension: 'é'}}},
        {code: 'b', definition: {format: 'urn:example:foreign', document: {ordered: [3, 4]}}}]};
    const digest = async value => security.snapshotDigest({snapshot: value, limits});
    const good = await digest(base);
    for (const invalid of [{...base, extra: true}, {operations: [...base.operations].reverse()},
        {operations: [base.operations[0], base.operations[0]]}, {operations: [{...base.operations[0], extra: true}]},
        {operations: [{...base.operations[0], timeoutMs: -1}]}, {operations: [{...base.operations[0], code: 'A'}]},
        {operations: [{code: 'a', definition: {format: 'urn:pde:definition:json-schema:1', document: {description: 'x', input: {type: 'object', properties: {x: {type: 'invalid'}}}}}}]}]) {
        await assert.rejects(digest(invalid), {code: 'MALFORMED'});
    }
    for (const transform of [value => value.operations[0].definition.document.ordered.reverse(),
        value => {value.operations[0].definition.document.extension = 'e\u0301';},
        value => {value.operations[0].timeoutMs = 0;}, value => {value.operations[0].definition.document.metadata = {unknown: true};}]) {
        const changed = structuredClone(base); transform(changed); const output = await digest(changed);
        assert.notEqual(output.contentHash, good.contentHash);
    }
    const unicode = structuredClone(base); unicode.operations[0].definition.document.keys = {'\ue000': 1, '😀': 2, a: 3};
    const text = new TextDecoder().decode((await digest(unicode)).canonicalBytes);
    assert(text.includes('"keys":{"a":3,"😀":2,"\ue000":1}'));
});
test('Snapshot rejects unsafe I-JSON before JCS, and enforces exact byte/depth/token boundaries', async () => {
    const {security} = await setup(); let reads = 0;
    const hook = () => {reads++;}; const cycle = {}; cycle.self = cycle;
    for (const invalid of [undefined, () => 1, Symbol('x'), 1n, NaN, Infinity, 1e30, '\ud800', new Date(), new Uint8Array(2),
        new Uint8Array(new SharedArrayBuffer(2)), new Uint8Array(new ArrayBuffer(2, {maxByteLength: 4})),
        {toJSON: hook}, Object.defineProperty({}, 'value', {get: hook, enumerable: true}), cycle]) {
        const value = snapshot(); value.operations[0].definition.document.bad = invalid;
        await assert.rejects(security.snapshotDigest({snapshot: value, limits}), {code: 'MALFORMED'});
    }
    assert.equal(reads, 0);
    const value = snapshot(), exact = jsonLimits(value);
    await security.snapshotDigest({snapshot: value, limits: exact});
    for (const key of Object.keys(exact)) await assert.rejects(security.snapshotDigest({snapshot: value,
        limits: {...exact, [key]: exact[key] - 1}}), {code: 'LIMIT_EXCEEDED'});
    const pending = security.snapshotDigest({snapshot: value, limits});
    value.operations.length = 0;
    assert.equal((await pending).contentHash, vectors.derived.contentHash);
});

for (const [index, fixture] of vectors.jcsCases.entries()) test(`JCS normative case ${index + 1}: exact text and SHA-256`, async () => {
    const {container} = await setup(); const canonicalize = await container.get('npm:canonicalize__default');
    const text = canonicalize(fixture.value);
    assert.equal(text, fixture.canonical); assert.equal(hash(text), fixture.sha256);
});
test('RFC 8785 independent string, key, array and ECMAScript number edges', async () => {
    const {container} = await setup(); const canonicalize = await container.get('npm:canonicalize__default');
    assert.equal(canonicalize([0, -0, 1e-7, 1e-6, 1e20, 1e21, Number.MIN_VALUE, Number.MAX_VALUE]),
        '[0,0,1e-7,0.000001,100000000000000000000,1e+21,5e-324,1.7976931348623157e+308]');
    assert.equal(canonicalize({'\u20ac': 1, '\r': 2, '1': 3, '😀': 4, '\u0080': 5, 'ö': 6}),
        '{"\\r":2,"1":3,"\u0080":5,"ö":6,"€":1,"😀":4}');
    assert.equal(canonicalize(['\0\b\t\n\f\r"\\', 'é', 'e\u0301']), '["\\u0000\\b\\t\\n\\f\\r\\"\\\\","é","é"]');
    for (const value of [NaN, Infinity, -Infinity, '\ud800', {'\ud800': 1}]) assert.throws(() => canonicalize(value));
    const cycle = {}; cycle.self = cycle; assert.throws(() => canonicalize(cycle));
});
test('real nonce allocations contain exactly 32 bytes in canonical detached representations', async () => {
    const {security} = await setup(); const outputs = await Promise.all(Array.from({length: 32}, () => security.nonce()));
    assert.equal(new Set(outputs).size, outputs.length);
    for (const nonce of outputs) {assert.match(nonce, /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/); assert.equal(Buffer.from(nonce, 'base64url').length, 32);}
    // Sample independence checks representation/allocation only, not entropy certification.
});
test('new local argument boundaries reject missing descriptors and malformed limits without hooks', async () => {
    const {security} = await setup(); let reads = 0;
    const inputs = {compactHash: {compact: record('hello').compact, limits}, thumbprint: {publicJwk: publicJwk('gate')},
        deriveSession: transcript(), deriveAuthorization: authorization(), snapshotDigest: {snapshot: snapshot(), limits}};
    for (const [method, input] of Object.entries(inputs)) {
        for (const bad of [null, [], Object.create(input), {...input, extra: true}]) await assert.rejects(security[method](bad), {code: 'INVALID_INPUT'});
        for (const name of Object.keys(input)) {
            const missing = {...input}; delete missing[name]; await assert.rejects(security[method](missing), {code: 'INVALID_INPUT'});
            await assert.rejects(security[method](Object.defineProperty({...input}, name, {get() {reads++;}})), {code: 'INVALID_INPUT'});
        }
        if (input.limits) for (const limit of Object.keys(limits)) for (const value of [0, -1, 1.5, NaN, Infinity, '2']) {
            await assert.rejects(security[method]({...input, limits: {...limits, [limit]: value}}), {code: 'INVALID_INPUT'});
        }
    }
    assert.equal(reads, 0);
});

test('public thumbprint rejects extra/private members, curves, descriptors and noncanonical x', async () => {
    const {security} = await setup(); let reads = 0;
    const key = publicJwk('gate');
    for (const publicKey of [null, {}, {...key, d: 'private'}, {...key, use: 'sig'}, {...key, crv: 'X25519'},
        {...key, x: key.x + '='}, {...key, x: 'A'.repeat(42) + 'B'}, Object.create(key),
        Object.defineProperty({...key}, 'x', {get() {reads++;}}), Object.defineProperty({...key}, 'hidden', {value: true}),
        {...key, [Symbol('x')]: true}]) {
        await assert.rejects(security.thumbprint({publicJwk: publicKey}), {code: 'INVALID_INPUT'});
    }
    assert.equal(reads, 0);
});
test('pending derivations capture all mutable caller graphs before the first await', async () => {
    const real = await compose({cryptoProvider: true}); const cryptoProvider = await real.get('Pde_Wire_Api_Crypto$');
    let release; const barrier = new Promise(resolve => {release = resolve;});
    const host = await compose({substitutions: [['Pde_Wire_Api_Crypto$', {...cryptoProvider,
        sha256: async input => {await barrier; return cryptoProvider.sha256(input);}}]]});
    const security = await host.get('Pde_Wire_Security$');
    const session = structuredClone(transcript()), approval = authorization(), snap = snapshot();
    const sessionPending = security.deriveSession(session), approvalPending = security.deriveAuthorization(approval),
        snapshotPending = security.snapshotDigest({snapshot: snap, limits});
    session.confirm = 'bad'; session.gateKey.x = 'bad'; session.deskKey.x = 'bad'; session.limits.maxBytes = 1;
    approval.initialGrants.length = 0; approval.gate = 'bad'; snap.operations.length = 0;
    release();
    assert.equal((await sessionPending).session, vectors.derived.session);
    assert.equal((await approvalPending).authorization, vectors.derived.authorization);
    assert.equal((await snapshotPending).contentHash, vectors.derived.contentHash);
});
