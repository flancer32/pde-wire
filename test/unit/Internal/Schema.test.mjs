import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../../Composition.mjs';

const dialect = 'https://json-schema.org/draft/2020-12/schema';
const setup = async (valid = () => true) => {
    const calls = [];
    class FakeAjv {
        constructor(options) {calls.push(['construct', options]); this.opts = {uriResolver: {resolve: (base, id) => new URL(id, base).href}};}
        getSchema(id) {assert.equal(id, dialect); return valid;}
    }
    const formats = Object.assign(() => assert.fail('no format installation needed'), {get: () => () => true});
    const c = await compose({substitutions: [
        ['npm:ajv/dist/2020.js__Ajv2020', FakeAjv],
        ['npm:ajv-formats__default', formats],
    ]});
    return {check: await c.get('Pde_Wire_Internal_Schema$'), calls};
};

test('uses the injected fixed meta-validator, never compiles a submitted schema', async () => {
    const schemas = [];
    const meta = value => {schemas.push(value); return true;};
    const {check, calls} = await setup(meta);
    const schema = {type: 'object', $defs: {item: {type: 'string'}}, $ref: '#/$defs/item'};
    const issues = new Set();
    check(schema, issues);
    assert.deepEqual(schemas, [schema]);
    assert.deepEqual([...issues], []);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][1].coerceTypes, false);
    assert.equal(calls[0][1].useDefaults, false);
    assert.equal(calls[0][1].removeAdditional, false);
    assert.equal(meta.errors, null);
});

test('sanitizes false meta-validation, internal errors and recursion ceilings', async () => {
    for (const [meta, code] of [[() => false, 'MALFORMED'],
        [() => {throw new Error('private-schema-content');}, 'MALFORMED'],
        [() => {throw new RangeError('stack-private-content');}, 'LIMIT_EXCEEDED']]) {
        const {check} = await setup(meta);
        assert.throws(() => check({}, new Set()), error => {
            assert.equal(error.code, code);
            assert(!error.message.includes('private'));
            assert.equal(error.cause, undefined);
            return true;
        });
    }
});

for (const ref of ['#/$defs/missing', '#/$defs/a~2b', '#/enum/01', '#/enum/-', '#missing', '#/%GG']) {
    test(`rejects unresolved/invalid local fragment ${ref}`, async () => {
        const {check} = await setup();
        assert.throws(() => check({$ref: ref, enum: [true]}, new Set()), {code: 'MALFORMED'});
    });
}

test('meta-checks unknown reference targets without interpreting their semantics', async () => {
    const schemas = [];
    const {check} = await setup(value => {schemas.push(value); return true;});
    const schema = {$ref: '#/custom', custom: {$ref: '#'}};
    const issues = new Set();
    check(schema, issues);
    assert.deepEqual(schemas, [schema, schema.custom]);
    assert.deepEqual([...issues], ['REFERENCE_UNSUPPORTED']);
});

test('reports semantic support independently from meta validity', async () => {
    const {check} = await setup();
    const issues = new Set();
    check({$ref: 'https://example.invalid/secret', $vocabulary: {
        'urn:unknown:optional': false,
        'urn:unknown:required': true,
        'https://json-schema.org/draft/2020-12/vocab/format-assertion': true,
    }, nullable: true}, issues);
    assert.deepEqual([...issues].sort(), ['ASSERTION_UNSUPPORTED', 'REFERENCE_UNSUPPORTED', 'VOCABULARY_UNSUPPORTED']);
    assert.throws(() => check({$schema: 'https://example.invalid/dialect'}, new Set()), {code: 'MALFORMED'});
});

test('repeated refs meta-check each unique target once per call, with no cross-call state', async () => {
    const calls = [];
    const {check} = await setup(value => {calls.push(value); return true;});
    const custom = {allOf: Array.from({length: 100}, () => ({type: 'string'}))};
    const root = {type: 'object', custom, properties: Object.fromEntries(
        Array.from({length: 100}, (_, i) => ['p' + i, {$ref: '#/custom'}]))};
    for (let i = 0; i < 2; i++) {
        const issues = new Set(); check(root, issues);
        assert.deepEqual([...issues], ['REFERENCE_UNSUPPORTED']);
        assert.equal(calls.length, (i + 1) * 2);
        assert.equal(calls.at(-2), root); assert.equal(calls.at(-1), custom);
    }
    const next = structuredClone(root);
    check(next, new Set());
    assert.equal(calls.length, 6);
    assert.equal(calls[4], next); assert.equal(calls[5], next.custom);
    assert.equal(root.custom.allOf.length, 100);
});

test('distinct targets remain independent and repeated malformed targets always reject', async () => {
    const good = {}, bad = {type: 1}, calls = [];
    const {check} = await setup(value => {calls.push(value); return value !== bad;});
    const root = {custom: {good, bad}, allOf: [{$ref: '#/custom/bad'}, {$ref: '#/custom/good'},
        {$ref: '#/custom/bad'}, {$ref: '#/custom/good'}]};
    assert.throws(() => check(root, new Set()), {code: 'MALFORMED'});
    assert(calls.includes(good)); assert(calls.includes(bad));
    assert.equal(calls.filter(value => value === good).length, 1);
    assert.equal(calls.filter(value => value === bad).length, 1);
    assert.throws(() => check(root, new Set()), {code: 'MALFORMED'});
    assert.equal(calls.filter(value => value === bad).length, 2);
});

test('equal-valued distinct targets are not coalesced', async () => {
    const calls = [];
    const {check} = await setup(value => {calls.push(value); return true;});
    const root = {a: {}, b: {}, allOf: [{$ref: '#/a'}, {$ref: '#/b'}, {$ref: '#/a'}]};
    const issues = new Set(); check(root, issues);
    assert.equal(calls.length, 3);
    assert(calls.includes(root.a)); assert(calls.includes(root.b));
    assert.deepEqual([...issues], ['REFERENCE_UNSUPPORTED']);
});
