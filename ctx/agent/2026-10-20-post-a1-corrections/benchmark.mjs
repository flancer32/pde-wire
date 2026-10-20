// Standalone measurements; never imported by the ordinary test suite.
// Run from any directory: node <this-file> [--cold]. Times exclude process startup,
// module loading, fixtures, key generation and network activity.
import {performance} from 'node:perf_hooks';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
import * as jose from 'jose';
import canonicalize from 'canonicalize';
import {ed25519} from '@noble/curves/ed25519.js';
import {compose} from '../../../test/Composition.mjs';
import {vectors, publicJwk, signingKey} from '../../../test/CryptoFixtures.mjs';

const encoder = new TextEncoder();
const limits = {maxBytes: 2000000, maxDepth: 100, maxTokens: 1000000};
const definition = n => ({format: 'urn:pde:definition:json-schema:1', document: {
    description: 'Measured schema', input: n ? {type: 'object', custom: {
        allOf: Array.from({length: n}, () => ({type: 'string'}))}, properties:
        Object.fromEntries(Array.from({length: n}, (_, i) => ['p' + i, {$ref: '#/custom'}]))} : {type: 'object'}}});
const sample = vectors.records.find(record => record.name === 'request').payload;
const snapshot = vectors.records.find(record => record.name === 'snapshot').payload.snapshot;
const key = await signingKey('gate'), jwk = publicJwk('gate');
const setup = async () => {
    const start = performance.now();
    const container = await compose({cryptoProvider: true});
    const composed = performance.now();
    const security = await container.get('Pde_Wire_Security$');
    const provider = await container.get('Pde_Wire_Api_Crypto$');
    const checkDefinition = await container.get('Pde_Wire_Codec__checkDefinition$');
    return {security, provider, checkDefinition, initialization: {
        containerMs: composed - start, productMs: performance.now() - composed, totalMs: performance.now() - start}};
};
const subject = await setup();
const percentile = (sorted, fraction) => sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)];
const stats = values => {
    const sorted = [...values].sort((a, b) => a - b), mean = values.reduce((a, b) => a + b, 0) / values.length;
    return {count: values.length, mean, median: percentile(sorted, .5), p95: percentile(sorted, .95),
        min: sorted[0], max: sorted.at(-1), stddev: Math.sqrt(values.reduce((sum, x) => sum + (x - mean) ** 2, 0) / values.length)};
};
const measure = async (operation, scenario, run, iterations, warmup) => {
    for (let i = 0; i < warmup; i++) await run(i);
    const values = [];
    for (let i = 0; i < iterations; i++) {const start = performance.now(); await run(i); values.push(performance.now() - start);}
    return {operation, scenario, phase: warmup ? 'warm' : 'first-use', iterations, warmup, milliseconds: stats(values)};
};

if (process.argv.includes('--cold')) {
    const payload = encoder.encode(JSON.stringify(sample));
    const header = {alg: 'Ed25519', typ: 'pde+jws', kid: vectors.keys.gate.thumbprint};
    const compact = vectors.records.find(record => record.name === 'request').compact;
    const imported = await jose.importJWK(jwk, 'Ed25519');
    const parts = compact.split('.'), signingInput = encoder.encode(parts.slice(0, 2).join('.'));
    const signature = jose.base64url.decode(parts[2]);
    const rows = [];
    for (const [operation, run] of [
        ['subtle.sign', () => crypto.subtle.sign('Ed25519', key, signingInput)],
        ['subtle.verify', () => crypto.subtle.verify('Ed25519', imported, signature, signingInput)],
        ['jose.importJWK', () => jose.importJWK(jwk, 'Ed25519')],
        ['crypto.signCompact', () => subject.provider.signCompact({payloadBytes: payload, protectedHeader: header, key, publicJwk: jwk})],
        ['crypto.verifyCompact', () => subject.provider.verifyCompact({compact, publicJwk: jwk})],
        ['security.signLogical', () => subject.security.signLogical({message: sample, key, publicJwk: jwk, limits})],
        ['security.verifySignature', () => subject.security.verifySignature({compact, publicJwk: jwk, limits})],
        ['security.compactHash', () => subject.security.compactHash({compact, limits})],
        ['security.snapshotDigest', () => subject.security.snapshotDigest({snapshot, limits})],
        ['codec.checkDefinition', () => subject.checkDefinition({definition: definition(0), limits})],
    ]) rows.push(await measure(operation, {logicalBytes: payload.length, key: 'same'}, run, 1, 0));
    console.log(JSON.stringify({initialization: subject.initialization, rows}));
    process.exit(0);
}

const cold = Array.from({length: 5}, () => JSON.parse(execFileSync(process.execPath,
    [fileURLToPath(import.meta.url), '--cold'], {encoding: 'utf8'})));
const rows = [];
for (const size of [0, 8192, 262144]) {
    const message = {...sample, arguments: {text: 'x'.repeat(size)}};
    const payload = encoder.encode(JSON.stringify(message));
    const compact = await subject.security.signLogical({message, key, publicJwk: jwk, limits});
    const parts = compact.split('.'), header = JSON.parse(Buffer.from(parts[0], 'base64url'));
    const signingInput = encoder.encode(parts.slice(0, 2).join('.')), signature = jose.base64url.decode(parts[2]);
    const imported = await jose.importJWK(jwk, 'Ed25519');
    const scenario = {payloadDataBytes: size, logicalBytes: payload.length, compactBytes: compact.length, key: 'same'};
    const iterations = size > 8192 ? 40 : 200, warmup = size > 8192 ? 5 : 20;
    for (const [operation, run] of [
        ['subtle.sign', () => crypto.subtle.sign('Ed25519', key, signingInput)],
        ['subtle.verify', () => crypto.subtle.verify('Ed25519', imported, signature, signingInput)],
        ['jose.importJWK', () => jose.importJWK(jwk, 'Ed25519')],
        ['point.qualification', () => {const point = ed25519.Point.fromBytes(jose.base64url.decode(jwk.x), false);
            if (point.is0() || !point.isTorsionFree()) throw Error('unexpected invalid benchmark key');}],
        ['jws.encodeDecode', () => {
            const encoded = [jose.base64url.encode(encoder.encode(JSON.stringify(header))),
                jose.base64url.encode(payload), jose.base64url.encode(signature)].join('.');
            return encoded.split('.').map(part => jose.base64url.decode(part));
        }],
        ['postSign.binding', async () => jose.compactVerify(compact,
            await jose.importJWK(jwk, 'Ed25519'), {algorithms: ['Ed25519']})],
        ['crypto.signCompact', () => subject.provider.signCompact({payloadBytes: payload, protectedHeader: header, key, publicJwk: jwk})],
        ['crypto.verifyCompact', () => subject.provider.verifyCompact({compact, publicJwk: jwk})],
        ['security.signLogical', () => subject.security.signLogical({message, key, publicJwk: jwk, limits})],
        ['security.verifySignature', () => subject.security.verifySignature({compact, publicJwk: jwk, limits})],
        ['security.compactHash', () => subject.security.compactHash({compact, limits})],
        ['crypto.sha256', () => subject.provider.sha256({bytes: payload})],
    ]) rows.push(await measure(operation, scenario, run, iterations, warmup));
}

// Rotating among eight fresh identities detects same-key specialization without
// charging generation or fixture preparation to key import/signature operations.
const identities = [];
for (let i = 0; i < 8; i++) {
    const pair = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
    const exported = await crypto.subtle.exportKey('jwk', pair.publicKey);
    const publicJwk = {kty: 'OKP', crv: 'Ed25519', x: exported.x};
    const gate = await subject.security.thumbprint({publicJwk});
    const message = {...sample, gate};
    const compact = await subject.security.signLogical({message, key: pair.privateKey, publicJwk, limits});
    const payloadBytes = encoder.encode(JSON.stringify(message));
    const protectedHeader = {alg: 'Ed25519', typ: 'pde+jws', kid: gate};
    identities.push({publicJwk, message, compact, payloadBytes, protectedHeader, key: pair.privateKey});
}
for (const [operation, run] of [
    ['jose.importJWK', data => jose.importJWK(data.publicJwk, 'Ed25519')],
    ['crypto.signCompact', data => subject.provider.signCompact(data)],
    ['crypto.verifyCompact', data => subject.provider.verifyCompact(data)],
    ['security.signLogical', data => subject.security.signLogical({...data, limits})],
    ['security.verifySignature', data => subject.security.verifySignature({...data, limits})],
]) rows.push(await measure(operation, {key: 'rotating-8', logicalBytes: encoder.encode(JSON.stringify(sample)).length},
    i => run(identities[i % identities.length]), 200, 20));

for (const [operation, run] of [
    ['jcs.canonicalize', () => canonicalize(snapshot)],
    ['security.snapshotDigest', () => subject.security.snapshotDigest({snapshot, limits})],
]) rows.push(await measure(operation, {snapshotBytes: encoder.encode(JSON.stringify(snapshot)).length}, run, 200, 20));
for (const n of [0, 100, 200, 400, 800, 1600]) {
    const input = definition(n);
    rows.push(await measure('codec.checkDefinition', {references: n, definitionBytes: JSON.stringify(input).length},
        () => subject.checkDefinition({definition: input, limits}), n > 400 ? 12 : 30, 5));
}
console.log(JSON.stringify({conditions: {node: process.version, openssl: process.versions.openssl,
    platform: process.platform, arch: process.arch, cpu: os.cpus()[0].model, logicalCpuCount: os.cpus().length,
    units: 'milliseconds', limits, cold: 'Five fresh child processes; first use per operation after fixture/import and DI setup; earlier cold operations can warm shared internals.',
    warm: 'Sequential operations, explicit warmup, no concurrent benchmark or network; no imported-key cache.'},
    initialization: subject.initialization, cold, rows}, null, 2));
