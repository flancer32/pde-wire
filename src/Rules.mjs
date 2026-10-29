// @ts-check
/**
 * @namespace Pde_Wire_Rules
 * @description Pure authenticated-context checks, uint64 allocation and replay proposals for host-owned state.
 */

const MAX = (1n << 64n) - 1n;
const MASK = (1n << 256n) - 1n;

/** @param {Pde_Wire_FailureCode} code @returns {never} */
function fail(code) {
    throw Object.assign(new Error(`Wire rules: ${code}`), {code});
}

/**
 * Capture closed local records without executing submitted getters or hooks.
 * As elsewhere in Wire, trusted local callers must not supply hostile Proxies.
 * @param {unknown} source
 * @param {ReadonlyArray<string>} fields
 * @returns {Record<string, any>}
 */
function record(source, fields) {
    if (source === null || typeof source !== 'object') fail('INVALID_INPUT');
    const prototype = Object.getPrototypeOf(source);
    if (prototype !== Object.prototype && prototype !== null) fail('INVALID_INPUT');
    if (Reflect.ownKeys(source).length !== fields.length) fail('INVALID_INPUT');
    const result = Object.create(null);
    for (const field of fields) {
        const descriptor = Object.getOwnPropertyDescriptor(source, field);
        if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) fail('INVALID_INPUT');
        result[field] = descriptor.value;
    }
    return result;
}

/**
 * Propose a receive window; this calculation does not reserve or commit admission.
 * @param {Pde_Wire_AdvanceReplayInput} input
 * @returns {Pde_Wire_ReplayState}
 */
export function advanceReplay(input) {
    const args = record(input, ['state', 'sequence']);
    let {top, bitmap} = record(args.state, ['top', 'bitmap']);
    if (typeof top !== 'bigint' || typeof bitmap !== 'bigint' || top < -1n || top > MAX ||
        bitmap < 0n || bitmap > MASK) fail('INVALID_INPUT');
    if (top === -1n) {
        if (bitmap !== 0n) fail('INVALID_INPUT');
    } else if ((bitmap & 1n) === 0n || (top < 255n && (bitmap >> (top + 1n)) !== 0n)) {
        fail('INVALID_INPUT');
    }
    const sequence = args.sequence;
    // Bound text length before the lexical scan and BigInt conversion.
    if (typeof sequence !== 'string' || sequence.length > 20 || !/^(?:0|[1-9][0-9]*)(?![\s\S])/.test(sequence)) fail('MALFORMED');
    const seq = BigInt(sequence);
    if (seq > MAX) fail('MALFORMED');
    if (seq > top) {
        const delta = seq - top;
        // Never construct a shifted integer proportional to an authenticated jump.
        bitmap = top === -1n || delta >= 256n ? 1n : ((bitmap << delta) & MASK) | 1n;
        top = seq;
    } else {
        const distance = top - seq;
        if (distance >= 256n) fail('REPLAY_REJECTED');
        const bit = 1n << distance;
        if ((bitmap & bit) !== 0n) fail('REPLAY_REJECTED');
        bitmap |= bit;
    }
    return Object.freeze({top, bitmap});
}

/**
 * Propose one outgoing allocation; the host serializes and commits the new state.
 * @param {Pde_Wire_AllocateSequenceInput} input
 * @returns {Pde_Wire_AllocatedSequence}
 */
export function allocateSequence(input) {
    const args = record(input, ['state']);
    const {next} = record(args.state, ['next']);
    if (next === null) fail('SEQUENCE_EXHAUSTED');
    if (typeof next !== 'bigint' || next < 0n || next > MAX) fail('INVALID_INPUT');
    return Object.freeze({sequence: next.toString(10),
        state: Object.freeze({next: next === MAX ? null : next + 1n})});
}

/** Read only the fields needed from an already authenticated protocol record.
 * @param {unknown} source @param {string} name @returns {any} */
function field(source, name) {
    if (source === null || typeof source !== 'object') fail('INVALID_INPUT');
    const descriptor = Object.getOwnPropertyDescriptor(source, name);
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) fail('INVALID_INPUT');
    return descriptor.value;
}
/** @param {unknown} value @param {Pde_Wire_FailureCode} [code] @returns {string} */
function digest(value, code = 'INVALID_INPUT') {
    if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048](?![\s\S])/.test(value)) fail(code);
    return value;
}
/** @param {unknown} value @returns {string} */
function uuid(value) {
    if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?![\s\S])/.test(value)) fail('INVALID_INPUT');
    return value;
}
/** @param {unknown} value @returns {string} */
function counter(value) {
    if (typeof value !== 'string' || value.length > 20 || !/^(?:0|[1-9][0-9]*)(?![\s\S])/.test(value) || BigInt(value) > MAX) fail('MALFORMED');
    return value;
}
/** @param {unknown} actual @param {unknown} expected @returns {void} */
function match(actual, expected) {
    if (actual !== expected) fail('CONTEXT_MISMATCH');
}
/** @param {unknown} value @returns {Pde_Wire_SignerRole} */
function role(value) {
    if (value !== 'gate' && value !== 'desk') fail('INVALID_INPUT');
    return value;
}
/** @param {unknown} value @returns {Pde_Wire_SessionMode} */
function mode(value) {
    if (value !== 'new' && value !== 'continue' && value !== 'existing') fail('INVALID_INPUT');
    return value;
}
/** Validate local trust anchors and authenticated delivery, without establishing their currency.
 * @param {Record<string, any>} context @param {unknown} delivered @returns {void} */
function bindings(context, delivered) {
    digest(context.gate); digest(context.gateKey);
    uuid(context.account); uuid(context.desk); uuid(context.office);
    match(context.gate, context.gateKey);
    const delivery = record(delivered, ['account', 'office', 'desk']);
    uuid(delivery.account); uuid(delivery.office); uuid(delivery.desk);
    for (const name of ['account', 'office', 'desk']) match(delivery[name], context[name]);
}
/** Capture the VerifiedLogical envelope without interpreting Compact bytes or resource data.
 * @param {unknown} source @param {Record<string, any>} context
 * @returns {Pde_Wire_Internal_RulesAuthenticated} */
function authenticated(source, context) {
    const data = record(source, ['compact', 'header', 'message', 'payloadBytes', 'messageHash', 'signerKey']);
    const signerKey = digest(data.signerKey, 'MALFORMED');
    const header = record(data.header, ['alg', 'typ', 'kid']);
    if (header.alg !== 'Ed25519' || header.typ !== 'pde+jws') fail('MALFORMED');
    match(header.kid, signerKey);
    const message = data.message;
    const version = field(message, 'lv');
    if (version !== 1 && !(version === 2 && ['invocation.request', 'session.hello', 'session.challenge', 'session.confirm'].includes(field(message, 'kind')))) fail('UNSUPPORTED');
    for (const name of ['gate', 'account', 'desk']) match(field(message, name), context[name]);
    return {message, signerKey};
}
/** Capture a local primitive array without executing hooks or accessors.
 * @param {unknown} source @returns {Array<any>} */
function array(source) {
    if (!Array.isArray(source) || Object.getPrototypeOf(source) !== Array.prototype) fail('INVALID_INPUT');
    const length = Object.getOwnPropertyDescriptor(source, 'length')?.value;
    if (!Number.isSafeInteger(length) || length < 0 || Reflect.ownKeys(source).length !== length + 1) fail('INVALID_INPUT');
    const result = [];
    for (let i = 0; i < length; i++) result.push(field(source, String(i)));
    return result;
}
/** @param {unknown} source @returns {Array<string>} */
function grants(source) {
    const values = array(source);
    for (let i = 0; i < values.length; i++) {
        if (typeof values[i] !== 'string' || !/^[a-z][a-z0-9_]*(?![\s\S])/.test(values[i]) ||
            values[i].length > 32 || i > 0 && values[i - 1] >= values[i]) fail('INVALID_INPUT');
    }
    return values;
}

/** Compare one authenticated handshake phase to retained host prerequisites.
 * This does not approve a proposed key, consume a nonce or activate a session.
 * @param {Pde_Wire_CheckHandshakeContextInput} input
 * @returns {Pde_Wire_HandshakeContextResult} */
export function checkHandshakeContext(input) {
    const args = record(input, ['record', 'pending', 'delivery']);
    const p = record(args.pending, ['phase', 'handshakeMode', 'signer', 'gate', 'account', 'desk', 'office',
        'gateKey', 'deskKey', 'attempt', 'transcript', 'approval']);
    const handshakeMode = mode(p.handshakeMode), signer = role(p.signer);
    const phase = p.phase;
    if (!['hello', 'challenge', 'confirm', 'acceptance'].includes(phase)) fail('INVALID_INPUT');
    bindings(p, args.delivery); digest(p.attempt);
    if (handshakeMode === 'new' && phase === 'hello') {
        if (p.deskKey !== null) fail('INVALID_INPUT');
    } else digest(p.deskKey);
    if (phase === 'acceptance' && handshakeMode === 'existing') fail('CONTEXT_MISMATCH');
    const hashFields = phase === 'hello' ? [] : phase === 'challenge' ? ['helloHash'] :
        phase === 'confirm' ? ['helloHash', 'challengeHash'] : ['helloHash', 'challengeHash', 'confirmHash', 'session'];
    const transcript = record(p.transcript, hashFields);
    for (const name of hashFields) digest(transcript[name]);
    const approvalFields = phase === 'acceptance' ? ['establishment', 'priorAuthorization', 'gate', 'account', 'desk',
        'gateKey', 'deskKey', 'authorizationNonce', 'initialGrants', 'approvalHash', 'authorization'] :
        ['establishment', 'priorAuthorization'];
    const approval = record(p.approval, approvalFields);
    if (handshakeMode === 'existing') {
        if (approval.establishment !== null) fail('INVALID_INPUT');
        digest(approval.priorAuthorization);
    } else {
        digest(approval.establishment);
        if (handshakeMode === 'new') {
            if (approval.priorAuthorization !== null) fail('INVALID_INPUT');
        } else if (approval.priorAuthorization !== null) digest(approval.priorAuthorization);
    }
    const {message, signerKey} = authenticated(args.record, p);
    const expectedKind = phase === 'acceptance' ? 'trust.acceptance' : `session.${phase}`;
    match(field(message, 'kind'), expectedKind);
    const expectedSigner = phase === 'hello' || phase === 'confirm' ? 'gate' : 'desk';
    match(signer, expectedSigner); match(signerKey, signer === 'gate' ? p.gateKey : p.deskKey);
    if (phase !== 'acceptance') match(field(message, 'attempt'), p.attempt);
    if (phase === 'hello') {
        match(field(message, 'mode'), handshakeMode);
        match(field(message, 'establishment'), approval.establishment);
        match(field(message, 'priorAuthorization'), approval.priorAuthorization);
        match(field(message, 'deskKey'), p.deskKey);
    }
    for (const name of hashFields) match(field(message, name), transcript[name]);
    if (phase === 'acceptance') {
        match(counter(field(message, 'seq')), '0');
        for (const name of ['gate', 'account', 'desk', 'gateKey', 'deskKey']) {
            if (name === 'account' || name === 'desk') uuid(approval[name]); else digest(approval[name]);
            match(approval[name], p[name]);
        }
        for (const name of ['authorizationNonce', 'approvalHash', 'authorization']) digest(approval[name]);
        if (approval.priorAuthorization !== null) match(approval.authorization, approval.priorAuthorization);
        for (const name of ['establishment', 'authorizationNonce', 'approvalHash', 'authorization']) match(field(message, name), approval[name]);
        const expected = grants(approval.initialGrants), actual = grants(field(message, 'initialGrants'));
        match(actual.length, expected.length);
        for (let i = 0; i < expected.length; i++) match(actual[i], expected[i]);
    }
    return Object.freeze({signer, domain: phase === 'acceptance' ? 'protocol' : null});
}

/** Compare established-session applicability; validity and admission remain host-owned.
 * @param {Pde_Wire_CheckSessionContextInput} input
 * @returns {Pde_Wire_SessionContextResult} */
export function checkSessionContext(input) {
    const args = record(input, ['record', 'session', 'delivery']);
    const s = record(args.session, ['signer', 'gate', 'account', 'desk', 'gateKey', 'deskKey', 'authorization',
        'session', 'sessionMode', 'office', 'allowedKinds', 'expected']);
    const signer = role(s.signer), sessionMode = mode(s.sessionMode);
    bindings(s, args.delivery); digest(s.deskKey); digest(s.authorization); digest(s.session);
    const allowed = array(s.allowedKinds);
    const kinds = ['snapshot.publish', 'snapshot.accepted', 'invocation.request', 'gate.observation',
        'desk.observation', 'snapshot.revision', 'relationship.status'];
    if (allowed.some(kind => !kinds.includes(kind)) || new Set(allowed).size !== allowed.length) fail('INVALID_INPUT');
    const {message, signerKey} = authenticated(args.record, s);
    const kind = field(message, 'kind');
    if (!kinds.includes(kind)) fail('UNSUPPORTED');
    if (!allowed.includes(kind)) fail('CONTEXT_MISMATCH');
    match(signerKey, signer === 'gate' ? s.gateKey : s.deskKey);
    for (const name of ['authorization', 'session']) match(field(message, name), s[name]);
    let expectedSigner;
    if (kind === 'relationship.status') {
        const expected = record(s.expected, ['check', 'signer']);
        digest(expected.check); expectedSigner = role(expected.signer);
        match(field(message, 'check'), expected.check);
    } else if (kind === 'snapshot.revision') {
        const expected = record(s.expected, ['check', 'view']);
        digest(expected.check);
        if (expected.view !== 'current' && expected.view !== 'accepted') fail('INVALID_INPUT');
        match(field(message, 'check'), expected.check); match(field(message, 'view'), expected.view);
        expectedSigner = expected.view === 'current' ? 'desk' : 'gate';
    } else if (kind === 'snapshot.accepted') {
        const expected = record(s.expected, ['revision', 'contentHash']);
        counter(expected.revision); digest(expected.contentHash);
        match(field(message, 'revision'), expected.revision); match(field(message, 'contentHash'), expected.contentHash);
        expectedSigner = 'gate';
    } else {
        record(s.expected, []);
        expectedSigner = kind === 'snapshot.publish' || kind === 'desk.observation' ? 'desk' : 'gate';
    }
    match(signer, expectedSigner);
    const sequence = counter(field(message, 'seq'));
    if (signer === 'desk' && sessionMode !== 'existing' && sequence === '0') fail('CONTEXT_MISMATCH');
    if (kind === 'invocation.request') {
        const route = record(field(message, 'route'), ['office', 'attempt']);
        match(route.office, s.office);
    }
    return Object.freeze({signer, domain: kind === 'gate.observation' || kind === 'desk.observation' ? 'observation' : 'protocol'});
}

// Fixed normative ingress routes: mode/path/source/receiver. expectedKind only narrows these.
const COMMUNICATION_PATHS = Object.freeze({
    'office.connected': ['http/sse/gate/office'],
    'office.attach': ['http/post/office/gate'],
    'office.attached': ['http/response/gate/office'],
    'office.registry.query': ['http/post/office/gate'],
    'office.registry': ['http/response/gate/office'],
    'office.signout': ['http/post/office/gate'],
    'office.signedout': ['http/response/gate/office'],
    'channel.hello': ['frame/message/office/desk'],
    'channel.ready': ['frame/message/desk/office'],
    'channel.identity.query': ['frame/message/office/desk'],
    'channel.identity': ['frame/message/desk/office'],
    'channel.key': ['frame/message/desk/office'],
    'gate.transit': ['http/sse/gate/office'],
    'office.transit': ['http/post/office/gate'],
    'channel.transit': ['frame/message/office/desk', 'frame/message/desk/office'],
    'gate.prepare': ['http/sse/gate/office'],
    'gate.prepare.cancel': ['http/sse/gate/office'],
    'office.prepared': ['http/post/office/gate'],
    'gate.prepared': ['http/response/gate/office'],
    'office.not-forwarded': ['http/post/office/gate'],
    'office.observation': ['http/post/office/gate'],
    'admin.request': ['http/post/office/gate', 'frame/message/office/desk'],
    'admin.evidence': ['http/response/gate/office', 'frame/message/desk/office'],
    'communication.unsupported': ['http/sse/gate/office', 'http/post/office/gate', 'http/response/gate/office',
        'frame/message/office/desk', 'frame/message/desk/office'],
});
/** @param {unknown} value @returns {string} */
function origin(value) {
    if (typeof value !== 'string') fail('INVALID_INPUT');
    try {
        const parsed = new URL(value);
        if (parsed.protocol !== 'https:' || parsed.origin !== value || parsed.username || parsed.password) fail('INVALID_INPUT');
    } catch { fail('INVALID_INPUT'); }
    return value;
}
/** @param {unknown} value @returns {number} */
function millis(value) {
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) fail('INVALID_INPUT');
    return value;
}
/** @param {unknown} value @returns {Record<string, any>} */
function routeOf(value) {
    const route = record(value, ['office', 'attempt']);
    uuid(route.office); digest(route.attempt);
    return route;
}
/** @param {unknown} actual @param {unknown} expected @returns {void} */
function routeMatch(actual, expected) {
    const wanted = routeOf(expected), received = record(actual, ['office', 'attempt']);
    match(received.office, wanted.office); match(received.attempt, wanted.attempt);
}
/** @param {unknown} source @returns {Array<string>} */
function adminGrants(source) {
    const values = array(source);
    for (const value of values) {
        if (typeof value !== 'string' || value.length > 32 || !/^[a-z][a-z0-9_]*(?![\s\S])/.test(value)) fail('INVALID_INPUT');
    }
    if (new Set(values).size !== values.length) fail('INVALID_INPUT');
    return values;
}
/** Compare Codec-qualified communication to host-authenticated handler facts.
 * Does not authenticate transport, establish readiness or authorize an operation.
 * @param {Pde_Wire_CheckCommunicationContextInput} input @returns {undefined} */
export function checkCommunicationContext(input) {
    const args = record(input, ['message', 'context']);
    const message = args.message;
    const kind = field(message, 'kind');
    const version = field(message, 'cv');
    if (version !== 1 && !(version === 2 && ['gate.prepare', 'gate.prepare.cancel', 'office.prepared', 'gate.prepared'].includes(kind))) fail('UNSUPPORTED');
    if (kind === 'gate.prepare.cancel' && version !== 2) fail('UNSUPPORTED');
    if (typeof kind !== 'string' || !Object.hasOwn(COMMUNICATION_PATHS, kind)) fail('UNSUPPORTED');
    const transport = field(args.context, 'mode');
    const common = ['mode', 'path', 'account', 'office', 'desk', 'endpoint', 'expectedKind', 'expected'];
    let c, source;
    if (transport === 'http') {
        c = record(args.context, [...common, 'source', 'connection']);
        if (!['sse', 'post', 'response'].includes(c.path) || !['gate', 'office'].includes(c.source) ||
            !['gate', 'office'].includes(c.endpoint)) fail('INVALID_INPUT');
        source = c.source;
        if (kind === 'office.connected') {
            if (c.connection !== null) fail('CONTEXT_MISMATCH');
            digest(field(message, 'connection'), 'MALFORMED');
        } else digest(c.connection);
    } else if (transport === 'frame') {
        c = record(args.context, [...common, 'origin', 'expectedOrigin', 'source', 'expectedSource', 'channel', 'peer', 'phase']);
        if (c.path !== 'message' || !['office', 'desk'].includes(c.endpoint) || !['office', 'desk'].includes(c.peer) ||
            !['opening', 'ready', 'identified'].includes(c.phase)) fail('INVALID_INPUT');
        origin(c.expectedOrigin); origin(c.origin);
        if (c.source === null || typeof c.source !== 'object' || c.expectedSource === null || typeof c.expectedSource !== 'object') fail('INVALID_INPUT');
        match(c.origin, c.expectedOrigin); match(c.source, c.expectedSource); digest(c.channel);
        source = c.peer;
        const phases = kind === 'channel.hello' || kind === 'channel.ready' ? ['opening'] :
            kind === 'channel.identity' || kind === 'channel.identity.query' ? ['ready', 'identified'] :
                kind === 'communication.unsupported' ? ['opening', 'ready', 'identified'] : ['identified'];
        if (!phases.includes(c.phase)) fail('CONTEXT_MISMATCH');
    } else return fail('INVALID_INPUT');
    uuid(c.account); uuid(c.office); uuid(c.desk);
    if (typeof c.expectedKind !== 'string' || !Object.hasOwn(COMMUNICATION_PATHS, c.expectedKind)) fail('INVALID_INPUT');
    const paths = COMMUNICATION_PATHS[/** @type {keyof typeof COMMUNICATION_PATHS} */ (kind)];
    if (!paths.includes(`${transport}/${c.path}/${source}/${c.endpoint}`)) fail('CONTEXT_MISMATCH');
    match(kind, c.expectedKind);
    // Only fields actually present in this fixed kind's schema participate.
    const associationKinds = ['office.attach', 'office.attached', 'office.signout', 'office.signedout', 'gate.transit',
        'office.transit', 'channel.transit', 'gate.prepare', 'gate.prepare.cancel', 'office.prepared', 'gate.prepared', 'office.not-forwarded', 'office.observation'];
    if (associationKinds.includes(kind)) {
        match(field(message, 'account'), c.account); match(field(message, 'office'), c.office);
    }
    if (['office.registry.query', 'office.registry', 'admin.request', 'admin.evidence'].includes(kind)) match(field(message, 'account'), c.account);
    if (['gate.transit', 'office.transit', 'channel.transit', 'gate.prepare', 'gate.prepare.cancel', 'office.prepared', 'gate.prepared',
        'admin.request', 'admin.evidence', 'channel.identity', 'channel.key'].includes(kind)) match(field(message, 'desk'), c.desk);
    if (['office.attach', 'office.attached', 'office.signout', 'office.signedout', 'office.transit', 'office.prepared', 'gate.prepare.cancel',
        'office.not-forwarded', 'office.observation'].includes(kind)) match(field(message, 'connection'), c.connection);
    if (kind.startsWith('channel.')) match(field(message, 'channel'), c.channel);
    /** @type {Array<string>} */
    let names = [];
    if (['office.attach', 'office.attached', 'office.registry.query', 'office.registry', 'office.signout', 'office.signedout'].includes(kind)) names = ['request'];
    if (kind === 'channel.identity.query' || kind === 'channel.identity' || kind === 'channel.key') names = ['query'];
    if (kind === 'office.observation' || kind === 'gate.prepare.cancel') names = ['invocation'];
    if (kind === 'communication.unsupported') names = ['layer'];
    const preparation = ['gate.prepare', 'office.prepared', 'gate.prepared'].includes(kind);
    if (preparation) names = ['invocation', 'route', 'authorization', ...(version === 1 ? ['startMs', 'timeoutMs'] : []),
        ...(kind === 'gate.prepared' ? ['post', 'status', 'session'] : [])];
    if (kind === 'office.not-forwarded') names = ['invocation', 'route', 'requestHash'];
    const administration = kind === 'admin.request' || kind === 'admin.evidence';
    let operation;
    if (administration) {
        operation = field(c.expected, 'operation');
        if (!['remove-gate', 'remove-desk', 'reassociate', 'set-grants'].includes(operation)) fail('INVALID_INPUT');
        names = ['action', 'authorization', 'operation', ...(operation === 'reassociate' ? ['targetOffice'] : operation === 'set-grants' ? ['grants'] : [])];
    }
    const expected = record(c.expected, names);
    for (const name of names) {
        if (name === 'route') { routeMatch(field(message, name), expected.route); match(expected.route.office, c.office); }
        else if (name === 'startMs' || name === 'timeoutMs') {
            millis(expected[name]);
            if (kind === 'gate.prepare') match(field(message, name), expected[name]);
        } else if (name === 'post' || name === 'status') {
            if (expected[name] !== (name === 'post' ? 'office.prepared' : 'ready')) fail('INVALID_INPUT');
        } else if (name === 'session') {
            if (expected.session !== null) digest(expected.session);
            if (kind === 'gate.prepared' && expected.session === null) fail('INVALID_INPUT');
            match(field(message, 'session'), expected.session);
        } else if (name === 'grants' || name === 'targetOffice') {
            if (name === 'targetOffice') uuid(expected[name]); else adminGrants(expected[name]);
            if (kind === 'admin.request') {
                if (name === 'targetOffice') match(field(message, name), expected[name]);
                else {
                    const actual = array(field(message, name)), wanted = adminGrants(expected[name]);
                    match(actual.length, wanted.length);
                    for (let i = 0; i < wanted.length; i++) match(actual[i], wanted[i]);
                }
            }
        } else {
            if (['request', 'query', 'authorization', 'action', 'requestHash'].includes(name)) digest(expected[name]);
            if (name === 'invocation') uuid(expected[name]);
            if (name === 'layer' && expected.layer !== 'communication' && expected.layer !== 'logical') fail('INVALID_INPUT');
            match(field(message, administration && kind === 'admin.request' && name === 'authorization' ? 'expectedAuthorization' : name), expected[name]);
        }
    }
    if (kind === 'office.prepared') {
        const status = field(message, 'status'), candidate = field(message, 'session');
        if (status !== 'ready' && status !== 'failed') fail('MALFORMED');
        if (status === 'failed' && candidate !== null) fail('CONTEXT_MISMATCH');
        if (candidate !== null) digest(candidate, 'MALFORMED');
        // Candidate identity is not a trusted selected session; Gate decides reuse vs handshake.
    }
    if (administration) {
        const owner = operation === 'remove-gate' || operation === 'reassociate' ? 'gate' : 'desk';
        match(kind === 'admin.request' ? c.endpoint : source, owner);
        if (kind === 'admin.evidence') match(field(message, 'endpoint'), owner);
    }
    return undefined;
}

/** Verify original-attempt correlation only; never project a Tool Outcome or recreate session authority.
 * @param {Pde_Wire_CheckResultInput} input @returns {Pde_Wire_ResultEvidence} */
export function checkResult(input) {
    const args = record(input, ['result', 'attempt', 'delivery']);
    const a = record(args.attempt, ['gate', 'account', 'desk', 'authorization', 'session', 'sessionMode', 'deskKey',
        'invocation', 'route', 'requestHash', 'connection']);
    for (const key of ['gate', 'authorization', 'session', 'deskKey', 'requestHash', 'connection']) digest(a[key]);
    for (const key of ['account', 'desk', 'invocation']) uuid(a[key]);
    const sessionMode = mode(a.sessionMode), originalRoute = routeOf(a.route);
    const d = record(args.delivery, ['account', 'office', 'desk', 'connection', 'association']);
    uuid(d.account); uuid(d.office); uuid(d.desk); digest(d.connection);
    match(d.account, a.account); match(d.desk, a.desk); match(d.office, originalRoute.office);
    const continuity = field(d.association, 'kind');
    if (continuity === 'original') {
        record(d.association, ['kind']); match(d.connection, a.connection);
    } else if (continuity === 'reattached') {
        const association = record(d.association, ['kind', 'originalConnection']);
        digest(association.originalConnection); match(association.originalConnection, a.connection);
        if (d.connection === a.connection) fail('CONTEXT_MISMATCH');
    } else fail('INVALID_INPUT');
    const kind = field(args.result, 'kind');
    let message;
    if (kind === 'desk') {
        const result = record(args.result, ['kind', 'record']);
        const verified = authenticated(result.record, a);
        message = verified.message;
        match(field(message, 'kind'), 'invocation.result'); match(verified.signerKey, a.deskKey);
        match(field(message, 'authorization'), a.authorization); match(field(message, 'session'), a.session);
        const sequence = counter(field(message, 'seq'));
        if (sessionMode !== 'existing' && sequence === '0') fail('CONTEXT_MISMATCH');
        const outcome = field(message, 'outcome'), evidence = record(field(message, 'evidence'), ['origin', 'reason', 'effects']);
        const effects = evidence.effects;
        if (!['none', 'possible', 'confirmed', 'unknown'].includes(effects) ||
            !['gate', 'office', 'desk', 'resource', 'unknown'].includes(evidence.origin) || typeof evidence.reason !== 'string') fail('MALFORMED');
        if (outcome === 'execution-success') {
            field(message, 'data');
            if (evidence.origin !== 'desk' && evidence.origin !== 'resource') fail('CONTEXT_MISMATCH');
        } else if (outcome === 'not-executed') {
            if (evidence.origin !== 'desk' || effects !== 'none') fail('CONTEXT_MISMATCH');
        } else if (outcome === 'unknown-outcome' || outcome === 'execution-error') {
            if (effects === 'none' && (outcome === 'unknown-outcome' || evidence.origin !== 'desk')) fail('CONTEXT_MISMATCH');
        } else fail('UNSUPPORTED');
    } else if (kind === 'office') {
        const result = record(args.result, ['kind', 'message', 'connection', 'office']);
        digest(result.connection); uuid(result.office);
        match(result.connection, d.connection); match(result.office, originalRoute.office);
        message = result.message;
        if (field(message, 'cv') !== 1) fail('UNSUPPORTED');
        match(field(message, 'kind'), 'office.not-forwarded');
        match(field(message, 'connection'), d.connection); match(field(message, 'office'), d.office);
        match(field(message, 'account'), a.account);
    } else return fail('INVALID_INPUT');
    match(field(message, 'invocation'), a.invocation); match(field(message, 'requestHash'), a.requestHash);
    routeMatch(field(message, 'route'), originalRoute);
    // The original qualified message is preserved, including arbitrary Resource data.
    return kind === 'desk' ? Object.freeze({message, signer: 'desk', domain: 'protocol'}) :
        Object.freeze({message, signer: null, domain: null});
}

/** Canonical local uint64 revision; unlike a received wire sequence, bad DTOs are INVALID_INPUT.
 * @param {unknown} value @returns {bigint} */
function revision(value) {
    if (typeof value !== 'string' || value.length > 20 ||
        !/^(?:0|[1-9][0-9]*)(?![\s\S])/.test(value)) fail('INVALID_INPUT');
    const result = BigInt(value);
    if (result > MAX) fail('INVALID_INPUT');
    return result;
}
/** Inspect only the catalog identity needed here; Definition qualification belongs to Codec/Security.
 * @param {unknown} snapshot @returns {Array<string>} */
function snapshotCodes(snapshot) {
    const operations = array(field(snapshot, 'operations'));
    const codes = [];
    for (const operation of operations) {
        const code = field(operation, 'code');
        if (typeof code !== 'string' || code.length > 32 ||
            !/^[a-z][a-z0-9_]*(?![\s\S])/.test(code) ||
            codes.length > 0 && codes[codes.length - 1] >= code) fail('INVALID_INPUT');
        codes.push(code);
    }
    return codes;
}
/** Capture intrinsic byte storage without consulting submitted properties or callbacks.
 * No shared, resizable, detached, subclass or custom backing storage is accepted.
 * @param {unknown} source @returns {Uint8Array} */
function canonicalView(source) {
    if (!(source instanceof Uint8Array) || Object.getPrototypeOf(source) !== Uint8Array.prototype) fail('INVALID_INPUT');
    try {
        const typed = Object.getPrototypeOf(Uint8Array.prototype);
        const buffer = Object.getOwnPropertyDescriptor(typed, 'buffer')?.get?.call(source);
        const offset = Object.getOwnPropertyDescriptor(typed, 'byteOffset')?.get?.call(source);
        const length = Object.getOwnPropertyDescriptor(typed, 'byteLength')?.get?.call(source);
        if (Object.getPrototypeOf(buffer) !== ArrayBuffer.prototype ||
            Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'resizable')?.get?.call(buffer)) fail('INVALID_INPUT');
        return new Uint8Array(buffer, offset, length);
    } catch { return fail('INVALID_INPUT'); }
}
/** Propose Snapshot handling within one host-selected current Authorization.
 * Inputs already carry verified signatures, complete shapes, digest correspondence and current context.
 * This neither requalifies those facts nor applies content or Permission effects.
 * @param {Pde_Wire_CompareSnapshotInput} input @returns {Pde_Wire_SnapshotComparison} */
export function compareSnapshot(input) {
    const args = record(input, ['accepted', 'incoming']);
    const kind = field(args.incoming, 'kind');
    if (kind !== 'publication' && kind !== 'current-report') fail('INVALID_INPUT');
    const incoming = record(args.incoming, kind === 'publication' ?
        ['kind', 'revision', 'contentHash', 'snapshot', 'canonicalBytes'] : ['kind', 'revision', 'contentHash']);
    const nextRevision = revision(incoming.revision);
    digest(incoming.contentHash);
    const nextCodes = kind === 'publication' ? snapshotCodes(incoming.snapshot) : [];
    const nextBytes = kind === 'publication' ? canonicalView(incoming.canonicalBytes) : null;
    const accepted = args.accepted === null ? null :
        record(args.accepted, ['revision', 'contentHash', 'snapshot', 'canonicalBytes']);
    const oldRevision = accepted === null ? null : revision(accepted.revision);
    /** @type {Array<string>} */
    let oldCodes = [];
    /** @type {Uint8Array | null} */
    let oldBytes = null;
    if (accepted !== null) {
        digest(accepted.contentHash);
        oldCodes = snapshotCodes(accepted.snapshot);
        oldBytes = canonicalView(accepted.canonicalBytes);
    }
    /** @type {Pde_Wire_SnapshotComparison['action']} */
    let action;
    const removedCodes = [];
    if (kind === 'current-report') {
        if (oldRevision === null || nextRevision > oldRevision) action = 'request-publication';
        else {
            if (nextRevision < oldRevision || incoming.contentHash !== accepted?.contentHash) fail('CONTENT_CONFLICT');
            action = 'equal';
        }
    } else if (oldRevision === null || nextRevision > oldRevision) {
        action = 'apply';
        let j = 0;
        for (const code of oldCodes) {
            while (j < nextCodes.length && nextCodes[j] < code) j++;
            if (j === nextCodes.length || nextCodes[j] !== code) removedCodes.push(code);
        }
    } else if (nextRevision < oldRevision) action = 'ignore-older';
    else {
        if (incoming.contentHash !== accepted?.contentHash || nextBytes?.length !== oldBytes?.length) fail('CONTENT_CONFLICT');
        for (let i = 0; i < /** @type {Uint8Array} */ (nextBytes).length; i++) {
            if (nextBytes?.[i] !== oldBytes?.[i]) fail('CONTENT_CONFLICT');
        }
        action = 'duplicate';
    }
    return Object.freeze({action, removedCodes: Object.freeze(removedCodes)});
}


const MAX_SAFE_TIME = 9007199254740991n;
/** @param {unknown} value @returns {bigint} */
function timeInteger(value) { return BigInt(millis(value)); }
/** @param {unknown} value @returns {string} */
function timeEpoch(value) {
    if (typeof value !== 'string') fail('INVALID_INPUT');
    if (value.length === 0) fail('TIME_UNSAFE');
    return value;
}
/** Missing knowledge is distinct from malformed supplied numeric parameters.
 * @param {unknown} value @returns {bigint} */
function timeBound(value) {
    if (value === null || value === undefined) fail('TIME_UNSAFE');
    return timeInteger(value);
}
/** @param {unknown} value @returns {Pde_Wire_RationalRate} */
function timeRate(value) {
    if (value === null || value === undefined) fail('TIME_UNSAFE');
    const rate = record(value, ['numerator', 'denominator']);
    if (typeof rate.numerator !== 'bigint' || typeof rate.denominator !== 'bigint' ||
        rate.numerator < 0n || rate.denominator <= 0n) fail('INVALID_INPUT');
    return {numerator: rate.numerator, denominator: rate.denominator};
}
/** @param {Pde_Wire_RationalRate} rate @param {bigint} elapsed @returns {bigint} */
function timeDrift(rate, elapsed) {
    return (rate.numerator * elapsed + rate.denominator - 1n) / rate.denominator;
}
/** @param {unknown} value @param {string} epoch @param {bigint} reference @returns {bigint} */
function timeSample(value, epoch, reference) {
    const sample = record(value, ['epoch', 'ms', 'continuous']);
    const receivedEpoch = timeEpoch(sample.epoch), now = timeInteger(sample.ms);
    if (typeof sample.continuous !== 'boolean') fail('INVALID_INPUT');
    if (!sample.continuous || receivedEpoch !== epoch || now < reference) fail('TIME_UNSAFE');
    return now;
}
/** @param {bigint} upper @param {unknown} start @param {unknown} timeout @returns {Pde_Wire_TimeDecision} */
function timeDecision(upper, start, timeout) {
    const limit = timeInteger(start) + timeInteger(timeout);
    if (upper < 0n || upper > MAX_SAFE_TIME || limit > MAX_SAFE_TIME) fail('TIME_UNSAFE');
    return Object.freeze({withinBudget: upper < limit, gateUpperMs: Number(upper), gateLimitMs: Number(limit)});
}
/** Conservative Gate upper bound from a host-authenticated handshake and qualified Desk clock.
 * Does not sample clocks, validate current Grants or perform Admission.
 * @param {Pde_Wire_DeskTimeInput} input @returns {Pde_Wire_TimeDecision} */
export function deskTime(input) {
    const args = record(input, ['readings', 'bounds', 'sample', 'startMs', 'timeoutMs']);
    const readings = record(args.readings, ['g1Ms', 'd2Ms', 'd3Ms', 'g4Ms', 'deskEpoch']);
    const g1 = timeInteger(readings.g1Ms), d2 = timeInteger(readings.d2Ms);
    const d3 = timeInteger(readings.d3Ms), g4 = timeInteger(readings.g4Ms);
    const epoch = timeEpoch(readings.deskEpoch);
    if (args.bounds === null || args.bounds === undefined) fail('TIME_UNSAFE');
    const bounds = record(args.bounds, ['rate', 'epsilonMs', 'epsilonNowMs']);
    const rate = timeRate(bounds.rate), epsilon = timeBound(bounds.epsilonMs), epsilonNow = timeBound(bounds.epsilonNowMs);
    if (g4 < g1 || d3 < d2) fail('TIME_UNSAFE');
    const lower = g1 - d2, upper = g4 - d3;
    const expansion = epsilon + timeDrift(rate, d3 - d2);
    if (lower - expansion > upper + expansion) fail('TIME_UNSAFE');
    const now = timeSample(args.sample, epoch, d3);
    return timeDecision(now + upper + expansion + timeDrift(rate, now - d3) + epsilonNow,
        args.startMs, args.timeoutMs);
}
/** Conservative Gate upper bound from one scoped Office relay/ready-response sample.
 * Does not authenticate evidence, establish readiness or perform forwarding.
 * @param {Pde_Wire_OfficeTimeInput} input @returns {Pde_Wire_TimeDecision} */
export function officeTime(input) {
    const args = record(input, ['evidence', 'bounds', 'sample', 'startMs', 'timeoutMs']);
    const kind = field(args.evidence, 'kind');
    if (kind !== 'prepared' && kind !== 'confirm') fail('INVALID_INPUT');
    const evidence = record(args.evidence, kind === 'prepared' ?
        ['kind', 'epoch', 'oReadyMs', 'gateMs'] : ['kind', 'epoch', 'o3Ms', 'g4Ms']);
    const epoch = timeEpoch(evidence.epoch);
    const reference = timeInteger(kind === 'prepared' ? evidence.oReadyMs : evidence.o3Ms);
    const gate = timeInteger(kind === 'prepared' ? evidence.gateMs : evidence.g4Ms);
    if (args.bounds === null || args.bounds === undefined) fail('TIME_UNSAFE');
    const bounds = record(args.bounds, ['rate', 'epsilonMs']);
    const rate = timeRate(bounds.rate), epsilon = timeBound(bounds.epsilonMs);
    const now = timeSample(args.sample, epoch, reference), age = now - reference;
    return timeDecision(gate + age + timeDrift(rate, age) + epsilon, args.startMs, args.timeoutMs);
}
