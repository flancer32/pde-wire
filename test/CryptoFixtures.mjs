import fs from 'node:fs/promises';
export const vectors = JSON.parse(await fs.readFile(new URL('./fixtures/wire-v1/vectors.json', import.meta.url), 'utf8'));
export function publicJwk(signer) { return vectors.keys[signer].jwk; }
export async function signingKey(signer) {
    // Public deterministic fixtures only. Never export a production private key.
    return crypto.subtle.importKey('jwk', {...publicJwk(signer),
        d: Buffer.from(vectors.keys[signer].seedHex, 'hex').toString('base64url')},
    'Ed25519', false, ['sign']);
}
