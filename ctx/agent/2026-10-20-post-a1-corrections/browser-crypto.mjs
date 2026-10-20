// Optional existing browser tooling only: no install or package dependency.
// Usage: node browser-crypto.mjs /absolute/playwright-core/index.mjs /absolute/chrome
import fs from 'node:fs/promises';
import http from 'node:http';
import {fileURLToPath, pathToFileURL} from 'node:url';
import path from 'node:path';
const {chromium} = await import(pathToFileURL(process.argv[2]).href);
const root = fileURLToPath(new URL('../../../', import.meta.url));
const fixtures = JSON.parse(await fs.readFile(path.join(root, 'test/fixtures/wire-v1/vectors.json')));
const publicVectors = {records: fixtures.records, keys: Object.fromEntries(Object.entries(fixtures.keys)
    .map(([name, value]) => [name, {jwk: value.jwk}]))};
const allowed = ['node_modules/jose/dist/webapi/', 'node_modules/@noble/curves/',
    'node_modules/@noble/hashes/', 'src/Runtime/WebCrypto.mjs',
    'ctx/agent/2026-10-20-post-a1-corrections/crypto-vectors.mjs',
    'test/fixtures/ed25519-public-points.json', 'test/fixtures/ed25519-wycheproof.json'];
const server = http.createServer(async (req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname.slice(1);
    if (pathname === '') {
        res.setHeader('Content-Type', 'text/html');
        res.end('<!doctype html><title>Local crypto qualification</title><script type="importmap">' +
            JSON.stringify({imports: {'@noble/hashes/': '/node_modules/@noble/hashes/'}}) + '</script>');
        return;
    }
    if (pathname === 'public-vectors.json') {res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(publicVectors)); return;}
    if (!allowed.some(prefix => prefix.endsWith('/') ? pathname.startsWith(prefix) : pathname === prefix) ||
        path.relative(root, path.resolve(root, pathname)).startsWith('..')) {res.writeHead(404); res.end(); return;}
    try {res.setHeader('Content-Type', pathname.endsWith('.json') ? 'application/json' : 'text/javascript');
        res.end(await fs.readFile(path.join(root, pathname)));} catch {res.writeHead(404); res.end();}
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
    browser = await chromium.launch({executablePath: process.argv[3], headless: true});
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const result = await page.evaluate(async () => {
        const {default: WebCrypto} = await import('/src/Runtime/WebCrypto.mjs');
        const jose = await import('/node_modules/jose/dist/webapi/index.js');
        const {ed25519} = await import('/node_modules/@noble/curves/ed25519.js');
        const {runCryptoVectors} = await import('/ctx/agent/2026-10-20-post-a1-corrections/crypto-vectors.mjs');
        const provider = WebCrypto({webCrypto: crypto, jose, ed25519});
        const points = await (await fetch('/test/fixtures/ed25519-public-points.json')).json();
        const wycheproof = await (await fetch('/test/fixtures/ed25519-wycheproof.json')).json();
        const {records, keys} = await (await fetch('/public-vectors.json')).json();
        const corpus = await runCryptoVectors({provider, subtle: crypto.subtle, points, wycheproof, records, keys});
        const generated = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
        const exported = await crypto.subtle.exportKey('jwk', generated.publicKey);
        const publicJwk = {kty: 'OKP', crv: 'Ed25519', x: exported.x};
        const payloadBytes = new Uint8Array([1, 2, 255]);
        const compact = await provider.signCompact({payloadBytes, publicJwk, key: generated.privateKey,
            protectedHeader: {alg: 'Ed25519', typ: 'pde+jws'}});
        const verified = await provider.verifyCompact({compact, publicJwk});
        return {userAgent: navigator.userAgent, secureContext: isSecureContext, ...corpus,
            nonextractableSigning: !generated.privateKey.extractable && verified.toString() === payloadBytes.toString()};
    });
    console.log(JSON.stringify({browserVersion: browser.version(), ...result,
        scope: 'Actual public Crypto provider and native raw corpus; not full browser Security/DI/host qualification.',
        firefox: 'NOT QUALIFIED — browser not installed', webkitSafari: 'NOT QUALIFIED — browser not installed'}, null, 2));
    if (result.mismatches.length || !result.nonextractableSigning) process.exitCode = 1;
} finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
}
