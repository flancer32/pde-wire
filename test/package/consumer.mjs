// Installed host entry; runs only from a temporary consumer containing npm packages.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {compose} from './Composition.mjs';
import * as codec from '@flancer32/pde-wire/codec';
import * as rules from '@flancer32/pde-wire/rules';

const root = process.cwd();
const container = await compose({appRoot: root});
const raw = await container.get('Pde_Wire_Internal_Raw$');
const limits = {maxBytes: 10000, maxDepth: 10, maxTokens: 100};
const parse = text => raw.parse({bytes: new TextEncoder().encode(text), limits});
// Count the serialized lexemes independently of the production shape formulas.
const jsonLimits = message => {
    const text = JSON.stringify(message);
    const tokens = text.match(/"(?:[^"\\]|\\.)*"|[{}\[\]:,]|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g);
    let depth = 0, maxDepth = 0;
    for (const token of tokens) {
        if (token === '{' || token === '[') maxDepth = Math.max(maxDepth, ++depth);
        if (token === '}' || token === ']') depth--;
    }
    return {maxBytes: new TextEncoder().encode(text).length, maxDepth, maxTokens: tokens.length};
};
assert.deepEqual(parse('{"extension":{"customAttribute":true},"__proto__":{"safe":1}}'),
    JSON.parse('{"extension":{"customAttribute":true},"__proto__":{"safe":1}}'));
assert(Object.isFrozen(parse('{"a":[{}]}').a[0]));
assert.equal(parse('9007199254740991'), Number.MAX_SAFE_INTEGER);
for (const text of ['{"a":1,"a":2}', '{"a":1,"\\u0061":2}', '9.007199254740993e15', '"\\ud800"', '[1,]']) {
    assert.throws(() => parse(text), {code: 'MALFORMED'});
}
assert.throws(() => raw.parse({bytes: new Uint8Array([0xff]), limits}), {code: 'MALFORMED'});
assert.throws(() => raw.parse({bytes: new TextEncoder().encode('[[]]'), limits: {...limits, maxDepth: 1}}), {code: 'LIMIT_EXCEEDED'});
for (const subpath of ['src/Internal/Raw.mjs', 'Internal/Raw', 'Internal/Communication', 'Internal/Logical', 'src/Internal/Logical.mjs', 'logical', 'src/Codec.mjs', 'package.json',
    'security/internal', 'src/Security.mjs', 'src/Rules.mjs', 'rules/internal', 'crypto', 'src/Runtime/WebCrypto.mjs', 'crypto/webcrypto/internal']) {
    await assert.rejects(import(`@flancer32/pde-wire/${subpath}`), {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'});
}
await assert.rejects(import('@flancer32/pde-wire'), {code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'});
const pkg = JSON.parse(await fs.readFile('node_modules/@flancer32/pde-wire/package.json', 'utf8'));
assert.deepEqual(pkg.dependencies, {'@noble/hashes': '>=2.4.0 <3.0.0', '@noble/curves': '>=2.4.0 <3.0.0',
    ajv: '>=8.20.0 <9.0.0', 'ajv-formats': '>=3.0.1 <4.0.0', canonicalize: '>=5.1.0 <6.0.0', jose: '>=6.2.13 <7.0.0'});
assert.equal(pkg.engines.node, '>=24.0.0');
assert.equal(pkg.license, 'Apache-2.0');
assert.equal((await fs.lstat('node_modules/@flancer32/pde-wire')).isSymbolicLink(), false);
console.log(`Installed Raw consumer passed on ${process.version}`);

const decode = await container.get('Pde_Wire_Codec__decodeCommunication$');
const encode = await container.get('Pde_Wire_Codec__encodeCommunication$');
assert.equal(codec.decodeCommunication, await container.get('Pde_Wire_Codec__decodeCommunication'));
assert.equal(codec.encodeCommunication, await container.get('Pde_Wire_Codec__encodeCommunication'));
assert.deepEqual(Object.keys(codec).sort(), ['__deps__', 'checkDefinition', 'decodeCommunication', 'decodeLogical', 'encodeCommunication', 'encodeLogical']);
const examples = JSON.parse(await fs.readFile('examples.json', 'utf8'));
for (const kind of ['channel.hello', 'channel.ready', 'channel.identity.query', 'channel.identity', 'channel.key',
    'office.connected', 'office.attach', 'office.attached', 'office.registry.query', 'office.registry',
    'office.signout', 'office.signedout', 'gate.transit', 'office.transit', 'channel.transit',
    'gate.prepare', 'office.prepared', 'gate.prepared', 'office.not-forwarded',
    'office.observation', 'communication.unsupported', 'admin.request', 'admin.evidence']) {
    const message = examples[kind];
    const output = encode({message, limits});
    const result = decode({bytes: output, limits});
    assert.deepEqual(JSON.parse(JSON.stringify(result)), message);
    assert(Object.isFrozen(result));
    const exact = jsonLimits(message);
    assert.equal(output.length, exact.maxBytes);
    assert.deepEqual(JSON.parse(JSON.stringify(decode({bytes: encode({message, limits: exact}), limits: exact}))), message);
    for (const token of ['1.00000000000000001', '0.999999999999999999', '1e-4000']) {
        const text = JSON.stringify(message).replace('"cv":1', `"c\\u0076":${token}`);
        assert.throws(() => decode({bytes: new TextEncoder().encode(text), limits}), {code: 'MALFORMED'});
    }
    for (const invalid of [{...message, extension: true}, {...message, [Object.hasOwn(message, 'channel') ? 'channel' :
            Object.hasOwn(message, 'connection') ? 'connection' : 'request']: 'A'.repeat(42) + 'B'}]) {
        assert.throws(() => encode({message: invalid, limits}), {code: 'MALFORMED'});
        assert.throws(() => decode({bytes: new TextEncoder().encode(JSON.stringify(invalid)), limits}), {code: 'MALFORMED'});
    }
    assert.throws(() => encode({message, limits: {...limits, maxBytes: output.length - 1}}), {code: 'LIMIT_EXCEEDED'});
}
for (const version of ['1', '4', '7']) {
    const message = {...examples['channel.identity'], desk: `abcdef01-abcd-${version}abc-8abc-0123456789ab`};
    assert.equal(decode({bytes: encode({message, limits}), limits}).desk, message.desk);
    assert.throws(() => encode({message: {...message, desk: message.desk.toUpperCase()}, limits}), {code: 'MALFORMED'});
}
for (const message of [{kind: 'future.message', cv: 1}, {...examples['channel.hello'], cv: 2}]) {
    assert.throws(() => encode({message, limits}), {code: 'UNSUPPORTED'});
    assert.throws(() => decode({bytes: new TextEncoder().encode(JSON.stringify(message)), limits}), {code: 'UNSUPPORTED'});
}
for (const text of ['{"kind":"channel.hello","cv":1,"cv":1}', '{"cv":9007199254740993}', '{']) {
    assert.throws(() => decode({bytes: new TextEncoder().encode(text), limits}), {code: 'MALFORMED'});
}
assert.throws(() => decode({bytes: new Uint8Array([0xff]), limits}), {code: 'MALFORMED'});
let reads = 0;
assert.throws(() => encode({message: {...examples['channel.hello'],
    get channel() {reads++; return 'A'.repeat(43);}}, limits}), {code: 'MALFORMED'});
assert.throws(() => encode({message: {...examples['channel.hello'],
    toJSON() {reads++; return examples['channel.hello'];}}, limits}), {code: 'MALFORMED'});
assert.equal(reads, 0);
const mount = {desk: 'abcdef01-abcd-7abc-8abc-0123456789ab', origin: 'https://[2001:db8::1]:8443',
    office: 'abcdef01-abcd-1abc-9abc-0123456789ab', officeCode: 'a'.repeat(32), mountCode: 'home_desk'};
const registry = {...examples['office.registry'], mounts: [{...mount}, {...mount, mountCode: 'other'}, {...mount}]};
const before = structuredClone(registry);
const output = encode({message: registry, limits});
const exact = jsonLimits(registry);
const result = decode({bytes: encode({message: registry, limits: exact}), limits: exact});
assert.deepEqual(JSON.parse(JSON.stringify(result)), before);
assert.deepEqual(registry, before);
assert(Object.isFrozen(result.mounts));
assert.notEqual(result.mounts, registry.mounts);
for (let i = 0; i < result.mounts.length; i++) {
    assert(Object.isFrozen(result.mounts[i]));
    assert.notEqual(result.mounts[i], registry.mounts[i]);
}
for (const key of Object.keys(exact)) {
    const smaller = {...exact, [key]: exact[key] - 1};
    assert.throws(() => encode({message: registry, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
    assert.throws(() => decode({bytes: output, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
}
for (const nested of [{...mount, extra: true}, {...mount, officeCode: 'a'.repeat(33)},
    {...mount, origin: 'https://desk.example:443'}, {...mount, desk: mount.desk.toUpperCase()}]) {
    const message = {...registry, mounts: [nested]};
    assert.throws(() => encode({message, limits}), {code: 'MALFORMED'});
    assert.throws(() => decode({bytes: new TextEncoder().encode(JSON.stringify(message)), limits}), {code: 'MALFORMED'});
}
assert.throws(() => encode({message: {...registry, mounts: [{...mount,
    get origin() {reads++; return mount.origin;}}]}, limits}), {code: 'MALFORMED'});
assert.equal(reads, 0);
registry.mounts[0].origin = 'https://changed.example';
registry.mounts.reverse();
assert.deepEqual(JSON.parse(JSON.stringify(result)), before);
console.log(`Installed Codec consumer passed on ${process.version}`);

// This installed host has neither checkout; all data comes from the copied examples.
for (const kind of ['gate.transit', 'office.transit', 'channel.transit']) {
    for (const jws of ['a.b.c', '_-.AA.B', 'AB.AB.AB']) {
        assert.equal(decode({bytes: encode({message: {...examples[kind], jws}, limits}), limits}).jws, jws);
    }
    for (const jws of ['a.b', 'a..c', 'a.b.c=', 'a.b.c\n', 'a.雪.c']) {
        assert.throws(() => encode({message: {...examples[kind], jws}, limits}), {code: 'MALFORMED'});
    }
}
for (const kind of ['gate.prepare', 'office.prepared', 'gate.prepared']) {
    const message = structuredClone(examples[kind]);
    const result = decode({bytes: encode({message, limits}), limits});
    assert(Object.isFrozen(result.route));
    assert.notEqual(result.route, message.route);
    message.route.attempt = 'changed';
    assert.equal(result.route.attempt, examples[kind].route.attempt);
    assert.throws(() => encode({message: {...examples[kind], route: {...examples[kind].route, office: mount.office}}, limits}), {code: 'MALFORMED'});
}
const prepared = examples['office.prepared'];
for (const message of [{...prepared, session: 'A'.repeat(43)},
    ...['', '雪😀é', '"\\\n\u0000'].map(reason => ({...prepared, status: 'failed', reason}))]) {
    const output = encode({message, limits});
    const exact = jsonLimits(message);
    assert.equal(output.length, exact.maxBytes);
    assert.deepEqual(JSON.parse(JSON.stringify(decode({bytes: encode({message, limits: exact}), limits: exact}))), message);
    for (const key of Object.keys(exact)) {
        const smaller = {...exact, [key]: exact[key] - 1};
        assert.throws(() => encode({message, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
        assert.throws(() => decode({bytes: output, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
    }
}
for (const message of [{...prepared, reason: ''}, {...prepared, status: 'failed'},
    {...prepared, status: 'failed', session: 'A'.repeat(43), reason: ''}, {...prepared, status: 'other'}]) {
    assert.throws(() => encode({message, limits}), {code: 'MALFORMED'});
    assert.throws(() => decode({bytes: new TextEncoder().encode(JSON.stringify(message)), limits}), {code: 'MALFORMED'});
}
const rounded = JSON.stringify(examples['gate.prepare']).replace('"startMs":1000', '"startMs":1.00000000000000001');
assert.throws(() => decode({bytes: new TextEncoder().encode(rounded), limits}), {code: 'MALFORMED'});
console.log('Installed transit/preparation consumer passed');

const admin = examples['admin.request'];
const finalMessages = [];
for (const operation of ['remove-gate', 'remove-desk', 'reassociate', 'set-grants']) {
    const conditional = operation === 'reassociate' ? {targetOffice: mount.office} : operation === 'set-grants' ? {grants: []} : {};
    finalMessages.push({...admin, operation, ...conditional});
    for (const result of ['applied', 'rejected', 'unknown']) finalMessages.push({...examples['admin.evidence'], operation, result,
        endpoint: ['remove-gate', 'reassociate'].includes(operation) ? 'gate' : 'desk', reason: '雪😀é\n\u0000'});
    for (const target of [false, true]) for (const grants of [false, true]) {
        if (target === (operation === 'reassociate') && grants === (operation === 'set-grants')) continue;
        const message = {...admin, operation, ...(target ? {targetOffice: mount.office} : {}), ...(grants ? {grants: []} : {})};
        assert.throws(() => encode({message, limits}), {code: 'MALFORMED'});
        assert.throws(() => decode({bytes: new TextEncoder().encode(JSON.stringify(message)), limits}), {code: 'MALFORMED'});
    }
}
finalMessages.push({...admin, operation: 'set-grants', grants: ['z', 'a', 'a_0', 'a'.repeat(32)]});
for (const certainty of ['confirmed', 'inferred', 'unknown', 'contradictory']) finalMessages.push({...examples['office.observation'], certainty, stage: '雪😀e\u0301\n'});
for (const layer of ['logical', 'communication']) finalMessages.push({...examples['communication.unsupported'], layer});
finalMessages.push({...examples['office.not-forwarded'], reason: ''});
for (const message of finalMessages) {
    const exact = jsonLimits(message);
    const output = encode({message, limits: exact});
    const result = decode({bytes: output, limits: exact});
    assert.deepEqual(JSON.parse(JSON.stringify(result)), message);
    for (const field of ['grants', 'supported', 'route'].filter(key => Object.hasOwn(message, key))) {
        assert.notEqual(result[field], message[field]);
        assert(Object.isFrozen(result[field]));
    }
    for (const key of Object.keys(exact)) {
        if (exact[key] === 1) continue;
        const smaller = {...exact, [key]: exact[key] - 1};
        assert.throws(() => encode({message, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
        assert.throws(() => decode({bytes: output, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
    }
}
for (const message of [
    ...[[], [2], [1, 2], ['1'], 1].map(supported => ({...examples['communication.unsupported'], supported})),
    ...[['a', 'a'], ['A'], ['a'.repeat(33)], ['a\n']].map(grants => ({...admin, operation: 'set-grants', grants})),
    {...examples['office.observation'], certainty: 'certain'},
    {...examples['admin.evidence'], endpoint: 'desk'},
    {...examples['admin.evidence'], result: 'success'},
]) {
    assert.throws(() => encode({message, limits}), {code: 'MALFORMED'});
    assert.throws(() => decode({bytes: new TextEncoder().encode(JSON.stringify(message)), limits}), {code: 'MALFORMED'});
}
console.log('Installed complete 23-kind communication consumer passed');
const hint = JSON.stringify(examples['communication.unsupported']);
assert.throws(() => decode({bytes: new TextEncoder().encode(hint.replace('[1]', '[1.00000000000000001]')), limits}), {code: 'MALFORMED'});
assert.deepEqual(raw.parse({bytes: new TextEncoder().encode('[-1,1.5]'), limits}, ['']), [-1, 1.5]);
console.log('Installed stabilization regressions passed');

// Installed Definition path: block ambient network APIs before resolving its product.
const previousFetch = globalThis.fetch;
globalThis.fetch = () => {throw new Error('Definition must not fetch');};
try {
    const check = await container.get('Pde_Wire_Codec__checkDefinition$');
    const definition = {format: 'urn:pde:definition:json-schema:1', document: {
        description: 'Read', input: {type: 'object', $ref: '#/$defs/args', $defs: {args: {
            type: 'object', properties: {key: {type: 'string'}}, required: ['key'],
        }}}, output: {type: 'array', items: {type: 'integer'}},
        annotations: {nested: [2, 1]}, 'x-policy': {secret: 'must be preserved'},
    }};
    const result = check({definition, limits: jsonLimits(definition)});
    assert.equal(result.support, 'translator-required');
    assert.deepEqual(result.issues, ['EXTENSION_REVIEW_REQUIRED']);
    assert.deepEqual(JSON.parse(JSON.stringify(result.definition)), definition);
    assert(Object.isFrozen(result.definition.document.annotations.nested));
    assert.notEqual(result.definition.document, definition.document);
    assert.equal(check({definition: {format: 'urn:example:other', document: [3, 1]}, limits}).support, 'translator-required');
    for (const [schema, code] of [[{required: 'x'}, 'MALFORMED'],
        [{$schema: 'https://example.invalid/dialect'}, 'MALFORMED'],
        [{$ref: '#/$defs/missing'}, 'MALFORMED']]) {
        assert.throws(() => check({definition: {...definition, document: {description: 'x', input: {type: 'object', ...schema}}}, limits}), {code});
    }
    const external = {...definition, document: {description: 'x', input: {type: 'object', $ref: 'https://example.invalid/schema'}}};
    assert.deepEqual(check({definition: external, limits}).issues, ['REFERENCE_UNSUPPORTED']);
    let reads = 0;
    const accessor = {format: 'urn:example:other', document: {get secret() {reads++;}}};
    assert.throws(() => check({definition: accessor, limits}), {code: 'MALFORMED'});
    assert.equal(reads, 0);
    assert.throws(() => check({definition, limits: {...limits, maxTokens: 10}}), {code: 'LIMIT_EXCEEDED'});
    const source = JSON.parse(await fs.readFile(new URL('./node_modules/@flancer32/pde-wire/resources/json-schema-2020-12/source.json', import.meta.url), 'utf8'));
    const {createHash} = await import('node:crypto');
    for (const entry of source.files) {
        const data = await fs.readFile(new URL('./' + entry.destination, import.meta.url));
        assert.equal(createHash('sha256').update(data).digest('hex'), entry.sha256);
    }
    const vectors = JSON.parse(await fs.readFile('definition-vectors.json', 'utf8'));
    const malformed = new Set(['missing-description', 'missing-input', 'empty-description', 'invalid-schema',
        'unsupported-dialect', 'unresolved-local-ref', 'nonobject-input', 'invalid-constraints']);
    for (const vector of vectors.cases) {
        const run = () => check({definition: vector.definition, limits: {maxBytes: 100000, maxTokens: 10000, maxDepth: 100}});
        if (malformed.has(vector.id)) assert.throws(run, {code: 'MALFORMED'});
        else assert.deepEqual(JSON.parse(JSON.stringify(run().definition)), vector.definition);
    }
    const makeDefinition = schema => ({format: 'urn:pde:definition:json-schema:1',
        document: {description: 'Read', input: {type: 'object', ...schema}, output: {type: 'array'},
            annotations: {resource: [[1, '雪'], {nested: true}]}}});
    for (const schema of [{$ref: '#/custom', custom: {type: 'string'}},
        {$ref: '#/examples/0', examples: [{type: 'string'}]},
        {$ref: '#/$defs/child/$defs/x', $defs: {child: {$id: 'child', $defs: {x: true}}}}]) {
        const source = makeDefinition(schema);
        const qualified = check({definition: source, limits: jsonLimits(source)});
        assert.equal(qualified.support, 'translator-required');
        assert.deepEqual(qualified.issues, ['REFERENCE_UNSUPPORTED']);
        assert.equal(JSON.stringify(qualified.definition), JSON.stringify(source));
        assert(Object.isFrozen(qualified.definition.document.annotations.resource[0]));
    }
    for (const schema of [{$ref: '#/properties/x', properties: {x: true}},
        {$defs: {child: {$id: 'child', $anchor: 'node', $ref: '#node'}}}]) {
        assert.equal(check({definition: makeDefinition(schema), limits}).support, 'baseline');
    }
    assert.throws(() => check({definition: makeDefinition({$ref: '#/default', default: 1}), limits}), {code: 'MALFORMED'});
    const huge = Array(0xffffffff);
    const ownKeys = Reflect.ownKeys;
    let enumerations = 0;
    try {
        Reflect.ownKeys = value => {
            if (value === huge) {enumerations++; assert.fail('oversized array enumerated');}
            return ownKeys(value);
        };
        assert.throws(() => check({definition: {format: 'urn:example:other', document: huge}, limits}), {code: 'LIMIT_EXCEEDED'});
        assert.equal(enumerations, 0);
    } finally {Reflect.ownKeys = ownKeys;}
    console.log('Installed Definition stabilization regressions passed');
    console.log(`Installed Definition consumer passed on ${process.version}`);
} finally {
    globalThis.fetch = previousFetch;
}

// Four unsigned payload kinds, exercised only through the independently installed package.
const decodeLogical = await container.get('Pde_Wire_Codec__decodeLogical$');
const encodeLogical = await container.get('Pde_Wire_Codec__encodeLogical$');
assert.equal(codec.decodeLogical, await container.get('Pde_Wire_Codec__decodeLogical'));
assert.equal(codec.encodeLogical, await container.get('Pde_Wire_Codec__encodeLogical'));
assert.notEqual(codec.decodeLogical, decodeLogical);
assert.notEqual(codec.encodeLogical, encodeLogical);
assert.deepEqual(codec.__deps__.decodeLogical, {raw: 'Pde_Wire_Internal_Raw$', logical: 'Pde_Wire_Internal_Logical$'});
assert.deepEqual(codec.__deps__.encodeLogical, {logical: 'Pde_Wire_Internal_Logical$', json: 'Pde_Wire_Internal_Json'});
const unsignedKinds = ['session.hello', 'session.challenge', 'session.confirm', 'trust.acceptance',
    'snapshot.revision', 'snapshot.publish', 'snapshot.accepted', 'invocation.request', 'invocation.result',
    'relationship.status', 'gate.observation', 'desk.observation'];
const logicalLimits = {...limits, maxTokens: 1000};
const encodeText = text => new TextEncoder().encode(text);
const logicalReject = (message, code = 'MALFORMED') => {
    assert.throws(() => encodeLogical({message, limits: logicalLimits}), {code});
    assert.throws(() => decodeLogical({bytes: encodeText(JSON.stringify(message)), limits: logicalLimits}), {code});
};
for (const kind of unsignedKinds) {
    const message = structuredClone(examples[kind]);
    const before = structuredClone(message);
    const exact = jsonLimits(message);
    const encoded = encodeLogical({message, limits: exact});
    const decoded = decodeLogical({bytes: encoded, limits: exact});
    assert.deepEqual(JSON.parse(JSON.stringify(decoded)), before);
    assert.deepEqual(message, before);
    assert(Object.isFrozen(decoded));
    for (const key of Object.keys(message)) if (message[key] && typeof message[key] === 'object') {
        assert(Object.isFrozen(decoded[key]));
        assert.notEqual(decoded[key], message[key]);
    }
    for (const key of Object.keys(exact)) if (exact[key] > 1) {
        const smaller = {...exact, [key]: exact[key] - 1};
        assert.throws(() => encodeLogical({message, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
        assert.throws(() => decodeLogical({bytes: encoded, limits: smaller}), {code: 'LIMIT_EXCEEDED'});
    }
    for (const key of Object.keys(message)) {
        if (['data', 'classification'].includes(key)) continue;
        const missing = {...message}; delete missing[key]; logicalReject(missing);
    }
    logicalReject({...message, extra: true});
    logicalReject({...message, gate: 'A'.repeat(42) + 'B'});
    logicalReject({...message, lv: 3}, 'UNSUPPORTED');
    logicalReject({...message, lv: -1}, 'UNSUPPORTED');
    encoded.fill(0); message.gate = 'changed';
    assert.deepEqual(JSON.parse(JSON.stringify(decoded)), before);
}
const hello = examples['session.hello'];
const dg = hello.gate;
for (const mode of ['new', 'continue', 'existing']) for (const establishment of [null, dg]) {
    for (const priorAuthorization of [null, dg]) for (const deskKey of [null, dg]) {
        const message = {...hello, mode, establishment, priorAuthorization, deskKey};
        const valid = mode === 'new' ? establishment !== null && priorAuthorization === null && deskKey === null :
            mode === 'continue' ? establishment !== null && deskKey !== null : establishment === null && priorAuthorization !== null && deskKey !== null;
        if (valid) assert.equal(decodeLogical({bytes: encodeLogical({message, limits: logicalLimits}), limits: logicalLimits}).mode, mode);
        else logicalReject(message);
    }
}
for (const seq of ['0', '1', '9007199254740993', '18446744073709551615']) {
    const message = {...examples['trust.acceptance'], seq, initialGrants: ['a', 'a0', 'a_', 'z']};
    const exact = jsonLimits(message);
    assert.equal(decodeLogical({bytes: encodeLogical({message, limits: exact}), limits: exact}).seq, seq);
}
for (const seq of ['01', '-1', '1e1', '1\n', '18446744073709551616', 1]) logicalReject({...examples['trust.acceptance'], seq});
for (const initialGrants of [['a', 'a'], ['z', 'a'], ['a_', 'a0'], ['A'], ['a\n']]) logicalReject({...examples['trust.acceptance'], initialGrants});
for (const [kind, key] of [['session.hello', 'gateKey'], ['session.challenge', 'deskKey']]) {
    for (const extra of ['d', 'kid', 'use', 'alg']) logicalReject({...examples[kind], [key]: {...examples[kind][key], [extra]: 'forbidden'}});
    let reads = 0;
    assert.throws(() => encodeLogical({message: {...examples[kind], [key]: {...examples[kind][key], get x() {reads++;}}}, limits: logicalLimits}), {code: 'MALFORMED'});
    assert.equal(reads, 0);
}
for (const [kind, key] of [['session.hello', 'g1Ms'], ['session.challenge', 'd2Ms'], ['session.challenge', 'd3Ms'], ['session.confirm', 'g4Ms']]) {
    for (const lexeme of ['1.00000000000000001', '1e-4000', '9007199254740991.1', '9007199254740993']) {
        const text = JSON.stringify(examples[kind]).replace(`"${key}":1000`, `"${key}":${lexeme}`);
        assert.throws(() => decodeLogical({bytes: encodeText(text), limits: logicalLimits}), {code: 'MALFORMED'});
    }
}
assert.throws(() => decodeLogical({bytes: encodeText(JSON.stringify(hello).replace('"lv":1', '"lv":1,"\\u006cv":1')), limits: logicalLimits}), {code: 'MALFORMED'});
for (const [kind, field] of [['invocation.request', 'arguments'], ['invocation.result', 'data']]) {
    const value = JSON.parse('{"__proto__":{"safe":true},"constructor":3,"lv":0.5,"timeoutMs":0.25,"snapshot":{"operations":[{"timeoutMs":0.75}]}}');
    value.ordered = [2, 1, null, '雪😀\n'];
    const message = {...examples[kind], [field]: value}; const exact = jsonLimits(message);
    const result = decodeLogical({bytes: encodeLogical({message, limits: exact}), limits: exact});
    assert.deepEqual(JSON.parse(JSON.stringify(result[field])), value);
    assert(Object.isFrozen(result[field].__proto__)); assert.notEqual(result[field], value);
    for (const key of Object.keys(exact)) assert.throws(() => encodeLogical({message, limits: {...exact, [key]: exact[key] - 1}}), {code: 'LIMIT_EXCEEDED'});
}
for (const [outcome, evidence, present, valid] of [
    ['execution-success', {origin: 'gate', reason: '', effects: 'none'}, false, false],
    ['execution-success', {origin: 'gate', reason: '', effects: 'none'}, true, true],
    ['not-executed', {origin: 'desk', reason: '', effects: 'none'}, false, true],
    ['not-executed', {origin: 'office', reason: '', effects: 'none'}, false, false],
    ['unknown-outcome', {origin: 'unknown', reason: '', effects: 'none'}, false, false],
    ['unknown-outcome', {origin: 'unknown', reason: '', effects: 'unknown'}, false, true],
    ['execution-error', {origin: 'gate', reason: '', effects: 'none'}, true, false],
    ['execution-error', {origin: 'desk', reason: '', effects: 'none'}, true, true],
]) {
    const message = {...examples['invocation.result'], outcome, evidence}; delete message.data;
    if (present) message.data = null;
    if (valid) assert.equal(decodeLogical({bytes: encodeLogical({message, limits: logicalLimits}), limits: logicalLimits}).outcome, outcome);
    else logicalReject(message);
}
const completeDefinition = {format: 'urn:pde:definition:json-schema:1', document: {
    description: 'Read', input: {type: 'object'}, output: {type: 'array'}, constraints: ['Second', 'First'],
    'x-unknown': {ordered: [2, 1], timeoutMs: 0.5}}};
const snapshotMessage = {...examples['snapshot.publish'], snapshot: {operations: [
    {code: 'a', definition: completeDefinition},
    {code: 'z', definition: {format: 'urn:example:native', document: [0.5, {lv: 0.25}]}, timeoutMs: 0},
]}};
const snapshotExact = jsonLimits(snapshotMessage);
const snapshotResult = decodeLogical({bytes: encodeLogical({message: snapshotMessage, limits: snapshotExact}), limits: snapshotExact});
assert.deepEqual(JSON.parse(JSON.stringify(snapshotResult)), snapshotMessage);
assert.equal(Object.hasOwn(snapshotResult.snapshot.operations[0], 'timeoutMs'), false);
logicalReject({...snapshotMessage, snapshot: {operations: [...snapshotMessage.snapshot.operations].reverse()}});
for (const lexeme of ['1.00000000000000001', '1e-4000', '9007199254740991.1', '9007199254740993']) {
    const text = JSON.stringify(snapshotMessage).replace('"timeoutMs":0}', `"timeou\\u0074Ms":${lexeme}}`);
    assert.throws(() => decodeLogical({bytes: encodeText(text), limits: logicalLimits}), {code: 'MALFORMED'});
}
let resourceReads = 0;
assert.throws(() => encodeLogical({message: {...examples['invocation.request'], arguments: {get secret() {resourceReads++;}}}, limits: logicalLimits}), {code: 'MALFORMED'});
assert.equal(resourceReads, 0);
logicalReject({kind: 'future.logical', lv: 1}, 'UNSUPPORTED');
console.log(`Installed complete twelve-kind Logical consumer passed on ${process.version}`);

// Original independent-audit failures must close in the actual npm artifact too.
const checkDefinition = await container.get('Pde_Wire_Codec__checkDefinition$');
const vocabulary = 'https://json-schema.org/draft/2020-12/vocab/validation';
for (const field of ['input', 'output']) for (const required of [true, false]) {
    const definition = {format: 'urn:pde:definition:json-schema:1', document: {
        description: 'Vocabulary placement', input: {type: 'object'},
        [field]: {type: 'object', properties: {x: {$vocabulary: {[vocabulary]: required}}}},
    }};
    assert.throws(() => checkDefinition({definition, limits: logicalLimits}),
        {code: 'MALFORMED', message: 'Wire Definition schema: MALFORMED'});
    const message = structuredClone(examples['snapshot.publish']);
    message.snapshot.operations = [{code: 'read', definition}];
    logicalReject(message);
    definition.document[field].properties.x.$id = 'embedded';
    assert.equal(checkDefinition({definition, limits: logicalLimits}).support, 'baseline');
    assert.deepEqual(JSON.parse(JSON.stringify(decodeLogical({
        bytes: encodeLogical({message, limits: logicalLimits}), limits: logicalLimits}))), message);
}
for (const product of [decode, decodeLogical]) {
    assert.throws(() => product({bytes: Object.create(Uint8Array.prototype), limits}), error => {
        assert.equal(Object.getPrototypeOf(error), Error.prototype);
        assert.equal(error.code, 'INVALID_INPUT');
        assert.equal(error.message, 'Wire raw JSON: INVALID_INPUT');
        assert.equal(Object.hasOwn(error, 'cause'), false);
        assert.deepEqual(Object.keys(error), ['code']);
        return true;
    });
}
const readme = await fs.readFile('node_modules/@flancer32/pde-wire/README.md', 'utf8');
for (const name of Object.keys(codec).filter(name => name !== '__deps__')) {
    assert(readme.includes(`Pde_Wire_Codec__${name}$`));
}
for (const dependency of ['ajv', 'ajv-formats']) assert(readme.includes('`' + dependency + '`'));
// Published README links remain usable without packaged context documents.
assert(!readme.includes('](ctx/'));
assert.match(readme, /https:\/\/github\.com\/flancer32\/pde-wire\/blob\/[a-f0-9]{40}\/ctx\//);
console.log(`Installed audit corrections passed on ${process.version}`);

const {default: WebCrypto, __deps__: cryptoDeps} = await import('@flancer32/pde-wire/crypto/webcrypto');
assert.deepEqual(Object.keys(await import('@flancer32/pde-wire/crypto/webcrypto')).sort(), ['__deps__', 'default']);
assert.equal(cryptoDeps.default.jose, 'npm:jose');
assert.equal(cryptoDeps.default.ed25519, 'npm:@noble/curves/ed25519.js__ed25519');
const cryptoContainer = await compose({appRoot: root, cryptoProvider: true});
assert.equal((await cryptoContainer.get('Pde_Wire_Runtime_WebCrypto')).default, WebCrypto);
assert.equal(await cryptoContainer.get('Pde_Wire_Api_WebCrypto'), globalThis.crypto);
const capability = await cryptoContainer.get('Pde_Wire_Api_Crypto$');
assert.equal(capability, await cryptoContainer.get('Pde_Wire_Runtime_WebCrypto$'));
const keys = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
assert.equal(keys.privateKey.extractable, false);
const exported = await crypto.subtle.exportKey('jwk', keys.publicKey);
const publicJwk = {kty: exported.kty, crv: exported.crv, x: exported.x};
const payloadBytes = new Uint8Array([0, 255, 128, 13, 10]);
const compact = await capability.signCompact({payloadBytes, protectedHeader: {alg: 'Ed25519', typ: 'pde+jws'},
    key: keys.privateKey, publicJwk});
assert.deepEqual(await capability.verifyCompact({compact, publicJwk}), payloadBytes);
assert.equal(Buffer.from(await capability.sha256({bytes: new TextEncoder().encode('abc')})).toString('hex'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
assert.equal(capability.randomBytes({length: 65537}).length, 65537);
const changedParts = compact.split('.');
const changedSignature = Buffer.from(changedParts[2], 'base64url');
changedSignature[0] ^= 1;
changedParts[2] = changedSignature.toString('base64url');
await assert.rejects(capability.verifyCompact({compact: changedParts.join('.'), publicJwk}), {code: 'SIGNATURE_INVALID'});
const installedJose = JSON.parse(await fs.readFile(new URL('./node_modules/jose/package.json', import.meta.url), 'utf8'));
assert.equal(installedJose.version, '6.2.13');
const otherKeys = await crypto.subtle.generateKey('Ed25519', false, ['sign', 'verify']);
const otherExport = await crypto.subtle.exportKey('jwk', otherKeys.publicKey);
const otherJwk = {kty: otherExport.kty, crv: otherExport.crv, x: otherExport.x};
await assert.rejects(capability.verifyCompact({compact, publicJwk: otherJwk}), {code: 'SIGNATURE_INVALID'});
await assert.rejects(capability.signCompact({payloadBytes, protectedHeader: {alg: 'Ed25519', typ: 'pde+jws'},
    key: keys.privateKey, publicJwk: otherJwk}), {code: 'INVALID_INPUT'});
const nativeVerify = crypto.subtle.verify;
try {
    crypto.subtle.verify = async () => { throw new Error('private provider details'); };
    for (const operation of [() => capability.verifyCompact({compact, publicJwk}),
        () => capability.signCompact({payloadBytes, protectedHeader: {alg: 'Ed25519', typ: 'pde+jws'}, key: keys.privateKey, publicJwk})]) {
        await assert.rejects(operation(), error => {
            assert.equal(error.code, 'PROVIDER_UNAVAILABLE');
            assert.equal(error.message, 'Wire crypto: PROVIDER_UNAVAILABLE');
            assert.equal(Object.hasOwn(error, 'cause'), false);
            return true;
        });
    }
} finally { crypto.subtle.verify = nativeVerify; }
console.log(`Installed Crypto consumer passed on ${process.version}; precise verification classification verified`);


const {default: Security} = await import('@flancer32/pde-wire/security');
assert.deepEqual(Object.keys(await import('@flancer32/pde-wire/security')).sort(), ['__deps__', 'default']);
assert.equal((await cryptoContainer.get('Pde_Wire_Security')).default, Security);
const security = await cryptoContainer.get('Pde_Wire_Security$');
assert.deepEqual(Object.keys(security).sort(), ['compactHash', 'deriveAuthorization', 'deriveSession', 'nonce', 'signLogical', 'snapshotDigest', 'thumbprint', 'verifySignature']);
const securityLimits = {maxBytes: 100000, maxDepth: 100, maxTokens: 10000};
const {createHash} = await import('node:crypto');
const compactHash = value => createHash('sha256').update(value).digest('base64url');
const signerKey = compactHash(JSON.stringify({crv: 'Ed25519', kty: 'OKP', x: publicJwk.x}));
const logical = {...examples['invocation.request'], gate: signerKey, arguments: {extension: [0.25, 'Ж😀', null]}};
const securityCompact = await security.signLogical({message: logical, key: keys.privateKey, publicJwk, limits: securityLimits});
const verifiedLogical = await security.verifySignature({compact: securityCompact, publicJwk, limits: securityLimits});
assert.equal(verifiedLogical.compact, securityCompact);
assert.equal(verifiedLogical.messageHash, compactHash(securityCompact));
assert.equal(verifiedLogical.signerKey, signerKey);
assert.deepEqual(verifiedLogical.header, {alg: 'Ed25519', typ: 'pde+jws', kid: signerKey});
assert.deepEqual(JSON.parse(JSON.stringify(verifiedLogical.message)), logical);
assert.deepEqual(verifiedLogical.payloadBytes, new Uint8Array(Buffer.from(securityCompact.split('.')[1], 'base64url')));
assert(Object.isFrozen(verifiedLogical)); assert(Object.isFrozen(verifiedLogical.message.arguments.extension));
verifiedLogical.payloadBytes.fill(0);
assert.equal((await security.verifySignature({compact: securityCompact, publicJwk, limits: securityLimits})).messageHash, compactHash(securityCompact));
const signedMalformed = await capability.signCompact({payloadBytes: new TextEncoder().encode('{"lv":1,"lv":1}'),
    protectedHeader: {alg: 'Ed25519', typ: 'pde+jws', kid: signerKey}, key: keys.privateKey, publicJwk});
await assert.rejects(security.verifySignature({compact: signedMalformed, publicJwk, limits: securityLimits}), {code: 'MALFORMED'});
const altered = securityCompact.split('.'); const signature = Buffer.from(altered[2], 'base64url'); signature[0] ^= 1; altered[2] = signature.toString('base64url');
await assert.rejects(security.verifySignature({compact: altered.join('.'), publicJwk, limits: securityLimits}), {code: 'SIGNATURE_INVALID'});
const frozenVectors = JSON.parse(await fs.readFile('vectors.json', 'utf8'));
const identityJwk = {kty: 'OKP', crv: 'Ed25519', x: Buffer.from('01' + '00'.repeat(31), 'hex').toString('base64url')};
const identityThumbprint = await security.thumbprint({publicJwk: identityJwk});
for (const g1Ms of [1000, 2000]) {
    const message = {...frozenVectors.records.find(record => record.name === 'hello').payload,
        gate: identityThumbprint, gateKey: identityJwk, g1Ms};
    const compact = [Buffer.from(JSON.stringify({alg: 'Ed25519', typ: 'pde+jws', kid: identityThumbprint})).toString('base64url'),
        Buffer.from(JSON.stringify(message)).toString('base64url'), Buffer.from('01' + '00'.repeat(63), 'hex').toString('base64url')].join('.');
    await assert.rejects(capability.verifyCompact({compact, publicJwk: identityJwk}), {code: 'INVALID_INPUT'});
    await assert.rejects(security.verifySignature({compact, publicJwk: identityJwk, limits: securityLimits}), {code: 'INVALID_INPUT'});
}
console.log(`Installed C1 weak-key regressions passed on ${process.version}`);
for (const record of frozenVectors.records) {
    const result = await security.verifySignature({compact: record.compact, publicJwk: frozenVectors.keys[record.signer].jwk, limits: securityLimits});
    assert.equal(result.messageHash, record.sha256); assert.equal(result.signerKey, frozenVectors.keys[record.signer].thumbprint);
    assert.deepEqual(JSON.parse(JSON.stringify(result.message)), record.payload);
}
for (const record of frozenVectors.negatives) {
    const code = record.name === 'invalid-signature' ? 'SIGNATURE_INVALID' : record.name === 'deprecated-algorithm' ? 'UNSUPPORTED' : 'MALFORMED';
    await assert.rejects(security.verifySignature({compact: record.compact, publicJwk: frozenVectors.keys.gate.jwk, limits: securityLimits}), {code});
}
console.log(`Installed Security consumer passed on ${process.version}; 14 frozen positives and 8 negatives checked`);

const jcsDependency = JSON.parse(await fs.readFile(new URL('./node_modules/canonicalize/package.json', import.meta.url), 'utf8'));
assert.equal(jcsDependency.version, '5.1.0'); assert.equal(jcsDependency.license, 'Apache-2.0');
const jcs = await cryptoContainer.get('npm:canonicalize__default');
for (const fixture of frozenVectors.jcsCases) {assert.equal(jcs(fixture.value), fixture.canonical); assert.equal(compactHash(fixture.canonical), fixture.sha256);}
for (const signer of ['gate', 'desk']) assert.equal(await security.thumbprint({publicJwk: frozenVectors.keys[signer].jwk}), frozenVectors.keys[signer].thumbprint);
const fixtureRecord = name => frozenVectors.records.find(record => record.name === name);
assert.equal(await security.compactHash({compact: fixtureRecord('hello').compact, limits: securityLimits}), frozenVectors.derived.hashes.helloHash);
assert.equal(await security.compactHash({compact: frozenVectors.negatives.find(record => record.name === 'invalid-signature').compact, limits: securityLimits}),
    compactHash(frozenVectors.negatives.find(record => record.name === 'invalid-signature').compact));
const sessionInput = {hello: fixtureRecord('hello').compact, challenge: fixtureRecord('challenge').compact,
    confirm: fixtureRecord('confirm').compact, gateKey: frozenVectors.keys.gate.jwk, deskKey: frozenVectors.keys.desk.jwk, limits: securityLimits};
const derivedSession = await security.deriveSession(sessionInput);
assert.equal(derivedSession.session, frozenVectors.derived.session); assert(Object.isFrozen(derivedSession)); assert(Object.isFrozen(derivedSession.readings));
await assert.rejects(security.deriveSession({...sessionInput, confirm: fixtureRecord('continue.confirm').compact}), {code: 'CONTEXT_MISMATCH'});
const {approvalHash: fixtureApproval, ...authorizationBinding} = frozenVectors.derived.authorizationInput;
const authorizationInput = {...authorizationBinding, initialGrants: fixtureRecord('acceptance').payload.initialGrants};
const derivedAuthorization = await security.deriveAuthorization(authorizationInput);
assert.deepEqual(derivedAuthorization, {approvalHash: fixtureApproval, authorization: frozenVectors.derived.authorization});
assert(Object.isFrozen(derivedAuthorization));
await assert.rejects(security.deriveAuthorization({...authorizationInput, initialGrants: ['z', 'a']}), {code: 'MALFORMED'});
const snapshotInput = fixtureRecord('snapshot').payload.snapshot;
const digestResult = await security.snapshotDigest({snapshot: snapshotInput, limits: securityLimits});
assert.equal(digestResult.contentHash, frozenVectors.derived.contentHash); assert(Object.isFrozen(digestResult));
assert.equal(new TextDecoder().decode(digestResult.canonicalBytes), jcs(snapshotInput));
digestResult.canonicalBytes.fill(0);
assert.equal((await security.snapshotDigest({snapshot: snapshotInput, limits: securityLimits})).contentHash, frozenVectors.derived.contentHash);
await assert.rejects(security.snapshotDigest({snapshot: {...snapshotInput, extra: true}, limits: securityLimits}), {code: 'MALFORMED'});
const nonce1 = await security.nonce(), nonce2 = await security.nonce(); assert.notEqual(nonce1, nonce2);
assert.equal(Buffer.from(nonce1, 'base64url').length, 32); assert.match(nonce1, /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/);
console.log(`Installed S3 derivations passed on ${process.version}; canonicalize 5.1.0, exact JCS/session/authorization/Snapshot fixtures`);

// The installed package supplies Direct exports; no producer or collaborator lookup.
const directRules = await container.get('Pde_Wire_Rules');
assert.deepEqual(Object.keys(rules).sort(), ['advanceReplay', 'allocateSequence', 'checkCommunicationContext', 'checkHandshakeContext', 'checkResult', 'checkSessionContext', 'compareSnapshot', 'deskTime', 'officeTime']);
assert.equal(directRules, rules);
assert.equal(await container.get('Pde_Wire_Rules__advanceReplay'), rules.advanceReplay);
assert.equal(await container.get('Pde_Wire_Rules__allocateSequence'), rules.allocateSequence);
let replay = {top: -1n, bitmap: 0n};
for (const [sequence, bitmap] of [['2', 1n], ['0', 5n], ['1', 7n]]) {
    const before = {...replay}, supplied = replay;
    replay = rules.advanceReplay({state: supplied, sequence});
    assert.deepEqual(supplied, before); assert.notEqual(replay, supplied);
    assert(Object.isFrozen(replay)); assert.deepEqual(replay, {top: 2n, bitmap});
}
assert.throws(() => rules.advanceReplay({state: replay, sequence: '1'}), {code: 'REPLAY_REJECTED'});
assert.deepEqual(replay, {top: 2n, bitmap: 7n});
const top257 = rules.advanceReplay({state: {top: -1n, bitmap: 0n}, sequence: '257'});
assert.deepEqual(top257, {top: 257n, bitmap: 1n});
const boundary = rules.advanceReplay({state: top257, sequence: '2'});
assert.deepEqual(boundary, {top: 257n, bitmap: (1n << 255n) | 1n});
for (const sequence of ['1', '0']) assert.throws(() => rules.advanceReplay({state: boundary, sequence}), {code: 'REPLAY_REJECTED'});
const near = rules.advanceReplay({state: boundary, sequence: '256'});
assert.deepEqual(near, {top: 257n, bitmap: (1n << 255n) | 3n});
assert.throws(() => rules.advanceReplay({state: near, sequence: '256'}), {code: 'REPLAY_REJECTED'});
assert.deepEqual(top257, {top: 257n, bitmap: 1n}); assert(Object.isFrozen(boundary));
const maxCounter = (1n << 64n) - 1n, allocator = {next: maxCounter};
const last = rules.allocateSequence({state: allocator});
assert.deepEqual(last, {sequence: '18446744073709551615', state: {next: null}});
assert(Object.isFrozen(last)); assert(Object.isFrozen(last.state));
assert.notEqual(last.state, allocator); assert.deepEqual(allocator, {next: maxCounter});
assert.throws(() => rules.allocateSequence({state: last.state}), {code: 'SEQUENCE_EXHAUSTED'});
assert.deepEqual(last.state, {next: null});
assert.deepEqual(rules.advanceReplay({state: {top: 0n, bitmap: 1n}, sequence: maxCounter.toString()}),
    {top: maxCounter, bitmap: 1n});
console.log(`Installed S4 Rules passed on ${process.version}`);


{
// Installed-package context checks; fixtures and host snapshots live only in this consumer.
const {handshakeInput, sessionInput, sessionCases, otherDigest, otherUuid} = await import('./ContextFixtures.mjs');
assert.equal(await container.get('Pde_Wire_Rules__checkHandshakeContext'), rules.checkHandshakeContext);
assert.equal(await container.get('Pde_Wire_Rules__checkSessionContext'), rules.checkSessionContext);
for (const source of frozenVectors.records.filter(item => /^(?:(?:continue|existing)\.)?(?:hello|challenge|confirm|acceptance)$/.test(item.name))) {
    const record = await security.verifySignature({compact: source.compact, publicJwk: frozenVectors.keys[source.signer].jwk, limits: securityLimits});
    const input = handshakeInput(frozenVectors, source.name, record), before = structuredClone(input);
    const result = rules.checkHandshakeContext(input);
    assert.deepEqual(result, {signer: source.signer, domain: input.pending.phase === 'acceptance' ? 'protocol' : null});
    assert(Object.isFrozen(result)); assert.deepEqual(structuredClone(input), before);
    assert.throws(() => rules.checkHandshakeContext({...input, delivery: {...input.delivery, office: otherUuid}}), {code: 'CONTEXT_MISMATCH'});
    assert.throws(() => rules.checkHandshakeContext({...input, pending: null}), {code: 'INVALID_INPUT'});
}
for (const [, message, signer] of sessionCases(frozenVectors)) {
    const key = await crypto.subtle.importKey('jwk', {...frozenVectors.keys[signer].jwk,
        d: Buffer.from(frozenVectors.keys[signer].seedHex, 'hex').toString('base64url')}, 'Ed25519', false, ['sign']);
    const compact = await security.signLogical({message, key, publicJwk: frozenVectors.keys[signer].jwk, limits: securityLimits});
    const record = await security.verifySignature({compact, publicJwk: frozenVectors.keys[signer].jwk, limits: securityLimits});
    const input = sessionInput(frozenVectors, message, signer, record), before = structuredClone(input);
    const result = rules.checkSessionContext(input);
    assert.deepEqual(result, {signer, domain: message.kind.endsWith('.observation') ? 'observation' : 'protocol'});
    assert(Object.isFrozen(result)); assert.deepEqual(structuredClone(input), before);
    assert.throws(() => rules.checkSessionContext({...input, session: {...input.session, session: otherDigest}}), {code: 'CONTEXT_MISMATCH'});
    if (Object.keys(input.session.expected).length) {
        assert.throws(() => rules.checkSessionContext({...input, session: {...input.session, expected: {}}}), {code: 'INVALID_INPUT'});
    }
}
console.log(`Installed S5.1 context checks passed on ${process.version}`);
}

{
const {communicationCases, resultInput, officeResultInput, deskResultMessage, changedDigest, changedUuid} = await import('./EvidenceFixtures.mjs');
assert.equal(await container.get('Pde_Wire_Rules__checkCommunicationContext'), rules.checkCommunicationContext);
assert.equal(await container.get('Pde_Wire_Rules__checkResult'), rules.checkResult);
const samples = JSON.parse(await fs.readFile(new URL('./examples.json', import.meta.url), 'utf8'));
for (const [kind, input] of communicationCases(samples)) {
    const bytes = new TextEncoder().encode(JSON.stringify(input.message));
    const message = decode({bytes, limits: securityLimits});
    assert.equal(rules.checkCommunicationContext({message, context: input.context}), undefined);
    assert.throws(() => rules.checkCommunicationContext({message, context: {...input.context,
        expectedKind: kind === 'communication.unsupported' ? 'office.registry' : 'communication.unsupported'}}), {code: 'CONTEXT_MISMATCH'});
    assert.throws(() => rules.checkCommunicationContext({message, context: {...input.context, expected: null}}), {code: 'INVALID_INPUT'});
}
const key = await crypto.subtle.importKey('jwk', {...frozenVectors.keys.desk.jwk,
    d: Buffer.from(frozenVectors.keys.desk.seedHex, 'hex').toString('base64url')}, 'Ed25519', false, ['sign']);
const compact = await security.signLogical({message: deskResultMessage(frozenVectors), key, publicJwk: frozenVectors.keys.desk.jwk, limits: securityLimits});
const record = await security.verifySignature({compact, publicJwk: frozenVectors.keys.desk.jwk, limits: securityLimits});
const desk = resultInput(frozenVectors, record);
assert.equal(rules.checkResult(desk).domain, 'protocol');
assert.equal(rules.checkResult(desk).message, record.message);
assert.throws(() => rules.checkResult({...desk, attempt: {...desk.attempt, requestHash: changedDigest}}), {code: 'CONTEXT_MISMATCH'});
assert.throws(() => rules.checkResult({...desk, attempt: {...desk.attempt, invocation: changedUuid}}), {code: 'CONTEXT_MISMATCH'});
const office = officeResultInput(frozenVectors);
office.result.message = decode({bytes: new TextEncoder().encode(JSON.stringify(office.result.message)), limits: securityLimits});
assert.deepEqual(rules.checkResult(office), {message: office.result.message, signer: null, domain: null});
assert.throws(() => rules.checkResult({...office, delivery: {...office.delivery, office: changedUuid}}), {code: 'CONTEXT_MISMATCH'});
const reconnect = structuredClone(office);
reconnect.delivery.connection = changedDigest; reconnect.delivery.association = {kind: 'reattached', originalConnection: office.attempt.connection};
reconnect.result.connection = changedDigest; reconnect.result.message.connection = changedDigest;
assert.equal(rules.checkResult(reconnect).domain, null);
reconnect.delivery.association = {kind: 'original'};
assert.throws(() => rules.checkResult(reconnect), {code: 'CONTEXT_MISMATCH'});
console.log(`Installed S5.2 context evidence passed on ${process.version}`);
}

assert.equal(await container.get('Pde_Wire_Rules__compareSnapshot'), rules.compareSnapshot);
const installedSnapshot = structuredClone(snapshotInput);
const installedDigest = await security.snapshotDigest({snapshot: installedSnapshot, limits: securityLimits});
const installedPublication = {kind: 'publication', revision: '9', snapshot: installedSnapshot, ...installedDigest};
const installedAccepted = {revision: '9', snapshot: installedSnapshot, ...installedDigest};
const installedProposal = rules.compareSnapshot({accepted: null, incoming: installedPublication});
assert.deepEqual(installedProposal, {action: 'apply', removedCodes: []});
assert(Object.isFrozen(installedProposal)); assert(Object.isFrozen(installedProposal.removedCodes));
assert.deepEqual(rules.compareSnapshot({accepted: installedAccepted, incoming: installedPublication}), {action: 'duplicate', removedCodes: []});
const emptySnapshot = {operations: []};
const emptyDigest = await security.snapshotDigest({snapshot: emptySnapshot, limits: securityLimits});
assert.deepEqual(rules.compareSnapshot({accepted: installedAccepted, incoming: {kind: 'publication', revision: '10', snapshot: emptySnapshot, ...emptyDigest}}),
    {action: 'apply', removedCodes: installedSnapshot.operations.map(item => item.code)});
for (const [revision, action] of [['10', 'request-publication'], ['9', 'equal']]) {
    assert.deepEqual(rules.compareSnapshot({accepted: installedAccepted, incoming: {kind: 'current-report', revision, contentHash: installedDigest.contentHash}}), {action, removedCodes: []});
}
assert.throws(() => rules.compareSnapshot({accepted: installedAccepted, incoming: {kind: 'current-report', revision: '8', contentHash: installedDigest.contentHash}}), {code: 'CONTENT_CONFLICT'});
const collisionBytes = new Uint8Array(installedDigest.canonicalBytes); collisionBytes[0] ^= 1;
assert.throws(() => rules.compareSnapshot({accepted: installedAccepted, incoming: {...installedPublication, canonicalBytes: collisionBytes}}), {code: 'CONTENT_CONFLICT'});
assert.throws(() => rules.compareSnapshot({accepted: null, incoming: {...installedPublication, revision: '01'}}), {code: 'INVALID_INPUT'});
assert.throws(() => rules.compareSnapshot({accepted: null, incoming: {...installedPublication, canonicalBytes: new Uint8Array(new SharedArrayBuffer(2))}}), {code: 'INVALID_INPUT'});
assert.deepEqual(rules.compareSnapshot({accepted: installedAccepted, incoming: {...installedPublication, revision: '8'}}), {action: 'ignore-older', removedCodes: []});
assert.deepEqual(rules.compareSnapshot({accepted: null, incoming: {kind: 'current-report', revision: '9', contentHash: installedDigest.contentHash}}), {action: 'request-publication', removedCodes: []});
console.log(`Installed S6.1 Snapshot comparison passed on ${process.version}; nine Direct exports, digest bytes and pure removal proposals`);

assert.equal(await container.get('Pde_Wire_Rules__deskTime'), rules.deskTime);
assert.equal(await container.get('Pde_Wire_Rules__officeTime'), rules.officeTime);
const deskTiming = {readings: {g1Ms: 1000, d2Ms: 750, d3Ms: 752, g4Ms: 1008, deskEpoch: 'desk'},
    bounds: {rate: {numerator: 200n, denominator: 1000000n}, epsilonMs: 2, epsilonNowMs: 1},
    sample: {epoch: 'desk', ms: 1748, continuous: true}, startMs: 1010, timeoutMs: 1000};
assert.deepEqual(rules.deskTime(deskTiming), {withinBudget: true, gateUpperMs: 2009, gateLimitMs: 2010});
assert(Object.isFrozen(rules.deskTime(deskTiming)));
deskTiming.sample.ms = 1749;
assert.deepEqual(rules.deskTime(deskTiming), {withinBudget: false, gateUpperMs: 2010, gateLimitMs: 2010});
deskTiming.sample.continuous = false;
assert.throws(() => rules.deskTime(deskTiming), {code: 'TIME_UNSAFE', message: 'Wire rules: TIME_UNSAFE'});
for (const evidence of [{kind: 'prepared', epoch: 'office', oReadyMs: 1000, gateMs: 1400},
    {kind: 'confirm', epoch: 'office', o3Ms: 1000, g4Ms: 1400}]) {
    const input = {evidence, bounds: {rate: {numerator: 200n, denominator: 1000000n}, epsilonMs: 2},
        sample: {epoch: 'office', ms: 1200, continuous: true}, startMs: 1400, timeoutMs: 204};
    const result = rules.officeTime(input); assert(Object.isFrozen(result));
    assert.deepEqual(result, {withinBudget: true, gateUpperMs: 1603, gateLimitMs: 1604});
    input.timeoutMs = 203;
    assert.deepEqual(rules.officeTime(input), {withinBudget: false, gateUpperMs: 1603, gateLimitMs: 1603});
    input.sample.epoch = 'other'; assert.throws(() => rules.officeTime(input), {code: 'TIME_UNSAFE'});
    input.sample.epoch = 'office'; input.bounds.rate.denominator = 0n;
    assert.throws(() => rules.officeTime(input), {code: 'INVALID_INPUT'});
}
console.log(`Installed S6.2 time rules passed on ${process.version}`);

const {wireAssets} = await import("@flancer32/pde-wire/delivery/browser-assets");
const delivered = await wireAssets();
assert.ok(delivered.has("/vendor/Codec.mjs"));
assert.equal(delivered.has("/vendor/NotAllowed.mjs"), false);
