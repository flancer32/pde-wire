// @ts-check
/**
 * @namespace Pde_Wire_Internal_Logical
 * @description Closed unsigned session/trust payload structures; no authentication or authority decisions.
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
export function validate(message, limits) {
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
    if (lv !== 1) fail('UNSUPPORTED');
    let fields;
    switch (kind) {
        case 'session.hello': fields = ['kind', 'lv', 'gate', 'account', 'desk', 'attempt', 'mode',
            'establishment', 'g1Ms', 'priorAuthorization', 'gateKey', 'deskKey', 'gateNonce']; break;
        case 'session.challenge': fields = ['kind', 'lv', 'gate', 'account', 'desk', 'attempt',
            'helloHash', 'deskKey', 'deskNonce', 'd2Ms', 'd3Ms']; break;
        case 'session.confirm': fields = ['kind', 'lv', 'gate', 'account', 'desk', 'attempt',
            'helloHash', 'challengeHash', 'g4Ms']; break;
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
            if (typeof value !== 'string' || value.length !== 36 ||
                !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)) fail('MALFORMED');
        } else if (['g1Ms', 'd2Ms', 'd3Ms', 'g4Ms'].includes(key)) {
            if (!Number.isSafeInteger(value) || value < 0) fail('MALFORMED');
        } else if (key === 'seq') {
            if (typeof value !== 'string' || !value.length || value.length > 20 || /[^0-9]/.test(value) ||
                (value.length > 1 && value[0] === '0') ||
                BigInt(value) > 18446744073709551615n) fail('MALFORMED');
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
            if (typeof code !== 'string' || code.length > 32 || !/^[a-z]/.test(code) || /[^a-z0-9_]/.test(code) ||
                code <= previous) fail('MALFORMED');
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
