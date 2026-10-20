import test from 'node:test';
import assert from 'node:assert/strict';
import {CompactSign} from 'jose';
import {compose} from '../Composition.mjs';
import {vectors, publicJwk, signingKey} from '../CryptoFixtures.mjs';

const MAX = (1n << 64n) - 1n;
const limits = {maxBytes: 100000, maxDepth: 100, maxTokens: 10000};
const request = vectors.records.find(record => record.payload.kind === 'invocation.request');
async function setup() {
    const container = await compose({cryptoProvider: true});
    return {security: await container.get('Pde_Wire_Security$'),
        advanceReplay: await container.get('Pde_Wire_Rules__advanceReplay')};
}
// Test-only host ordering. The supplied window/key were selected by this caller.
// No current-context or atomic multiworker guarantee is modeled or claimed.
function receiver({security, advanceReplay}, state) {
    let calculations = 0;
    return {get calculations() {return calculations;}, async propose(compact) {
        const verified = await security.verifySignature({compact, publicJwk: publicJwk('gate'), limits});
        assert.equal(verified.message.kind, 'invocation.request');
        calculations++;
        return advanceReplay({state, sequence: verified.message.seq});
    }};
}

test('verified authenticated seq reaches a real Rules proposal with the selected state untouched', async () => {
    const services = await setup(); const state = {top: -1n, bitmap: 0n};
    const host = receiver(services, state);
    const result = await host.propose(request.compact);
    assert.deepEqual(result, {top: BigInt(request.payload.seq), bitmap: 1n});
    assert.notEqual(result, state); assert(Object.isFrozen(result));
    assert.deepEqual(state, {top: -1n, bitmap: 0n}); assert.equal(host.calculations, 1);
    const committed = receiver(services, result);
    await assert.rejects(committed.propose(request.compact), {code: 'REPLAY_REJECTED'});
    assert.deepEqual(result, {top: BigInt(request.payload.seq), bitmap: 1n});
});

test('a valid signed MAX sequence mathematically evicts old history', async () => {
    const services = await setup(); const state = {top: 0n, bitmap: 1n};
    const compact = await services.security.signLogical({message: {...request.payload, seq: MAX.toString()},
        key: await signingKey('gate'), publicJwk: publicJwk('gate'), limits});
    const host = receiver(services, state);
    assert.deepEqual(await host.propose(compact), {top: MAX, bitmap: 1n});
    assert.deepEqual(state, {top: 0n, bitmap: 1n}); assert.equal(host.calculations, 1);
});

test('invalid signature at MAX rejects before replay; a subsequent valid low sequence still proposes', async () => {
    const services = await setup(); const state = {top: -1n, bitmap: 0n};
    const host = receiver(services, state);
    const parts = request.compact.split('.');
    parts[1] = Buffer.from(JSON.stringify({...request.payload, seq: MAX.toString()})).toString('base64url');
    await assert.rejects(host.propose(parts.join('.')), {code: 'VERIFICATION_FAILED'});
    assert.equal(host.calculations, 0); assert.deepEqual(state, {top: -1n, bitmap: 0n});
    assert.deepEqual(await host.propose(request.compact), {top: BigInt(request.payload.seq), bitmap: 1n});
    assert.equal(host.calculations, 1);
});

test('unverified framing, validly signed malformed seq and unsupported lv never calculate replay', async () => {
    const services = await setup(); const state = {top: 0n, bitmap: 1n};
    const host = receiver(services, state);
    const key = await signingKey('gate');
    const signed = message => new CompactSign(new TextEncoder().encode(JSON.stringify(message)))
        .setProtectedHeader({alg: 'Ed25519', typ: 'pde+jws', kid: vectors.keys.gate.thumbprint}).sign(key);
    for (const [compact, code] of [['not-a-jws', 'MALFORMED'],
        [await signed({...request.payload, seq: (MAX + 1n).toString()}), 'MALFORMED'],
        [await signed({...request.payload, seq: '01'}), 'MALFORMED'],
        [await signed({...request.payload, seq: MAX.toString(), lv: 2}), 'UNSUPPORTED']]) {
        await assert.rejects(host.propose(compact), {code});
        assert.equal(host.calculations, 0); assert.deepEqual(state, {top: 0n, bitmap: 1n});
    }
});
