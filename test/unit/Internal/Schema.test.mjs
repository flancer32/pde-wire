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
