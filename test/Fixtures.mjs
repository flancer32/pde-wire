import fs from 'node:fs/promises';
export const examples = JSON.parse(await fs.readFile(new URL('./fixtures/wire-v1/examples.json', import.meta.url), 'utf8'));
export const channelKinds = ['channel.hello', 'channel.ready', 'channel.identity.query', 'channel.identity', 'channel.key'];
export const officeKinds = ['office.connected', 'office.attach', 'office.attached', 'office.registry.query',
    'office.registry', 'office.signout', 'office.signedout'];
export const transitKinds = ['gate.transit', 'office.transit', 'channel.transit'];
export const preparationKinds = ['gate.prepare', 'office.prepared', 'gate.prepared'];
export const kinds = [...channelKinds, ...officeKinds, ...transitKinds, ...preparationKinds, 'office.not-forwarded', 'office.observation',
    'communication.unsupported', 'admin.request', 'admin.evidence'];
export const mount = Object.freeze({desk: 'abcdef01-abcd-7abc-8abc-0123456789ab',
    origin: 'https://desk.example:8443', office: 'abcdef01-abcd-1abc-9abc-0123456789ab',
    officeCode: 'home_office', mountCode: 'personal_desk'});
export const registry = (mounts = []) => ({...examples['office.registry'], mounts});
// Independent JSON lexical count for the ordinary serialized test data, not a
// copy of production's finite-shape formula. Strings/escapes are single tokens.
export const jsonLimits = message => {
    const text = JSON.stringify(message);
    const lexemes = text.match(/"(?:[^"\\]|\\.)*"|[{}\[\]:,]|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g);
    let depth = 0, maxDepth = 0;
    for (const token of lexemes) {
        if (token === '{' || token === '[') maxDepth = Math.max(maxDepth, ++depth);
        if (token === '}' || token === ']') depth--;
    }
    return {maxBytes: new TextEncoder().encode(text).length, maxDepth, maxTokens: lexemes.length};
};
export const limits = Object.freeze({maxBytes: 10000, maxDepth: 10, maxTokens: 1000});
export const bytes = text => new TextEncoder().encode(text);
export const digest = 'A'.repeat(43);

export const finalValid = () => {
    const output = [];
    for (const [kind, key] of [['office.not-forwarded', 'reason'], ['office.observation', 'stage'], ['admin.evidence', 'reason']]) {
        for (const text of ['', '雪😀é', 'e\u0301', 'é', '\"\\\b\t\n\f\r\u0000\u001f\u2028\u2029']) {
            output.push({...examples[kind], [key]: text});
        }
    }
    for (const certainty of ['confirmed', 'inferred', 'unknown', 'contradictory']) output.push({...examples['office.observation'], certainty});
    for (const layer of ['communication', 'logical']) output.push({...examples['communication.unsupported'], layer, supported: [1]});
    for (const operation of ['remove-gate', 'remove-desk', 'reassociate', 'set-grants']) {
        output.push({...examples['admin.request'], operation, ...(operation === 'reassociate' ? {targetOffice: mount.office} :
            operation === 'set-grants' ? {grants: []} : {})});
        for (const result of ['applied', 'rejected', 'unknown']) output.push({...examples['admin.evidence'], operation, result,
            endpoint: ['remove-gate', 'reassociate'].includes(operation) ? 'gate' : 'desk'});
    }
    for (const grants of [[], ['a'], ['z', 'a', 'a_0', 'a'.repeat(32)], ['abc', 'abc_']]) {
        output.push({...examples['admin.request'], operation: 'set-grants', grants});
    }
    return output;
};
export const finalInvalid = () => {
    const output = [];
    const admin = examples['admin.request'];
    for (const operation of ['remove-gate', 'remove-desk', 'reassociate', 'set-grants']) {
        for (const target of [false, true]) for (const grants of [false, true]) {
            if (target === (operation === 'reassociate') && grants === (operation === 'set-grants')) continue;
            output.push({...admin, operation, ...(target ? {targetOffice: mount.office} : {}), ...(grants ? {grants: []} : {})});
        }
    }
    for (const targetOffice of [null, 1, '', mount.office.toUpperCase(), mount.office + '\n']) {
        output.push({...admin, operation: 'reassociate', targetOffice});
    }
    for (const grants of [null, 1, 'a', {}, ['a', 'a'], ['A'], ['abc', 'ABC'], [''], ['1a'], ['a-b'], ['a\n'], ['雪'], ['a'.repeat(33)], [1], [null], [[]]]) {
        output.push({...admin, operation: 'set-grants', grants});
    }
    for (const supported of [[], [1, 2], [2], ['1'], 1, null, {}, [1, 1], [true]]) {
        output.push({...examples['communication.unsupported'], supported});
    }
    for (const [kind, fields] of [
        ['office.not-forwarded', {reason: [null, 1], requestHash: [digest + '=', digest.slice(0, -1) + 'B']}],
        ['office.observation', {stage: [null, 1], certainty: ['', 'Confirmed', 'certain', 1]}],
        ['communication.unsupported', {layer: ['', 'Logical', 'future', 1]}],
        ['admin.request', {operation: ['', 'remove', 'SET-GRANTS', 1], action: [digest + '='], expectedAuthorization: [digest.slice(0, -1) + 'B']}],
        ['admin.evidence', {endpoint: ['', 'office', 1], operation: ['', 'remove', 1], result: ['', 'success', 'Applied', 1], reason: [null, 1], action: [digest + '='], authorization: [digest.slice(0, -1) + 'B']}],
    ]) for (const [key, values] of Object.entries(fields)) for (const value of values) output.push({...examples[kind], [key]: value});
    for (const operation of ['remove-gate', 'remove-desk', 'reassociate', 'set-grants']) output.push({...examples['admin.evidence'], operation,
        endpoint: ['remove-gate', 'reassociate'].includes(operation) ? 'desk' : 'gate'});
    return output;
};
