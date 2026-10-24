// Test-only host records. Values are selected before receiving any candidate message.
export const connection = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
export const changedDigest = 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBA';
export const changedUuid = '99999999-9999-4999-8999-999999999999';
const routes = {
    'office.connected': ['http', 'sse', 'gate', 'office'],
    'office.attach': ['http', 'post', 'office', 'gate'],
    'office.attached': ['http', 'response', 'gate', 'office'],
    'office.registry.query': ['http', 'post', 'office', 'gate'],
    'office.registry': ['http', 'response', 'gate', 'office'],
    'office.signout': ['http', 'post', 'office', 'gate'],
    'office.signedout': ['http', 'response', 'gate', 'office'],
    'channel.hello': ['frame', 'message', 'office', 'desk'],
    'channel.ready': ['frame', 'message', 'desk', 'office'],
    'channel.identity.query': ['frame', 'message', 'office', 'desk'],
    'channel.identity': ['frame', 'message', 'desk', 'office'],
    'channel.key': ['frame', 'message', 'desk', 'office'],
    'gate.transit': ['http', 'sse', 'gate', 'office'],
    'office.transit': ['http', 'post', 'office', 'gate'],
    'channel.transit': ['frame', 'message', 'desk', 'office'],
    'gate.prepare': ['http', 'sse', 'gate', 'office'],
    'office.prepared': ['http', 'post', 'office', 'gate'],
    'gate.prepared': ['http', 'response', 'gate', 'office'],
    'office.not-forwarded': ['http', 'post', 'office', 'gate'],
    'office.observation': ['http', 'post', 'office', 'gate'],
    'communication.unsupported': ['http', 'response', 'gate', 'office'],
    'admin.request': ['http', 'post', 'office', 'gate'],
    'admin.evidence': ['http', 'response', 'gate', 'office'],
};
export function communicationCases(examples) {
    const preparation = examples['gate.prepare'];
    return Object.entries(routes).map(([kind, [mode, path, peer, endpoint]]) => {
        const message = structuredClone(examples[kind]);
        const {account, office, desk} = preparation;
        const expected = {};
        if (['office.attach', 'office.attached', 'office.registry.query', 'office.registry', 'office.signout', 'office.signedout'].includes(kind)) expected.request = connection;
        if (kind === 'channel.identity.query' || kind === 'channel.identity' || kind === 'channel.key') expected.query = connection;
        if (['gate.prepare', 'office.prepared', 'gate.prepared'].includes(kind)) {
            for (const name of ['invocation', 'route', 'authorization', 'startMs', 'timeoutMs']) expected[name] = structuredClone(preparation[name]);
            if (kind === 'gate.prepared') Object.assign(expected, {post: 'office.prepared', status: 'ready', session: connection});
        }
        if (kind === 'office.not-forwarded') Object.assign(expected, {invocation: preparation.invocation, route: structuredClone(preparation.route), requestHash: connection});
        if (kind === 'office.observation') expected.invocation = preparation.invocation;
        if (kind === 'communication.unsupported') expected.layer = message.layer;
        if (kind.startsWith('admin.')) Object.assign(expected, {action: connection, authorization: connection, operation: 'remove-gate'});
        const context = {mode, path, account, office, desk, endpoint, expectedKind: kind, expected};
        if (mode === 'http') Object.assign(context, {source: peer, connection: kind === 'office.connected' ? null : connection});
        else {
            const source = {};
            Object.assign(context, {origin: 'https://desk.example', expectedOrigin: 'https://desk.example', source, expectedSource: source,
                channel: connection, peer, phase: ['channel.hello', 'channel.ready'].includes(kind) ? 'opening' : kind.startsWith('channel.identity') ? 'ready' : 'identified'});
        }
        return [kind, {message, context}];
    });
}
export function resultInput(vectors, record) {
    const request = vectors.records.find(item => item.name === 'request');
    const {gate, account, desk, authorization, session, invocation, route} = request.payload;
    return {result: {kind: 'desk', record}, attempt: {gate, account, desk, authorization, session, sessionMode: 'new',
        deskKey: vectors.keys.desk.thumbprint, invocation, route: structuredClone(route), requestHash: request.sha256, connection},
    delivery: {account, desk, office: route.office, connection, association: {kind: 'original'}}};
}
export function officeResultInput(vectors) {
    const input = resultInput(vectors, undefined), {attempt: a} = input;
    input.result = {kind: 'office', connection, office: a.route.office,
        message: {kind: 'office.not-forwarded', cv: 1, connection, account: a.account, office: a.route.office,
            invocation: a.invocation, route: structuredClone(a.route), requestHash: a.requestHash, reason: 'terminal forwarding refusal'}};
    return input;
}
export function deskResultMessage(vectors) {
    const original = vectors.records.find(item => item.payload.kind === 'invocation.result').payload;
    // Normative signed fixture already has valid Desk-owned evidence. Keep Resource values intact.
    return structuredClone(original);
}
