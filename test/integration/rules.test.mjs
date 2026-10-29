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
        [await signed({...request.payload, seq: MAX.toString(), lv: 3}), 'UNSUPPORTED']]) {
        await assert.rejects(host.propose(compact), {code});
        assert.equal(host.calculations, 0); assert.deepEqual(state, {top: 0n, bitmap: 1n});
    }
});

import {handshakeInput, sessionInput, sessionCases, otherDigest, otherUuid} from '../ContextFixtures.mjs';
async function contextServices() {
    const container = await compose({cryptoProvider: true});
    return {security: await container.get('Pde_Wire_Security$'), rules: await container.get('Pde_Wire_Rules')};
}
test('signed v2 Invocation retains session and replay checks without timing fields', async () => {
    const {security, rules} = await contextServices();
    const {startMs, timeoutMs, ...legacy} = request.payload;
    const message = {...legacy, lv:2};
    const compact = await security.signLogical({message, key:await signingKey('gate'), publicJwk:publicJwk('gate'), limits});
    const record = await security.verifySignature({compact, publicJwk:publicJwk('gate'), limits});
    const input = sessionInput(vectors, message, 'gate', record);
    assert.equal(rules.checkSessionContext(input).domain, 'protocol');
    const state = rules.advanceReplay({state:{top:-1n,bitmap:0n}, sequence:message.seq});
    assert.throws(() => rules.advanceReplay({state, sequence:message.seq}), {code:'REPLAY_REJECTED'});
    assert.throws(() => rules.checkSessionContext({...input, session:{...input.session, authorization:otherDigest}}),
        {code:'CONTEXT_MISMATCH'});
});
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
    for (const [value, code] of [[{...input.message, cv: 3}, 'UNSUPPORTED'], [{...input.message, extra: true}, 'MALFORMED']]) {
        assert.throws(() => receive(bytes(value)), {code}); assert.equal(reached, 1);
    }
    assert.throws(() => receive(new TextEncoder().encode('{"cv":1,"cv":1}')), {code: 'MALFORMED'});
    assert.equal(reached, 1);
    assert.throws(() => check({message: decode({bytes: bytes(input.message), limits}),
        context: {...input.context, expectedKind: kind === 'communication.unsupported' ? 'office.registry' : 'communication.unsupported'}}), {code: 'CONTEXT_MISMATCH'});
});

test('v2 preparation and cancellation bind the live association without timing evidence', async () => {
    const container = await compose();
    const decode = await container.get('Pde_Wire_Codec__decodeCommunication$');
    const check = await container.get('Pde_Wire_Rules__checkCommunicationContext');
    const cases = new Map(communicationCases(communicationExamples));
    for (const kind of ['gate.prepare', 'office.prepared', 'gate.prepared']) {
        const original = cases.get(kind), message = {...original.message, cv:2};
        delete message.startMs; delete message.timeoutMs; delete message.gateMs;
        if (kind === 'gate.prepare') message.active = [message.invocation];
        const expected = {...original.context.expected}; delete expected.startMs; delete expected.timeoutMs;
        const context = {...original.context, expected};
        const qualified = decode({bytes:new TextEncoder().encode(JSON.stringify(message)), limits});
        assert.equal(check({message:qualified, context}), undefined);
    }
    const original = cases.get('gate.prepare'), p = original.message;
    const message = {kind:'gate.prepare.cancel',cv:2,connection:original.context.connection,
        account:p.account,office:p.office,desk:p.desk,invocation:p.invocation};
    const context = {...original.context,expectedKind:'gate.prepare.cancel',expected:{invocation:p.invocation}};
    assert.equal(check({message:decode({bytes:new TextEncoder().encode(JSON.stringify(message)),limits}),context}), undefined);
    assert.throws(() => check({message,context:{...context,expected:{invocation:changedUuid}}}), {code:'CONTEXT_MISMATCH'});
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

// S6.1 test host: actual library collaborators, deliberately no database,
// concurrency/crash atomicity, real account validity or Permission store claim.
async function snapshotHost() {
    const {security, rules} = await contextServices();
    let accepted = null, window = {top: -1n, bitmap: 0n}, proposals = 0;
    const permissions = new Set(['read', 'write']);
    const source = vectors.records.find(item => item.name === 'snapshot');
    const signed = async (snapshot, revision, seq, changes = {}) => {
        const {contentHash} = await security.snapshotDigest({snapshot, limits});
        return security.signLogical({message: {...source.payload, snapshot, revision, seq, contentHash, ...changes},
            key: await signingKey('desk'), publicJwk: publicJwk('desk'), limits});
    };
    const handle = async (compact, options = {}) => {
        const record = await security.verifySignature({compact, publicJwk: publicJwk('desk'), limits});
        const context = sessionInput(vectors, record.message, 'desk', record);
        if (options.office) context.session.office = options.office;
        if (options.check) context.session.expected.check = options.check;
        const scope = rules.checkSessionContext(context);
        assert.deepEqual(scope, {signer: 'desk', domain: 'protocol'});
        // In this single test host this is the selected protocol receive window.
        // A logical hash refusal still consumes the authenticated sequence.
        window = rules.advanceReplay({state: window, sequence: record.message.seq});
        let incoming;
        if (record.message.kind === 'snapshot.publish') {
            const digest = await security.snapshotDigest({snapshot: record.message.snapshot, limits});
            assert.equal(digest.contentHash, record.message.contentHash, 'test host refuses wrong contentHash');
            incoming = {kind: 'publication', revision: record.message.revision,
                snapshot: record.message.snapshot, ...digest};
        } else {
            assert.equal(record.message.kind, 'snapshot.revision');
            assert.equal(record.message.view, 'current');
            incoming = {kind: 'current-report', revision: record.message.revision, contentHash: record.message.contentHash};
        }
        proposals++;
        const proposal = rules.compareSnapshot({accepted, incoming});
        if (proposal.action === 'apply') {
            for (const code of proposal.removedCodes) permissions.delete(code);
            const {kind, ...state} = incoming;
            accepted = state;
        }
        return proposal;
    };
    return {security, rules, source, signed, handle, permissions,
        get accepted() {return accepted;}, get proposals() {return proposals;}, get window() {return window;}};
}

test('S01-S05/S08 signed Snapshot sequence preserves full Definition and proposes only observed deletions', async () => {
    const host = await snapshotHost();
    const source = structuredClone(host.source.payload.snapshot);
    const definition = source.operations[0].definition;
    const snapshot = codes => ({operations: codes.map(code => ({code, definition: structuredClone(definition)}))});
    const initial = snapshot(['read', 'write']);
    // Qualify and preserve meaningful ordered arrays inside an authenticated Definition.
    initial.operations[0].definition.document.constraints = ['Second requirement.', 'First requirement.'];
    const before = structuredClone(initial);
    assert.deepEqual(await host.handle(await host.signed(initial, '7', '1')), {action: 'apply', removedCodes: []});
    assert.deepEqual(initial, before); assert.deepEqual(JSON.parse(JSON.stringify(host.accepted.snapshot)), initial);
    assert.deepEqual(await host.handle(await host.signed(snapshot(['read']), '8', '2')), {action: 'apply', removedCodes: ['write']});
    assert(!host.permissions.has('write'));
    assert.deepEqual(await host.handle(await host.signed(snapshot(['read', 'write']), '9', '3')), {action: 'apply', removedCodes: []});
    assert(!host.permissions.has('write'));
    host.permissions.add('write');
    assert.deepEqual(await host.handle(await host.signed(snapshot(['read', 'write']), '9', '4')), {action: 'duplicate', removedCodes: []});
    assert(host.permissions.has('write'));
    assert.deepEqual(await host.handle(await host.signed(snapshot([]), '8', '5')), {action: 'ignore-older', removedCodes: []});
    assert(host.permissions.has('write')); assert.equal(host.accepted.revision, '9');
    assert.deepEqual(await host.handle(await host.signed(snapshot(['read', 'write']), '99', '6')), {action: 'apply', removedCodes: []});
    const changed = snapshot(['read', 'write']); changed.operations[0].definition.document.description += ' Updated.';
    assert.deepEqual(await host.handle(await host.signed(changed, '100', '7')), {action: 'apply', removedCodes: []});
    await assert.rejects(host.handle(await host.signed(snapshot([]), '100', '8')), {code: 'CONTENT_CONFLICT'});
    assert.equal(host.accepted.revision, '100');
    // Optional snapshot.accepted delivery is absent; fresh equal revision still reconciles.
    const current = async (revision, seq, contentHash = host.accepted.contentHash) => {
        const {snapshot, ...base} = host.source.payload;
        return host.security.signLogical({message: {...base, kind: 'snapshot.revision', check: otherDigest,
            view: 'current', revision, seq, contentHash}, key: await signingKey('desk'), publicJwk: publicJwk('desk'), limits});
    };
    assert.deepEqual(await host.handle(await current('100', '9')), {action: 'equal', removedCodes: []});
    assert.deepEqual(await host.handle(await current('101', '10')), {action: 'request-publication', removedCodes: []});
    await assert.rejects(host.handle(await current('99', '11')), {code: 'CONTENT_CONFLICT'});
    const wrongCheck = await current('100', '12');
    const count = host.proposals, window = host.window;
    await assert.rejects(host.handle(wrongCheck, {check: vectors.derived.session}), {code: 'CONTEXT_MISMATCH'});
    assert.equal(host.proposals, count); assert.equal(host.window, window);
    assert.equal(host.accepted.revision, '100'); assert(host.permissions.has('write'));
});

test('S6.1 signature, hash and stale Office/context failures cannot reach an apply proposal (S07 library boundary)', async () => {
    const host = await snapshotHost();
    const snapshot = structuredClone(host.source.payload.snapshot);
    const valid = await host.signed(snapshot, '0', '1');
    const parts = valid.split('.');
    const message = JSON.parse(Buffer.from(parts[1], 'base64url'));
    parts[1] = Buffer.from(JSON.stringify({...message, revision: '1'})).toString('base64url');
    await assert.rejects(host.handle(parts.join('.')), {code: 'SIGNATURE_INVALID'});
    assert.equal(host.proposals, 0); assert.deepEqual(host.window, {top: -1n, bitmap: 0n});
    await assert.rejects(host.handle(valid, {office: otherUuid}), {code: 'CONTEXT_MISMATCH'});
    assert.equal(host.proposals, 0); assert.deepEqual(host.window, {top: -1n, bitmap: 0n});
    const badSession = await host.signed(snapshot, '0', '1', {session: otherDigest});
    await assert.rejects(host.handle(badSession), {code: 'CONTEXT_MISMATCH'});
    assert.equal(host.proposals, 0);
    const wrongHash = await host.signed(snapshot, '0', '1', {contentHash: otherDigest});
    await assert.rejects(host.handle(wrongHash), {code: 'ERR_ASSERTION'});
    assert.equal(host.proposals, 0); assert.equal(host.accepted, null);
    assert.deepEqual(host.window, {top: 1n, bitmap: 1n});
    assert.equal((await host.handle(await host.signed(snapshot, '0', '2'))).action, 'apply');
});

test('S6.1 real Snapshot qualification preserves native/baseline arrays and rejects unprepared catalogs', async () => {
    const host = await snapshotHost();
    const original = structuredClone(host.source.payload.snapshot);
    const originalCopy = structuredClone(original);
    const digest = await host.security.snapshotDigest({snapshot: original, limits});
    assert.equal(digest.contentHash, vectors.derived.contentHash);
    const accepted = {revision: '0', snapshot: original, ...digest};
    const reordered = value => Array.isArray(value) ? value.map(reordered) : value && typeof value === 'object' ?
        Object.fromEntries(Object.entries(value).reverse().map(([key, child]) => [key, reordered(child)])) : value;
    const same = reordered(original);
    assert.deepEqual(host.rules.compareSnapshot({accepted, incoming: {kind: 'publication', revision: '0', snapshot: same,
        ...await host.security.snapshotDigest({snapshot: same, limits})}}), {action: 'duplicate', removedCodes: []});
    const changed = structuredClone(original);
    changed.operations[0].definition.document.resourceSpecific.customMetadata.reverse();
    const changedDigest = await host.security.snapshotDigest({snapshot: changed, limits});
    assert.notEqual(changedDigest.contentHash, digest.contentHash);
    assert.throws(() => host.rules.compareSnapshot({accepted, incoming: {kind: 'publication', revision: '0', snapshot: changed, ...changedDigest}}), {code: 'CONTENT_CONFLICT'});
    assert.deepEqual(host.rules.compareSnapshot({accepted, incoming: {kind: 'publication', revision: '1', snapshot: changed, ...changedDigest}}), {action: 'apply', removedCodes: []});
    for (const operations of [[...original.operations].reverse(), [original.operations[0], original.operations[0]]]) {
        await assert.rejects(host.security.snapshotDigest({snapshot: {operations}, limits}), {code: 'MALFORMED'});
    }
    assert.deepEqual(original, originalCopy);
});

const timeBounds = {rate: {numerator: 200n, denominator: 1000000n}, epsilonMs: 2, epsilonNowMs: 1};
test('S6.2 signed transcript -> derived readings -> scoped/replay-protected request -> host Admission', async () => {
    const {security, rules} = await contextServices();
    const source = name => vectors.records.find(x => x.name === name);
    for (const prefix of ['', 'continue.', 'existing.']) {
        const derived = await security.deriveSession({hello: source(prefix + 'hello').compact,
            challenge: source(prefix + 'challenge').compact, confirm: source(prefix + 'confirm').compact,
            gateKey: publicJwk('gate'), deskKey: publicJwk('desk'), limits});
        // Authenticate the transcript in its host-selected phase, not only structurally.
        for (const phase of ['hello', 'challenge', 'confirm']) {
            const item = source(prefix + phase);
            const record = await security.verifySignature({compact: item.compact, publicJwk: publicJwk(item.signer), limits});
            rules.checkHandshakeContext(handshakeInput(vectors, prefix + phase, record));
        }
        if (prefix !== 'existing.') {
            const item = source(prefix + 'acceptance');
            const record = await security.verifySignature({compact: item.compact, publicJwk: publicJwk('desk'), limits});
            rules.checkHandshakeContext(handshakeInput(vectors, prefix + 'acceptance', record));
            assert.equal(rules.advanceReplay({state: {top: -1n, bitmap: 0n}, sequence: record.message.seq}).top, 0n);
            assert.equal(rules.allocateSequence({state: {next: 1n}}).sequence, '1');
        }
        let window = {top: -1n, bitmap: 0n}, timeCalls = 0, admissions = 0;
        const shift = prefix === 'continue.' ? 4000 : prefix === 'existing.' ? 7000 : 0;
        const message = {...request.payload, session: derived.session, startMs: 1010 + shift, timeoutMs: 1000};
        const context = sessionInput(vectors, message, 'gate');
        context.session.session = derived.session; context.session.sessionMode = prefix === 'existing.' ? 'existing' : prefix ? 'continue' : 'new';
        const sign = message => security.signLogical({message, key: signingKeyHandle, publicJwk: publicJwk('gate'), limits});
        const signingKeyHandle = await signingKey('gate');
        const receive = async (compact, sample) => {
            const record = await security.verifySignature({compact, publicJwk: publicJwk('gate'), limits});
            rules.checkSessionContext({...context, record});
            window = rules.advanceReplay({state: window, sequence: record.message.seq});
            timeCalls++;
            const result = rules.deskTime({readings: {...derived.readings, deskEpoch: 'retained-desk'}, bounds: timeBounds,
                sample, startMs: record.message.startMs, timeoutMs: record.message.timeoutMs});
            if (result.withinBudget) admissions++;
            return result;
        };
        for (const [seq, ms, upper, admitted] of [['0', 1000, 1261, true], ['1', 1748, 2009, true], ['2', 1749, 2010, false]]) {
            const result = await receive(await sign({...message, seq}), {epoch: 'retained-desk', ms: ms + shift, continuous: true});
            assert.deepEqual(result, {withinBudget: admitted, gateUpperMs: upper + shift, gateLimitMs: 2010 + shift});
        }
        for (const [seq, sample] of [['3', {epoch: 'retained-desk', ms: 1000, continuous: false}],
            ['4', {epoch: 'lost', ms: 1000, continuous: true}]]) {
            await assert.rejects(receive(await sign({...message, seq}), sample), {code: 'TIME_UNSAFE'});
        }
        assert.equal(admissions, 2); assert.equal(timeCalls, 5);
        const calls = timeCalls;
        await assert.rejects(receive(await sign({...message, seq: '5', session: otherDigest}),
            {epoch: 'retained-desk', ms: 1000, continuous: true}), {code: 'CONTEXT_MISMATCH'});
        const compact = await sign({...message, seq: '5'}), parts = compact.split('.');
        parts[2] = (parts[2][0] === 'A' ? 'B' : 'A') + parts[2].slice(1);
        await assert.rejects(receive(parts.join('.'), {epoch: 'retained-desk', ms: 1000, continuous: true}), {code: 'SIGNATURE_INVALID'});
        assert.equal(timeCalls, calls); assert.equal(admissions, 2); assert.equal(window.top, 4n);
    }
});

test('S6.2 real preparation Codec/context -> scoped response evidence -> once-only test-host forward', async () => {
    const {rules} = await contextServices(), container = await compose({cryptoProvider: true});
    const encode = await container.get('Pde_Wire_Codec__encodeCommunication$');
    const decode = await container.get('Pde_Wire_Codec__decodeCommunication$');
    const cases = new Map(communicationCases(communicationExamples));
    let evidence = null, timeCalls = 0, forwards = 0, attempted = false;
    const accept = async (kind, change = {}, changedContext = {}) => {
        const input = cases.get(kind);
        const message = decode({bytes: encode({message: {...input.message, ...change}, limits}), limits});
        // The test host supplies authenticated HTTP/source/frame facts; Codec cannot.
        rules.checkCommunicationContext({message, context: {...input.context, ...changedContext}});
        return message;
    };
    await accept('gate.prepare'); await accept('channel.hello'); await accept('channel.ready');
    await accept('channel.identity.query'); await accept('channel.identity');
    const oReadyMs = 1000; await accept('office.prepared');
    const forward = (sample = {epoch: 'office-live', ms: 1200, continuous: true}) => {
        if (attempted || evidence === null) return false;
        timeCalls++;
        const result = rules.officeTime({evidence, sample, bounds: {rate: timeBounds.rate, epsilonMs: 2}, startMs: 1400, timeoutMs: 204});
        if (!result.withinBudget) return false;
        attempted = true; forwards++; return true;
    };
    // Lost/reordered response has not established usable readiness/time evidence.
    assert.equal(forward(), false); assert.equal(timeCalls, 0);
    for (const change of [{account: changedUuid}, {office: changedUuid, route: {...cases.get('gate.prepared').message.route, office: changedUuid}}, {invocation: changedUuid},
        {session: changedDigest}, {authorization: changedDigest}, {route: {office: cases.get('gate.prepared').message.office, attempt: changedDigest}}]) {
        await assert.rejects(accept('gate.prepared', change), {code: 'CONTEXT_MISMATCH'});
        assert.equal(evidence, null);
    }
    await assert.rejects(accept('gate.prepared', {}, {path: 'sse'}), {code: 'CONTEXT_MISMATCH'});
    assert.equal(timeCalls, 0);
    const response = await accept('gate.prepared', {gateMs: 1400});
    evidence = {kind: 'prepared', epoch: 'office-live', oReadyMs, gateMs: response.gateMs};
    assert.throws(() => forward({epoch: 'office-live', ms: 1200, continuous: false}), {code: 'TIME_UNSAFE'});
    assert.throws(() => forward({epoch: 'previous-office', ms: 1200, continuous: true}), {code: 'TIME_UNSAFE'});
    assert.equal(forwards, 0);
    assert.equal(forward({epoch: 'office-live', ms: 1201, continuous: true}), false);
    assert.equal(forwards, 0);
    assert.equal(forward(), true); assert.equal(forward(), false); assert.equal(forwards, 1);
    assert.equal(timeCalls, 4); // No timer, retry or redispatch in the test host.
});

test('S6.2 authenticated Confirm relay uses only the retained Office epoch and reference', async () => {
    const {security, rules} = await contextServices();
    const item = vectors.records.find(x => x.name === 'confirm');
    const record = await security.verifySignature({compact: item.compact, publicJwk: publicJwk('gate'), limits});
    rules.checkHandshakeContext(handshakeInput(vectors, 'confirm', record));
    const input = {evidence: {kind: 'confirm', epoch: 'office-relay', o3Ms: 500, g4Ms: record.message.g4Ms},
        bounds: {rate: timeBounds.rate, epsilonMs: 2}, sample: {epoch: 'office-relay', ms: 700, continuous: true},
        startMs: 1010, timeoutMs: 1000};
    assert.deepEqual(rules.officeTime(input), {withinBudget: true, gateUpperMs: 1211, gateLimitMs: 2010});
    input.sample.epoch = 'new-runtime'; assert.throws(() => rules.officeTime(input), {code: 'TIME_UNSAFE'});
});

test('S6.2 Gate original Core-entry budget includes later authorization, preparation and handshake', async () => {
    const {rules} = await contextServices();
    // External authentication occurs before Core entry; no production Gate coordinator.
    const original = Object.freeze({startMs: 0, timeoutMs: 1000});
    const readings = {g1Ms: 1000, d2Ms: 750, d3Ms: 752, g4Ms: 1008, deskEpoch: 'desk'};
    const sample = {epoch: 'desk', ms: 1000, continuous: true};
    const result = rules.deskTime({readings, bounds: timeBounds, sample, ...original});
    assert.equal(result.gateUpperMs, 1261); assert.equal(result.gateLimitMs, 1000); assert.equal(result.withinBudget, false);
    const office = rules.officeTime({evidence: {kind: 'confirm', epoch: 'office', o3Ms: 500, g4Ms: 1008},
        bounds: {rate: timeBounds.rate, epsilonMs: 2}, sample: {epoch: 'office', ms: 700, continuous: true}, ...original});
    assert.equal(office.withinBudget, false); assert.equal(original.startMs, 0);
});
