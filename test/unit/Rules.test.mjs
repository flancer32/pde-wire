import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../Composition.mjs';

let container, rules, advanceReplay, allocateSequence;
test.before(async () => {
    container = await compose();
    rules = await container.get('Pde_Wire_Rules');
    compareSnapshot = await container.get('Pde_Wire_Rules__compareSnapshot');
    advanceReplay = await container.get('Pde_Wire_Rules__advanceReplay');
    allocateSequence = await container.get('Pde_Wire_Rules__allocateSequence');
    handshake = await container.get('Pde_Wire_Rules__checkHandshakeContext');
    sessionCheck = await container.get('Pde_Wire_Rules__checkSessionContext');
    assert.equal(handshake, rules.checkHandshakeContext); assert.equal(sessionCheck, rules.checkSessionContext);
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

test('Rules resolves exactly nine synchronous Direct exports without metadata or producer invocation', async () => {
    assert.deepEqual(Object.keys(rules).sort(), ['advanceReplay', 'allocateSequence', 'checkCommunicationContext', 'checkHandshakeContext', 'checkResult', 'checkSessionContext', 'compareSnapshot', 'deskTime', 'officeTime']);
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

import {vectors} from '../CryptoFixtures.mjs';
import {verified, handshakeInput, sessionInput, sessionCases, otherDigest, otherUuid} from '../ContextFixtures.mjs';
let handshake, sessionCheck;

// Every positive/negative context operation verifies nonmutation, including the mutable bytes.
function unchanged(fn, input, code) {
    const before = structuredClone(input);
    if (code) fail(() => fn(input), code);
    else {const result = fn(input); assert(Object.isFrozen(result)); assert.equal(result.then, undefined);}
    assert.deepEqual(structuredClone(input), before);
}
for (const source of vectors.records.filter(item => /^(?:(?:continue|existing)\.)?(?:hello|challenge|confirm|acceptance)$/.test(item.name))) {
    test(`context handshake ${source.name}: exact retained bindings and signer`, () => {
        const input = handshakeInput(vectors, source.name);
        unchanged(handshake, input);
        assert.deepEqual(handshake(input), {signer: source.signer, domain: input.pending.phase === 'acceptance' ? 'protocol' : null});
        for (const [name, replacement] of [['gate', otherDigest], ['account', otherUuid], ['desk', otherUuid], ['attempt', otherDigest]]) {
            if (name === 'attempt' && input.pending.phase === 'acceptance') continue;
            const bad = structuredClone(input); bad.record.message[name] = replacement;
            unchanged(handshake, bad, 'CONTEXT_MISMATCH');
        }
        for (const name of ['account', 'office', 'desk']) {
            const bad = structuredClone(input); bad.delivery[name] = otherUuid;
            unchanged(handshake, bad, 'CONTEXT_MISMATCH');
        }
        for (const name of Object.keys(input.pending.transcript)) {
            const bad = structuredClone(input); bad.record.message[name] = otherDigest;
            unchanged(handshake, bad, 'CONTEXT_MISMATCH');
        }
        const bad = structuredClone(input); bad.pending.signer = source.signer === 'gate' ? 'desk' : 'gate';
        unchanged(handshake, bad, 'CONTEXT_MISMATCH');
        const key = structuredClone(input); key.record.signerKey = otherDigest; key.record.header.kid = otherDigest;
        unchanged(handshake, key, 'CONTEXT_MISMATCH');
        const phase = structuredClone(input); phase.record.message.kind = 'session.hello' === source.payload.kind ? 'session.confirm' : 'session.hello';
        unchanged(handshake, phase, 'CONTEXT_MISMATCH');
    });
}
for (const [name, message, signer] of sessionCases(vectors)) test(`context established ${name}: role, delivery, correlation and domain`, () => {
    const input = sessionInput(vectors, message, signer);
    unchanged(sessionCheck, input);
    assert.deepEqual(sessionCheck(input), {signer, domain: message.kind.endsWith('.observation') ? 'observation' : 'protocol'});
    for (const [field, replacement] of [['gate', otherDigest], ['account', otherUuid], ['desk', otherUuid],
        ['session', otherDigest], ['authorization', otherDigest]]) {
        const bad = structuredClone(input); bad.record.message[field] = replacement;
        unchanged(sessionCheck, bad, 'CONTEXT_MISMATCH');
    }
    for (const field of ['account', 'desk', 'office']) {
        const bad = structuredClone(input); bad.delivery[field] = otherUuid;
        unchanged(sessionCheck, bad, 'CONTEXT_MISMATCH');
    }
    const key = structuredClone(input); key.record.signerKey = otherDigest; key.record.header.kid = otherDigest;
    unchanged(sessionCheck, key, 'CONTEXT_MISMATCH');
    const direction = structuredClone(input); direction.session.signer = signer === 'gate' ? 'desk' : 'gate';
    unchanged(sessionCheck, direction, 'CONTEXT_MISMATCH');
    // Even the opposite endpoint's correctly pinned signature cannot override direction.
    direction.record.signerKey = vectors.keys[direction.session.signer].thumbprint;
    direction.record.header.kid = direction.record.signerKey;
    unchanged(sessionCheck, direction, 'CONTEXT_MISMATCH');
    const denied = structuredClone(input); denied.session.allowedKinds = [];
    unchanged(sessionCheck, denied, 'CONTEXT_MISMATCH');
    for (const field of Object.keys(input.session.expected)) {
        const bad = structuredClone(input);
        if (field === 'signer') bad.session.expected.signer = signer === 'gate' ? 'desk' : 'gate';
        else bad.record.message[field] = field === 'revision' ? '99' : field === 'view' ? 'wrong' : vectors.derived.approvalHash;
        unchanged(sessionCheck, bad, 'CONTEXT_MISMATCH');
    }
    if (Object.keys(input.session.expected).length) {
        const missing = structuredClone(input); missing.session.expected = {};
        unchanged(sessionCheck, missing, 'INVALID_INPUT');
    }
    for (const sessionMode of ['new', 'continue', 'existing']) {
        const zero = structuredClone(input); zero.session.sessionMode = sessionMode; zero.record.message.seq = '0';
        unchanged(sessionCheck, zero, signer === 'desk' && sessionMode !== 'existing' ? 'CONTEXT_MISMATCH' : undefined);
    }
});

test('Hello mode prerequisites never create missing retained authority', () => {
    for (const name of ['hello', 'continue.hello', 'existing.hello']) {
        const input = handshakeInput(vectors, name);
        for (const field of ['mode', 'establishment', 'priorAuthorization', 'deskKey']) {
            const bad = structuredClone(input); bad.record.message[field] = field === 'mode' ? 'wrong' : otherDigest;
            unchanged(handshake, bad, 'CONTEXT_MISMATCH');
        }
        const noPending = structuredClone(input); noPending.pending = null;
        unchanged(handshake, noPending, 'INVALID_INPUT');
    }
    for (const [name, field] of [['continue.hello', 'establishment'], ['existing.hello', 'priorAuthorization']]) {
        const bad = handshakeInput(vectors, name); bad.pending.approval[field] = null;
        unchanged(handshake, bad, 'INVALID_INPUT');
    }
    const unpinned = handshakeInput(vectors, 'continue.hello'); unpinned.pending.deskKey = null;
    unchanged(handshake, unpinned, 'INVALID_INPUT');
    // Continue also supports an already known retained authorization, but only exact equality.
    const known = handshakeInput(vectors, 'continue.hello');
    known.pending.approval.priorAuthorization = vectors.derived.authorization;
    known.record.message.priorAuthorization = vectors.derived.authorization;
    unchanged(handshake, known);
});

test('Acceptance binds complete retained approval and cannot substitute a boolean', () => {
    for (const name of ['acceptance', 'continue.acceptance']) {
        const valid = handshakeInput(vectors, name);
        for (const field of ['seq', 'establishment', 'authorizationNonce', 'approvalHash', 'authorization']) {
            const bad = structuredClone(valid); bad.record.message[field] = field === 'seq' ? '1' : otherDigest;
            unchanged(handshake, bad, 'CONTEXT_MISMATCH');
        }
        for (const field of ['gate', 'account', 'desk', 'gateKey', 'deskKey']) {
            const bad = structuredClone(valid); bad.pending.approval[field] = ['account', 'desk'].includes(field) ? otherUuid : otherDigest;
            unchanged(handshake, bad, 'CONTEXT_MISMATCH');
        }
        const grants = structuredClone(valid); grants.record.message.initialGrants = ['read'];
        unchanged(handshake, grants, 'CONTEXT_MISMATCH');
        for (const values of [['read', 'native_read'], ['read', 'read'], ['bad-code']]) {
            const bad = structuredClone(valid); bad.pending.approval.initialGrants = values;
            unchanged(handshake, bad, 'INVALID_INPUT');
        }
        const boolean = structuredClone(valid); boolean.pending.approval = {approved: true};
        unchanged(handshake, boolean, 'INVALID_INPUT');
        const existing = structuredClone(valid); existing.pending.handshakeMode = 'existing';
        unchanged(handshake, existing, 'CONTEXT_MISMATCH');
    }
    const retained = handshakeInput(vectors, 'continue.acceptance');
    retained.pending.approval.priorAuthorization = retained.pending.approval.authorization;
    unchanged(handshake, retained);
    retained.pending.approval.priorAuthorization = otherDigest;
    unchanged(handshake, retained, 'CONTEXT_MISMATCH');
});

test('current Office, reserved domain, supported kind and correlation cannot be widened by local flags', () => {
    const [,, request] = sessionCases(vectors);
    const input = sessionInput(vectors, request[1], request[2]);
    const wrongRoute = structuredClone(input); wrongRoute.record.message.route.office = otherUuid;
    unchanged(sessionCheck, wrongRoute, 'CONTEXT_MISMATCH');
    for (const kind of ['trust.acceptance', 'invocation.result', 'session.hello', 'future.kind']) {
        const bad = structuredClone(input); bad.record.message.kind = kind;
        unchanged(sessionCheck, bad, 'UNSUPPORTED');
        bad.session.allowedKinds = [kind]; unchanged(sessionCheck, bad, 'INVALID_INPUT');
    }
    for (const [, message, signer] of sessionCases(vectors).filter(([,m]) => m.kind.endsWith('.observation'))) {
        const bad = sessionInput(vectors, message, signer); bad.session.domain = 'protocol';
        unchanged(sessionCheck, bad, 'INVALID_INPUT');
        delete bad.session.domain; bad.domain = 'protocol'; unchanged(sessionCheck, bad, 'INVALID_INPUT');
    }
});

test('every required context field and nested prerequisite rejects absence, accessors and hooks', () => {
    let calls = 0;
    for (const [fn, input, paths] of [
        [handshake, handshakeInput(vectors, 'acceptance'), [[], ['pending'], ['delivery'], ['pending','transcript'], ['pending','approval'], ['record'], ['record','header']]],
        [sessionCheck, sessionInput(vectors, ...sessionCases(vectors)[1].slice(1)), [[], ['session'], ['delivery'], ['session','expected'], ['record'], ['record','header']]],
    ]) {
        for (const path of paths) {
            const target = path.reduce((value, key) => value[key], input);
            for (const key of Object.keys(target)) {
                for (const variant of ['missing', 'accessor', 'hidden']) {
                    const bad = structuredClone(input), object = path.reduce((value, name) => value[name], bad);
                    if (variant === 'missing') delete object[key];
                    else Object.defineProperty(object, key, variant === 'accessor' ? {get() {calls++; return target[key];}} : {enumerable: false});
                    const descriptors = Object.getOwnPropertyDescriptors(object);
                    fail(() => fn(bad), 'INVALID_INPUT');
                    assert.deepEqual(Object.getOwnPropertyDescriptors(object), descriptors);
                }
            }
        }
        for (const key of ['toJSON', 'extra']) {
            const bad = structuredClone(input); bad[key] = () => {calls++;};
            fail(() => fn(bad), 'INVALID_INPUT');
        }
    }
    assert.equal(calls, 0);
});

test('context descriptor safety includes used message members, arrays, null prototypes and canonical scalar ends', () => {
    let calls = 0;
    for (const [fn, input] of [[handshake, handshakeInput(vectors, 'acceptance')],
        [sessionCheck, sessionInput(vectors, ...sessionCases(vectors)[0].slice(1))]]) {
        const plain = structuredClone(input);
        for (const key of [fn === handshake ? 'pending' : 'session', 'delivery']) {
            plain[key] = Object.assign(Object.create(null), plain[key]);
        }
        unchanged(fn, plain);
        const name = fn === handshake ? 'helloHash' : 'authorization';
        const bad = structuredClone(input);
        Object.defineProperty(bad.record.message, name, {get() {calls++; return input.record.message[name];}});
        fail(() => fn(bad), 'INVALID_INPUT');
        for (const value of ['0\n', '01', '-1', '18446744073709551616', 0, null]) {
            const malformed = structuredClone(input); malformed.record.message.seq = value;
            unchanged(fn, malformed, 'MALFORMED');
        }
        const key = fn === handshake ? 'pending' : 'session';
        for (const [field, value] of [['gateKey', vectors.keys.gate.thumbprint + '\n'], ['office', input[key].office + '\n']]) {
            const malformed = structuredClone(input); malformed[key][field] = value;
            unchanged(fn, malformed, 'INVALID_INPUT');
        }
    }
    for (const field of ['allowedKinds', 'initialGrants']) {
        const input = field === 'allowedKinds' ? sessionInput(vectors, ...sessionCases(vectors)[0].slice(1)) : handshakeInput(vectors, 'acceptance');
        const owner = field === 'allowedKinds' ? input.session : input.pending.approval;
        const values = owner[field];
        for (const variant of ['hole', 'accessor', 'symbol', 'extra', 'prototype']) {
            const changed = [...values];
            if (variant === 'hole') delete changed[0];
            if (variant === 'accessor') Object.defineProperty(changed, '0', {get() {calls++; return values[0];}});
            if (variant === 'symbol') changed[Symbol('extra')] = true;
            if (variant === 'extra') changed.toJSON = () => {calls++;};
            if (variant === 'prototype') Object.setPrototypeOf(changed, null);
            owner[field] = changed;
            const descriptors = Object.getOwnPropertyDescriptors(changed);
            fail(() => (field === 'allowedKinds' ? sessionCheck : handshake)(input), 'INVALID_INPUT');
            assert.deepEqual(Object.getOwnPropertyDescriptors(changed), descriptors);
        }
    }
    assert.equal(calls, 0);
});

import fs from 'node:fs/promises';
import {communicationCases, resultInput, officeResultInput, deskResultMessage, connection, changedDigest, changedUuid} from '../EvidenceFixtures.mjs';
const communicationExamples = JSON.parse(await fs.readFile(new URL('../fixtures/wire-v1/examples.json', import.meta.url), 'utf8'));
const communicationInputs = communicationCases(communicationExamples);
for (const [kind, input] of communicationInputs) {
    test(`communication ${kind}: exact path/source and all supplied prerequisites`, () => {
        const before = structuredClone(input);
        assert.equal(rules.checkCommunicationContext(input), undefined);
        assert.deepEqual(structuredClone(input), before);
        for (const path of input.context.mode === 'http' ? ['sse', 'post', 'response'] : ['post']) {
            if (kind !== 'communication.unsupported' && path !== input.context.path) assert.throws(() => rules.checkCommunicationContext({...input, context: {...input.context, path}}));
        }
        const sourceField = input.context.mode === 'http' ? 'source' : 'peer';
        const wrongSource = input.context.mode === 'http' ? (input.context.source === 'gate' ? 'office' : 'gate') : 'office';
        if (wrongSource !== input.context[sourceField]) fail(() => rules.checkCommunicationContext({...input,
            context: {...input.context, [sourceField]: wrongSource}}), 'CONTEXT_MISMATCH');
        // Every local prerequisite is required, including empty expected and off-wire association facts.
        for (const name of Object.keys(input.context)) {
            const context = {...input.context}; delete context[name];
            assert.throws(() => rules.checkCommunicationContext({...input, context}), {code: 'INVALID_INPUT'}, `${kind}:${name}`);
        }
        for (const name of Object.keys(input.context.expected)) {
            const expected = {...input.context.expected}; delete expected[name];
            fail(() => rules.checkCommunicationContext({...input, context: {...input.context, expected}}), 'INVALID_INPUT');
        }
        for (const name of ['account', 'office', 'desk', 'connection', 'channel']) {
            if (Object.hasOwn(input.message, name) && kind !== 'office.connected') fail(() => rules.checkCommunicationContext({...input,
                message: {...input.message, [name]: ['connection', 'channel'].includes(name) ? changedDigest : changedUuid}}), 'CONTEXT_MISMATCH');
        }
        fail(() => rules.checkCommunicationContext({...input, context: {...input.context, expectedKind: kind === 'communication.unsupported' ? 'office.registry' : 'communication.unsupported'}}), 'CONTEXT_MISMATCH');
    });
}

test('frame source identity, canonical origin, channel replacement, query and phase cannot be borrowed', () => {
    for (const [, input] of communicationInputs.filter(([, x]) => x.context.mode === 'frame')) {
        for (const update of [{source: {}}, {origin: 'https://foreign.example'}, {channel: changedDigest}, {endpoint: 'desk', peer: 'desk'}]) {
            fail(() => rules.checkCommunicationContext({...input, context: {...input.context, ...update}}), 'CONTEXT_MISMATCH');
        }
        for (const origin of ['null', '*', 'http://desk.example', 'https://desk.example/', 'https://DESK.example', 'https://desk.example:443', 'https://u@desk.example', 'https://desk.example?x', 'https://desk.example#x', 'https://[::1]:99999']) {
            fail(() => rules.checkCommunicationContext({...input, context: {...input.context, origin, expectedOrigin: origin}}), 'INVALID_INPUT');
        }
    }
    const input = communicationInputs.find(([kind]) => kind === 'channel.identity')[1];
    fail(() => rules.checkCommunicationContext({...input, message: {...input.message, query: changedDigest}}), 'CONTEXT_MISMATCH');
    fail(() => rules.checkCommunicationContext({...input, context: {...input.context, phase: 'opening'}}), 'CONTEXT_MISMATCH');
    const ipv6 = {...input.context, origin: 'https://[::1]:8443', expectedOrigin: 'https://[::1]:8443'};
    assert.equal(rules.checkCommunicationContext({...input, context: ipv6}), undefined);
});

test('preparation keeps exact frozen route, Invocation, authorization and ready-response ownership', () => {
    for (const kind of ['gate.prepare', 'office.prepared', 'gate.prepared']) {
        const input = communicationInputs.find(([k]) => k === kind)[1];
        for (const [name, value] of [['invocation', changedUuid], ['authorization', changedDigest], ['route', {...input.message.route, attempt: changedDigest}]]) {
            fail(() => rules.checkCommunicationContext({...input, message: {...input.message, [name]: value}}), 'CONTEXT_MISMATCH');
        }
        if (kind === 'gate.prepare') for (const name of ['startMs', 'timeoutMs']) fail(() => rules.checkCommunicationContext({...input, message: {...input.message, [name]: 1}}), 'CONTEXT_MISMATCH');
        if (kind === 'gate.prepared') fail(() => rules.checkCommunicationContext({...input, message: {...input.message, session: changedDigest}}), 'CONTEXT_MISMATCH');
    }
    const prepared = communicationInputs.find(([kind]) => kind === 'office.prepared')[1];
    assert.equal(rules.checkCommunicationContext({...prepared, message: {...prepared.message, status: 'failed', session: null, reason: 'load failed'}}), undefined);
    assert.equal(rules.checkCommunicationContext({...prepared, message: {...prepared.message, status: 'ready', session: changedDigest}}), undefined);
    fail(() => rules.checkCommunicationContext({...prepared, message: {...prepared.message, status: 'failed', session: changedDigest, reason: 'failed'}}), 'CONTEXT_MISMATCH');
    const response = communicationInputs.find(([kind]) => kind === 'gate.prepared')[1];
    fail(() => rules.checkCommunicationContext({...response, context: {...response.context, path: 'sse'}}), 'CONTEXT_MISMATCH');
    fail(() => rules.checkCommunicationContext({...response, context: {...response.context, expected: {...response.context.expected, status: 'failed'}}}), 'INVALID_INPUT');
    fail(() => rules.checkCommunicationContext({...prepared, context: {...prepared.context, connection: null}}), 'INVALID_INPUT');
    const initial = communicationInputs.find(([kind]) => kind === 'office.connected')[1];
    fail(() => rules.checkCommunicationContext({...initial, context: {...initial.context, connection}}), 'CONTEXT_MISMATCH');
});

test('all admin operations bind action, endpoint, authorization and exact operation-only fields', () => {
    for (const operation of ['remove-gate', 'reassociate', 'remove-desk', 'set-grants']) for (const evidence of [false, true]) {
        const kind = evidence ? 'admin.evidence' : 'admin.request';
        const original = communicationInputs.find(([k]) => k === kind)[1];
        const deskOwner = operation === 'remove-desk' || operation === 'set-grants';
        const message = {...original.message, operation};
        const expected = {...original.context.expected, operation};
        let context = {...original.context, expected};
        if (deskOwner) {
            const source = {};
            context = {mode: 'frame', path: 'message', account: context.account, office: context.office, desk: context.desk,
                endpoint: evidence ? 'office' : 'desk', peer: evidence ? 'desk' : 'office', expectedKind: kind, expected,
                source, expectedSource: source, origin: 'https://desk.example', expectedOrigin: 'https://desk.example', channel: connection, phase: 'identified'};
        }
        if (evidence) message.endpoint = deskOwner ? 'desk' : 'gate';
        if (operation === 'reassociate') {expected.targetOffice = changedUuid; if (!evidence) message.targetOffice = changedUuid;}
        if (operation === 'set-grants') {expected.grants = ['write', 'read']; if (!evidence) message.grants = ['write', 'read'];}
        const input = {message, context};
        assert.equal(rules.checkCommunicationContext(input), undefined);
        for (const name of ['action', evidence ? 'authorization' : 'expectedAuthorization']) fail(() => rules.checkCommunicationContext({...input, message: {...message, [name]: changedDigest}}), 'CONTEXT_MISMATCH');
        if (evidence) fail(() => rules.checkCommunicationContext({...input, message: {...message, endpoint: deskOwner ? 'gate' : 'desk'}}), 'CONTEXT_MISMATCH');
        if (!evidence && operation === 'reassociate') fail(() => rules.checkCommunicationContext({...input, message: {...message, targetOffice: context.office}}), 'CONTEXT_MISMATCH');
        if (!evidence && operation === 'set-grants') fail(() => rules.checkCommunicationContext({...input, message: {...message, grants: ['read']}}), 'CONTEXT_MISMATCH');
        assert.throws(() => rules.checkCommunicationContext({...input, context: {...context, endpoint: deskOwner ? 'gate' : 'desk'}}));
    }
});

function unitDeskInput() {
    const message = deskResultMessage(vectors);
    return resultInput(vectors, verified({payload: message, signer: 'desk', compact: 'unit-only', sha256: connection}, vectors));
}
for (const [label, make] of [['desk', unitDeskInput], ['office', () => officeResultInput(vectors)]]) {
    test(`${label} result binds the entire immutable dispatch and original authenticated association`, () => {
        const input = make(), before = structuredClone(input);
        const result = rules.checkResult(input);
        assert(Object.isFrozen(result)); assert.equal(result.message, label === 'desk' ? input.result.record.message : input.result.message);
        assert.equal(result.signer, label === 'desk' ? 'desk' : null); assert.equal(result.domain, label === 'desk' ? 'protocol' : null);
        assert.deepEqual(structuredClone(input), before);
        for (const name of ['invocation', 'requestHash', 'route', ...(label === 'desk' ? ['gate', 'account', 'desk', 'session', 'authorization'] : ['account', 'office', 'connection'])]) {
            const wrong = structuredClone(input), message = label === 'desk' ? wrong.result.record.message : wrong.result.message;
            message[name] = name === 'route' ? {...message.route, attempt: changedDigest} : ['invocation', 'account', 'desk', 'office'].includes(name) ? changedUuid : changedDigest;
            fail(() => rules.checkResult(wrong), 'CONTEXT_MISMATCH');
        }
        for (const name of ['account', 'desk', 'office', 'connection']) {
            const wrong = structuredClone(input); wrong.delivery[name] = name === 'connection' ? changedDigest : changedUuid;
            fail(() => rules.checkResult(wrong), 'CONTEXT_MISMATCH');
        }
        const reconnect = structuredClone(input);
        reconnect.delivery.connection = changedDigest;
        reconnect.delivery.association = {kind: 'reattached', originalConnection: input.attempt.connection};
        if (label === 'office') {reconnect.result.connection = changedDigest; reconnect.result.message.connection = changedDigest;}
        assert.equal(rules.checkResult(reconnect).domain, label === 'desk' ? 'protocol' : null);
        reconnect.delivery.association.originalConnection = changedDigest;
        fail(() => rules.checkResult(reconnect), 'CONTEXT_MISMATCH');
        const replacement = structuredClone(input); replacement.attempt.invocation = changedUuid;
        fail(() => rules.checkResult(replacement), 'CONTEXT_MISMATCH');
        for (const group of ['attempt', 'delivery', 'result']) for (const key of Object.keys(input[group])) {
            const wrong = structuredClone(input); delete wrong[group][key];
            fail(() => rules.checkResult(wrong), 'INVALID_INPUT');
        }
    });
}

test('Desk evidence semantics and retained session sequence do not fabricate no effects', () => {
    const original = unitDeskInput();
    const input = (outcome, origin, effects) => {
        const x = structuredClone(original); Object.assign(x.result.record.message, {outcome, evidence: {origin, effects, reason: 'bounded'}}); return x;
    };
    for (const [outcome, origin, effects] of [['execution-success', 'desk', 'confirmed'], ['execution-error', 'resource', 'possible'],
        ['execution-error', 'desk', 'none'], ['not-executed', 'desk', 'none'], ['unknown-outcome', 'unknown', 'unknown']]) {
        assert.equal(rules.checkResult(input(outcome, origin, effects)).signer, 'desk');
    }
    for (const [outcome, origin, effects] of [['execution-success', 'gate', 'confirmed'], ['not-executed', 'office', 'none'],
        ['not-executed', 'desk', 'possible'], ['unknown-outcome', 'desk', 'none'], ['execution-error', 'resource', 'none']]) {
        fail(() => rules.checkResult(input(outcome, origin, effects)), 'CONTEXT_MISMATCH');
    }
    const noData = input('execution-success', 'desk', 'confirmed'); delete noData.result.record.message.data;
    fail(() => rules.checkResult(noData), 'INVALID_INPUT');
    const wrongKey = unitDeskInput(); wrongKey.result.record.signerKey = changedDigest; wrongKey.result.record.header.kid = changedDigest;
    fail(() => rules.checkResult(wrongKey), 'CONTEXT_MISMATCH');
    for (const sessionMode of ['new', 'continue', 'existing']) {
        const zero = unitDeskInput(); zero.attempt.sessionMode = sessionMode; zero.result.record.message.seq = '0';
        if (sessionMode === 'existing') assert.equal(rules.checkResult(zero).domain, 'protocol');
        else fail(() => rules.checkResult(zero), 'CONTEXT_MISMATCH');
    }
    for (const seq of ['01', '-1', '18446744073709551616']) {
        const x = unitDeskInput(); x.result.record.message.seq = seq; fail(() => rules.checkResult(x), 'MALFORMED');
    }
    for (const kind of ['snapshot.publish', 'invocation.request', 'trust.acceptance']) {
        const x = unitDeskInput(); x.result.record.message.kind = kind; fail(() => rules.checkResult(x), 'CONTEXT_MISMATCH');
    }
});

test('new Rules reject unknown versions/kinds and descriptor hazards without executing getters or hooks', () => {
    const input = communicationInputs[0][1];
    for (const change of [{cv: 2}, {kind: 'future'}, {kind: '__proto__'}]) fail(() => rules.checkCommunicationContext({...input, message: {...input.message, ...change}}), 'UNSUPPORTED');
    let calls = 0;
    const getter = {enumerable: true, configurable: true, get() {calls++; throw Error('private');}};
    const cases = [
        [rules.checkCommunicationContext, () => structuredClone(communicationInputs.find(([k]) => k === 'gate.prepare')[1])],
        [rules.checkResult, unitDeskInput], [rules.checkResult, () => officeResultInput(vectors)],
    ];
    for (const [check, make] of cases) {
        const clean = make();
        const walk = (node, trail = []) => {
            if (!node || typeof node !== 'object' || ArrayBuffer.isView(node)) return;
            for (const key of Object.keys(node)) {
                // Resource data/opaque bytes and unused VerifiedLogical metadata are intentionally not interpreted.
                if (['data', 'payloadBytes', 'compact', 'messageHash', 'reason', 'gateMs'].includes(key)) continue;
                const x = make(); let target = x; for (const step of trail) target = target[step];
                Object.defineProperty(target, key, getter);
                assert.throws(() => check(x));
                assert.equal(calls, 0);
                walk(node[key], [...trail, key]);
            }
        };
        walk(clean);
        const extra = make(); extra.toJSON = () => {calls++; return {};}; fail(() => check(extra), 'INVALID_INPUT');
        const nullPrototype = Object.assign(Object.create(null), clean);
        check(nullPrototype); assert.equal(calls, 0);
    }
});

test('every request echo and trusted scalar prerequisite is exact, not optional or nullable', () => {
    for (const [, input] of communicationInputs) {
        for (const name of ['request', 'query', 'invocation', 'action']) if (Object.hasOwn(input.context.expected, name)) {
            const value = name === 'invocation' ? changedUuid : changedDigest;
            fail(() => rules.checkCommunicationContext({...input, message: {...input.message, [name]: value}}), 'CONTEXT_MISMATCH');
        }
        for (const name of ['account', 'office', 'desk']) fail(() => rules.checkCommunicationContext({...input,
            context: {...input.context, [name]: null}}), 'INVALID_INPUT');
    }
});

test('fixed routes include both identified transit directions and bounded diagnostic paths only', () => {
    const base = communicationInputs.find(([kind]) => kind === 'channel.transit')[1];
    assert.equal(rules.checkCommunicationContext({...base, context: {...base.context, peer: 'office', endpoint: 'desk'}}), undefined);
    fail(() => rules.checkCommunicationContext({...base, context: {...base.context, phase: 'ready'}}), 'CONTEXT_MISMATCH');
    const diagnostic = communicationInputs.find(([kind]) => kind === 'communication.unsupported')[1];
    for (const [path, source, endpoint] of [['sse', 'gate', 'office'], ['response', 'gate', 'office'], ['post', 'office', 'gate']]) {
        assert.equal(rules.checkCommunicationContext({...diagnostic, context: {...diagnostic.context, path, source, endpoint}}), undefined);
    }
    for (const [peer, endpoint] of [['desk', 'office'], ['office', 'desk']]) for (const phase of ['opening', 'ready', 'identified']) {
        const context = {...base.context, peer, endpoint, phase, expectedKind: 'communication.unsupported', expected: diagnostic.context.expected};
        assert.equal(rules.checkCommunicationContext({message: diagnostic.message, context}), undefined);
    }
    fail(() => rules.checkCommunicationContext({...diagnostic, message: {...diagnostic.message, layer: diagnostic.message.layer === 'logical' ? 'communication' : 'logical'}}), 'CONTEXT_MISMATCH');
});

test('original-route results reject a replacement Office even when it knows every original ID', () => {
    const input = officeResultInput(vectors);
    const replacement = structuredClone(input);
    replacement.delivery.office = changedUuid; replacement.result.office = changedUuid; replacement.result.message.office = changedUuid;
    replacement.delivery.connection = changedDigest; replacement.result.connection = changedDigest; replacement.result.message.connection = changedDigest;
    replacement.delivery.association = {kind: 'reattached', originalConnection: input.attempt.connection};
    fail(() => rules.checkResult(replacement), 'CONTEXT_MISMATCH');
    for (const update of [{kind: 'office.observation'}, {kind: 'communication.unsupported'}, {cv: 2}]) {
        const x = structuredClone(input); Object.assign(x.result.message, update);
        fail(() => rules.checkResult(x), update.cv ? 'UNSUPPORTED' : 'CONTEXT_MISMATCH');
    }
    for (const group of ['attempt', 'delivery', 'result']) {
        const x = structuredClone(input); x[group].toJSON = () => {throw Error('must not execute');};
        fail(() => rules.checkResult(x), 'INVALID_INPUT');
    }
});

// S6.1 uses qualified local data. These unit fixtures deliberately do not claim
// that Rules itself establishes signature, digest or Definition correspondence.
const hashA = 'A'.repeat(43), hashB = 'B'.repeat(42) + 'A';
const snapshotState = (revision = '0', codes = [], bytes = [1], contentHash = hashA) => ({
    revision, contentHash, snapshot: {operations: codes.map(code => ({code, definition: {format: 'urn:test', document: {}}}))},
    canonicalBytes: new Uint8Array(bytes),
});
const publication = (...args) => ({kind: 'publication', ...snapshotState(...args)});
const currentReport = (revision, contentHash = hashA) => ({kind: 'current-report', revision, contentHash});
const comparison = (action, removedCodes = []) => ({action, removedCodes});
let compareSnapshot;


test('S6.1 Direct identity and first full publication accept zero, skipped and MAX revision', () => {
    assert.equal(compareSnapshot, rules.compareSnapshot);
    for (const revision of ['0', '7', MAX.toString()]) {
        assert.deepEqual(compareSnapshot({accepted: null, incoming: publication(revision)}), comparison('apply'));
        assert.deepEqual(compareSnapshot({accepted: null, incoming: currentReport(revision)}), comparison('request-publication'));
    }
});
for (const [name, accepted, incoming, expected] of [
    ['newer removal', snapshotState('9', ['a', 'b', 'c']), publication('10', ['a', 'c']), comparison('apply', ['b'])],
    ['older no rollback', snapshotState('10', ['a']), publication('9', []), comparison('ignore-older')],
    ['identical duplicate', snapshotState('10', ['a']), publication('10', ['a']), comparison('duplicate')],
    ['empty duplicate', snapshotState('0'), publication('0'), comparison('duplicate')],
    ['remove all', snapshotState('0', ['a', 'a_0', 'z']), publication('1'), comparison('apply', ['a', 'a_0', 'z'])],
    ['add only', snapshotState('0', ['b']), publication('1', ['a', 'b', 'c']), comparison('apply')],
    ['mixed merge', snapshotState('0', ['a', 'b', 'd', 'z']), publication('1', ['b', 'c', 'e']), comparison('apply', ['a', 'd', 'z'])],
    ['skipped revisions no invented history', snapshotState('0', ['a']), publication('99', ['a']), comparison('apply')],
    ['report above', snapshotState('9', ['a']), currentReport('10'), comparison('request-publication')],
    ['report equal', snapshotState('9', ['a']), currentReport('9'), comparison('equal')],
    ['beyond safe Number', snapshotState('9007199254740992'), publication('9007199254740993'), comparison('apply')],
    ['MAX follows MAX-1', snapshotState((MAX - 1n).toString()), publication(MAX.toString()), comparison('apply')],
]) test(`S6.1 ${name}`, () => {
    const before = structuredClone({accepted, incoming});
    const result = compareSnapshot({accepted, incoming});
    assert.deepEqual(result, expected); assert(Object.isFrozen(result)); assert(Object.isFrozen(result.removedCodes));
    assert.deepEqual({accepted, incoming}, before);
    assert.throws(() => result.removedCodes.push('other'), TypeError);
    assert.throws(() => {result.action = 'equal';}, TypeError);
    if (result.action !== 'apply') assert.deepEqual(result.removedCodes, []);
});
for (const [name, incoming] of [
    ['equal revision different hash', publication('9', [], [1], hashB)],
    ['equal hash different bytes', publication('9', [], [2])],
    ['equal hash different length', publication('9', [], [1, 2])],
    ['report equal revision different hash', currentReport('9', hashB)],
    ['fresh Desk report behind', currentReport('8')],
]) test(`S6.1 conflict: ${name}`, () => {
    fail(() => compareSnapshot({accepted: snapshotState('9'), incoming}), 'CONTENT_CONFLICT');
});

test('S6.1 same Code Definition change leaves Permission identity and internal array order intact', () => {
    const accepted = snapshotState('1', ['a']), incoming = publication('2', ['a']);
    incoming.snapshot.operations[0].definition.document = {constraints: ['second', 'first'], input: {required: ['z', 'a']}};
    const before = structuredClone(incoming);
    assert.deepEqual(compareSnapshot({accepted, incoming}), comparison('apply'));
    assert.deepEqual(incoming, before);
});

test('S02/S03 reintroduction never restores Permission; duplicate after later manual grant has no deletions', () => {
    let accepted = snapshotState('0', ['read', 'write']);
    const permissions = new Set(['read', 'write']);
    const accept = incoming => {
        const result = compareSnapshot({accepted, incoming});
        if (result.action === 'apply') {
            for (const code of result.removedCodes) permissions.delete(code);
            const {kind, ...state} = incoming; accepted = state;
        }
        return result;
    };
    assert.deepEqual(accept(publication('1', ['read'])), comparison('apply', ['write']));
    assert.deepEqual([...permissions], ['read']);
    assert.deepEqual(accept(publication('2', ['read', 'write'])), comparison('apply'));
    assert(!permissions.has('write'));
    permissions.add('write');
    assert.deepEqual(accept(publication('2', ['read', 'write'])), comparison('duplicate'));
    assert(permissions.has('write'));
    // Repeat a removal publication after the Person explicitly grants again.
    assert.deepEqual(accept(publication('3', ['read'])), comparison('apply', ['write']));
    permissions.add('write');
    assert.deepEqual(accept(publication('3', ['read'])), comparison('duplicate'));
    assert(permissions.has('write'));
});

test('S6.1 independent Set/filter oracle over deterministic catalogs and exact revisions', () => {
    const catalog = ['a', 'a_0', 'b', 'c', 'z'];
    const revisions = ['0', '9', '10', '9007199254740992', '9007199254740993', MAX.toString()];
    // An independent membership oracle, not production's linear merge.
    for (let left = 0; left < 32; left++) for (let right = 0; right < 32; right++) {
        const old = catalog.filter((_, i) => left & (1 << i));
        const next = catalog.filter((_, i) => right & (1 << i));
        const i = (left + right) % revisions.length, j = (left * 7 + right * 3) % revisions.length;
        const accepted = snapshotState(revisions[i], old, [left]);
        const incoming = publication(revisions[j], next, [right]);
        const oldRevision = BigInt(revisions[i]), nextRevision = BigInt(revisions[j]);
        if (nextRevision === oldRevision && left !== right) {
            fail(() => compareSnapshot({accepted, incoming}), 'CONTENT_CONFLICT'); continue;
        }
        const action = nextRevision > oldRevision ? 'apply' : nextRevision < oldRevision ? 'ignore-older' : 'duplicate';
        const membership = new Set(next);
        const removed = action === 'apply' ? old.filter(code => !membership.has(code)) : [];
        assert.deepEqual(compareSnapshot({accepted, incoming}), comparison(action, removed));
    }
});

test('S6.1 invalid canonical revisions on either side are INVALID_INPUT without coercion', () => {
    let calls = 0;
    for (const revision of ['', '00', '01', '-1', '+1', '1.0', '1e1', '1 ', '1\n', '１２',
        (MAX + 1n).toString(), '9'.repeat(10000), 0, 1n, null, undefined,
        {toString() {calls++; return '0';}}]) {
        fail(() => compareSnapshot({accepted: null, incoming: {...publication(), revision}}), 'INVALID_INPUT');
        fail(() => compareSnapshot({accepted: {...snapshotState(), revision}, incoming: publication()}), 'INVALID_INPUT');
        fail(() => compareSnapshot({accepted: null, incoming: currentReport(revision)}), 'INVALID_INPUT');
    }
    assert.equal(calls, 0);
});

test('S6.1 rejects unsorted, repeated and invalid Codes on both sides without repair', () => {
    for (const codes of [['b', 'a'], ['a', 'a'], [''], ['A'], ['0a'], ['a-b'], ['a\n'], ['a'.repeat(33)], [1], [null]]) {
        fail(() => compareSnapshot({accepted: null, incoming: publication('0', codes)}), 'INVALID_INPUT');
        fail(() => compareSnapshot({accepted: snapshotState('2', codes), incoming: publication('1')}), 'INVALID_INPUT');
    }
    assert.deepEqual(compareSnapshot({accepted: null, incoming: publication('0', ['a'.repeat(32)])}), comparison('apply'));
});

test('S6.1 rejects unsafe byte storage on either side; intrinsic access bypasses shadow getters', () => {
    const detached = new Uint8Array([1]); structuredClone(detached.buffer, {transfer: [detached.buffer]});
    const resizable = new ArrayBuffer(2, {maxByteLength: 8});
    class Subclass extends Uint8Array {}
    const invalid = [null, [], {}, new Uint16Array([1]), new DataView(new ArrayBuffer(1)), Buffer.from([1]),
        new Subclass([1]), new Uint8Array(new SharedArrayBuffer(1)), new Uint8Array(resizable), detached];
    for (const canonicalBytes of invalid) {
        fail(() => compareSnapshot({accepted: null, incoming: {...publication(), canonicalBytes}}), 'INVALID_INPUT');
        fail(() => compareSnapshot({accepted: {...snapshotState(), canonicalBytes}, incoming: publication()}), 'INVALID_INPUT');
    }
    let calls = 0;
    const bytes = new Uint8Array([8, 1, 2, 9]).subarray(1, 3);
    for (const name of ['buffer', 'byteOffset', 'byteLength', 'length', Symbol.iterator, 'toJSON']) {
        Object.defineProperty(bytes, name, {get() {calls++; throw new Error('secret');}});
    }
    assert.deepEqual(compareSnapshot({accepted: snapshotState('0', [], [1, 2]), incoming: {...publication(), canonicalBytes: bytes}}), comparison('duplicate'));
    assert.equal(calls, 0);
    assert.deepEqual(compareSnapshot({accepted: snapshotState('0', [], []), incoming: publication('0', [], [])}), comparison('duplicate'));
});

test('S6.1 closed DTOs, missing fields and accessors reject safely without callbacks', () => {
    let calls = 0;
    const accessor = (source, key) => Object.defineProperty(source, key, {enumerable: true, get() {calls++; throw new Error('secret');}});
    const valid = () => ({accepted: snapshotState(), incoming: publication()});
    const invalid = [null, {}, {...valid(), extra: true}, {accepted: undefined, incoming: publication()},
        {accepted: null, incoming: currentReport(null, null)}, {accepted: null, incoming: {...currentReport('0'), kind: 'accepted'}},
        accessor(valid(), 'incoming')];
    for (const side of ['accepted', 'incoming']) {
        for (const key of ['revision', 'contentHash', 'snapshot', 'canonicalBytes']) {
            const missing = valid(); delete missing[side][key]; invalid.push(missing);
            const hooked = valid(); accessor(hooked[side], key); invalid.push(hooked);
        }
        const operations = valid(); accessor(operations[side].snapshot, 'operations'); invalid.push(operations);
        const code = valid(); code[side].snapshot.operations = [accessor({}, 'code')]; invalid.push(code);
        const index = valid(); index[side].snapshot.operations = [null]; accessor(index[side].snapshot.operations, '0'); invalid.push(index);
        const sparse = valid(); sparse[side].snapshot.operations = new Array(1); invalid.push(sparse);
    }
    for (const input of invalid) fail(() => compareSnapshot(input), 'INVALID_INPUT');
    assert.equal(calls, 0);
});

test('S6.1 deterministic revision/catalog trace agrees with independent state and Permission model', () => {
    let accepted = null, model = null;
    const permissions = new Set(['a', 'b', 'c']);
    const modelPermissions = new Set(permissions);
    for (const [revision, codes] of [['0', ['a', 'b']], ['4', ['b', 'c']], ['4', ['b', 'c']],
        ['3', ['a']], ['8', ['a', 'b', 'c']], ['10', []], ['12', ['b']], ['12', ['b']]]) {
        const incoming = publication(revision, codes, codes.map(code => code.charCodeAt(0)));
        let expected;
        if (model === null || BigInt(revision) > model.revision) {
            const membership = new Set(codes);
            const removed = model === null ? [] : model.codes.filter(code => !membership.has(code));
            expected = comparison('apply', removed);
            for (const code of removed) modelPermissions.delete(code);
            model = {revision: BigInt(revision), codes: [...codes]};
        } else expected = comparison(BigInt(revision) === model.revision ? 'duplicate' : 'ignore-older');
        const proposal = compareSnapshot({accepted, incoming});
        assert.deepEqual(proposal, expected);
        if (proposal.action === 'apply') {
            for (const code of proposal.removedCodes) permissions.delete(code);
            const {kind, ...state} = incoming; accepted = state;
        }
        assert.deepEqual(permissions, modelPermissions);
    }
});

test('S6.1 invalid hashes and report/full-publication shape never reach a partial result', () => {
    for (const contentHash of [null, undefined, 0, '', 'A'.repeat(42), 'A'.repeat(42) + 'B', 'A'.repeat(43) + '\n']) {
        fail(() => compareSnapshot({accepted: null, incoming: {...publication(), contentHash}}), 'INVALID_INPUT');
        fail(() => compareSnapshot({accepted: {...snapshotState(), contentHash}, incoming: publication()}), 'INVALID_INPUT');
        fail(() => compareSnapshot({accepted: null, incoming: {...currentReport('0'), contentHash}}), 'INVALID_INPUT');
    }
    for (const incoming of [{...currentReport('0'), snapshot: {operations: []}},
        {...currentReport('0'), canonicalBytes: new Uint8Array()},
        {...publication(), snapshot: {}}, {...publication(), snapshot: {operations: {}}}]) {
        fail(() => compareSnapshot({accepted: null, incoming}), 'INVALID_INPUT');
    }
    let calls = 0;
    const incoming = publication();
    Object.defineProperty(incoming, 'kind', {enumerable: true, get() {calls++; return 'publication';}});
    fail(() => compareSnapshot({accepted: null, incoming}), 'INVALID_INPUT');
    assert.equal(calls, 0);
});

const timeVectors = JSON.parse(await fs.readFile(new URL('../fixtures/wire-v1/time-vectors.json', import.meta.url), 'utf8'));
const deskInput = () => ({readings: {g1Ms: 1000, d2Ms: 750, d3Ms: 752, g4Ms: 1008, deskEpoch: 'desk-epoch'},
    bounds: {rate: {numerator: 200n, denominator: 1000000n}, epsilonMs: 2, epsilonNowMs: 1},
    sample: {epoch: 'desk-epoch', ms: 1000, continuous: true}, startMs: 1010, timeoutMs: 1000});
const officeInput = (kind = 'prepared') => ({evidence: kind === 'prepared' ?
    {kind, epoch: 'office-epoch', oReadyMs: 1000, gateMs: 1400} : {kind, epoch: 'office-epoch', o3Ms: 1000, g4Ms: 1400},
    bounds: {rate: {numerator: 200n, denominator: 1000000n}, epsilonMs: 2},
    sample: {epoch: 'office-epoch', ms: 1200, continuous: true}, startMs: 1400, timeoutMs: 204});
const decision = (gateUpperMs, gateLimitMs) => ({withinBudget: gateUpperMs < gateLimitMs, gateUpperMs, gateLimitMs});

test('S6.2 both functions resolve as synchronous Direct identities', async () => {
    for (const name of ['deskTime', 'officeTime']) assert.equal(await container.get(`Pde_Wire_Rules__${name}`), rules[name]);
    assert.deepEqual(rules.deskTime(deskInput()), decision(1261, 2010));
    assert.deepEqual(rules.officeTime(officeInput()), decision(1603, 1604));
});
for (const vector of timeVectors.cases) test(`S6.2 normative time fixture ${vector.id}`, () => {
    const v = {...timeVectors.base, ...vector.change}, input = deskInput();
    Object.assign(input.readings, {g1Ms: v.g1, d2Ms: v.d2, d3Ms: v.d3, g4Ms: v.g4});
    input.bounds = {rate: v.rhoPpm === null ? null : {numerator: BigInt(v.rhoPpm), denominator: 1000000n},
        epsilonMs: v.epsilon, epsilonNowMs: v.epsilonNow};
    Object.assign(input.sample, {ms: v.now, continuous: v.continuous});
    Object.assign(input, {startMs: v.start, timeoutMs: v.timeout});
    if (!v.sessionValid) {
        // Host loss of replay/session state blocks invocation before time calculation.
        let calls = 0;
        const host = () => v.sessionValid && (++calls, rules.deskTime(input).withinBudget);
        assert.equal(host(), false); assert.equal(calls, 0); return;
    }
    if (vector.upper === undefined && !vector.expected && v.timeout !== 0) fail(() => rules.deskTime(input), 'TIME_UNSAFE');
    else assert.deepEqual(rules.deskTime(input), decision(vector.upper ?? 1261, v.start + v.timeout));
});
for (const kind of ['prepared', 'confirm']) test(`S6.2 ${kind} exact Office boundary, old sample and no freshness TTL`, () => {
    const input = officeInput(kind);
    assert.deepEqual(rules.officeTime(input), decision(1603, 1604));
    input.timeoutMs = 203; assert.deepEqual(rules.officeTime(input), decision(1603, 1603));
    input.sample.ms = 1000; assert.deepEqual(rules.officeTime(input), decision(1402, 1603));
    input.sample.ms = 1000001000; input.timeoutMs = 2000000000;
    assert.deepEqual(rules.officeTime(input), decision(1000201402, 2000001400));
    input.timeoutMs = 1000; assert.equal(rules.officeTime(input).withinBudget, false);
    input.sample.ms = 999; fail(() => rules.officeTime(input), 'TIME_UNSAFE');
});
// Independent rational representation: combine exact fractions first, then round
// using quotient/remainder. It does not call or duplicate the production ceiling helper.
const rationalCeiling = (whole, numerator, denominator) => {
    const total = whole * denominator + numerator;
    const q = total / denominator;
    return q + (total % denominator === 0n ? 0n : 1n);
};
test('S6.2 independent rational oracle, monotonicity and exact strict decisions', () => {
    for (const [n, den] of [[0n, 1n], [1n, 3n], [200n, 1000000n], [7n, 2n], [10n ** 40n, 10n ** 42n]]) {
        let previousDesk = -1, previousOffice = -1;
        for (const age of [0, 1, 2, 3, 4999, 5000, 5001, 1000000]) {
            const d = deskInput(), o = officeInput(age % 2 ? 'confirm' : 'prepared');
            d.bounds.rate = o.bounds.rate = {numerator: n, denominator: den};
            d.sample.ms = 752 + age; o.sample.ms = 1000 + age;
            const expansion = rationalCeiling(2n, n * 2n, den);
            const deskUpper = rationalCeiling(BigInt(d.sample.ms) + 256n + expansion + 1n, n * BigInt(age), den);
            const officeUpper = rationalCeiling(1402n + BigInt(age), n * BigInt(age), den);
            for (const [fn, input, upper] of [[rules.deskTime, d, deskUpper], [rules.officeTime, o, officeUpper]]) {
                for (const offset of [-1n, 0n, 1n]) {
                    input.startMs = Number(upper + offset); input.timeoutMs = 0;
                    assert.deepEqual(fn(input), decision(Number(upper), Number(upper + offset)));
                }
            }
            assert(Number(deskUpper) >= previousDesk); assert(Number(officeUpper) >= previousOffice);
            previousDesk = Number(deskUpper); previousOffice = Number(officeUpper);
        }
    }
});
test('S6.2 signed offsets are preserved, and only widened interval consistency is required', () => {
    const input = deskInput();
    Object.assign(input.readings, {g1Ms: 10, d2Ms: 1000, d3Ms: 1002, g4Ms: 18}); input.sample.ms = 1250;
    assert.equal(rules.deskTime(input).gateUpperMs, 271);
    Object.assign(input.readings, {g1Ms: 100, d2Ms: 100, d3Ms: 104, g4Ms: 101}); input.sample.ms = 104;
    input.bounds = {rate: {numerator: 0n, denominator: 1n}, epsilonMs: 2, epsilonNowMs: 0};
    assert.equal(rules.deskTime(input).gateUpperMs, 103);
    input.bounds.epsilonMs = 1; fail(() => rules.deskTime(input), 'TIME_UNSAFE');
});
for (const [name, factory] of [['deskTime', deskInput], ['officeTime', officeInput], ['officeTime', () => officeInput('confirm')]]) {
    test(`S6.2 ${name} exact MAX_SAFE arithmetic and overflow`, () => {
        const input = factory(); input.startMs = Number.MAX_SAFE_INTEGER; input.timeoutMs = 0;
        assert.equal(rules[name](input).gateLimitMs, Number.MAX_SAFE_INTEGER);
        input.timeoutMs = 1; fail(() => rules[name](input), 'TIME_UNSAFE');
        input.timeoutMs = 0; input.sample.ms = Number.MAX_SAFE_INTEGER;
        fail(() => rules[name](input), 'TIME_UNSAFE');
        input.bounds.rate = {numerator: 10n ** 100n, denominator: 1n};
        fail(() => rules[name](input), 'TIME_UNSAFE');
        const exact = factory(); exact.bounds.rate = {numerator: 0n, denominator: 1n};
        exact.bounds.epsilonMs = 0;
        if (name === 'deskTime') {
            exact.bounds.epsilonNowMs = 0;
            Object.assign(exact.readings, {g1Ms: 0, d2Ms: 0, d3Ms: 0, g4Ms: 0});
        } else if (exact.evidence.kind === 'prepared') Object.assign(exact.evidence, {oReadyMs: 0, gateMs: 0});
        else Object.assign(exact.evidence, {o3Ms: 0, g4Ms: 0});
        exact.sample.ms = exact.startMs = Number.MAX_SAFE_INTEGER; exact.timeoutMs = 0;
        assert.deepEqual(rules[name](exact), decision(Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER));
    });
    test(`S6.2 ${name} continuity, epochs, absent knowledge and frozen inputs`, () => {
        for (const change of [x => x.sample.continuous = false, x => x.sample.epoch = '', x => x.sample.epoch = 'other',
            x => x.bounds = null, x => x.bounds.rate = undefined, x => x.bounds.epsilonMs = null,
            x => name === 'deskTime' ? x.readings.deskEpoch = '' : x.evidence.epoch = '']) {
            const input = factory(); change(input); fail(() => rules[name](input), 'TIME_UNSAFE');
        }
        const input = factory(), before = structuredClone(input);
        const freeze = x => {if (x && typeof x === 'object') {Object.values(x).forEach(freeze); Object.freeze(x);}};
        freeze(input); const result = rules[name](input);
        assert(Object.isFrozen(result)); assert.deepEqual(input, before);
        assert.equal(result instanceof Promise, false); assert.deepEqual(Object.keys(result), ['withinBudget', 'gateUpperMs', 'gateLimitMs']);
    });
    test(`S6.2 ${name} malformed closed DTOs reject without hooks or coercion`, () => {
        const paths = name === 'deskTime' ? [[], ['readings'], ['bounds'], ['bounds', 'rate'], ['sample']] :
            [[], ['evidence'], ['bounds'], ['bounds', 'rate'], ['sample']];
        let hooks = 0;
        const locate = (input, path) => path.reduce((x, key) => x[key], input);
        for (const path of paths) {
            const original = locate(factory(), path);
            for (const key of Object.keys(original)) {
                const missing = factory(); delete locate(missing, path)[key]; fail(() => rules[name](missing), 'INVALID_INPUT');
                const accessor = factory(); Object.defineProperty(locate(accessor, path), key, {get() {hooks++; return original[key];}, enumerable: true});
                fail(() => rules[name](accessor), 'INVALID_INPUT');
            }
            for (const key of ['extra', 'toJSON', Symbol.iterator]) {
                const input = factory(); locate(input, path)[key] = () => hooks++;
                fail(() => rules[name](input), 'INVALID_INPUT');
            }
        }
        const pathsToNumber = [['startMs'], ['timeoutMs'], ['sample', 'ms'], ['bounds', 'epsilonMs'],
            ...(name === 'deskTime' ? [['bounds', 'epsilonNowMs'], ...['g1Ms', 'd2Ms', 'd3Ms', 'g4Ms'].map(k => ['readings', k])] :
                (factory().evidence.kind === 'prepared' ? [['evidence', 'oReadyMs'], ['evidence', 'gateMs']] : [['evidence', 'o3Ms'], ['evidence', 'g4Ms']]))];
        for (const path of pathsToNumber) for (const value of [NaN, Infinity, -Infinity, -1, 0.5, Number.MAX_SAFE_INTEGER + 1, '1', 1n, true, {valueOf() {hooks++; return 1;}}]) {
            const input = factory(); locate(input, path.slice(0, -1))[path.at(-1)] = value;
            fail(() => rules[name](input), 'INVALID_INPUT');
        }
        for (const rate of [{numerator: 1, denominator: 1n}, {numerator: 1n, denominator: 1},
            {numerator: -1n, denominator: 1n}, {numerator: 0n, denominator: 0n}, {numerator: 1n, denominator: -1n}]) {
            const input = factory(); input.bounds.rate = rate; fail(() => rules[name](input), 'INVALID_INPUT');
        }
        for (const input of [null, undefined, [], 'time']) fail(() => rules[name](input), 'INVALID_INPUT');
        for (const field of ['epoch', 'continuous']) {
            const input = factory(); input.sample[field] = 1; fail(() => rules[name](input), 'INVALID_INPUT');
        }
        assert.equal(hooks, 0);
    });
}
test('S6.2 Office rejects a third evidence kind and fields from the other variant', () => {
    for (const evidence of [null, undefined, {...officeInput().evidence, kind: 'other'},
        {...officeInput().evidence, o3Ms: 1000}, {...officeInput('confirm').evidence, gateMs: 1400}]) {
        fail(() => rules.officeTime({...officeInput(), evidence}), 'INVALID_INPUT');
    }
});


test('S6.2 explicit unknown bounds versus malformed null/undefined data', () => {
    for (const [name, factory] of [['deskTime', deskInput], ['officeTime', officeInput]]) {
        for (const key of ['rate', 'epsilonMs', ...(name === 'deskTime' ? ['epsilonNowMs'] : [])]) {
            for (const value of [null, undefined]) {
                const input = factory(); input.bounds[key] = value; fail(() => rules[name](input), 'TIME_UNSAFE');
            }
        }
        for (const path of [['startMs'], ['timeoutMs'], ['sample'], ['sample', 'ms'], ['sample', 'continuous'],
            ['sample', 'epoch'], ...(name === 'deskTime' ? [['readings'], ['readings', 'g1Ms'], ['readings', 'deskEpoch']] :
                [['evidence'], ['evidence', 'gateMs'], ['evidence', 'epoch']])]) {
            for (const value of [null, undefined]) {
                const input = factory(); const target = path.slice(0, -1).reduce((x, key) => x[key], input);
                target[path.at(-1)] = value; fail(() => rules[name](input), 'INVALID_INPUT');
            }
        }
    }
});
test('S6.2 independent rational oracle across MAX_SAFE output overflow', () => {
    const maximum = BigInt(Number.MAX_SAFE_INTEGER);
    for (let delta = -4n; delta <= 4n; delta++) {
        const input = officeInput(); input.evidence.oReadyMs = 0;
        input.evidence.gateMs = Number(maximum - 100n); input.sample.ms = Number(97n + delta);
        input.bounds.rate = {numerator: 1n, denominator: 1000n};
        input.startMs = Number.MAX_SAFE_INTEGER; input.timeoutMs = 0;
        const expected = rationalCeiling(maximum - 100n + 97n + delta + 2n, 97n + delta, 1000n);
        if (expected > maximum) fail(() => rules.officeTime(input), 'TIME_UNSAFE');
        else assert.deepEqual(rules.officeTime(input), decision(Number(expected), Number(maximum)));
    }
});
