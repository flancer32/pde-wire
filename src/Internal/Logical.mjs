// @ts-check
/**
 * @namespace Pde_Wire_Internal_Logical
 * @description Closed unsigned twelve-kind logical payload structures; no authentication or authority decisions.
 */

/** @param {Pde_Wire_FailureCode} code @returns {never} */
const fail = function (code) {
    throw Object.assign(new Error(`Wire logical: ${code}`), {code});
};

/** @param {unknown} value @returns {Pde_Wire_Limits} */
export function readLimits(value) {
    if (value === null || typeof value !== 'object') fail('INVALID_INPUT');
    const result = {maxBytes: 0, maxDepth: 0, maxTokens: 0};
    for (const key of /** @type {const} */ (['maxBytes', 'maxDepth', 'maxTokens'])) {
        const field = Object.getOwnPropertyDescriptor(value, key);
        if (!field || !Object.hasOwn(field, 'value') || !Number.isSafeInteger(field.value) || field.value <= 0) {
            fail('INVALID_INPUT');
        }
        result[key] = field.value;
    }
    return result;
}

/** @param {unknown} value @param {ReadonlyArray<string>} fields @returns {PropertyDescriptorMap} */
const record = function (value, fields) {
    if (value === null || typeof value !== 'object' ||
        ![null, Object.prototype].includes(Object.getPrototypeOf(value))) fail('MALFORMED');
    // Enumerate once, before allocating descriptors for an arbitrarily wide object.
    const keys = Reflect.ownKeys(value);
    if (keys.length !== fields.length || fields.some(key => !Object.hasOwn(value, key))) fail('MALFORMED');
    const data = Object.create(null);
    for (const key of keys) {
        const field = Object.getOwnPropertyDescriptor(value, key);
        if (typeof key !== 'string' || !field || !Object.hasOwn(field, 'value') || !field.enumerable) fail('MALFORMED');
        data[key] = field;
    }
    return data;
};

/** @param {unknown} value */
const digest = function (value) {
    if (typeof value !== 'string' || value.length !== 43 ||
        !/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(value)) fail('MALFORMED');
};

/**
 * Fixed schemas: session.hello/challenge/confirm and trust.acceptance, plus
 * PublicJWK, Digest, UUID, Counter, Millis and Code. Prose adds pad bits, uint64
 * maximum and strictly increasing ASCII Grants. Never infer signer/session truth.
 * @param {unknown} message
 * @param {Pde_Wire_Limits} [limits]
 * @returns {Pde_Wire_SupportedLogicalMessage}
 */
function validateSessionTrust(message, limits) {
    if (message === null || typeof message !== 'object' ||
        ![null, Object.prototype].includes(Object.getPrototypeOf(message))) fail('MALFORMED');
    const kindField = Object.getOwnPropertyDescriptor(message, 'kind');
    const versionField = Object.getOwnPropertyDescriptor(message, 'lv');
    if (!kindField || !versionField || !Object.hasOwn(kindField, 'value') ||
        !Object.hasOwn(versionField, 'value') || !kindField.enumerable || !versionField.enumerable) fail('MALFORMED');
    const kind = kindField.value;
    const lv = versionField.value;
    if (typeof kind !== 'string' || !kind.length || !kind.isWellFormed() ||
        !Number.isSafeInteger(lv)) fail('MALFORMED');
    if (lv !== 1 && !(lv === 2 && kind.startsWith('session.'))) fail('UNSUPPORTED');
    let fields;
    switch (kind) {
        case 'session.hello': fields = ['kind', 'lv', 'gate', 'account', 'desk', 'attempt', 'mode',
            'establishment', ...(lv === 1 ? ['g1Ms'] : []), 'priorAuthorization', 'gateKey', 'deskKey', 'gateNonce']; break;
        case 'session.challenge': fields = ['kind', 'lv', 'gate', 'account', 'desk', 'attempt',
            'helloHash', 'deskKey', 'deskNonce', ...(lv === 1 ? ['d2Ms', 'd3Ms'] : [])]; break;
        case 'session.confirm': fields = ['kind', 'lv', 'gate', 'account', 'desk', 'attempt',
            'helloHash', 'challengeHash', ...(lv === 1 ? ['g4Ms'] : [])]; break;
        case 'trust.acceptance': fields = ['kind', 'lv', 'gate', 'account', 'desk', 'session', 'seq',
            'authorization', 'establishment', 'authorizationNonce', 'helloHash', 'challengeHash',
            'confirmHash', 'initialGrants', 'approvalHash']; break;
        default: return fail('UNSUPPORTED');
    }
    const data = record(message, fields);
    const jwkKey = kind === 'session.hello' ? 'gateKey' : kind === 'session.challenge' ? 'deskKey' : null;
    const grants = kind === 'trust.acceptance' ? data.initialGrants.value : null;
    if (kind === 'trust.acceptance' && (!Array.isArray(grants) || Object.getPrototypeOf(grants) !== Array.prototype)) fail('MALFORMED');
    const count = grants ? Object.getOwnPropertyDescriptor(grants, 'length')?.value : 0;
    const depth = jwkKey || grants ? 2 : 1;
    // Flat record = 4n+1 tokens. JWK replaces a scalar with 13 tokens;
    // array replaces a scalar with 2 (empty) or 2n+1 tokens.
    const baseTokens = 4 * fields.length + 1 + (jwkKey ? 12 : 0);
    if (limits && (depth > limits.maxDepth || baseTokens > limits.maxTokens ||
        (grants && (count > Math.floor((limits.maxTokens - baseTokens) / 2) ||
            count > Math.floor((limits.maxBytes - 1) / 4))))) fail('LIMIT_EXCEEDED');
    const tokens = baseTokens + (grants ? (count ? 2 * count : 1) : 0);
    if (limits && tokens > limits.maxTokens) fail('LIMIT_EXCEEDED');
    // Length lower bounds reject oversized sparse arrays before key enumeration.
    if (grants && Reflect.ownKeys(grants).length !== count + 1) fail('MALFORMED');

    if (kind === 'session.hello') {
        const mode = data.mode.value;
        if (!['new', 'continue', 'existing'].includes(mode)) fail('MALFORMED');
        if ((mode === 'new' && (data.priorAuthorization.value !== null || data.deskKey.value !== null)) ||
            (mode === 'existing' && data.establishment.value !== null)) fail('MALFORMED');
        if (mode !== 'existing') digest(data.establishment.value);
        if (mode !== 'new') digest(data.deskKey.value);
        if (mode === 'existing' || data.priorAuthorization.value !== null) digest(data.priorAuthorization.value);
    }

    let byteLength = 0;
    /** @param {number} size */
    const charge = function (size) {
        if (limits && size > limits.maxBytes - byteLength) fail('LIMIT_EXCEEDED');
        byteLength += size;
    };
    /** @param {unknown} value */
    const scalar = function (value) {
        // All admitted strings in these four kinds are short ASCII with no escapes.
        charge(typeof value === 'string' ? value.length + 2 : JSON.stringify(value).length);
    };
    charge(2 + fields.length - 1);
    for (const key of fields) {
        charge(key.length + 3);
        const value = data[key].value;
        if (key === jwkKey || key === 'initialGrants') continue;
        if (key === 'account' || key === 'desk') {
            uuid(value);
        } else if (['g1Ms', 'd2Ms', 'd3Ms', 'g4Ms'].includes(key)) {
            millis(value);
        } else if (key === 'seq') {
            counter(value);
        } else if (!['kind', 'lv', 'mode'].includes(key)) {
            if (!(kind === 'session.hello' && ['establishment', 'priorAuthorization', 'deskKey'].includes(key) && value === null)) digest(value);
        }
        scalar(value);
    }
    let jwk;
    if (jwkKey) {
        jwk = record(data[jwkKey].value, ['kty', 'crv', 'x']);
        if (jwk.kty.value !== 'OKP' || jwk.crv.value !== 'Ed25519') fail('MALFORMED');
        digest(jwk.x.value);
        charge(4); // braces and two commas
        for (const key of ['kty', 'crv', 'x']) { charge(key.length + 3); scalar(jwk[key].value); }
    }
    if (grants) {
        charge(2 + Math.max(0, count - 1));
        let previous = '';
        for (let index = 0; index < count; index++) {
            const field = Object.getOwnPropertyDescriptor(grants, String(index));
            if (!field || !Object.hasOwn(field, 'value') || !field.enumerable) fail('MALFORMED');
            const code = field.value;
            validateCode(code);
            if (code <= previous) fail('MALFORMED');
            previous = code;
            scalar(code);
        }
    }
    // Copy only the validated finite shape, after all output ceilings have passed.
    const output = Object.create(null);
    for (const key of fields) output[key] = data[key].value;
    if (jwk && jwkKey) {
        const key = Object.create(null);
        for (const name of ['kty', 'crv', 'x']) key[name] = jwk[name].value;
        output[jwkKey] = Object.freeze(key);
    }
    if (grants) {
        const codes = [];
        for (let index = 0; index < count; index++) codes.push(Object.getOwnPropertyDescriptor(grants, String(index))?.value);
        output.initialGrants = Object.freeze(codes);
    }
    return /** @type {Pde_Wire_SupportedLogicalMessage} */ (Object.freeze(output));
}

/** @param {unknown} value */
const counter = function (value) {
    if (typeof value !== 'string' || !value.length || value.length > 20 || /[^0-9]/.test(value) ||
        (value.length > 1 && value[0] === '0') || BigInt(value) > 18446744073709551615n) fail('MALFORMED');
};
/** @param {unknown} value */
const uuid = function (value) {
    if (typeof value !== 'string' || value.length !== 36 || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)) fail('MALFORMED');
};
/** @param {unknown} value */
const validateCode = function (value) {
    if (typeof value !== 'string' || value.length > 32 || !/^[a-z]/.test(value) || /[^a-z0-9_]/.test(value)) fail('MALFORMED');
};
/** @param {unknown} value */
const millis = function (value) {
    if (!Number.isSafeInteger(value) || /** @type {number} */ (value) < 0) fail('MALFORMED');
};
/** @param {unknown} value */
const text = function (value) { if (typeof value !== 'string') fail('MALFORMED'); };
/** @param {any} value @param {Array<string>} required @param {Array<string>} [optional] */
const closed = function (value, required, optional = []) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) fail('MALFORMED');
    const keys = Object.keys(value);
    if (required.some(key => !Object.hasOwn(value, key)) ||
        keys.some(key => !required.includes(key) && !optional.includes(key))) fail('MALFORMED');
};

/**
 * @param {object} deps
 * @param {Pde_Wire_Internal_Json} deps.json
 * @param {Pde_Wire_Internal_DefinitionQualifier} deps.qualifier
 * @returns {Pde_Wire_Internal_Logical}
 */
export default function Logical({json, qualifier}) {
    /** Qualify a graph already detached by either Logical or the Snapshot boundary.
     * @param {any} snapshot @returns {Pde_Wire_Snapshot} */
    const qualifySnapshot = function (snapshot) {
        closed(snapshot, ['operations']);
        if (!Array.isArray(snapshot.operations)) fail('MALFORMED');
        let previous = '';
        for (const operation of snapshot.operations) {
            closed(operation, ['code', 'definition'], ['timeoutMs']);
            validateCode(operation.code);
            if (operation.code <= previous) fail('MALFORMED');
            previous = operation.code;
            if (Object.hasOwn(operation, 'timeoutMs')) millis(operation.timeoutMs);
            qualifier(operation.definition);
        }
        return snapshot;
    };
    return {readLimits,
        validateSnapshot: function (snapshot, limits) {
            return qualifySnapshot(json.detach(snapshot, limits, true));
        },
        validateAuthorization: function (input) {
            const names = ['gate', 'account', 'desk', 'gateKey', 'deskKey', 'establishment', 'authorizationNonce', 'initialGrants'];
            const fields = record(input, names);
            const data = Object.create(null);
            for (const name of names) data[name] = fields[name].value;
            for (const name of ['gate', 'gateKey', 'deskKey', 'establishment', 'authorizationNonce']) digest(data[name]);
            uuid(data.account); uuid(data.desk);
            const grants = data.initialGrants;
            if (data.gate !== data.gateKey || !Array.isArray(grants) || Object.getPrototypeOf(grants) !== Array.prototype) fail('MALFORMED');
            const length = Object.getOwnPropertyDescriptor(grants, 'length')?.value;
            if (Reflect.ownKeys(grants).length !== length + 1) fail('MALFORMED');
            const codes = [];
            let previous = '';
            for (let index = 0; index < length; index++) {
                const field = Object.getOwnPropertyDescriptor(grants, String(index));
                if (!field || !Object.hasOwn(field, 'value') || !field.enumerable) fail('MALFORMED');
                const code = field.value;
                validateCode(code);
                if (code <= previous) fail('MALFORMED');
                previous = code;
                codes.push(code);
            }
            data.initialGrants = Object.freeze(codes);
            return /** @type {Pde_Wire_DeriveAuthorizationInput} */ (Object.freeze(data));
        },
        validate: function (message, limits) {
        // Read only the dispatch descriptors before touching an arbitrary graph.
        if (message === null || typeof message !== 'object' ||
            ![null, Object.prototype].includes(Object.getPrototypeOf(message))) fail('MALFORMED');
        const k = Object.getOwnPropertyDescriptor(message, 'kind');
        const v = Object.getOwnPropertyDescriptor(message, 'lv');
        if (!k || !v || !Object.hasOwn(k, 'value') || !Object.hasOwn(v, 'value') ||
            !k.enumerable || !v.enumerable || typeof k.value !== 'string' ||
            !k.value.length || !k.value.isWellFormed() || !Number.isSafeInteger(v.value)) fail('MALFORMED');
        const kind = k.value;
        if (v.value !== 1 && !(v.value === 2 && ['invocation.request', 'session.hello', 'session.challenge', 'session.confirm'].includes(kind))) fail('UNSUPPORTED');
        if (['session.hello', 'session.challenge', 'session.confirm', 'trust.acceptance'].includes(kind)) {
            return validateSessionTrust(message, limits);
        }
        const common = ['kind', 'lv', 'gate', 'account', 'desk', 'session', 'seq', 'authorization'];
        let fields;
        /** @type {string[]} */
        let optional = [];
        switch (kind) {
            case 'snapshot.revision': fields = ['check', 'view', 'revision', 'contentHash']; break;
            case 'snapshot.publish': fields = ['revision', 'snapshot', 'contentHash']; break;
            case 'snapshot.accepted': fields = ['revision', 'contentHash']; break;
            case 'invocation.request': fields = ['invocation', 'route', 'operation', 'operator',
                ...(v.value === 1 ? ['startMs', 'timeoutMs'] : []), 'arguments']; break;
            case 'invocation.result': fields = ['invocation', 'route', 'requestHash', 'outcome', 'evidence']; optional = ['data']; break;
            case 'relationship.status': fields = ['check', 'recognized']; break;
            case 'gate.observation': case 'desk.observation':
                fields = ['invocation', 'stage', 'certainty', 'timeMs']; optional = ['classification']; break;
            default: return fail('UNSUPPORTED');
        }
        // Reject root shape first; the shared walker then validates and detaches the
        // entire graph once, accounting for all protocol and Resource data together.
        const keys = Reflect.ownKeys(message);
        const required = [...common, ...fields];
        if (required.some(key => !Object.hasOwn(message, key)) ||
            keys.some(key => typeof key !== 'string' || !required.includes(key) && !optional.includes(key))) fail('MALFORMED');
        const ceilings = limits || {maxBytes: Number.MAX_SAFE_INTEGER, maxDepth: Number.MAX_SAFE_INTEGER, maxTokens: Number.MAX_SAFE_INTEGER};
        const data = /** @type {any} */ (json.detach(message, ceilings, true));
        digest(data.gate); uuid(data.account); uuid(data.desk);
        digest(data.session); counter(data.seq); digest(data.authorization);
        if (kind.startsWith('snapshot.')) {
            if (kind === 'snapshot.revision') {
                digest(data.check);
                if (!['current', 'accepted'].includes(data.view)) fail('MALFORMED');
                if (data.revision === null) {
                    if (data.contentHash !== null || data.view !== 'accepted') fail('MALFORMED');
                } else { counter(data.revision); digest(data.contentHash); }
            } else {
                counter(data.revision); digest(data.contentHash);
                if (kind === 'snapshot.publish') {
                    qualifySnapshot(data.snapshot);
                }
            }
        } else if (kind.startsWith('invocation.')) {
            uuid(data.invocation);
            closed(data.route, ['office', 'attempt']); uuid(data.route.office); digest(data.route.attempt);
            if (kind === 'invocation.request') {
                validateCode(data.operation);
                if (data.lv === 1) {millis(data.startMs); millis(data.timeoutMs);}
                closed(data.operator, ['id'], ['name']); uuid(data.operator.id);
                if (Object.hasOwn(data.operator, 'name')) text(data.operator.name);
            } else {
                digest(data.requestHash);
                if (!['execution-success', 'execution-error', 'not-executed', 'unknown-outcome'].includes(data.outcome)) fail('MALFORMED');
                closed(data.evidence, ['origin', 'reason', 'effects']);
                const {origin, reason, effects} = data.evidence;
                if (!['gate', 'office', 'desk', 'resource', 'unknown'].includes(origin) ||
                    !['none', 'possible', 'confirmed', 'unknown'].includes(effects)) fail('MALFORMED');
                text(reason);
                if (data.outcome === 'execution-success' && !Object.hasOwn(data, 'data') ||
                    data.outcome === 'not-executed' && (origin !== 'desk' || effects !== 'none') ||
                    data.outcome === 'unknown-outcome' && effects === 'none' ||
                    data.outcome === 'execution-error' && effects === 'none' && origin !== 'desk') fail('MALFORMED');
            }
        } else if (kind === 'relationship.status') {
            digest(data.check); if (data.recognized !== true) fail('MALFORMED');
        } else {
            uuid(data.invocation); text(data.stage); millis(data.timeMs);
            if (!['confirmed', 'inferred', 'unknown', 'contradictory'].includes(data.certainty)) fail('MALFORMED');
            if (Object.hasOwn(data, 'classification')) text(data.classification);
        }
        return /** @type {Pde_Wire_SupportedLogicalMessage} */ (data);
    }};
}

export const __deps__ = Object.freeze({json: 'Pde_Wire_Internal_Json', qualifier: 'Pde_Wire_Internal_Definition__qualify$'});
