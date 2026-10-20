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
    if (field(message, 'lv') !== 1) fail('UNSUPPORTED');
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
