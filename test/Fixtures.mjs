import fs from 'node:fs/promises';
export const examples = JSON.parse(await fs.readFile(new URL('./fixtures/wire-v1/examples.json', import.meta.url), 'utf8'));
export const kinds = ['channel.hello', 'channel.ready', 'channel.identity.query', 'channel.identity'];
export const limits = Object.freeze({maxBytes: 10000, maxDepth: 10, maxTokens: 1000});
export const bytes = text => new TextEncoder().encode(text);
export const digest = 'A'.repeat(43);
