import test from 'node:test';
import assert from 'node:assert/strict';
import {compose} from '../../Composition.mjs';
import {examples, kinds, limits, digest, mount, registry, jsonLimits, finalValid, finalInvalid} from '../../Fixtures.mjs';

const subject = async () => (await compose()).get('Pde_Wire_Internal_Communication');
for (const kind of kinds) {
    test(`${kind}: full normative data, exact fields, types and detached immutable result`, async () => {
        const {validate} = await subject();
        const message = {...examples[kind]};
        const original = {...message};
        const result = validate(message);
        assert.deepEqual(JSON.parse(JSON.stringify(result)), message);
        assert.notEqual(result, message);
        assert(Object.isFrozen(result));
        assert.equal(Object.getPrototypeOf(result), null);
        for (const field of Object.keys(message)) {
            const missing = {...message}; delete missing[field];
            assert.throws(() => validate(missing), {code: 'MALFORMED'});
            for (const value of [undefined, ...(field === 'session' && kind === 'office.prepared' ? [] : [null]), true, {}, ...(field === 'mounts' ? [0] : [[]]), 1n, Symbol('x'), () => 1,
                ...(field === 'cv' ? ['1', 1.5] : ['startMs', 'timeoutMs', 'gateMs'].includes(field) ? ['1', 1.5, -1] : [0, 1])]) {
                assert.throws(() => validate({...message, [field]: value}), {code: 'MALFORMED'});
            }
        }
        for (const key of ['extension', 'query', 'desk', '__proto__', 'toJSON', 'constructor', Symbol('extra')]) {
            if (Object.hasOwn(message, key)) continue;
            assert.throws(() => validate({...message, [key]: digest}), {code: 'MALFORMED'});
        }
        assert.deepEqual(message, original);
    });
}
test('all canonical Digest sextets are accepted; every nonzero low pad bit is rejected', async () => {
    const {validate} = await subject();
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    for (const field of ['channel', 'query', 'connection', 'request']) {
        const sample = field === 'connection' || field === 'request' ? examples['office.attach'] : examples['channel.identity'];
        for (let index = 0; index < alphabet.length; index++) {
            const message = {...sample, [field]: '_'.repeat(42) + alphabet[index]};
            if (index % 4) assert.throws(() => validate(message), {code: 'MALFORMED'});
            else assert.equal(validate(message)[field], message[field]);
        }
        for (const value of ['', 'A'.repeat(42), 'A'.repeat(44), 'A'.repeat(43) + '=',
            '+' + 'A'.repeat(42), '/' + 'A'.repeat(42), 'A'.repeat(42) + '\n', 'A'.repeat(42) + '雪']) {
            assert.throws(() => validate({...sample, [field]: value}), {code: 'MALFORMED'});
        }
    }
});
test('canonical UUIDs allow every version and variant nibble in the normative lexical profile', async () => {
    const {validate} = await subject();
    for (const version of '0123456789abcdef') {
        for (const variant of '0123456789abcdef') {
            const desk = `abcdef01-abcd-${version}abc-${variant}abc-0123456789ab`;
            assert.equal(validate({...examples['channel.identity'], desk}).desk, desk);
        }
    }
    for (const desk of ['abcdef01-abcd-7abc-8abc-0123456789ab'.toUpperCase(),
        '11111111111141118111111111111111', '11111111_1111-4111-8111-111111111111',
        'g1111111-1111-4111-8111-111111111111', examples['channel.identity'].desk + '\n', '', null]) {
        assert.throws(() => validate({...examples['channel.identity'], desk}), {code: 'MALFORMED'});
    }
});
test('unsupported cv and kinds remain distinct from malformed control structures', async () => {
    const {validate} = await subject();
    for (const cv of [0, -1, 2, 24, Number.MAX_SAFE_INTEGER]) {
        assert.throws(() => validate({...examples['channel.hello'], cv}), {code: 'UNSUPPORTED'});
    }
    for (const cv of ['1', null, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
        assert.throws(() => validate({...examples['channel.hello'], cv}), {code: 'MALFORMED'});
    }
    for (const message of [
        {kind: 'future.message', cv: 1}, {kind: 'constructor', cv: 1}, {kind: '__proto__', cv: 1}]) {
        assert.throws(() => validate(message), {code: 'UNSUPPORTED'});
    }
    for (const message of [null, [], 1, true, 'text', {}, {kind: '', cv: 1}, {kind: '\ud800', cv: 1}]) {
        assert.throws(() => validate(message), {code: 'MALFORMED'});
    }
});
test('no getter, inherited field, hidden field or serialization hook can run or be silently dropped', async () => {
    const {validate} = await subject();
    let reads = 0;
    for (const key of ['kind', 'cv', 'channel', 'query', 'desk', 'extension']) {
        const message = {...examples['channel.identity']};
        Object.defineProperty(message, key, {get() {reads++; return digest;}, enumerable: true});
        assert.throws(() => validate(message), {code: 'MALFORMED'});
    }
    const hook = {...examples['channel.hello'], toJSON() {reads++; return examples['channel.hello'];}};
    const hidden = Object.defineProperty({...examples['channel.hello']}, 'hidden', {value: 1});
    const hiddenRequired = Object.defineProperty({...examples['channel.hello']}, 'channel', {value: digest, enumerable: false});
    const inherited = Object.assign(Object.create({channel: digest}), {kind: 'channel.hello', cv: 1});
    for (const message of [hook, hidden, hiddenRequired, inherited, new Date(),
        Object.assign(Object.create({toJSON() {reads++;}}), examples['channel.hello'])]) {
        assert.throws(() => validate(message), {code: 'MALFORMED'});
    }
    const nullPrototype = Object.assign(Object.create(null), examples['channel.hello']);
    assert.equal(validate(nullPrototype).channel, digest);
    assert.equal(reads, 0);
});
test('explicit limits reject unsafe local representations without reading accessors', async () => {
    const {readLimits} = await subject();
    assert.deepEqual(readLimits(limits), limits);
    assert.notEqual(readLimits(limits), limits);
    let reads = 0;
    for (const key of Object.keys(limits)) {
        for (const value of [undefined, 0, -1, 1.5, '1', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
            assert.throws(() => readLimits({...limits, [key]: value}), {code: 'INVALID_INPUT'});
        }
        const missing = {...limits}; delete missing[key];
        assert.throws(() => readLimits(missing), {code: 'INVALID_INPUT'});
        const accessor = Object.defineProperty({...limits}, key, {get() {reads++; return 1;}});
        assert.throws(() => readLimits(accessor), {code: 'INVALID_INPUT'});
    }
    for (const value of [null, undefined, 1, [], Object.create(limits)]) {
        assert.throws(() => readLimits(value), {code: 'INVALID_INPUT'});
    }
    assert.equal(reads, 0);
});

test('MountView scalar matrix: canonical Code and semantic HTTPS tuple origins', async () => {
    const {validate} = await subject();
    for (const origin of ['https://desk.example', 'https://desk.example:8443', 'https://localhost',
        'https://127.0.0.1', 'https://desk.example:0', 'https://desk.example:65535', 'https://[2001:db8::1]', 'https://[2001:db8::1]:9443',
        'https://xn--bcher-kva.example']) {
        const message = registry([{...mount, origin, officeCode: 'a' + 'b_0'.repeat(10) + 'z'}]);
        assert.equal(validate(message).mounts[0].origin, origin);
        assert.equal(validate(message).mounts[0].officeCode.length, 32);
    }
    for (const field of ['officeCode', 'mountCode']) {
        for (const value of ['', 'a'.repeat(33), '1desk', '_desk', 'Desk', 'desk-code', '雪',
            'desk ', 'desk\n', 'desk\r', 'desk\u2028', 'desk\u2029', null, 1]) {
            assert.throws(() => validate(registry([{...mount, [field]: value}])), {code: 'MALFORMED'});
        }
        assert.equal(validate(registry([{...mount, [field]: 'a'}])).mounts[0][field], 'a');
    }
    for (const origin of ['https://DESK.example', 'https://desk.example:443', 'https://desk.example:08443',
        'https://desk.example/', 'https://desk.example/path', 'https://desk.example?x=1',
        'https://desk.example#fragment', 'https://user:pass@desk.example', 'https://@desk.example',
        'http://desk.example', 'ftp://desk.example', 'null', 'https://', 'https://bad host',
        'https://[invalid]', 'https://[2001:0DB8::1]', 'https://2001:db8::1',
        'https://desk.example:65536', 'https://desk.example:abc', 'https://desk.example:-1',
        'https://desk.example:', 'https://bücher.example', ' https://desk.example',
        'https://desk.example\n', 'https://de\tsk.example', 'https://%64esk.example',
        'https://desk.example\\path', 'https://127.1', 'https://0x7f000001',
        'https://desk.example\u00a0', 'https://desk.example\u2028', null, 1]) {
        assert.throws(() => validate(registry([{...mount, origin}])), {code: 'MALFORMED'});
    }
    for (const field of ['desk', 'office']) {
        for (const value of [mount[field].toUpperCase(), 'not-a-uuid', mount[field] + '\n']) {
            assert.throws(() => validate(registry([{...mount, [field]: value}])), {code: 'MALFORMED'});
        }
        for (const version of ['1', '4', '7']) {
            const value = `abcdef01-abcd-${version}abc-8abc-0123456789ab`;
            assert.equal(validate(registry([{...mount, [field]: value}])).mounts[0][field], value);
        }
    }
});
test('registry checks every closed MountView, preserving order, duplicates and detached frozen data', async () => {
    const {validate} = await subject();
    for (const mounts of [[], [{...mount}], [{...mount}, {...mount, mountCode: 'other'}, {...mount}]]) {
        const input = registry(mounts);
        const before = structuredClone(input);
        const result = validate(input);
        assert.deepEqual(JSON.parse(JSON.stringify(result)), before);
        assert.deepEqual(input, before);
        assert.notEqual(result.mounts, mounts);
        assert(Object.isFrozen(result.mounts));
        for (let i = 0; i < mounts.length; i++) {
            assert.notEqual(result.mounts[i], mounts[i]);
            assert.equal(Object.getPrototypeOf(result.mounts[i]), null);
            assert(Object.isFrozen(result.mounts[i]));
            assert.throws(() => {result.mounts[i].origin = 'changed';}, TypeError);
            mounts[i].origin = 'https://changed.example';
            assert.equal(result.mounts[i].origin, before.mounts[i].origin);
        }
        mounts.push({...mount});
        assert.equal(result.mounts.length, before.mounts.length);
        assert.throws(() => result.mounts.push(mount), TypeError);
    }
    for (const entry of [null, [], 1, true, 'text', new Date(), Object.create(mount)]) {
        assert.throws(() => validate(registry([{...mount}, entry])), {code: 'MALFORMED'});
    }
    for (const key of Object.keys(mount)) {
        const missing = {...mount}; delete missing[key];
        assert.throws(() => validate(registry([missing])), {code: 'MALFORMED'});
        for (const value of [undefined, null, true, 1, {}, [], Symbol('x'), () => 1]) {
            assert.throws(() => validate(registry([{...mount, [key]: value}])), {code: 'MALFORMED'});
        }
    }
});
test('nested arrays/records reject getters, hooks, holes, hidden fields, symbols and prototype pollution', async () => {
    const {validate} = await subject();
    let reads = 0;
    for (const key of [...Object.keys(mount), 'toJSON']) {
        const nested = Object.defineProperty({...mount}, key, {enumerable: true, get() {reads++;}});
        assert.throws(() => validate(registry([nested])), {code: 'MALFORMED'});
    }
    const polluted = JSON.parse(JSON.stringify(mount).slice(0, -1) + ',"__proto__":{"polluted":true}}');
    for (const nested of [polluted, {...mount, extra: 1}, {...mount, [Symbol('x')]: true},
        {...mount, toJSON() {reads++;}},
        Object.defineProperty({...mount}, 'origin', {enumerable: false}),
        Object.defineProperty({...mount}, 'hidden', {value: true})]) {
        assert.throws(() => validate(registry([nested])), {code: 'MALFORMED'});
    }
    for (const mounts of [new Array(1), [mount, , mount],
        Object.assign([mount], {extra: true}), Object.assign([mount], {[Symbol('x')]: true}),
        Object.defineProperty([mount], '0', {enumerable: false}),
        Object.defineProperty([mount], '0', {get() {reads++;}, enumerable: true}),
        Object.defineProperty([mount], 'hidden', {value: true}),
        Object.assign([mount], {toJSON() {reads++;}}),
        Object.setPrototypeOf([mount], {toJSON() {reads++;}})]) {
        assert.throws(() => validate(registry(mounts)), {code: 'MALFORMED'});
    }
    assert.equal(reads, 0);
    assert.equal(Object.prototype.polluted, undefined);
});
test('outbound finite-shape accounting matches independent JSON byte/depth/token boundaries', async () => {
    const {validate} = await subject();
    for (const message of [...kinds.map(kind => examples[kind]), registry([mount]),
        registry([mount, {...mount, origin: 'https://[2001:db8::1]:8443'}, mount]),
        registry([{...mount, origin: 'https://a"b.example'}])]) {
        const exact = jsonLimits(message);
        assert.deepEqual(JSON.parse(JSON.stringify(validate(message, exact))), message);
        for (const key of Object.keys(exact)) {
            if (exact[key] === 1) continue; // zero is not a valid local limit
            assert.throws(() => validate(message, {...exact, [key]: exact[key] - 1}), {code: 'LIMIT_EXCEEDED'});
        }
    }
    let reads = 0;
    const huge = new Array(1000000);
    Object.defineProperty(huge, '0', {get() {reads++;}});
    assert.throws(() => validate(registry(huge), limits), {code: 'LIMIT_EXCEEDED'});
    const long = registry([{...mount, origin: 'https://' + 'a'.repeat(1000000)}]);
    assert.throws(() => validate(long, limits), {code: 'LIMIT_EXCEEDED'});
    assert.equal(reads, 0);
});

test('opaque Compact lexical profile preserves segments without binary or signature interpretation', async () => {
    const {validate} = await subject();
    for (const kind of ['gate.transit', 'office.transit', 'channel.transit']) {
        for (const jws of ['a.b.c', '_-.AA.B', 'e30.e30.AA', 'eyJhIjoxfQ.eyJiIjoyfQ.ABC_', 'AB.AB.AB']) {
            const message = {...examples[kind], jws};
            assert.equal(validate(message).jws, jws);
            assert.equal(validate(message, jsonLimits(message)).jws, jws);
        }
        for (const jws of ['', 'a', 'a.b', 'a.b.c.d', '.b.c', 'a..c', 'a.b.', 'a.b.c=',
            'a+.b.c', 'a/b.b.c', 'a.b.c\n', ' a.b.c', 'a.b.雪', 'a.b.c\u2028', null, 1]) {
            assert.throws(() => validate({...examples[kind], jws}), {code: 'MALFORMED'});
        }
        assert.throws(() => validate({...examples[kind], jws: 'a'.repeat(1000000) + '.b.c'}, limits), {code: 'LIMIT_EXCEEDED'});
    }
});
test('Route is closed, detached, frozen and consistent with enclosing Office in every preparation kind', async () => {
    const {validate} = await subject();
    let reads = 0;
    for (const kind of ['gate.prepare', 'office.prepared', 'gate.prepared', 'office.not-forwarded']) {
        const input = structuredClone(examples[kind]);
        input.route = Object.assign(Object.create(null), input.route);
        const result = validate(input);
        assert.notEqual(result.route, input.route);
        assert(Object.isFrozen(result.route));
        assert.equal(Object.getPrototypeOf(result.route), null);
        assert.deepEqual({...result.route}, {...input.route});
        assert.throws(() => {result.route.attempt = 'changed';}, TypeError);
        input.route.attempt = '_'.repeat(42) + '8';
        assert.equal(result.route.attempt, digest);
        const route = examples[kind].route;
        const invalid = [null, [], true, 1, new Date(), Object.create(route),
            {...route, office: 'abcdef01-abcd-7abc-8abc-0123456789ab'},
            {...route, office: route.office.toUpperCase().replace('1', 'A')},
            {...route, attempt: digest.slice(0, -1) + 'B'}, {...route, attempt: digest + '='},
            {...route, extra: true}, {...route, [Symbol('x')]: true},
            {...route, toJSON() {reads++;}}, Object.defineProperty({...route}, 'hidden', {value: 1})];
        for (const key of ['office', 'attempt']) {
            const missing = {...route}; delete missing[key]; invalid.push(missing);
            invalid.push(Object.defineProperty({...route}, key, {enumerable: true, get() {reads++;}}));
            invalid.push(Object.defineProperty({...route}, key, {value: route[key], enumerable: false}));
            for (const value of [null, 1, [], {}, undefined, true, Symbol('x')]) invalid.push({...route, [key]: value});
        }
        invalid.push(JSON.parse(JSON.stringify(route).slice(0, -1) + ',"__proto__":{"polluted":true}}'));
        for (const route of invalid) assert.throws(() => validate({...examples[kind], route}), {code: 'MALFORMED'});
        for (const field of ['account', 'office', 'desk', 'invocation'].filter(key => Object.hasOwn(examples[kind], key))) {
            assert.throws(() => validate({...examples[kind], [field]: 'invalid'}), {code: 'MALFORMED'});
        }
        assert.throws(() => validate({...examples[kind], [kind === 'office.not-forwarded' ? 'requestHash' : 'authorization']: digest.slice(0, -1) + 'B'}), {code: 'MALFORMED'});
    }
    assert.equal(reads, 0);
    assert.equal(Object.prototype.polluted, undefined);
});
test('Millis accepts inclusive safe integer endpoints and zero timeout without consulting a clock', async () => {
    const {validate} = await subject();
    for (const [kind, field] of [['gate.prepare', 'startMs'], ['gate.prepare', 'timeoutMs'], ['gate.prepared', 'gateMs']]) {
        for (const value of [0, 1, Number.MAX_SAFE_INTEGER]) {
            const message = {...examples[kind], [field]: value};
            assert.equal(validate(message, jsonLimits(message))[field], value);
        }
        for (const value of [-1, -0.5, 0.5, 1.5, NaN, Infinity, -Infinity, '0', null, 0n,
            Number.MAX_SAFE_INTEGER + 1]) assert.throws(() => validate({...examples[kind], [field]: value}), {code: 'MALFORMED'});
    }
});
test('office.prepared conditional status/session/reason semantics and exact Unicode output accounting', async () => {
    const {validate} = await subject();
    const sample = examples['office.prepared'];
    const valid = [{...sample, session: null}, {...sample, session: digest}];
    for (const reason of ['', '雪😀é', 'e\u0301', '"\\\b\t\n\f\r\u0000\u001f', '\u2028\u2029', String.fromCodePoint(...Array.from({length: 128}, (_, i) => i), 0x80, 0x7ff, 0x800, 0xd7ff, 0xe000, 0xffff, 0x10000, 0x10ffff), 'a'.repeat(20000)]) {
        valid.push({...sample, status: 'failed', session: null, reason});
    }
    for (const message of valid) {
        const exact = jsonLimits(message);
        assert.deepEqual({...validate(message, exact), route: {...message.route}}, message);
        for (const key of Object.keys(exact)) {
            assert.throws(() => validate(message, {...exact, [key]: exact[key] - 1}), {code: 'LIMIT_EXCEEDED'});
        }
    }
    for (const message of [{...sample, reason: ''}, {...sample, reason: undefined}, {...sample, status: 'failed'},
        {...sample, status: 'failed', session: digest, reason: ''}, {...sample, status: 'unknown'},
        {...sample, status: 1}, {...sample, session: false}, {...sample, session: digest.slice(0, -1) + 'B'},
        ...[null, 1, {}, [], undefined, '\ud800', '\udfff', 'a\ud800b'].map(reason => ({...sample, status: 'failed', reason}))]) {
        assert.throws(() => validate(message), {code: 'MALFORMED'});
    }
    assert.throws(() => validate({...sample, status: 'failed', reason: '雪'.repeat(1000000)}, limits), {code: 'LIMIT_EXCEEDED'});
    assert.throws(() => validate({...examples['gate.prepared'], session: null}), {code: 'MALFORMED'});
});

test('new Digest roles retain canonical pad-bit and UUID lexical checks', async () => {
    const {validate} = await subject();
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    for (const field of ['authorization', 'session', 'attempt']) {
        for (let index = 0; index < alphabet.length; index++) {
            const message = structuredClone(examples['gate.prepared']);
            const target = field === 'attempt' ? message.route : message;
            target[field] = '_'.repeat(42) + alphabet[index];
            if (index % 4) assert.throws(() => validate(message), {code: 'MALFORMED'});
            else assert.equal((field === 'attempt' ? validate(message).route : validate(message))[field], target[field]);
        }
    }
    for (const kind of ['gate.transit', 'office.transit', 'channel.transit']) {
        for (const field of ['account', 'office', 'desk']) {
            for (const value of ['invalid', 'ABCDEF01-abcd-7abc-8abc-0123456789ab', examples[kind][field] + '\n']) {
                assert.throws(() => validate({...examples[kind], [field]: value}), {code: 'MALFORMED'});
            }
        }
    }
});

test('final five kinds enforce conditional fields, scalar enums and ordered unique Grants', async () => {
    const {validate} = await subject();
    for (const message of finalValid()) {
        const before = structuredClone(message);
        const result = validate(message, jsonLimits(message));
        assert.deepEqual(JSON.parse(JSON.stringify(result)), before);
        assert.deepEqual(message, before);
        assert(Object.isFrozen(result));
        for (const field of ['grants', 'supported', 'route'].filter(key => Object.hasOwn(message, key))) {
            assert.notEqual(result[field], message[field]);
            assert(Object.isFrozen(result[field]));
        }
        for (const key of Object.keys(jsonLimits(message))) {
            const exact = jsonLimits(message);
            if (exact[key] > 1) assert.throws(() => validate(message, {...exact, [key]: exact[key] - 1}), {code: 'LIMIT_EXCEEDED'});
        }
    }
    for (const message of finalInvalid()) assert.throws(() => validate(message), {code: 'MALFORMED'});
});
test('primitive arrays reject every unsafe own representation without executing hooks', async () => {
    const {validate} = await subject();
    let reads = 0;
    for (const [sample, key, value] of [[examples['communication.unsupported'], 'supported', 1],
        [{...examples['admin.request'], operation: 'set-grants'}, 'grants', 'a']]) {
        const invalid = [new Array(1), [value, , value], Object.assign([value], {extra: true}),
            Object.assign([value], {[Symbol('x')]: true}), Object.assign([value], {toJSON() {reads++;}}),
            Object.defineProperty([value], 'hidden', {value: true}),
            Object.defineProperty([value], '0', {enumerable: false}),
            Object.defineProperty([value], '0', {enumerable: true, get() {reads++;}}),
            Object.setPrototypeOf([value], {toJSON() {reads++;}}), Object.setPrototypeOf([value], null)];
        for (const array of invalid) assert.throws(() => validate({...sample, [key]: array}), {code: 'MALFORMED'});
        const input = [value];
        const result = validate({...sample, [key]: input});
        input[0] = 'changed';
        assert.equal(result[key][0], value);
        assert.throws(() => result[key].push(value), TypeError);
        const huge = new Array(1000000);
        Object.defineProperty(huge, '0', {get() {reads++;}});
        assert.throws(() => validate({...sample, [key]: huge}, limits), {code: 'LIMIT_EXCEEDED'});
    }
    assert.equal(reads, 0);
});
test('new text fields preserve Unicode without normalization, bound large strings, reject ill-formed text and getters', async () => {
    const {validate} = await subject();
    let reads = 0;
    for (const [kind, field] of [['office.not-forwarded', 'reason'], ['office.observation', 'stage'], ['admin.evidence', 'reason']]) {
        const sample = examples[kind];
        for (const text of ['\ud800', '\udfff', 'x\ud800y']) assert.throws(() => validate({...sample, [field]: text}), {code: 'MALFORMED'});
        assert.throws(() => validate({...sample, [field]: 'x'.repeat(1000000)}, limits), {code: 'LIMIT_EXCEEDED'});
        const large = {...sample, [field]: '雪😀'.repeat(10000)};
        assert.equal(validate(large, jsonLimits(large))[field], large[field]);
        for (const key of Object.keys(sample)) {
            const input = Object.defineProperty({...sample}, key, {enumerable: true, get() {reads++;}});
            assert.throws(() => validate(input), {code: 'MALFORMED'});
        }
        assert.throws(() => validate({...sample, toJSON() {reads++;}}), {code: 'MALFORMED'});
    }
    assert.equal(reads, 0);
});
test('new Digest and UUID fields retain canonical pad-bit and lexical checks', async () => {
    const {validate} = await subject();
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    for (const [kind, field] of [['office.not-forwarded', 'requestHash'], ['admin.request', 'action'],
        ['admin.request', 'expectedAuthorization'], ['admin.evidence', 'action'], ['admin.evidence', 'authorization']]) {
        for (let i = 0; i < alphabet.length; i++) {
            const message = {...examples[kind], [field]: '_'.repeat(42) + alphabet[i]};
            if (i % 4) assert.throws(() => validate(message), {code: 'MALFORMED'});
            else assert.equal(validate(message)[field], message[field]);
        }
    }
    const sample = {...examples['admin.request'], operation: 'reassociate', targetOffice: mount.office};
    for (const targetOffice of [mount.office.toUpperCase(), '', mount.office + '\n', mount.office.replace('-', '_')]) {
        assert.throws(() => validate({...sample, targetOffice}), {code: 'MALFORMED'});
    }
});
