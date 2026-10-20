// Test host snapshots only. These builders do not discover or establish authority.
export const office = '33333333-3333-4333-8333-333333333333';
export const otherDigest = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
export const otherUuid = '99999999-9999-4999-8999-999999999999';
export function handshakeInput(vectors, name, authenticated) {
    const prefix = name.startsWith('continue.') ? 'continue.' : name.startsWith('existing.') ? 'existing.' : '';
    const source = vectors.records.find(item => item.name === name);
    const hello = vectors.records.find(item => item.name === `${prefix}hello`);
    const acceptance = vectors.records.find(item => item.name === `${prefix}acceptance`) ?? vectors.records.find(item => item.name === 'acceptance');
    const phase = name.split('.').at(-1);
    const message = structuredClone(source.payload);
    const {gate, account, desk, attempt, mode: handshakeMode, establishment, priorAuthorization} = hello.payload;
    const transcript = {};
    if (phase !== 'hello') transcript.helloHash = hello.sha256;
    if (phase === 'confirm' || phase === 'acceptance') transcript.challengeHash = vectors.records.find(item => item.name === `${prefix}challenge`).sha256;
    if (phase === 'acceptance') {
        transcript.confirmHash = vectors.records.find(item => item.name === `${prefix}confirm`).sha256;
        transcript.session = acceptance.payload.session;
    }
    const gateKey = vectors.keys.gate.thumbprint, deskKey = vectors.keys.desk.thumbprint;
    const approval = {establishment, priorAuthorization};
    if (phase === 'acceptance') Object.assign(approval, {gate, account, desk, gateKey, deskKey,
        authorizationNonce: acceptance.payload.authorizationNonce, initialGrants: [...acceptance.payload.initialGrants],
        approvalHash: acceptance.payload.approvalHash, authorization: acceptance.payload.authorization});
    const signer = source.signer;
    return {record: authenticated ?? verified(source, vectors),
        pending: {phase, handshakeMode, signer, gate, account, desk, office, gateKey,
            deskKey: handshakeMode === 'new' && phase === 'hello' ? null : deskKey, attempt, transcript, approval},
        delivery: {account, office, desk}};
}
export function verified(source, vectors) {
    return {compact: source.compact, header: {alg: 'Ed25519', typ: 'pde+jws', kid: vectors.keys[source.signer].thumbprint},
        message: structuredClone(source.payload), payloadBytes: new Uint8Array(), messageHash: source.sha256,
        signerKey: vectors.keys[source.signer].thumbprint};
}
export function sessionInput(vectors, message, signer, authenticated) {
    const {gate, account, desk, authorization, session} = vectors.records.find(item => item.name === 'request').payload;
    const expected = message.kind === 'snapshot.revision' ? {check: message.check, view: message.view} :
        message.kind === 'snapshot.accepted' ? {revision: message.revision, contentHash: message.contentHash} :
        message.kind === 'relationship.status' ? {check: message.check, signer} : {};
    return {record: authenticated ?? verified({payload: message, signer, compact: 'unit-only', sha256: otherDigest}, vectors),
        session: {signer, gate, account, desk, gateKey: vectors.keys.gate.thumbprint, deskKey: vectors.keys.desk.thumbprint,
            authorization, session, sessionMode: 'new', office, allowedKinds: [message.kind], expected},
        delivery: {account, office, desk}};
}
export function sessionCases(vectors) {
    const byName = name => structuredClone(vectors.records.find(item => item.name === name).payload);
    const base = byName('request');
    for (const key of ['invocation', 'route', 'operation', 'operator', 'startMs', 'timeoutMs', 'arguments']) delete base[key];
    return [
        ['snapshot.publish', byName('snapshot'), 'desk'],
        ['snapshot.accepted', {...base, kind: 'snapshot.accepted', revision: '0', contentHash: vectors.derived.contentHash}, 'gate'],
        ['invocation.request', byName('request'), 'gate'],
        ...['gate', 'desk'].map(signer => [`${signer}.observation`, {...base, kind: `${signer}.observation`, seq: '1',
            invocation: byName('request').invocation, stage: 'test', certainty: 'confirmed', timeMs: 100}, signer]),
        ...['current', 'accepted'].map(view => [`snapshot.revision:${view}`, {...base, kind: 'snapshot.revision',
            check: otherDigest, seq: '1', view, revision: '0', contentHash: vectors.derived.contentHash}, view === 'current' ? 'desk' : 'gate']),
        ['snapshot.revision:empty', {...base, kind: 'snapshot.revision', check: otherDigest, view: 'accepted', revision: null, contentHash: null}, 'gate'],
        ...['gate', 'desk'].map(signer => [`relationship.status:${signer}`, {...base, kind: 'relationship.status',
            seq: '1', check: otherDigest, recognized: true}, signer]),
    ];
}
