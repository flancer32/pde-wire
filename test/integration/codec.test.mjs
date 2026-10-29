import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {createHash} from 'node:crypto';
import {compose} from '../Composition.mjs';
import {examples, kinds, limits, bytes, digest, mount, registry, jsonLimits, finalValid, finalInvalid} from '../Fixtures.mjs';

const setup = async () => {
    const container = await compose();
    return {container,
        decode: await container.get('Pde_Wire_Codec__decodeCommunication$'),
        encode: await container.get('Pde_Wire_Codec__encodeCommunication$'),
        raw: await container.get('Pde_Wire_Internal_Raw$')};
};
test('v2 preparation shapes exclude timing and support a correlated cancellation', async () => {
    const {encode, decode} = await setup();
    const {startMs, timeoutMs, ...prepare} = examples['gate.prepare'];
    const {gateMs, ...prepared} = examples['gate.prepared'];
    const messages = [{...prepare, cv:2, active:[prepare.invocation]}, {...examples['office.prepared'], cv:2}, {...prepared, cv:2},
        {kind:'gate.prepare.cancel', cv:2, connection:digest, account:prepare.account,
            office:prepare.office, desk:prepare.desk, invocation:prepare.invocation}];
    for (const message of messages) {
        const bytes = encode({message, limits});
        assert.deepEqual(JSON.parse(JSON.stringify(decode({bytes, limits}))), message);
    }
    assert.throws(() => encode({message:{...messages[0],startMs},limits}), {code:'MALFORMED'});
    assert.throws(() => encode({message:{...messages[0],active:[]},limits}), {code:'MALFORMED'});
    assert.throws(() => encode({message:{...messages[0],active:[prepare.invocation,prepare.invocation]},limits}), {code:'MALFORMED'});
    assert.throws(() => encode({message:{...messages[2],gateMs},limits}), {code:'MALFORMED'});
    assert.throws(() => encode({message:{...messages[3],cv:1},limits}), {code:'UNSUPPORTED'});
});
test('actual named producer identity, singleton/transient products and independent scopes', async () => {
    const {container, decode, encode} = await setup();
    const namespace = await container.get('Pde_Wire_Codec');
    assert.deepEqual(Object.keys(namespace).sort(), ['__deps__', 'checkDefinition', 'decodeCommunication', 'decodeLogical', 'encodeCommunication', 'encodeLogical']);
    assert.equal(namespace.decodeCommunication, await container.get('Pde_Wire_Codec__decodeCommunication'));
    assert.notEqual(namespace.decodeCommunication, decode);
    assert.equal(decode, await container.get('Pde_Wire_Codec__decodeCommunication$'));
    assert.equal(encode, await container.get('Pde_Wire_Codec__encodeCommunication$'));
    assert.notEqual(decode, (await setup()).decode);
    for (const name of ['decodeCommunication', 'encodeCommunication']) {
        const first = await container.get(`Pde_Wire_Codec__${name}$$`);
        assert.notEqual(first, await container.get(`Pde_Wire_Codec__${name}$$`));
        assert.equal(typeof first, 'function');
    }
    assert.deepEqual(namespace.__deps__, {
        decodeLogical: {raw: 'Pde_Wire_Internal_Raw$', logical: 'Pde_Wire_Internal_Logical$'},
        encodeLogical: {logical: 'Pde_Wire_Internal_Logical$', json: 'Pde_Wire_Internal_Json'},
        checkDefinition: {definition: 'Pde_Wire_Internal_Definition$'},
        decodeCommunication: {raw: 'Pde_Wire_Internal_Raw$', communication: 'Pde_Wire_Internal_Communication'},
        encodeCommunication: {communication: 'Pde_Wire_Internal_Communication'},
    });
});
for (const kind of kinds) {
    test(`${kind}: actual Raw/Codec round trip, exact limits, detachment and immutability`, async () => {
        const {decode, encode, raw} = await setup();
        const message = {...examples[kind]};
        const original = structuredClone(message);
        const output = encode({message, limits});
        const before = output.slice();
        const result = decode({bytes: output, limits});
        assert.deepEqual(JSON.parse(JSON.stringify(result)), message);
        assert(Object.isFrozen(result));
        assert.notEqual(result, message);
        assert.throws(() => {result.kind = 'changed';}, TypeError);
        assert.deepEqual(message, original);
        assert.deepEqual(output, before);
        const field = ['channel', 'query', 'connection', 'request', 'authorization', 'jws'].find(key => Object.hasOwn(message, key));
        message[field] = '_'.repeat(42) + '8';
        output.fill(0);
        assert.equal(result[field], original[field]);
        const encoded = encode({message: original, limits});
        const exact = jsonLimits(original);
        assert.deepEqual(JSON.parse(JSON.stringify(decode({bytes: encode({message: original, limits: exact}), limits: exact}))), original);
        for (const ceiling of [{...exact, maxBytes: encoded.length - 1}, {...exact, maxTokens: exact.maxTokens - 1}]) {
            assert.throws(() => encode({message: original, limits: ceiling}), {code: 'LIMIT_EXCEEDED'});
            assert.throws(() => decode({bytes: encoded, limits: ceiling}), {code: 'LIMIT_EXCEEDED'});
        }
        const reordered = bytes(JSON.stringify(Object.fromEntries(Object.entries(original).reverse()), null, 2));
        assert.deepEqual(JSON.parse(JSON.stringify(decode({bytes: reordered, limits}))), original);
        const extension = bytes(JSON.stringify({...original, extension: {custom: 1}}));
        assert.equal(raw.parse({bytes: extension, limits}).extension.custom, 1);
        assert.throws(() => decode({bytes: extension, limits}), {code: 'MALFORMED'});
    });
}
test('real boundary errors preserve vocabulary, contain no input, and unknown legitimate kinds are unsupported', async () => {
    const {decode, encode} = await setup();
    for (const message of [{kind: 'future.message', cv: 1},
        {...examples['channel.hello'], cv: 2}]) {
        assert.throws(() => decode({bytes: bytes(JSON.stringify(message)), limits}), {code: 'UNSUPPORTED'});
        assert.throws(() => encode({message, limits}), {code: 'UNSUPPORTED'});
    }
    const texts = ['{', '[1,]', 'null', '[]',
        '{"kind":"channel.hello","cv":1,"channel":"' + digest + '","cv":1}',
        '{"kind":"channel.hello","cv":1,"channel":"' + digest + '","\\u0063v":1}',
        '{"kind":"channel.hello","cv":9007199254740993,"channel":"' + digest + '"}',
        JSON.stringify({...examples['channel.hello'], channel: digest.slice(0, -1) + 'B'}),
        '{"kind":"channel.hello","cv":1,"channel":"\\ud800"}'];
    for (const input of [...texts.map(bytes), new Uint8Array([0xff]), new Uint8Array([0xef, 0xbb, 0xbf, 0x7b, 0x7d])]) {
        assert.throws(() => decode({bytes: input, limits}), error => {
            assert.equal(error.code, 'MALFORMED');
            assert.match(error.message, /^Wire (raw JSON|communication): MALFORMED$/);
            assert.equal(error.cause, undefined);
            assert.deepEqual(Object.keys(error), ['code']);
            return true;
        });
    }
    assert.throws(() => decode({bytes: bytes('{}')}), {code: 'INVALID_INPUT'});
    assert.throws(() => decode({bytes: bytes('{"nested":{}}'), limits: {...limits, maxDepth: 1}}), {code: 'LIMIT_EXCEEDED'});
    for (const maxDepth of [0, -1, 1.5]) {
        assert.throws(() => encode({message: examples['channel.hello'], limits: {...limits, maxDepth}}), {code: 'INVALID_INPUT'});
    }
});
test('closed fields and scalar negatives apply symmetrically to every supported kind', async () => {
    const {decode, encode} = await setup();
    for (const kind of kinds) {
        const sample = examples[kind];
        const invalid = [{...sample, extra: null}];
        for (const field of Object.keys(sample)) {
            const missing = {...sample}; delete missing[field]; invalid.push(missing);
            if (field !== 'session' || kind !== 'office.prepared') invalid.push({...sample, [field]: null});
        }
        for (const field of ['channel', 'query', 'connection', 'request'].filter(key => Object.hasOwn(sample, key))) {
            for (const value of ['A'.repeat(42), digest + '=', '+' + 'A'.repeat(42), 'A'.repeat(42) + 'B']) {
                invalid.push({...sample, [field]: value});
            }
        }
        for (const message of invalid) {
            assert.throws(() => encode({message, limits}), {code: 'MALFORMED'});
            assert.throws(() => decode({bytes: bytes(JSON.stringify(message)), limits}), {code: 'MALFORMED'});
        }
    }
});
test('actual Codec accepts canonical UUID versions 1, 4 and 7 and rejects noncanonical forms', async () => {
    const {decode, encode} = await setup();
    for (const version of ['1', '4', '7']) {
        const message = {...examples['channel.identity'], desk: `abcdef01-abcd-${version}abc-8abc-0123456789ab`};
        assert.equal(decode({bytes: encode({message, limits}), limits}).desk, message.desk);
        assert.throws(() => encode({message: {...message, desk: message.desk.toUpperCase()}, limits}), {code: 'MALFORMED'});
    }
});
test('outbound getter/toJSON safety holds through real producers and validator', async () => {
    const {encode} = await setup();
    let reads = 0;
    for (const message of [
        {...examples['channel.hello'], get channel() {reads++; return digest;}},
        {...examples['channel.hello'], toJSON() {reads++; return examples['channel.hello'];}},
        {...examples['channel.hello'], extra: undefined},
        {...examples['channel.hello'], extra: Symbol('x')},
    ]) assert.throws(() => encode({message, limits}), {code: 'MALFORMED'});
    assert.equal(reads, 0);
});
test('exact vendored schema/examples hashes and explicit fixed-validator schema correspondence', async () => {
    const manifest = JSON.parse(await fs.readFile(new URL('../../resources/wire-v1/source.json', import.meta.url), 'utf8'));
    for (const entry of manifest) {
        const data = await fs.readFile(new URL('../../' + entry.destination, import.meta.url));
        assert.equal(createHash('sha256').update(data).digest('hex'), entry.sha256);
        assert.ok(['5f7dc8d51309eee92310883ad39f1bf4b96e566d', '13b4828c0046b2cc329f8e0c0c2355f52bdbf374'].includes(entry.commit));
        assert.equal(entry.license, 'Apache-2.0');
        assert.equal(entry.repository, 'https://github.com/flancer32/pde-skill');
        assert.equal(entry.path, 'skills/pde-skill/references/protocols/wire-v1/' +
            entry.destination.split('/').at(-1));
    }
    const schema = JSON.parse(await fs.readFile(new URL('../../resources/wire-v1/schemas.json', import.meta.url), 'utf8'));
    const {decode, encode} = await setup();
    for (const kind of kinds) {
        const definition = schema.$defs[kind];
        const sample = examples[kind];
        assert.equal(definition.type, 'object');
        assert.equal(definition.additionalProperties, false);
        assert.deepEqual(definition.required, Object.keys(sample));
        assert.deepEqual(Object.keys(definition.properties), kind === 'office.prepared' ? [...Object.keys(sample), 'reason'] :
            kind === 'admin.request' ? [...Object.keys(sample), 'targetOffice', 'grants'] : Object.keys(sample));
        assert.deepEqual(JSON.parse(JSON.stringify(decode({bytes: encode({message: sample, limits}), limits}))), sample);
    }
    const allKinds = schema.$defs.CommunicationMessage.oneOf.map(entry => entry.$ref.slice('#/$defs/'.length));
    assert.equal(allKinds.length, 23);
    const unsupported = allKinds.filter(kind => !kinds.includes(kind));
    assert.equal(unsupported.length, 0);
    assert.deepEqual([...allKinds].sort(), [...kinds].sort());
    for (const kind of unsupported) {
        const message = examples[kind];
        assert(message, `Missing exact normative example: ${kind}`);
        assert.throws(() => encode({message, limits}), {code: 'UNSUPPORTED'});
        assert.throws(() => decode({bytes: bytes(JSON.stringify(message)), limits}), {code: 'UNSUPPORTED'});
    }
    assert.deepEqual(schema.$defs.Digest, {type: 'string', pattern: '^[A-Za-z0-9_-]{43}$'});
    assert.deepEqual(schema.$defs.UUID, {type: 'string', pattern: '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'});
});

test('nonempty Registry real round trips preserve order/duplicates and exact nested output bounds', async () => {
    const {decode, encode, raw} = await setup();
    for (const mounts of [[], [{...mount}], [{...mount}, {...mount, origin: 'https://[2001:db8::1]:8443',
        mountCode: 'a'.repeat(32)}, {...mount}]]) {
        const message = registry(mounts);
        const before = structuredClone(message);
        const exact = jsonLimits(message);
        assert.equal(exact.maxDepth, mounts.length ? 3 : 2);
        assert.equal(exact.maxTokens, mounts.length ? 21 + 22 * mounts.length : 22);
        const output = encode({message, limits: exact});
        assert.equal(output.length, exact.maxBytes);
        const result = decode({bytes: output, limits: exact});
        assert.deepEqual(JSON.parse(JSON.stringify(result)), before);
        assert.deepEqual(message, before);
        assert(Object.isFrozen(result.mounts));
        assert.notEqual(result.mounts, message.mounts);
        for (let i = 0; i < mounts.length; i++) {
            assert(Object.isFrozen(result.mounts[i]));
            assert.notEqual(result.mounts[i], mounts[i]);
            assert.throws(() => {result.mounts[i].desk = 'changed';}, TypeError);
        }
        for (const key of Object.keys(exact)) {
            const smaller = {...exact, [key]: exact[key] - 1};
            assert.throws(() => encode({message, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
            assert.throws(() => decode({bytes: output, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
        }
        if (mounts.length) mounts[0].origin = 'https://changed.example';
        mounts.reverse();
        output.fill(0);
        assert.deepEqual(JSON.parse(JSON.stringify(result)), before);
        // Raw accepts arbitrary object members, but Codec's nested closed object does not.
        const extension = bytes(JSON.stringify(registry([{...mount, extra: true}])));
        assert.equal(raw.parse({bytes: extension, limits}).mounts[0].extra, true);
        assert.throws(() => decode({bytes: extension, limits}), {code: 'MALFORMED'});
    }
});
test('real nested Registry rejects JSON mutations and unsafe outbound representations without hooks', async () => {
    const {decode, encode} = await setup();
    for (const nested of [null, 1, [], {}, {...mount, extra: true}, {...mount, desk: mount.desk.toUpperCase()},
        {...mount, office: mount.office.toUpperCase()}, {...mount, officeCode: 'a'.repeat(33)},
        {...mount, mountCode: '1desk'}, {...mount, officeCode: 'Desk'},
        ...['https://desk.example:443', 'https://DESK.example', 'https://desk.example/path',
            'https://user@desk.example', 'http://desk.example', 'https://desk.example:65536',
            'https://bücher.example', 'https://[bad]', 'https://desk.example\n'].map(origin => ({...mount, origin}))]) {
        const message = registry([{...mount}, nested]);
        assert.throws(() => encode({message, limits}), {code: 'MALFORMED'});
        assert.throws(() => decode({bytes: bytes(JSON.stringify(message)), limits}), {code: 'MALFORMED'});
    }
    let reads = 0;
    const accessor = Object.defineProperty({...mount}, 'origin', {enumerable: true, get() {reads++;}});
    const arrayAccessor = Object.defineProperty([mount], '0', {enumerable: true, get() {reads++;}});
    for (const message of [registry([accessor]), registry([{...mount, toJSON() {reads++;}}]),
        registry(new Array(1)), registry(Object.assign([mount], {extra: 1})), registry(arrayAccessor),
        registry([{...mount, [Symbol('x')]: 1}]),
        registry([JSON.parse(JSON.stringify(mount).slice(0, -1) + ',"__proto__":{"polluted":true}}')])]) {
        assert.throws(() => encode({message, limits}), {code: 'MALFORMED'});
    }
    assert.equal(reads, 0);
    assert.equal(Object.prototype.polluted, undefined);
    const duplicate = JSON.stringify(registry([mount])).replace('"desk":', '"desk":"' + mount.desk + '","\\u0064esk":');
    assert.throws(() => decode({bytes: bytes(duplicate), limits}), {code: 'MALFORMED'});
});
test('committed normative schemas drive recursive positive and negative correspondence for all twenty-three kinds', async () => {
    const schema = JSON.parse(await fs.readFile(new URL('../../resources/wire-v1/schemas.json', import.meta.url), 'utf8'));
    const {decode, encode} = await setup();
    // Test-only evaluator of the exact keywords used by this finite schema slice.
    // It reads the committed artifact, not a second table of message fields.
    const keywords = new Set(['$ref', 'type', 'const', 'enum', 'allOf', 'anyOf', 'oneOf', 'if', 'then', 'else',
        'not', 'properties', 'required', 'additionalProperties', 'pattern', 'maxLength', 'minimum', 'maximum',
        'items', 'uniqueItems']);
    const checkKeywords = rule => {
        for (const key of Object.keys(rule)) assert(keywords.has(key), `Unreviewed schema keyword: ${key}`);
    };
    const reference = ref => {
        assert.match(ref, /^#\/\$defs\/[^/]+$/);
        const rule = schema.$defs[ref.slice('#/$defs/'.length)];
        assert(rule, `Missing schema reference: ${ref}`);
        return rule;
    };
    // Review even dormant conditional branches before evaluating examples.
    const reviewed = new Set();
    const review = rule => {
        if (reviewed.has(rule)) return;
        reviewed.add(rule);
        checkKeywords(rule);
        if (rule.$ref) review(reference(rule.$ref));
        for (const key of ['allOf', 'anyOf', 'oneOf']) for (const child of rule[key] || []) review(child);
        for (const key of ['if', 'then', 'else', 'not', 'items']) if (rule[key]) review(rule[key]);
        for (const child of Object.values(rule.properties || {})) review(child);
    };
    review(schema.$defs.CommunicationMessage);
    const conforms = (value, rule) => {
        checkKeywords(rule);
        if (rule.$ref && !conforms(value, reference(rule.$ref))) return false;
        if (rule.allOf && !rule.allOf.every(item => conforms(value, item))) return false;
        if (rule.if) {
            const branch = conforms(value, rule.if) ? rule.then : rule.else;
            if (branch && !conforms(value, branch)) return false;
        }
        if (rule.not && conforms(value, rule.not)) return false;
        if (rule.anyOf && !rule.anyOf.some(item => conforms(value, item))) return false;
        if (rule.oneOf && rule.oneOf.filter(item => conforms(value, item)).length !== 1) return false;
        if (rule.enum && !rule.enum.some(item => isDeepStrictEqual(value, item))) return false;
        if (Object.hasOwn(rule, 'const') && !isDeepStrictEqual(value, rule.const)) return false;
        const object = value !== null && typeof value === 'object' && !Array.isArray(value);
        if (rule.type) {
            const types = {string: typeof value === 'string', integer: Number.isInteger(value), null: value === null,
                array: Array.isArray(value), object};
            assert(Object.hasOwn(types, rule.type), `Unreviewed schema type: ${rule.type}`);
            if (!types[rule.type]) return false;
        }
        if (typeof value === 'string' && ((rule.pattern && !new RegExp(rule.pattern).test(value)) ||
            (Object.hasOwn(rule, 'maxLength') && [...value].length > rule.maxLength))) return false;
        if (typeof value === 'number' && ((Object.hasOwn(rule, 'minimum') && value < rule.minimum) ||
            (Object.hasOwn(rule, 'maximum') && value > rule.maximum))) return false;
        if (Array.isArray(value) && ((rule.items && !value.every(item => conforms(item, rule.items))) ||
            (rule.uniqueItems && value.some((item, index) => value.slice(0, index).some(previous => isDeepStrictEqual(item, previous)))))) return false;
        if (object && (!(rule.required || []).every(key => Object.hasOwn(value, key)) ||
            !Object.keys(value).every(key => Object.hasOwn(rule.properties || {}, key) ?
                conforms(value[key], rule.properties[key]) : rule.additionalProperties !== false))) return false;
        return true;
    };
    assert.throws(() => conforms([1], {type: 'array', items: {const: 1}, maxItems: 0}), /Unreviewed schema keyword/);
    assert.throws(() => review({if: {const: 1}, then: {type: 'string', minLength: 2}}), /Unreviewed schema keyword/);
    assert.throws(() => conforms(1, {$ref: '#/$defs/Missing'}), /Missing schema reference/);
    assert.equal(conforms([1], {const: [1]}), true);
    assert.equal(conforms([2], {const: [1]}), false);
    assert.equal(conforms([1], {enum: [[1], [2]]}), true);
    assert.equal(conforms(digest, {$ref: '#/$defs/Digest', const: 'different'}), false);
    assert.equal(conforms('failed', {if: {const: 'failed'}, then: {const: 'ready'}}), false);
    assert.equal(conforms('ready', {if: {const: 'failed'}, then: {const: 'ready'}}), true);
    assert.equal(conforms({}, {oneOf: [{type: 'object'}, {type: 'object'}]}), false);
    assert.equal(conforms(['a', 'a'], {type: 'array', items: {type: 'string'}, uniqueItems: true}), false);
    const exercise = (message, expected) => {
        const rule = schema.$defs[message.kind];
        assert.equal(conforms(message, rule), expected, JSON.stringify(message));
        assert.equal(conforms(message, schema.$defs.CommunicationMessage), expected, 'CommunicationMessage.oneOf');
        if (expected) {
            assert.deepEqual(JSON.parse(JSON.stringify(decode({bytes: encode({message, limits}), limits}))), message);
        } else {
            assert.throws(() => encode({message, limits}), {code: 'MALFORMED'});
            assert.throws(() => decode({bytes: bytes(JSON.stringify(message)), limits}), {code: 'MALFORMED'});
        }
    };
    for (const kind of kinds) {
        const message = structuredClone(examples[kind]);
        if (kind === 'office.registry') message.mounts = [{...mount}, {...mount, origin: 'https://[::1]:8443'}];
        exercise(message, true);
        // Keep dispatch fields usable; version mutations intentionally report UNSUPPORTED.
        for (const key of schema.$defs[kind].required.filter(key => !['kind', 'cv'].includes(key))) {
            const missing = structuredClone(message); delete missing[key]; exercise(missing, false);
            if (key !== 'session' || kind !== 'office.prepared') exercise({...message, [key]: null}, false);
            const reference = schema.$defs[kind].properties[key].$ref;
            if (reference) exercise({...message, [key]: reference.endsWith('/UUID') ? mount.desk.toUpperCase() : digest + '='}, false);
        }
        exercise({...message, extension: true}, false);
        for (const cv of [0, 3]) {
            assert.throws(() => encode({message: {...message, cv}, limits}), {code: 'UNSUPPORTED'});
            assert.throws(() => decode({bytes: bytes(JSON.stringify({...message, cv})), limits}), {code: 'UNSUPPORTED'});
        }
    }
    for (const message of finalValid()) exercise(message, true);
    for (const message of finalInvalid()) {
        // Canonical Digest pad bits are an additional normative prose constraint.
        if (['requestHash', 'expectedAuthorization', 'authorization'].some(key => message[key] === digest.slice(0, -1) + 'B')) {
            assert.equal(conforms(message, schema.$defs[message.kind]), true);
            continue;
        }
        // Endpoint ownership and original-route consistency are prose constraints.
        if (message.kind === 'admin.evidence' && ['gate', 'desk'].includes(message.endpoint) &&
            ['remove-gate', 'remove-desk', 'reassociate', 'set-grants'].includes(message.operation) &&
            message.endpoint !== (['remove-gate', 'reassociate'].includes(message.operation) ? 'gate' : 'desk')) {
            assert.equal(conforms(message, schema.$defs[message.kind]), true);
            continue;
        }
        exercise(message, false);
    }
    const office = examples['office.prepared'];
    for (const session of [null, digest]) exercise({...office, session}, true);
    for (const reason of ['', '雪😀', '\\"\n\u0000']) exercise({...office, status: 'failed', reason}, true);
    for (const message of [{...office, reason: ''}, {...office, status: 'failed'},
        {...office, status: 'failed', reason: '', session: digest}, {...office, status: 'unknown'},
        {...office, status: 1}, {...office, session: 1}, {...office, session: digest + '='},
        {...office, status: 'failed', reason: null}]) exercise(message, false);
    const prepared = examples['gate.prepare'];
    for (const value of [0, 1, Number.MAX_SAFE_INTEGER]) exercise({...prepared, startMs: value, timeoutMs: value}, true);
    for (const value of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, '0']) exercise({...prepared, startMs: value}, false);
    const routeSchema = schema.$defs.Route;
    assert.equal(routeSchema.additionalProperties, false);
    for (const key of routeSchema.required) {
        const route = {...prepared.route}; delete route[key]; exercise({...prepared, route}, false);
        exercise({...prepared, route: {...prepared.route, [key]: null}}, false);
    }
    exercise({...prepared, route: {...prepared.route, extra: true}}, false);
    for (const jws of ['a.b.c', 'A_-.0.-', 'e30.e30.AA']) exercise({...examples['gate.transit'], jws}, true);
    for (const jws of ['a.b', 'a.b.c.d', '.b.c', 'a..c', 'a.b.', 'a.b.c=', 'a.雪.c', 'a.b.c ']) {
        exercise({...examples['gate.transit'], jws}, false);
    }
    const nestedSchema = schema.$defs.MountView;
    assert.equal(nestedSchema.additionalProperties, false);
    for (const key of nestedSchema.required) {
        const missing = {...mount}; delete missing[key]; exercise(registry([missing]), false);
        exercise(registry([{...mount, [key]: null}]), false);
        const scalar = schema.$defs[nestedSchema.properties[key].$ref.slice('#/$defs/'.length)];
        for (const value of ['INVALID VALUE', '', 'A'.repeat(44)]) {
            if (!conforms(value, scalar)) exercise(registry([{...mount, [key]: value}]), false);
        }
    }
    exercise(registry([{...mount, extra: true}]), false);
    assert.deepEqual(schema.$defs.Code, {type: 'string', pattern: '^[a-z][a-z0-9_]*$', maxLength: 32});
    assert.deepEqual(schema.$defs.Origin, {type: 'string', pattern: '^https://[^/?#]+$'});
});

test('transit preserves every Compact character and preparation conditionals round trip at actual UTF-8 limits', async () => {
    const {decode, encode} = await setup();
    const messages = [];
    for (const kind of ['gate.transit', 'office.transit', 'channel.transit']) {
        for (const jws of ['a.b.c', 'AB.AB.AB', '_-.AA.B', 'e30.e30.AA']) messages.push({...examples[kind], jws});
    }
    for (const session of [null, digest]) messages.push({...examples['office.prepared'], session});
    for (const reason of ['', '雪😀é', '"\\\b\t\n\f\r\u0000\u001f\u2028\u2029']) {
        messages.push({...examples['office.prepared'], status: 'failed', session: null, reason});
    }
    for (const kind of ['gate.prepare', 'office.prepared', 'gate.prepared']) messages.push(structuredClone(examples[kind]));
    for (const source of messages) {
        const message = structuredClone(source);
        const before = structuredClone(message);
        const exact = jsonLimits(message);
        const output = encode({message, limits: exact});
        assert.equal(output.length, exact.maxBytes);
        const result = decode({bytes: output, limits: exact});
        assert.deepEqual(JSON.parse(JSON.stringify(result)), before);
        assert.deepEqual(message, before);
        if (message.route) {
            assert.notEqual(result.route, message.route);
            assert(Object.isFrozen(result.route));
            message.route.attempt = 'changed';
            assert.equal(result.route.attempt, before.route.attempt);
        } else assert.equal(result.jws, message.jws);
        for (const key of Object.keys(exact)) {
            if (exact[key] === 1) continue;
            const smaller = {...exact, [key]: exact[key] - 1};
            assert.throws(() => encode({message: before, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
            assert.throws(() => decode({bytes: output, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
        }
    }
    const sample = examples['office.prepared'];
    for (const message of [{...sample, reason: ''}, {...sample, status: 'failed'},
        {...sample, status: 'failed', session: digest, reason: ''}, {...sample, status: 'other'},
        {...sample, session: false}, {...sample, status: 'failed', reason: 0},
        {...sample, status: 'failed', reason: '\ud800'},
        {...sample, route: {...sample.route, office: mount.office}}, {...sample, route: {...sample.route, extra: true}}]) {
        assert.throws(() => encode({message, limits}), {code: 'MALFORMED'});
        assert.throws(() => decode({bytes: bytes(JSON.stringify(message)), limits}), {code: 'MALFORMED'});
    }
    let reads = 0;
    for (const route of [{...sample.route, get attempt() {reads++;}}, {...sample.route, toJSON() {reads++;}}]) {
        assert.throws(() => encode({message: {...sample, route}, limits}), {code: 'MALFORMED'});
    }
    assert.equal(reads, 0);
});
test('exact wire Millis tokens cannot be rounded into valid integers at the Raw/Codec boundary', async () => {
    const {decode, raw} = await setup();
    for (const [kind, field] of [['gate.prepare', 'startMs'], ['gate.prepare', 'timeoutMs'], ['gate.prepared', 'gateMs']]) {
        const text = JSON.stringify(examples[kind]);
        const wire = token => bytes(text.replace(`"${field}":${examples[kind][field]}`, `"${field}":${token}`));
        for (const token of ['0', '-0', '0e99999', '1.0', '10e-1', '9007199254740991', '90071992547409910e-1']) {
            assert.equal(decode({bytes: wire(token), limits})[field], Number(token));
        }
        for (const token of ['-1', '0.5', '1.00000000000000001', '9007199254740991.1',
            '0.999999999999999999', '1e-4000', '-1e-4000', '9.007199254740993e15', '9007199254740992']) {
            assert.throws(() => decode({bytes: wire(token), limits}), {code: 'MALFORMED'});
        }
        // Raw's general Resource-number domain still permits ordinary binary64 rounding.
        assert.equal(raw.parse({bytes: wire('1.00000000000000001'), limits})[field], 1);
    }
    const escaped = JSON.stringify(examples['gate.prepare']).replace('"startMs":1000', '"\\u0073tartMs":1.00000000000000001');
    assert.throws(() => decode({bytes: bytes(escaped), limits}), {code: 'MALFORMED'});
});

test('version constants reject fractional tokens before rounding in all twenty-three kinds', async () => {
    const {decode} = await setup();
    for (const kind of kinds) {
        const text = JSON.stringify(examples[kind]);
        for (const token of ['1.00000000000000001', '0.999999999999999999', '1e-4000', '-1e-4000']) {
            for (const key of ['cv', 'c\\u0076']) {
                const wire = text.replace('"cv":1', `"${key}":${token}`);
                assert.throws(() => decode({bytes: bytes(wire), limits}), {code: 'MALFORMED'});
            }
        }
        for (const token of ['1.0', '10e-1']) {
            assert.equal(decode({bytes: bytes(text.replace('"cv":1', `"cv":${token}`)), limits}).cv, 1);
        }
        for (const cv of [-1, 0, 3]) {
            assert.throws(() => decode({bytes: bytes(text.replace('"cv":1', `"cv":${cv}`)), limits}), {code: 'UNSUPPORTED'});
        }
    }
    const hint = JSON.stringify(examples['communication.unsupported']);
    for (const token of ['1.00000000000000001', '0.999999999999999999']) {
        assert.throws(() => decode({bytes: bytes(hint.replace('[1]', `[${token}]`)), limits}), {code: 'MALFORMED'});
    }
    assert.deepEqual([...decode({bytes: bytes(hint.replace('[1]', '[10e-1]')), limits}).supported], [1]);
});

test('all final variants round trip at exact Raw limits and retain detached immutable data', async () => {
    const {decode, encode} = await setup();
    for (const message of finalValid()) {
        const before = structuredClone(message);
        const exact = jsonLimits(message);
        const output = encode({message, limits: exact});
        assert.equal(output.length, exact.maxBytes);
        const result = decode({bytes: output, limits: exact});
        assert.deepEqual(JSON.parse(JSON.stringify(result)), before);
        assert.deepEqual(message, before);
        assert(Object.isFrozen(result));
        for (const field of ['route', 'grants', 'supported'].filter(key => Object.hasOwn(message, key))) {
            assert(Object.isFrozen(result[field]));
            assert.notEqual(result[field], message[field]);
        }
        for (const key of Object.keys(exact)) {
            if (exact[key] === 1) continue;
            const smaller = {...exact, [key]: exact[key] - 1};
            assert.throws(() => encode({message, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
            assert.throws(() => decode({bytes: output, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
        }
    }
    for (const message of finalInvalid()) {
        assert.throws(() => encode({message, limits}), {code: 'MALFORMED'});
        assert.throws(() => decode({bytes: bytes(JSON.stringify(message)), limits}), {code: 'MALFORMED'});
    }
});
test('new text and array boundaries reject hooks, invalid Unicode and secret-bearing inputs safely', async () => {
    const {decode, encode} = await setup();
    let reads = 0;
    for (const [kind, field] of [['office.not-forwarded', 'reason'], ['office.observation', 'stage'], ['admin.evidence', 'reason']]) {
        const sample = examples[kind];
        for (const message of [{...sample, [field]: '\ud800'}, {...sample, [field]: 'SECRET'.repeat(10000)},
            {...sample, [field]: 'SECRET', extra: true}]) {
            for (const call of [() => encode({message, limits}), () => decode({bytes: bytes(JSON.stringify(message)), limits})]) {
                assert.throws(call, error => ['MALFORMED', 'LIMIT_EXCEEDED'].includes(error.code) &&
                    error.message.length < 100 && !error.message.includes('SECRET') && error.cause === undefined);
            }
        }
        assert.throws(() => encode({message: {...sample, get [field]() {reads++;}}, limits}), {code: 'MALFORMED'});
    }
    for (const [sample, key, value] of [[examples['communication.unsupported'], 'supported', 1],
        [{...examples['admin.request'], operation: 'set-grants'}, 'grants', 'a']]) {
        for (const array of [new Array(1), Object.assign([value], {extra: 1}),
            Object.defineProperty([value], '0', {enumerable: true, get() {reads++;}}),
            Object.assign([value], {toJSON() {reads++;}})]) {
            assert.throws(() => encode({message: {...sample, [key]: array}, limits}), {code: 'MALFORMED'});
        }
    }
    const message = examples['office.not-forwarded'];
    for (const route of [{...message.route, extra: 1}, {...message.route, office: mount.office}]) {
        assert.throws(() => encode({message: {...message, route}, limits}), {code: 'MALFORMED'});
        assert.throws(() => decode({bytes: bytes(JSON.stringify({...message, route})), limits}), {code: 'MALFORMED'});
    }
    assert.equal(reads, 0);
});
