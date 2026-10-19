import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compose} from '../Composition.mjs';

const limits = {maxBytes: 100_000, maxDepth: 100, maxTokens: 10_000};
test('real metadata discovery, singleton/transient and independent scopes', async () => {
    const first = await compose();
    const second = await compose();
    const raw = await first.get('Pde_Wire_Internal_Raw$');
    assert.equal(raw, await first.get('Pde_Wire_Internal_Raw$'));
    assert.notEqual(raw, await second.get('Pde_Wire_Internal_Raw$'));
    assert.notEqual(await first.get('Pde_Wire_Internal_Raw$$'), await first.get('Pde_Wire_Internal_Raw$$'));
    assert(Object.isFrozen(raw));
    assert.equal(typeof (await first.get('Pde_Wire_Internal_Raw')).default, 'function');
});
test('unsigned normative negative JSON segments with checked local provenance hashes', async () => {
    const fixtures = JSON.parse(await fs.readFile(new URL('../fixtures/raw-negatives.json', import.meta.url), 'utf8'));
    assert.equal(fixtures.cases.length, 5);
    for (const fixture of fixtures.cases) {
        assert.equal(createHash('sha256').update(fixture.json).digest('hex'), fixture.sha256);
        const raw = await (await compose()).get('Pde_Wire_Internal_Raw$');
        assert.throws(() => raw.parse({bytes: new TextEncoder().encode(fixture.json), limits}), {code: 'MALFORMED'});
    }
});
test('explicit test substitution is configured before resolution', async () => {
    const marker = Object.freeze({value: 1});
    const container = await compose({substitutions: [['Test_Collaborator', marker]]});
    assert.equal(await container.get('Test_Collaborator'), marker);
    const raw = await container.get('Pde_Wire_Internal_Raw$');
    assert.equal(raw.parse({bytes: new TextEncoder().encode('false'), limits}), false);
});
