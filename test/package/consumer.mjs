// Installed host entry; runs only from a temporary consumer containing npm packages.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {compose} from './Composition.mjs';

const root = process.cwd();
const container = await compose({appRoot: root});
const raw = await container.get('Pde_Wire_Internal_Raw$');
const limits = {maxBytes: 10000, maxDepth: 10, maxTokens: 100};
const parse = text => raw.parse({bytes: new TextEncoder().encode(text), limits});
assert.deepEqual(parse('{"extension":{"customAttribute":true},"__proto__":{"safe":1}}'),
    JSON.parse('{"extension":{"customAttribute":true},"__proto__":{"safe":1}}'));
assert(Object.isFrozen(parse('{"a":[{}]}').a[0]));
assert.equal(parse('9007199254740991'), Number.MAX_SAFE_INTEGER);
for (const text of ['{"a":1,"a":2}', '{"a":1,"\\u0061":2}', '9.007199254740993e15', '"\\ud800"', '[1,]']) {
    assert.throws(() => parse(text), {code: 'MALFORMED'});
}
assert.throws(() => raw.parse({bytes: new Uint8Array([0xff]), limits}), {code: 'MALFORMED'});
assert.throws(() => raw.parse({bytes: new TextEncoder().encode('[[]]'), limits: {...limits, maxDepth: 1}}), {code: 'LIMIT_EXCEEDED'});
for (const subpath of ['src/Internal/Raw.mjs', 'Internal/Raw', 'package.json', 'codec', 'security', 'rules']) {
    await assert.rejects(import(`@flancer32/pde-wire/${subpath}`), {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'});
}
await assert.rejects(import('@flancer32/pde-wire'), {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'});
const pkg = JSON.parse(await fs.readFile('node_modules/@flancer32/pde-wire/package.json', 'utf8'));
assert.deepEqual(pkg.dependencies, undefined);
assert.equal(pkg.engines.node, '>=24.0.0');
assert.equal(pkg.license, 'Apache-2.0');
assert.equal((await fs.lstat('node_modules/@flancer32/pde-wire')).isSymbolicLink(), false);
console.log(`Installed Raw consumer passed on ${process.version}`);
