// A1 finding reproducers; synthetic fixture data only. No host authority or Resource effects.
// Run from the pde-wire root with either audited Node binary.
import {compose} from '../../../test/Composition.mjs';
import {vectors, publicJwk, signingKey} from '../../../test/CryptoFixtures.mjs';
import {sessionCases, sessionInput} from '../../../test/ContextFixtures.mjs';

const c = await compose({cryptoProvider: true});
const security = await c.get('Pde_Wire_Security$');
const rules = await c.get('Pde_Wire_Rules');
const limits = {maxBytes: 100000, maxDepth: 100, maxTokens: 10000};

// A1-01: no private key is used. A and R are the identity encoding; S is zero.
const point = new Uint8Array(32); point[0] = 1;
const identityKey = {kty: 'OKP', crv: 'Ed25519', x: Buffer.from(point).toString('base64url')};
const gate = await security.thumbprint({publicJwk: identityKey});
const header = {alg: 'Ed25519', typ: 'pde+jws', kid: gate};
const signature = new Uint8Array(64); signature[0] = 1;
for (const g1Ms of [1000, 2000]) {
    const message = {...vectors.records.find(item => item.name === 'hello').payload,
        gate, gateKey: identityKey, g1Ms};
    const compact = [Buffer.from(JSON.stringify(header)).toString('base64url'),
        Buffer.from(JSON.stringify(message)).toString('base64url'),
        Buffer.from(signature).toString('base64url')].join('.');
    let actual;
    try { await security.verifySignature({compact, publicJwk: identityKey, limits}); actual = 'ACCEPTED'; }
    catch (error) { actual = error.code; }
    console.log(JSON.stringify({finding: 'A1-01', node: process.version, g1Ms,
        expected: 'reject weak-key signature or unsupported provider', actual}));
}

// Review control, not a confirmed defect: the explicit post-Acceptance Desk initial policy starts at 1.
// Messages are actually signed and verified by the real collaborating graph.
for (const sessionMode of ['new', 'continue', 'existing']) {
    for (const signer of ['gate', 'desk']) for (const seq of ['0', '1']) {
        const message = {...sessionCases(vectors).find(([kind]) => kind === `${signer}.observation`)[1], seq};
        const compact = await security.signLogical({message, key: await signingKey(signer),
            publicJwk: publicJwk(signer), limits});
        const record = await security.verifySignature({compact, publicJwk: publicJwk(signer), limits});
        const input = sessionInput(vectors, message, signer, record);
        input.session.sessionMode = sessionMode;
        let actual;
        try { actual = rules.checkSessionContext(input); }
        catch (error) { actual = error.code; }
        console.log(JSON.stringify({review: 'Desk observation initial sequence policy', node: process.version, sessionMode, signer, seq,
            expected: signer === 'desk' && sessionMode !== 'existing' && seq === '0' ?
                'CONTEXT_MISMATCH' : {signer, domain: 'observation'}, actual}));
    }
}
