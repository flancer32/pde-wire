// Export the unchanged baseline Schema with git show (command in report), then
// supply that temporary module. Every other collaborator is current production.
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {compose} from '../../../test/Composition.mjs';
const bytes = await fs.readFile(process.argv[2]);
assert.equal(createHash('sha256').update(bytes).digest('hex'),
    'ce222a8899c9a4bc91e95be9c83223139d18e33f922e370efebc55d32c5014ce');
const {default: Before} = await import(pathToFileURL(process.argv[2]).href);
const dependencies = await compose();
const beforeSchema = Before({Ajv: await dependencies.get('npm:ajv/dist/2020.js__Ajv2020'),
    addFormats: await dependencies.get('npm:ajv-formats__default')});
const before = await (await compose({substitutions: [['Pde_Wire_Internal_Schema$', beforeSchema]]})).get('Pde_Wire_Codec__checkDefinition$');
const after = await dependencies.get('Pde_Wire_Codec__checkDefinition$');
const fixture = JSON.parse(await fs.readFile(new URL('../../../test/fixtures/wire-v1/definition-vectors.json', import.meta.url)));
const wrap = input => ({format: 'urn:pde:definition:json-schema:1', document: {
    description: 'Differential qualification', input: {type: 'object', ...input},
    annotations: {preserve: ['z', 'a'], extension: {nested: true}}}});
const cases = [...fixture.cases.map(x => ({name: x.id, definition: x.definition})),
    ...[
        {$ref: '#/custom', custom: {type: 'string'}},
        {$ref: '#/custom', custom: {required: 'bad'}},
        {allOf: [{$ref: '#/custom'}, {$ref: '#/custom'}], custom: {required: 'bad'}},
        {$ref: '#/$defs/child', $defs: {child: {$id: 'child', type: 'string'}}},
        {$id: 'https://example.invalid/root', $defs: {child: {$id: 'child', $anchor: 'local', $ref: '#local'}}},
        {$ref: '#local', $defs: {child: {$anchor: 'local', type: 'string'}}},
        {$ref: 'https://example.invalid/external'},
        {a: {}, b: {type: 'number'}, allOf: [{$ref: '#/a'}, {$ref: '#/b'}, {$ref: '#/a'}]},
        ...[1, 2, 10, 100].map(n => ({custom: {allOf: Array.from({length: n}, () => ({type: 'string'}))},
            properties: Object.fromEntries(Array.from({length: n}, (_, i) => ['p' + i, {$ref: '#/custom'}]))})),
    ].map((input, i) => ({name: 'additional-' + i, definition: wrap(input)}))];
const limits = {maxBytes: 2000000, maxDepth: 100, maxTokens: 1000000};
const result = (check, definition) => {
    try {return JSON.parse(JSON.stringify(check({definition, limits})));}
    catch (error) {return {error: error.code};}
};
const outcomes = [];
for (const {name, definition} of cases) {
    const original = JSON.stringify(definition), expected = result(before, definition);
    for (let pass = 0; pass < 2; pass++) {
        const actual = result(after, definition);
        assert.deepEqual(actual, expected, name);
        assert.equal(JSON.stringify(definition), original);
        outcomes.push({name, pass, identical: true, error: actual.error, issues: actual.issues});
    }
}
console.log(JSON.stringify({node: process.version, cases: cases.length, comparisons: outcomes.length,
    mismatches: 0, outcomes}, null, 2));
