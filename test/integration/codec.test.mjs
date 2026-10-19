import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {compose} from '../Composition.mjs';
import {examples, kinds, limits, bytes, digest, mount, registry, jsonLimits} from '../Fixtures.mjs';

const setup = async () => {
    const container = await compose();
    return {container,
        decode: await container.get('Pde_Wire_Codec__decodeCommunication$'),
        encode: await container.get('Pde_Wire_Codec__encodeCommunication$'),
        raw: await container.get('Pde_Wire_Internal_Raw$')};
};
test('actual named producer identity, singleton/transient products and independent scopes', async () => {
    const {container, decode, encode} = await setup();
    const namespace = await container.get('Pde_Wire_Codec');
    assert.deepEqual(Object.keys(namespace).sort(), ['__deps__', 'decodeCommunication', 'encodeCommunication']);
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
        const field = ['channel', 'query', 'connection', 'request'].find(key => Object.hasOwn(message, key));
        message[field] = '_'.repeat(42) + '8';
        output.fill(0);
        assert.equal(result[field], original[field]);
        const encoded = encode({message: original, limits});
        const exact = jsonLimits(original);
        assert.deepEqual({...decode({bytes: encode({message: original, limits: exact}), limits: exact})}, original);
        for (const ceiling of [{...exact, maxBytes: encoded.length - 1}, {...exact, maxTokens: exact.maxTokens - 1}]) {
            assert.throws(() => encode({message: original, limits: ceiling}), {code: 'LIMIT_EXCEEDED'});
            assert.throws(() => decode({bytes: encoded, limits: ceiling}), {code: 'LIMIT_EXCEEDED'});
        }
        const reordered = bytes(JSON.stringify(Object.fromEntries(Object.entries(original).reverse()), null, 2));
        assert.deepEqual({...decode({bytes: reordered, limits})}, original);
        const extension = bytes(JSON.stringify({...original, extension: {custom: 1}}));
        assert.equal(raw.parse({bytes: extension, limits}).extension.custom, 1);
        assert.throws(() => decode({bytes: extension, limits}), {code: 'MALFORMED'});
    });
}
test('real boundary errors preserve vocabulary, contain no input, and unknown legitimate kinds are unsupported', async () => {
    const {decode, encode} = await setup();
    for (const message of [examples['gate.transit'], examples['office.transit'], examples['channel.transit'],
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
            invalid.push({...sample, [field]: null});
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
        assert.equal(entry.commit, '5f7dc8d51309eee92310883ad39f1bf4b96e566d');
        assert.equal(entry.license, 'Apache-2.0');
    }
    const schema = JSON.parse(await fs.readFile(new URL('../../resources/wire-v1/schemas.json', import.meta.url), 'utf8'));
    const {decode, encode} = await setup();
    for (const kind of kinds) {
        const definition = schema.$defs[kind];
        const sample = examples[kind];
        assert.equal(definition.type, 'object');
        assert.equal(definition.additionalProperties, false);
        assert.deepEqual(definition.required, Object.keys(sample));
        assert.deepEqual(Object.keys(definition.properties), Object.keys(sample));
        for (const field of Object.keys(sample)) {
            assert.deepEqual(definition.properties[field], field === 'kind' ? {const: kind} :
                field === 'cv' ? {const: 1} : field === 'mounts' ? {type: 'array', items: {$ref: '#/$defs/MountView'}} :
                    {$ref: ['desk', 'account', 'office'].includes(field) ? '#/$defs/UUID' : '#/$defs/Digest'});
        }
        assert.deepEqual({...decode({bytes: encode({message: sample, limits}), limits})}, sample);
    }
    const allKinds = schema.$defs.CommunicationMessage.oneOf.map(entry => entry.$ref.slice('#/$defs/'.length));
    assert.equal(allKinds.length, 22);
    const unsupported = allKinds.filter(kind => !kinds.includes(kind));
    assert.equal(unsupported.length, 11);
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
test('committed normative schemas drive recursive positive and negative correspondence for all eleven kinds', async () => {
    const schema = JSON.parse(await fs.readFile(new URL('../../resources/wire-v1/schemas.json', import.meta.url), 'utf8'));
    const {decode, encode} = await setup();
    // Test-only evaluator of the exact keywords used by this finite schema slice.
    // It reads the committed artifact, not a second table of message fields.
    const conforms = (value, rule) => {
        if (rule.$ref) return conforms(value, schema.$defs[rule.$ref.slice('#/$defs/'.length)]);
        if (Object.hasOwn(rule, 'const')) return value === rule.const;
        if (rule.type === 'string') return typeof value === 'string' &&
            (!rule.pattern || new RegExp(rule.pattern).test(value)) && (!rule.maxLength || value.length <= rule.maxLength);
        if (rule.type === 'array') return Array.isArray(value) && value.every(item => conforms(item, rule.items));
        if (rule.type === 'object') return value !== null && typeof value === 'object' && !Array.isArray(value) &&
            rule.required.every(key => Object.hasOwn(value, key)) && Object.keys(value).every(key =>
                Object.hasOwn(rule.properties, key) ? conforms(value[key], rule.properties[key]) : rule.additionalProperties !== false);
        assert.fail(`Unreviewed schema keyword: ${JSON.stringify(rule)}`);
    };
    const exercise = (message, expected) => {
        const rule = schema.$defs[message.kind];
        assert.equal(conforms(message, rule), expected);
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
            exercise({...message, [key]: null}, false);
            const reference = schema.$defs[kind].properties[key].$ref;
            if (reference) exercise({...message, [key]: reference.endsWith('/UUID') ? mount.desk.toUpperCase() : digest + '='}, false);
        }
        exercise({...message, extension: true}, false);
        for (const cv of [0, 2]) {
            assert.throws(() => encode({message: {...message, cv}, limits}), {code: 'UNSUPPORTED'});
            assert.throws(() => decode({bytes: bytes(JSON.stringify({...message, cv})), limits}), {code: 'UNSUPPORTED'});
        }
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
