import test from 'node:test';
import assert from 'node:assert/strict';
import {createWire} from '../../src/Wire.mjs';
const wire = createWire({crypto: globalThis.crypto});
const gate = await wire.createIdentity(), desk = await wire.createIdentity();
const deskId = crypto.randomUUID();
const context = {gate: gate.id, account: crypto.randomUUID(), office: crypto.randomUUID(), consumer: crypto.randomUUID(), desk: 'echo'};
function invocation() {return wire.message('invocation.request', context, {deskId, invocation: crypto.randomUUID(), operation: 'call', arguments: {text: 'hello'}});}
function encode(value) {return Buffer.from(value).toString('base64url');}
async function rawSigned(payload, header = {alg: 'EdDSA', kid: gate.id}) {
    const data = encode(JSON.stringify(header)) + '.' + encode(payload);
    return data + '.' + encode(await crypto.subtle.sign('Ed25519', gate.privateKey, new TextEncoder().encode(data)));
}
test('full request and response preserve semantics through real Ed25519 signatures', async () => {
    const request = invocation(), compact = await wire.sign(request, gate);
    assert.equal(gate.privateKey.extractable, false);
    assert.deepEqual(await wire.verify(compact, gate.publicJwk), request);
    const response = wire.message('invocation.result', context, {deskId, invocation: request.body.invocation, outcome: 'success', source: 'desk', result: {text: 'hello'}}, request.id);
    assert.deepEqual(wire.correlate(await wire.verify(await wire.sign(response, desk), desk.publicJwk), request), response);
    const changed = structuredClone(response); changed.context.consumer = crypto.randomUUID();
    assert.throws(() => wire.correlate(changed, request));
});
test('forgery, wrong trusted key, algorithm and duplicate JSON members fail', async () => {
    const request = invocation(), compact = await wire.sign(request, gate);
    const parts = compact.split('.');
    parts[1] = encode(JSON.stringify({...request, body: {...request.body, arguments: {text: 'substitution'}}}));
    await assert.rejects(wire.verify(parts.join('.'), gate.publicJwk));
    await assert.rejects(wire.verify(compact, desk.publicJwk));
    await assert.rejects(wire.verify(await rawSigned(JSON.stringify(request), {alg: 'Ed25519', kid: gate.id}), gate.publicJwk));
    const duplicate = JSON.stringify(request).replace('"version":4', '"version":4,"\\u0076ersion":4');
    await assert.rejects(wire.verify(await rawSigned(duplicate), gate.publicJwk));
    const nested = JSON.stringify(request).replace('"text":"hello"', '"text":"hello","text":"other"');
    await assert.rejects(wire.verify(await rawSigned(nested), gate.publicJwk));
});
test('received bytes are verified without canonical JSON serialization', async () => {
    const request = invocation();
    assert.deepEqual(await wire.verify(await rawSigned(JSON.stringify(request, null, 2)), gate.publicJwk), request);
});
test('obsolete messages, invalid evidence, limits and local accessors are rejected', () => {
    assert.throws(() => wire.validate({kind: 'gate.prepare', cv: 2}));
    assert.throws(() => wire.validate({...invocation(), version: 3}));
    assert.throws(() => wire.message('invocation.result', context, {deskId, invocation: 'i', outcome: 'success', source: 'office', result: {}}, 'request'));
    assert.throws(() => wire.message('invocation.result', context, {deskId, invocation: 'i', outcome: 'unknown', source: 'desk'}, 'request'));
    assert.throws(() => wire.message('invocation.request', context, {deskId, invocation: 'i', operation: 'call', arguments: {x: 2 ** 54}}));
    let accessed = false;
    assert.throws(() => wire.validate({get version() {accessed = true; return 3;}})); assert.equal(accessed, false);
    const request = invocation(); request.body.arguments = {text: 'x'.repeat(1048576)};
    assert.throws(() => wire.validate(request));
});
test('administrative inventory exists before Consumer Access and never exports Operations', () => {
    const {consumer, desk, ...accountContext} = context;
    const request = wire.message('consent.inventory.request', accountContext, {});
    const result = wire.message('consent.inventory.result', accountContext, {ok: true, desks: [{desk: 'echo', deskId: crypto.randomUUID(), label: 'Echo'}]}, request.id);
    assert.deepEqual(wire.correlate(result, request), result);
    assert.throws(() => wire.message('consent.inventory.request', context, {}));
    assert.throws(() => wire.message('consent.inventory.result', accountContext, {...result.body, operations: []}, request.id));
});

test('Consumer inventory, deletion and Policy snapshots enforce complete v4 contracts', () => {
    const deskContext = {...context};
    const inventoryRequest = wire.message('consumer.inventory.request', {gate: gate.id, account: context.account, office: context.office, desk: context.desk}, {deskId});
    const inventory = wire.message('consumer.inventory.result', inventoryRequest.context, {deskId, ok: true, complete: true, consumers: [context.consumer]}, inventoryRequest.id);
    assert.deepEqual(wire.correlate(inventory, inventoryRequest), inventory);
    assert.throws(() => wire.message('consumer.inventory.result', inventoryRequest.context, {deskId, ok: false, complete: true, consumers: []}, inventoryRequest.id));
    const deletion = wire.message('consumer.deleted', deskContext, {deskId});
    assert.equal(deletion.version, 4);
    const snapshot = wire.message('policy.snapshot', deskContext, {deskId, operations: []});
    assert.deepEqual(snapshot.body.operations, []);
    const refresh = wire.message('policy.refresh.request', deskContext, {deskId});
    const failed = wire.message('policy.refresh.result', deskContext, {deskId, ok: false, operations: [], reason: 'unavailable'}, refresh.id);
    assert.deepEqual(wire.correlate(failed, refresh), failed);
    const enrollment = wire.message('consumer.enroll', deskContext, {attempt: crypto.randomUUID(), deskId});
    const enrolled = wire.message('consumer.enrolled', deskContext, {attempt: enrollment.body.attempt, deskId, enrolled: true, source: 'desk'}, enrollment.id);
    assert.deepEqual(wire.correlate(enrolled, enrollment), enrolled);
    const discovery = wire.message('discovery.request', deskContext, {deskId});
    const discoveryResult = wire.message('discovery.result', deskContext, {deskId, ok: true, operations: []}, discovery.id);
    assert.deepEqual(wire.correlate(discoveryResult, discovery), discoveryResult);
});
