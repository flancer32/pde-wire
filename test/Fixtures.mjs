import fs from 'node:fs/promises';
export const examples = JSON.parse(await fs.readFile(new URL('./fixtures/wire-v1/examples.json', import.meta.url), 'utf8'));
export const channelKinds = ['channel.hello', 'channel.ready', 'channel.identity.query', 'channel.identity'];
export const officeKinds = ['office.connected', 'office.attach', 'office.attached', 'office.registry.query',
    'office.registry', 'office.signout', 'office.signedout'];
export const transitKinds = ['gate.transit', 'office.transit', 'channel.transit'];
export const preparationKinds = ['gate.prepare', 'office.prepared', 'gate.prepared'];
export const kinds = [...channelKinds, ...officeKinds, ...transitKinds, ...preparationKinds];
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
