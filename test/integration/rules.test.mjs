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
    await assert.rejects(host.propose(parts.join('.')), {code: 'SIGNATURE_INVALID'});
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

import {handshakeInput, sessionInput, sessionCases, otherDigest, otherUuid} from '../ContextFixtures.mjs';
async function contextServices() {
    const container = await compose({cryptoProvider: true});
    return {security: await container.get('Pde_Wire_Security$'), rules: await container.get('Pde_Wire_Rules')};
}
for (const source of vectors.records.filter(item => /^(?:(?:continue|existing)\.)?(?:hello|challenge|confirm|acceptance)$/.test(item.name))) {
    test(`real signed handshake ${source.name} matches only its host phase/transcript`, async () => {
        const {security, rules} = await contextServices();
        const record = await security.verifySignature({compact: source.compact, publicJwk: publicJwk(source.signer), limits});
        const input = handshakeInput(vectors, source.name, record);
        const before = structuredClone(input);
        assert.deepEqual(rules.checkHandshakeContext(input), {signer: source.signer,
            domain: input.pending.phase === 'acceptance' ? 'protocol' : null});
        assert.deepEqual(structuredClone(input), before);
        const wrong = {...input, delivery: {...input.delivery, office: otherUuid}};
        assert.throws(() => rules.checkHandshakeContext(wrong), {code: 'CONTEXT_MISMATCH'});
    });
}
for (const [name, message, signer] of sessionCases(vectors)) test(`real signed established ${name} receives its fixed context/domain`, async () => {
    const {security, rules} = await contextServices();
    const compact = await security.signLogical({message, key: await signingKey(signer), publicJwk: publicJwk(signer), limits});
    const record = await security.verifySignature({compact, publicJwk: publicJwk(signer), limits});
    const input = sessionInput(vectors, message, signer, record), before = structuredClone(input);
    const result = rules.checkSessionContext(input);
    assert.deepEqual(result, {signer, domain: message.kind.endsWith('.observation') ? 'observation' : 'protocol'});
    assert.deepEqual(structuredClone(input), before);
    const wrong = {...input, session: {...input.session, authorization: otherDigest}};
    assert.throws(() => rules.checkSessionContext(wrong), {code: 'CONTEXT_MISMATCH'});
});

test('test host orders signature/context before replay and keeps observation state independent', async () => {
    const {security, rules} = await contextServices();
    const templates = sessionCases(vectors);
    const request = templates.find(([, message]) => message.kind === 'invocation.request')[1];
    const observation = templates.find(([, message]) => message.kind === 'gate.observation')[1];
    const contexts = new Map(templates.filter(([, message, signer]) => signer === 'gate').map(([, message, signer]) =>
        [message.kind, sessionInput(vectors, message, signer).session]));
    const delivery = sessionInput(vectors, request, 'gate').delivery;
    let contextsChecked = 0, replayCalls = 0;
    const windows = {protocol: {top: -1n, bitmap: 0n}, observation: {top: -1n, bitmap: 0n}};
    // Illustrative single caller; no production coordinator or atomicity claim.
    const receive = async compact => {
        const record = await security.verifySignature({compact, publicJwk: publicJwk('gate'), limits});
        contextsChecked++;
        const result = rules.checkSessionContext({record, session: contexts.get(record.message.kind), delivery});
        replayCalls++;
        windows[result.domain] = rules.advanceReplay({state: windows[result.domain], sequence: record.message.seq});
        return result;
    };
    const signed = async message => security.signLogical({message, key: await signingKey('gate'), publicJwk: publicJwk('gate'), limits});
    const valid = await signed(request), parts = valid.split('.');
    parts[2] = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1);
    await assert.rejects(receive(parts.join('.')), {code: 'SIGNATURE_INVALID'});
    assert.equal(contextsChecked, 0); assert.equal(replayCalls, 0);
    for (const change of [{account: otherUuid}, {desk: otherUuid}, {session: otherDigest}, {authorization: otherDigest},
        {route: {...request.route, office: otherUuid}}]) {
        await assert.rejects(receive(await signed({...request, ...change})), {code: 'CONTEXT_MISMATCH'});
        assert.equal(replayCalls, 0);
    }
    assert.deepEqual(windows, {protocol: {top: -1n, bitmap: 0n}, observation: {top: -1n, bitmap: 0n}});
    assert.equal((await receive(valid)).domain, 'protocol');
    const protocol = windows.protocol;
    assert.equal((await receive(await signed({...observation, seq: '1000'}))).domain, 'observation');
    assert.equal(windows.protocol, protocol); assert.equal(windows.observation.top, 1000n);
    assert.equal((await receive(await signed({...request, seq: '1'}))).domain, 'protocol');
    assert.equal(windows.protocol.top, 1n); assert.equal(windows.observation.top, 1000n);
    await assert.rejects(receive(valid), {code: 'REPLAY_REJECTED'});
});

test('Acceptance matches actual S3 derivations and proposes replay only; it supplies no execution authority', async () => {
    const {security, rules} = await contextServices();
    for (const prefix of ['', 'continue.']) {
        const fixture = name => vectors.records.find(item => item.name === prefix + name);
        const derived = await security.deriveSession({hello: fixture('hello').compact, challenge: fixture('challenge').compact,
            confirm: fixture('confirm').compact, gateKey: publicJwk('gate'), deskKey: publicJwk('desk'), limits});
        const evidence = fixture('acceptance').payload;
        const approval = await security.deriveAuthorization({gate: evidence.gate, account: evidence.account, desk: evidence.desk,
            gateKey: vectors.keys.gate.thumbprint, deskKey: vectors.keys.desk.thumbprint, establishment: evidence.establishment,
            authorizationNonce: evidence.authorizationNonce, initialGrants: evidence.initialGrants});
        const record = await security.verifySignature({compact: fixture('acceptance').compact, publicJwk: publicJwk('desk'), limits});
        const input = handshakeInput(vectors, prefix + 'acceptance', record);
        input.pending.transcript = {helloHash: derived.helloHash, challengeHash: derived.challengeHash,
            confirmHash: derived.confirmHash, session: derived.session};
        Object.assign(input.pending.approval, approval);
        const pendingBefore = structuredClone(input.pending), state = {top: -1n, bitmap: 0n};
        const result = rules.checkHandshakeContext(input);
        assert.deepEqual(result, {signer: 'desk', domain: 'protocol'});
        assert.deepEqual(Object.keys(result), ['signer', 'domain']);
        assert.deepEqual(rules.advanceReplay({state, sequence: record.message.seq}), {top: 0n, bitmap: 1n});
        assert.deepEqual(state, {top: -1n, bitmap: 0n}); assert.deepEqual(input.pending, pendingBefore);
        const wrong = structuredClone(input); wrong.pending.transcript.helloHash = otherDigest;
        assert.throws(() => rules.checkHandshakeContext(wrong), {code: 'CONTEXT_MISMATCH'});
        // A valid old Acceptance cannot match the continued transcript.
        if (prefix) {
            const old = vectors.records.find(item => item.name === 'acceptance');
            input.record = await security.verifySignature({compact: old.compact, publicJwk: publicJwk('desk'), limits});
            assert.throws(() => rules.checkHandshakeContext(input), {code: 'CONTEXT_MISMATCH'});
        }
    }
});

test('genuinely signed foreign Desk tuple, wrong role and unapproved replacement key never reach replay', async () => {
    const {security, rules} = await contextServices();
    const original = vectors.records.find(item => item.name === 'snapshot').payload;
    const hostInput = sessionInput(vectors, original, 'desk');
    let replayCalls = 0;
    const receive = async (message, key, jwk) => {
        const compact = await security.signLogical({message, key, publicJwk: jwk, limits});
        const record = await security.verifySignature({compact, publicJwk: jwk, limits});
        const before = structuredClone(record);
        try {
            const result = rules.checkSessionContext({...hostInput, record});
            replayCalls++;
            return rules.advanceReplay({state: {top: -1n, bitmap: 0n}, sequence: record.message.seq});
        } finally {assert.deepEqual(structuredClone(record), before);}
    };
    for (const change of [{gate: otherDigest}, {account: otherUuid}, {desk: otherUuid},
        {session: otherDigest}, {authorization: otherDigest}]) {
        await assert.rejects(receive({...original, ...change}, await signingKey('desk'), publicJwk('desk')), {code: 'CONTEXT_MISMATCH'});
    }
    await assert.rejects(receive(original, await signingKey('gate'), publicJwk('gate')), {code: 'CONTEXT_MISMATCH'});
    const replacement = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
    const exported = await crypto.subtle.exportKey('jwk', replacement.publicKey);
    const jwk = {kty: exported.kty, crv: exported.crv, x: exported.x};
    await assert.rejects(receive(original, replacement.privateKey, jwk), {code: 'CONTEXT_MISMATCH'});
    assert.equal(replayCalls, 0);
});

import fs from 'node:fs/promises';
import {communicationCases, resultInput, officeResultInput, deskResultMessage, changedDigest, changedUuid} from '../EvidenceFixtures.mjs';
const communicationExamples = JSON.parse(await fs.readFile(new URL('../fixtures/wire-v1/examples.json', import.meta.url), 'utf8'));
for (const [kind, input] of communicationCases(communicationExamples)) test(`Communication bytes -> real Codec -> Context: ${kind}`, async () => {
    const container = await compose();
    const decode = await container.get('Pde_Wire_Codec__decodeCommunication$');
    const check = await container.get('Pde_Wire_Rules__checkCommunicationContext');
    let reached = 0;
    const receive = bytes => {const message = decode({bytes, limits}); reached++; return check({message, context: input.context});};
    const bytes = value => new TextEncoder().encode(JSON.stringify(value));
    assert.equal(receive(bytes(input.message)), undefined);
    assert.equal(reached, 1);
    for (const [value, code] of [[{...input.message, cv: 2}, 'UNSUPPORTED'], [{...input.message, extra: true}, 'MALFORMED']]) {
        assert.throws(() => receive(bytes(value)), {code}); assert.equal(reached, 1);
    }
    assert.throws(() => receive(new TextEncoder().encode('{"cv":1,"cv":1}')), {code: 'MALFORMED'});
    assert.equal(reached, 1);
    assert.throws(() => check({message: decode({bytes: bytes(input.message), limits}),
        context: {...input.context, expectedKind: kind === 'communication.unsupported' ? 'office.registry' : 'communication.unsupported'}}), {code: 'CONTEXT_MISMATCH'});
});

test('real original signed request -> retained attempt -> signed result -> original replay only', async () => {
    const {security, rules} = await contextServices();
    const original = vectors.records.find(item => item.name === 'request');
    const requestRecord = await security.verifySignature({compact: original.compact, publicJwk: publicJwk('gate'), limits});
    const requestHash = await security.compactHash({compact: original.compact, limits});
    const baseline = resultInput(vectors, undefined);
    baseline.attempt = Object.freeze({...baseline.attempt, requestHash,
        route: Object.freeze({...requestRecord.message.route})});
    const before = structuredClone(baseline.attempt);
    const retainedWindow = {top: -1n, bitmap: 0n};
    const generalWindow = {top: 100n, bitmap: 1n};
    let resultChecks = 0, replayCalls = 0;
    // Host retained original result-only records; current Mount is absent/reassociated.
    // Account existence, deadline and contradictory evidence are separate actual-host gates.
    const receive = async (compact, jwk = publicJwk('desk')) => {
        const record = await security.verifySignature({compact, publicJwk: jwk, limits});
        resultChecks++;
        const evidence = rules.checkResult({...baseline, result: {kind: 'desk', record}});
        replayCalls++;
        const proposal = rules.advanceReplay({state: retainedWindow, sequence: evidence.message.seq});
        return {evidence, proposal};
    };
    const signed = async (message, signer = 'desk') => security.signLogical({message, key: await signingKey(signer), publicJwk: publicJwk(signer), limits});
    const message = deskResultMessage(vectors), valid = await signed(message);
    const broken = valid.split('.'); broken[2] = (broken[2][0] === 'A' ? 'B' : 'A') + broken[2].slice(1);
    await assert.rejects(receive(broken.join('.')), {code: 'SIGNATURE_INVALID'});
    assert.equal(resultChecks, 0); assert.equal(replayCalls, 0);
    for (const change of [{invocation: changedUuid}, {requestHash: changedDigest}, {authorization: changedDigest},
        {session: changedDigest}, {route: {...message.route, office: changedUuid}}, {route: {...message.route, attempt: changedDigest}},
        {outcome: 'execution-success', evidence: {origin: 'gate', effects: 'none', reason: 'not Desk-owned'}}]) {
        await assert.rejects(receive(await signed({...message, ...change})), {code: 'CONTEXT_MISMATCH'});
        assert.equal(replayCalls, 0);
    }
    await assert.rejects(receive(await signed(message, 'gate'), publicJwk('gate')), {code: 'CONTEXT_MISMATCH'});
    const replacement = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
    const exported = await crypto.subtle.exportKey('jwk', replacement.publicKey), jwk = {kty: 'OKP', crv: 'Ed25519', x: exported.x};
    const otherKey = await security.signLogical({message, key: replacement.privateKey, publicJwk: jwk, limits});
    await assert.rejects(receive(otherKey, jwk), {code: 'CONTEXT_MISMATCH'}); assert.equal(replayCalls, 0);
    const result = await receive(valid);
    assert.equal(result.evidence.domain, 'protocol'); assert.equal(result.evidence.signer, 'desk');
    assert.deepEqual(structuredClone(result.evidence.message.data), message.data);
    assert.equal(result.proposal.top, BigInt(message.seq));
    assert.deepEqual(retainedWindow, {top: -1n, bitmap: 0n}); assert.deepEqual(generalWindow, {top: 100n, bitmap: 1n});
    assert.deepEqual(structuredClone(baseline.attempt), before);
    // Retained Result success cannot restore a general session or accept Snapshot/Request/Acceptance.
    for (const name of ['snapshot', 'request', 'acceptance']) {
        const source = vectors.records.find(item => item.name === name);
        const record = await security.verifySignature({compact: source.compact, publicJwk: publicJwk(source.signer), limits});
        assert.throws(() => rules.checkResult({...baseline, result: {kind: 'desk', record}}), {code: 'CONTEXT_MISMATCH'});
    }
});

test('Office source assertion through real Codec supports same-instance reconnect with zero endpoint replay', async () => {
    const container = await compose();
    const decode = await container.get('Pde_Wire_Codec__decodeCommunication$');
    const rules = await container.get('Pde_Wire_Rules');
    const input = officeResultInput(vectors);
    const decodeMessage = message => decode({bytes: new TextEncoder().encode(JSON.stringify(message)), limits});
    input.result.message = decodeMessage(input.result.message);
    const accepted = rules.checkResult(input);
    assert.equal(accepted.message, input.result.message); assert.equal(accepted.domain, null); assert.equal(accepted.signer, null);
    // No Security or endpoint replay is called for this source-owned Office assertion.
    const reattached = structuredClone(input); reattached.delivery.connection = changedDigest;
    reattached.delivery.association = {kind: 'reattached', originalConnection: input.attempt.connection};
    reattached.result.connection = changedDigest;
    reattached.result.message = decodeMessage({...reattached.result.message, connection: changedDigest});
    assert.equal(rules.checkResult(reattached).domain, null);
    for (const wrong of [
        {...reattached, delivery: {...reattached.delivery, association: {kind: 'original'}}},
        {...reattached, delivery: {...reattached.delivery, office: changedUuid}},
        {...reattached, result: {...reattached.result, office: changedUuid}},
        {...reattached, result: {...reattached.result, message: decodeMessage({...reattached.result.message, requestHash: changedDigest})}},
    ]) assert.throws(() => rules.checkResult(wrong), {code: 'CONTEXT_MISMATCH'});
    // Test-only host policy keeps trusted contradiction/unknown forwarding separate from correlation.
    const hostDecision = (candidate, {dispatched, trustedOffice, terminalSerialized, conflictingEvidence}) => {
        const evidence = rules.checkResult(candidate);
        return dispatched && trustedOffice && terminalSerialized && !conflictingEvidence ? {nonforwardEvidence: evidence} : {uncertain: true};
    };
    assert.deepEqual(hostDecision(input, {dispatched: true, trustedOffice: true, terminalSerialized: true, conflictingEvidence: true}), {uncertain: true});
    assert.deepEqual(hostDecision(input, {dispatched: true, trustedOffice: false, terminalSerialized: true, conflictingEvidence: false}), {uncertain: true});
    assert.deepEqual(hostDecision(input, {dispatched: false, trustedOffice: true, terminalSerialized: false, conflictingEvidence: false}), {uncertain: true});
});
