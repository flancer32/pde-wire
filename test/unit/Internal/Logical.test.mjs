import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../../Composition.mjs';
import {examples, limits, jsonLimits} from '../../Fixtures.mjs';
import {logicalKinds, logicalVariants} from '../../LogicalFixtures.mjs';
const subject = async () => (await compose()).get('Pde_Wire_Internal_Logical$');

for (const kind of logicalKinds) {
    test(`${kind}: own descriptors reject local hooks, prototypes, cycles and hostile property representations`, async () => {
        const {validate} = await subject();
        const sample = examples[kind];
        let reads = 0;
        const hook = () => {reads++; throw new Error('must not execute');};
        const invalid = [null, [], new Date(), Object.create(sample), Object.setPrototypeOf({...sample}, {toJSON: hook}),
            {...sample, toJSON: hook}, {...sample, [Symbol('x')]: true},
            Object.defineProperty({...sample}, 'hidden', {value: true}),
            ...['__proto__', 'constructor', 'prototype'].map(key => Object.fromEntries([...Object.entries(sample), [key, 1]]))];
        const cyclic = {...sample}; cyclic.gate = cyclic; invalid.push(cyclic);
        for (const key of Object.keys(sample)) {
            invalid.push(Object.defineProperty({...sample}, key, {get: hook, enumerable: true}));
            invalid.push(Object.defineProperty({...sample}, key, {value: sample[key], enumerable: false}));
            for (const value of [undefined, Symbol('x'), () => 1, 1n]) invalid.push({...sample, [key]: value});
        }
        for (const input of invalid) assert.throws(() => validate(input, limits), {code: 'MALFORMED'});
        const plain = Object.assign(Object.create(null), structuredClone(sample));
        assert(Object.isFrozen(validate(plain, jsonLimits(plain))));
        assert.equal(reads, 0);
    });
}
test('nested public JWK rejects unsafe values and own keys without evaluating accessors or toJSON', async () => {
    const {validate} = await subject();
    let reads = 0;
    const hook = () => {reads++;};
    for (const [kind, field] of [['session.hello', 'gateKey'], ['session.challenge', 'deskKey']]) {
        const sample = examples[kind];
        const key = sample[field];
        const invalid = [Object.create(key), Object.setPrototypeOf({...key}, {toJSON: hook}),
            {...key, toJSON: hook}, {...key, [Symbol('x')]: 1}, Object.defineProperty({...key}, 'hidden', {value: 1}),
            ...['__proto__', 'constructor', 'prototype'].map(name => Object.fromEntries([...Object.entries(key), [name, 1]]))];
        for (const name of Object.keys(key)) {
            invalid.push(Object.defineProperty({...key}, name, {get: hook, enumerable: true}));
            invalid.push(Object.defineProperty({...key}, name, {value: key[name], enumerable: false}));
        }
        const cycle = {...key}; cycle.x = cycle; invalid.push(cycle);
        for (const value of invalid) assert.throws(() => validate({...sample, [field]: value}), {code: 'MALFORMED'});
        const input = {...sample, [field]: Object.assign(Object.create(null), key)};
        const result = validate(input);
        assert.equal(Object.getPrototypeOf(result[field]), null);
        assert(Object.isFrozen(result[field]));
        assert.notEqual(result[field], input[field]);
    }
    assert.equal(reads, 0);
});
test('Grants array rejects holes, hidden/symbol/extra entries, accessors, prototypes and cycles', async () => {
    const {validate} = await subject();
    let reads = 0;
    const invalid = [Array(1), ['a', , 'z'], Object.assign(['a'], {extra: true}),
        Object.assign(['a'], {[Symbol('x')]: true}), Object.assign(['a'], {toJSON() {reads++;}}),
        Object.defineProperty(['a'], '0', {enumerable: false}),
        Object.defineProperty(['a'], 'hidden', {value: true}),
        Object.defineProperty(['a'], '0', {get() {reads++;}, enumerable: true}),
        Object.setPrototypeOf(['a'], null), Object.setPrototypeOf(['a'], {toJSON() {reads++;}})];
    const cycle = []; cycle.push(cycle); invalid.push(cycle);
    for (const initialGrants of invalid) assert.throws(() => validate({...examples['trust.acceptance'], initialGrants}), {code: 'MALFORMED'});
    assert.equal(reads, 0);
});
test('length preflight rejects maximum-length sparse Grants before ownKeys or member descriptor reads', async t => {
    const {validate} = await subject();
    const initialGrants = Array(0xffffffff);
    const ownKeys = Reflect.ownKeys;
    const spy = t.mock.method(Reflect, 'ownKeys', value => {
        assert.notEqual(value, initialGrants, 'oversized array must not be enumerated');
        return ownKeys(value);
    });
    for (const ceilings of [{...limits, maxTokens: 100}, {...limits, maxBytes: 100}]) {
        assert.throws(() => validate({...examples['trust.acceptance'], initialGrants}, ceilings), {code: 'LIMIT_EXCEEDED'});
    }
    assert(spy.mock.callCount() > 0);
});
test('all exact output sizes, nested depth and tokens are checked before copying', async () => {
    const {validate} = await subject();
    for (const message of logicalVariants()) {
        const exact = jsonLimits(message);
        const before = structuredClone(message);
        assert.deepEqual(JSON.parse(JSON.stringify(validate(message, exact))), before);
        assert.deepEqual(message, before);
        for (const key of Object.keys(exact)) if (exact[key] > 1) {
            assert.throws(() => validate(message, {...exact, [key]: exact[key] - 1}), {code: 'LIMIT_EXCEEDED'});
        }
    }
});
test('explicit Limits reject missing, inherited, accessor and invalid numeric values', async () => {
    const {readLimits} = await subject();
    let reads = 0;
    for (const value of [null, [], {}, Object.create(limits)]) assert.throws(() => readLimits(value), {code: 'INVALID_INPUT'});
    for (const key of Object.keys(limits)) {
        for (const value of [0, -1, 1.5, NaN, Infinity, '1', Number.MAX_SAFE_INTEGER + 1, undefined]) {
            assert.throws(() => readLimits({...limits, [key]: value}), {code: 'INVALID_INPUT'});
        }
        assert.throws(() => readLimits(Object.defineProperty({...limits}, key, {get() {reads++;}})), {code: 'INVALID_INPUT'});
    }
    assert.deepEqual(readLimits(limits), limits);
    assert.notEqual(readLimits(limits), limits);
    assert.equal(reads, 0);
});

test('Snapshot qualification receives exactly the detached Definition once per Operation without public-boundary recopy', async () => {
    const calls = [];
    const container = await compose({substitutions: [['Pde_Wire_Internal_Definition__qualify$', value => {
        calls.push(value); assert(Object.isFrozen(value)); assert(Object.isFrozen(value.document));
        return {definition: value, support: 'translator-required', issues: ['FORMAT_UNSUPPORTED']};
    }]]});
    const {validate} = await container.get('Pde_Wire_Internal_Logical$');
    const definition = {format: 'urn:example:native', document: {ordered: [2, 1]}};
    const message = {...examples['snapshot.publish'], snapshot: {operations: [{code: 'a', definition}, {code: 'b', definition}]}};
    const result = validate(message, jsonLimits(message));
    assert.equal(calls.length, 2);
    for (let i = 0; i < 2; i++) assert.equal(calls[i], result.snapshot.operations[i].definition);
    assert.notEqual(calls[0], definition); assert.notEqual(calls[0], calls[1]);
});

test('standalone Snapshot and publication share one Definition qualification path and detach once', async () => {
    const qualifications = [];
    const container = await compose({substitutions: [['Pde_Wire_Internal_Definition__qualify$', definition => {
        qualifications.push(definition); assert(Object.isFrozen(definition));
        return {definition, support: 'translator-required', issues: ['FORMAT_UNSUPPORTED']};
    }]]});
    const logical = await container.get('Pde_Wire_Internal_Logical$');
    const snapshot = {operations: [{code: 'a', definition: {format: 'urn:example:native', document: {array: [2, 1]}}}]};
    const result = logical.validateSnapshot(snapshot, jsonLimits(snapshot));
    assert.equal(qualifications.length, 1); assert.equal(qualifications[0], result.operations[0].definition);
    assert.notEqual(result, snapshot); assert(Object.isFrozen(result));
    const message = {...examples['snapshot.publish'], snapshot};
    assert.deepEqual(logical.validate(message, jsonLimits(message)).snapshot, result);
    assert.equal(qualifications.length, 2);
    for (const bad of [{...snapshot, extra: true}, {operations: [snapshot.operations[0], snapshot.operations[0]]},
        {operations: [{...snapshot.operations[0], timeoutMs: -1}]}, {operations: [{...snapshot.operations[0], extra: true}]}]) {
        assert.throws(() => logical.validateSnapshot(bad, limits), {code: 'MALFORMED'});
        assert.throws(() => logical.validate({...message, snapshot: bad}, limits), {code: 'MALFORMED'});
    }
});
test('standalone Snapshot uses bounded descriptor-only detachment before qualification', async () => {
    const calls = [];
    const container = await compose({substitutions: [['Pde_Wire_Internal_Definition__qualify$', value => calls.push(value)]]});
    const logical = await container.get('Pde_Wire_Internal_Logical$');
    let reads = 0;
    const snapshot = {operations: [{code: 'a', definition: {format: 'urn:x:y', document: {get value() {reads++;}}}}]};
    assert.throws(() => logical.validateSnapshot(snapshot, limits), {code: 'MALFORMED'});
    assert.equal(reads, 0); assert.equal(calls.length, 0);
    const good = examples['snapshot.publish'].snapshot;
    const exact = jsonLimits(good);
    logical.validateSnapshot(good, exact);
    for (const key of Object.keys(exact)) assert.throws(() => logical.validateSnapshot(good, {...exact, [key]: exact[key] - 1}), {code: 'LIMIT_EXCEEDED'});
});
