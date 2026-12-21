import test from 'node:test';
import assert from 'node:assert/strict';
import {createWire} from '../../src/Wire.mjs';
const wire = createWire({crypto: globalThis.crypto});
const gate = await wire.createIdentity(), desk = await wire.createIdentity();
const deskId = crypto.randomUUID();
const context = {gate: gate.id, account: crypto.randomUUID(), office: crypto.randomUUID(), consumer: crypto.randomUUID(), desk: 'echo'};
function invocation() {return wire.message('invocation.request', context, {deskId, invocation: crypto.randomUUID(), operation: 'call', arguments: {text: 'hello'}});}
/** @param {string|Uint8Array} value */
function encode(value) {return Buffer.from(value).toString('base64url');}
/** @param {string} payload @param {{alg: string, kid: string}} [header] */
async function rawSigned(payload, header = {alg: 'EdDSA', kid: gate.id}) {
    const data = encode(JSON.stringify(header)) + '.' + encode(payload);
    return data + '.' + encode(new Uint8Array(await crypto.subtle.sign('Ed25519', gate.privateKey, new TextEncoder().encode(data))));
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
test('dotted long case-sensitive Operation code survives discovery and invocation', async()=>{
    const code='svc.GetUser.'+'x'.repeat(1100);
    const request=wire.message('discovery.request',context,{deskId});
    const result=wire.message('discovery.result',context,{deskId,ok:true,operations:[{code,definition:{format:'urn:pde:definition:json-schema:1',document:{description:'Tool',inputSchema:{type:'object'}}}}]},request.id);
    assert.equal((await wire.verify(await wire.sign(result,gate),gate.publicJwk)).body.operations[0].code,code);
    const call=wire.message('invocation.request',context,{deskId,invocation:'invoke',operation:code,arguments:{}});
    assert.equal((await wire.verify(await wire.sign(call,gate),gate.publicJwk)).body.operation,code);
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
test('retired Consent inventory and explicit enrollment messages are rejected', () => {
    const {consumer, desk, ...accountContext} = context;
    for (const type of ['consent.inventory.request','consent.inventory.result','consumer.enroll','consumer.enrolled']) {
        assert.throws(() => wire.message(type, type.startsWith('consent.') ? accountContext : context, {}), type);
        assert.throws(() => wire.validate({version:4,id:'message',type,context:type.startsWith('consent.') ? accountContext : context,body:{}}), type);
    }
});

test('Consumer synchronization messages are rejected while deletion and live requests remain', () => {
    const deskContext = {...context};
    for(const type of ['consumer.inventory.request','consumer.inventory.result','policy.snapshot','policy.refresh.request','policy.refresh.result'])
        assert.throws(() => wire.message(type, deskContext, {deskId}), `removed message ${type} must be rejected`);
    const deletion = wire.message('consumer.deleted', deskContext, {deskId});
    assert.equal(deletion.version, 4);
    const discovery = wire.message('discovery.request', deskContext, {deskId});
    const discoveryResult = wire.message('discovery.result', deskContext, {deskId, ok: true, operations: []}, discovery.id);
    assert.deepEqual(wire.correlate(discoveryResult, discovery), discoveryResult);
});
