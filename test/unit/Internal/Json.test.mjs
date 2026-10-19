import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../../Composition.mjs';
import {jsonLimits} from '../../Fixtures.mjs';
const limits = {maxBytes: 1000000, maxTokens: 1000000, maxDepth: 20000};
test('shared iterative detacher preserves special names, Unicode, order and shared values independently', async () => {
    const {detach} = await (await compose()).get('Pde_Wire_Internal_Json');
    const shared = JSON.parse('{"__proto__":{"x":1},"constructor":[2,1],"text":"雪😀"}');
    const source = {a: shared, b: shared, fraction: 0.5};
    const exact = jsonLimits(source); const result = detach(source, exact);
    assert.equal(JSON.stringify(result), JSON.stringify(source));
    assert(Object.isFrozen(result)); assert(Object.isFrozen(result.a.__proto__));
    assert.notEqual(result.a, result.b); assert.notEqual(result.a, shared);
    for (const key of Object.keys(exact)) assert.throws(() => detach(source, {...exact, [key]: exact[key] - 1}), {code: 'LIMIT_EXCEEDED'});
});
test('container lower bounds reject sparse arrays and wide objects before child inspection', async t => {
    const {detach} = await (await compose()).get('Pde_Wire_Internal_Json');
    const huge = Array(0xffffffff); const ownKeys = Reflect.ownKeys;
    t.mock.method(Reflect, 'ownKeys', value => {assert.notEqual(value, huge); return ownKeys(value);});
    for (const ceiling of [{maxTokens: 10}, {maxBytes: 10}]) assert.throws(() => detach(huge, {...limits, ...ceiling}), {code: 'LIMIT_EXCEEDED'});
    const wide = Object.fromEntries(Array.from({length: 100}, (_, i) => ['field' + i, 0]));
    const descriptor = Object.getOwnPropertyDescriptor;
    t.mock.method(Object, 'getOwnPropertyDescriptor', (value, key) => {assert.notEqual(value, wide); return descriptor(value, key);});
    assert.throws(() => detach(wide, {...limits, maxTokens: 100}), {code: 'LIMIT_EXCEEDED'});
});
test('iterative detacher safely handles deep Resource arrays and rejects hostile data representations', async () => {
    const {detach} = await (await compose()).get('Pde_Wire_Internal_Json');
    let source = 0.5; for (let i = 0; i < 12000; i++) source = [source];
    assert(Object.isFrozen(detach(source, limits)));
    assert.throws(() => detach(source, {...limits, maxDepth: 11999}), {code: 'LIMIT_EXCEEDED'});
    let reads = 0; const cycle = {}; cycle.self = cycle;
    for (const value of [cycle, {get x() {reads++;}}, {toJSON() {reads++;}}, new Date(), Array(2),
        Object.setPrototypeOf([], null), {[Symbol('x')]: 1}, '\ud800', {'\udfff': 1}, 1n, undefined, NaN]) {
        assert.throws(() => detach(value, limits), {code: 'MALFORMED'});
    }
    assert.equal(reads, 0);
});

test('iterative serialization matches native compact JSON for validated graphs without recursive stack dependence', async () => {
    const {detach, stringify} = await (await compose()).get('Pde_Wire_Internal_Json');
    for (const source of [null, true, 0.5, '', [], {}, [1, 2, {z: '雪😀\n', a: []}], JSON.parse('{"__proto__":1,"constructor":2}')]) {
        assert.equal(stringify(detach(source, limits)), JSON.stringify(source));
    }
    let source = 0.5; for (let i = 0; i < 12000; i++) source = [source];
    const text = stringify(detach(source, limits));
    assert.equal(text, '['.repeat(12000) + '0.5' + ']'.repeat(12000));
});
