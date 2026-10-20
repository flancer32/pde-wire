import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../Composition.mjs';

let container, rules, advanceReplay, allocateSequence;
test.before(async () => {
    container = await compose();
    rules = await container.get('Pde_Wire_Rules');
    advanceReplay = await container.get('Pde_Wire_Rules__advanceReplay');
    allocateSequence = await container.get('Pde_Wire_Rules__allocateSequence');
});
const MAX = (1n << 64n) - 1n, MASK = (1n << 256n) - 1n;
const empty = () => ({top: -1n, bitmap: 0n});
const fail = (fn, code) => assert.throws(fn, error => {
    assert(error instanceof Error);
    assert.equal(Object.getPrototypeOf(error), Error.prototype);
    assert.equal(error.code, code);
    assert.equal(error.message, `Wire rules: ${code}`);
    assert.equal(error.cause, undefined);
    assert.deepEqual(Object.keys(error), ['code']);
    return true;
});

test('Rules resolves exactly two synchronous Direct exports without metadata or producer invocation', async () => {
    assert.deepEqual(Object.keys(rules).sort(), ['advanceReplay', 'allocateSequence']);
    assert.equal(rules.advanceReplay, advanceReplay);
    assert.equal(rules.allocateSequence, allocateSequence);
    assert.equal(await container.get('Pde_Wire_Rules__advanceReplay'), advanceReplay);
    const other = await compose();
    assert.equal(await other.get('Pde_Wire_Rules__allocateSequence'), allocateSequence);
    assert.equal(advanceReplay({state: empty(), sequence: '0'}).top, 0n);
    assert.equal(allocateSequence({state: {next: 0n}}).sequence, '0');
});

test('R01 accepts 2,0,1 with exact bits and rejects a second 1', () => {
    let state = empty();
    for (const [sequence, bitmap] of [['2', 1n], ['0', 5n], ['1', 7n]]) {
        const before = {...state};
        const result = advanceReplay({state, sequence});
        assert.deepEqual(state, before);
        assert.notEqual(result, state); assert(Object.isFrozen(result));
        assert.deepEqual(result, {top: 2n, bitmap}); state = result;
    }
    fail(() => advanceReplay({state, sequence: '1'}), 'REPLAY_REJECTED');
    assert.deepEqual(state, {top: 2n, bitmap: 7n});
});

test('R02 exact distance 255 accepts, distance 256 rejects; near-top duplicate rejects', () => {
    const state = advanceReplay({state: empty(), sequence: '257'});
    assert.deepEqual(state, {top: 257n, bitmap: 1n});
    const distant = advanceReplay({state, sequence: '2'});
    assert.deepEqual(distant, {top: 257n, bitmap: (1n << 255n) | 1n});
    for (const sequence of ['1', '0']) fail(() => advanceReplay({state: distant, sequence}), 'REPLAY_REJECTED');
    const result = advanceReplay({state: distant, sequence: '256'});
    assert.deepEqual(result, {top: 257n, bitmap: (1n << 255n) | 3n});
    fail(() => advanceReplay({state: result, sequence: '256'}), 'REPLAY_REJECTED');
    assert.deepEqual(state, {top: 257n, bitmap: 1n});
});

for (const delta of [1n, 255n, 256n, 257n, MAX]) {
    test(`jump by ${delta} retains exactly the possible 256-bit history`, () => {
        const state = {top: 0n, bitmap: 1n};
        const expected = delta < 256n ? (1n << delta) | 1n : 1n;
        assert.deepEqual(advanceReplay({state, sequence: delta.toString()}), {top: delta, bitmap: expected});
        assert.deepEqual(state, {top: 0n, bitmap: 1n});
        assert(expected <= MASK);
    });
}
test('a full window masks the outgoing oldest bit and saturates at exactly 256 bits', () => {
    assert.deepEqual(advanceReplay({state: {top: 255n, bitmap: MASK}, sequence: '256'}), {top: 256n, bitmap: MASK});
    assert.deepEqual(advanceReplay({state: {top: 255n, bitmap: MASK}, sequence: '510'}),
        {top: 510n, bitmap: (1n << 255n) | 1n});
});
for (const value of [0n, 1n, MAX - 1n, MAX]) test(`replay uint64 boundary ${value}`, () => {
    const state = empty();
    const result = advanceReplay({state, sequence: value.toString()});
    assert.deepEqual(result, {top: value, bitmap: 1n});
    assert.deepEqual(state, empty());
    fail(() => advanceReplay({state: result, sequence: value.toString()}), 'REPLAY_REJECTED');
});
test('MAX top supports exact lower in-window values without overflow', () => {
    let state = {top: MAX, bitmap: 1n};
    state = advanceReplay({state, sequence: (MAX - 1n).toString()});
    state = advanceReplay({state, sequence: (MAX - 255n).toString()});
    assert.deepEqual(state, {top: MAX, bitmap: (1n << 255n) | 3n});
    fail(() => advanceReplay({state, sequence: (MAX - 256n).toString()}), 'REPLAY_REJECTED');
});

test('wire sequences require a complete canonical uint64 string; never coerce or invoke hooks', () => {
    let calls = 0;
    const invalid = ['', '00', '01', '-1', '+1', '1.0', '1e3', ' 1', '1 ', '1\n', '1\r', '1\r\n',
        '1\u2028', '1\u2029', '0\0', '１２', '١', '1_000', (MAX + 1n).toString(), '9'.repeat(100000),
        0, 1n, true, null, undefined, [], Symbol('secret'), new String('1'),
        {toString() {calls++; return '1';}, valueOf() {calls++; return 1;}, toJSON() {calls++;}}];
    const state = empty();
    for (const sequence of invalid) fail(() => advanceReplay({state, sequence}), 'MALFORMED');
    assert.deepEqual(state, empty()); assert.equal(calls, 0);
});

const replayStates = [
    {top: -1n, bitmap: 1n}, {top: -2n, bitmap: 0n}, {top: MAX + 1n, bitmap: 1n},
    {top: 0n, bitmap: -1n}, {top: 256n, bitmap: MASK + 1n}, {top: 2n, bitmap: 4n},
    {top: 2n, bitmap: 9n}, {top: 0n, bitmap: 3n}, {top: 2n, bitmap: 0n},
    ...[0, '0', null, undefined].map(top => ({top, bitmap: 1n})),
    ...[0, '1', null, undefined].map(bitmap => ({top: 0n, bitmap})),
];
for (const [index, state] of replayStates.entries()) test(`invalid replay state invariants ${index}`, () => {
    const before = {...state};
    fail(() => advanceReplay({state, sequence: '1'}), 'INVALID_INPUT');
    assert.deepEqual(state, before);
});
test('historical bitmap bound is exact for every top below 255', () => {
    for (let top = 0n; top < 255n; top++) {
        const valid = {top, bitmap: (1n << (top + 1n)) - 1n};
        assert.deepEqual(advanceReplay({state: valid, sequence: (top + 1n).toString()}),
            {top: top + 1n, bitmap: (valid.bitmap << 1n) | 1n});
        fail(() => advanceReplay({state: {top, bitmap: valid.bitmap | (1n << (top + 1n))}, sequence: '0'}), 'INVALID_INPUT');
    }
});

test('all local wrappers/states are exact enumerable own data records; hooks never execute', () => {
    let calls = 0;
    const hidden = (value, key) => Object.defineProperty({...value}, key, {enumerable: false});
    const accessor = (value, key) => Object.defineProperty({...value}, key, {get() {calls++; return value[key];}});
    const variants = value => [undefined, null, 1, [], new Map(), Object.create(value),
        ...Object.keys(value).flatMap(key => [Object.fromEntries(Object.entries(value).filter(([k]) => k !== key)),
            hidden(value, key), accessor(value, key)]),
        {...value, extra: true}, {...value, [Symbol('hidden')]: true},
        Object.defineProperty({...value}, 'hidden', {value: true}),
        {...value, toJSON() {calls++;}}, Object.assign(Object.create({custom: true}), value)];
    for (const [fn, valid] of [[advanceReplay, {state: empty(), sequence: '0'}], [allocateSequence, {state: {next: 0n}}]]) {
        for (const input of variants(valid)) {
            const before = input && typeof input === 'object' ? Object.getOwnPropertyDescriptors(input) : null;
            fail(() => fn(input), 'INVALID_INPUT');
            if (before) assert.deepEqual(Object.getOwnPropertyDescriptors(input), before);
        }
        for (const state of variants(valid.state)) {
            const before = state && typeof state === 'object' ? Object.getOwnPropertyDescriptors(state) : null;
            fail(() => fn({...valid, state}), 'INVALID_INPUT');
            if (before) assert.deepEqual(Object.getOwnPropertyDescriptors(state), before);
        }
        const state = Object.assign(Object.create(null), valid.state);
        const input = Object.assign(Object.create(null), {...valid, state});
        const result = fn(input); assert(Object.isFrozen(result));
        assert.deepEqual(Object.getOwnPropertyDescriptors(state), Object.getOwnPropertyDescriptors(valid.state));
    }
    assert.equal(calls, 0);
});

test('local state validation precedes wire sequence validation', () => {
    fail(() => advanceReplay({state: {top: 0n, bitmap: 0n}, sequence: 'bad'}), 'INVALID_INPUT');
});
for (const next of [0n, 1n, MAX - 1n, MAX]) test(`allocation boundary ${next}`, () => {
    const state = {next}, input = {state};
    const result = allocateSequence(input);
    assert.deepEqual(result, {sequence: next.toString(), state: {next: next === MAX ? null : next + 1n}});
    assert.notEqual(result, input); assert.notEqual(result.state, state);
    assert(Object.isFrozen(result)); assert(Object.isFrozen(result.state));
    assert.deepEqual(state, {next});
    assert.throws(() => {result.state.next = 0n;}, TypeError);
    if (next === MAX) fail(() => allocateSequence({state: result.state}), 'SEQUENCE_EXHAUSTED');
});
test('exhausted state rejects repeatedly without reset or mutation', () => {
    const state = {next: null};
    for (let i = 0; i < 3; i++) fail(() => allocateSequence({state}), 'SEQUENCE_EXHAUSTED');
    assert.deepEqual(state, {next: null});
});
test('invalid allocator counters reject without any coercion', () => {
    let calls = 0;
    for (const next of [-1n, MAX + 1n, 0, 1, '0', MAX.toString(), undefined, true, NaN, Infinity,
        {valueOf() {calls++; return 0n;}, toString() {calls++; return '0';}}]) {
        const state = {next}; fail(() => allocateSequence({state}), 'INVALID_INPUT'); assert.equal(state.next, next);
    }
    assert.equal(calls, 0);
});
test('successively committed states allocate unique increasing values, including the last value', () => {
    for (const [start, count] of [[0n, 1000], [MAX - 999n, 1000]]) {
        let state = {next: start}; const allocated = new Set();
        for (let i = 0; i < count; i++) {
            const result = allocateSequence({state});
            assert.equal(result.sequence, (start + BigInt(i)).toString());
            assert(!allocated.has(result.sequence)); allocated.add(result.sequence); state = result.state;
        }
        assert.equal(allocated.size, count);
        if (start > 0n) {
            assert.deepEqual(state, {next: null}); fail(() => allocateSequence({state}), 'SEQUENCE_EXHAUSTED');
        }
    }
});
test('caller scopes and repeated proposals are independent; uncommitted proposals have no effect', () => {
    const state = empty(), outbound = {next: 0n};
    const first = advanceReplay({state, sequence: '2'});
    const same = advanceReplay({state, sequence: '2'});
    assert.deepEqual(first, same); assert.notEqual(first, same);
    const second = advanceReplay({state, sequence: '0'});
    assert.deepEqual(second, {top: 0n, bitmap: 1n});
    const allocation = allocateSequence({state: outbound}), proposal = allocateSequence({state: outbound});
    assert.deepEqual(allocation, proposal); assert.notEqual(allocation.state, proposal.state);
    assert.deepEqual(state, empty()); assert.deepEqual(outbound, {next: 0n});
    // Reusing old state is a host failure; pure calculations cannot prevent it.
    assert.equal(allocateSequence({state: allocation.state}).sequence, '1');
    assert.equal(allocateSequence({state: {next: 1n}}).sequence, '1');
});

// Independent reference: retain sequence values in a bounded set, with no bitmap shifts.
function reference(state, value) {
    const top = value > state.top ? value : state.top;
    if (top - value >= 256n || state.seen.has(value)) return null;
    const seen = new Set([...state.seen].filter(item => top - item < 256n));
    seen.add(value); return {top, seen};
}
function checkTrace(trace) {
    let state = empty(), model = {top: -1n, seen: new Set()};
    for (const value of trace) {
        const supplied = state, before = {...state}, expected = reference(model, value);
        if (!expected) {
            fail(() => advanceReplay({state, sequence: value.toString()}), 'REPLAY_REJECTED');
        } else {
            const result = advanceReplay({state, sequence: value.toString()});
            assert.notEqual(result, state); assert(Object.isFrozen(result));
            assert.equal(result.top, expected.top); assert(result.bitmap > 0n && result.bitmap <= MASK);
            // Convert the production representation to a set by bounded division,
            // rather than duplicating the production shift transition as an oracle.
            const actual = new Set(); let bits = result.bitmap, position = result.top;
            while (bits) {if (bits % 2n) actual.add(position); bits /= 2n; position--;}
            assert.deepEqual(actual, expected.seen); assert(actual.size <= 256);
            state = result; model = expected;
        }
        assert.deepEqual(supplied, before);
    }
}
const range = (start, count, step = 1n) => Array.from({length: count}, (_, i) => start + BigInt(i) * step);
for (const [name, trace] of [
    ['increasing and eviction', range(0n, 700)],
    ['decreasing and outside window', range(700n, 701, -1n)],
    ['out of order and duplicates', [2n, 0n, 1n, 1n, 257n, 2n, 1n, 256n, 256n]],
    ['large jumps', [0n, 1n, 256n, 512n, 769n, MAX, MAX - 255n, MAX - 256n, MAX]],
    ['near exhaustion', [...range(MAX - 600n, 601), ...range(MAX, 300, -1n)]],
]) test(`independent set oracle: ${name}`, () => checkTrace(trace));
for (const seed of [1, 42, 0x12345678, 0xffffffff]) test(`independent bounded seeded replay trace ${seed}`, () => {
    let random = seed >>> 0, highest = 0n; const trace = [];
    const next = () => {random = (Math.imul(random, 1664525) + 1013904223) >>> 0; return random;};
    for (let i = 0; i < 1500; i++) {
        const choice = next() % 8;
        if (choice < 3) highest = highest + BigInt(next() % 600 + 1);
        if (choice === 7) highest = MAX - 1000n + BigInt(next() % 1001);
        if (highest > MAX) highest = MAX;
        const value = choice === 3 && trace.length ? trace[next() % trace.length] : highest - BigInt(next() % 400);
        trace.push(value < 0n ? 0n : value);
    }
    checkTrace(trace);
});
