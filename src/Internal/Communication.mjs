// @ts-check
/**
 * @namespace Pde_Wire_Internal_Communication
 * @description Fixed eleven-kind communication shapes derived from the reviewed Wire v1 schemas.
 */

/** @param {Pde_Wire_FailureCode} code @returns {never} */
const fail = function (code) {
    throw Object.assign(new Error(`Wire communication: ${code}`), {code});
};

/**
 * Validate explicit host ceilings without invoking local accessors.
 * @param {unknown} value
 * @returns {Pde_Wire_Limits}
 */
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

/**
 * Inspect every own property, including symbols and nonenumerable properties.
 * @param {unknown} value
 * @param {ReadonlyArray<string>} [fields]
 * @returns {PropertyDescriptorMap}
 */
const record = function (value, fields) {
    if (value === null || typeof value !== 'object' ||
        ![null, Object.prototype].includes(Object.getPrototypeOf(value))) fail('MALFORMED');
    const descriptors = Object.getOwnPropertyDescriptors(value);
    const keys = Reflect.ownKeys(descriptors);
    if (fields && (keys.length !== fields.length || fields.some(key => !Object.hasOwn(descriptors, key)))) {
        fail('MALFORMED');
    }
    for (const key of keys) {
        const field = Reflect.get(descriptors, key);
        if (typeof key !== 'string' || !Object.hasOwn(field, 'value') || !field.enumerable) fail('MALFORMED');
    }
    return descriptors;
};

/** @param {string} key @param {unknown} value */
const scalar = function (key, value) {
    if (typeof value !== 'string') fail('MALFORMED');
    if (['channel', 'query', 'connection', 'request'].includes(key)) {
        // 256 bits: the final sextet's low two bits must be zero.
        if (value.length !== 43 || !/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(value)) fail('MALFORMED');
    } else if (['desk', 'account', 'office'].includes(key)) {
        if (value.length !== 36 ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)) fail('MALFORMED');
    } else if (key === 'officeCode' || key === 'mountCode') {
        if (value.length > 32 || !/^[a-z]/.test(value) || /[^a-z0-9_]/.test(value)) fail('MALFORMED');
    } else if (key === 'origin') {
        // The schema is only a lexical prefilter. Exact origin equality rejects
        // normalization (IDNs, case, default ports, whitespace, paths, escapes).
        if (!/^https:\/\/[^/?#]+$/.test(value) || /[^\x21-\x7e]/.test(value)) fail('MALFORMED');
        try {
            const url = new URL(value);
            if (url.protocol !== 'https:' || url.username || url.password || url.origin !== value) fail('MALFORMED');
        } catch {
            fail('MALFORMED');
        }
    }
};

/**
 * @param {PropertyDescriptorMap} descriptors
 * @param {ReadonlyArray<string>} fields
 * @returns {Record<string, any>}
 */
const copy = function (descriptors, fields) {
    const result = Object.create(null);
    for (const key of fields) result[key] = descriptors[key].value;
    return result;
};

/**
 * Validate before constructing detached, immutable data. Optional outbound ceilings
 * bound the known JSON shape before copying; incoming data was already bounded by Raw.
 * Correspondence: schemas.json channel.*, selected office.*, MountView and scalars;
 * wire-v1.md additionally requires Digest pad bits and semantic canonical origins.
 * @param {unknown} message
 * @param {Pde_Wire_Limits} [limits]
 * @returns {Pde_Wire_SupportedCommunicationMessage}
 */
export function validate(message, limits) {
    const descriptors = record(message);
    const kind = descriptors.kind?.value;
    const cv = descriptors.cv?.value;
    if (typeof kind !== 'string' || !kind.length || !kind.isWellFormed() ||
        !Number.isSafeInteger(cv)) fail('MALFORMED');
    if (cv !== 1) fail('UNSUPPORTED');
    let fields;
    switch (kind) {
        case 'channel.hello':
        case 'channel.ready': fields = ['kind', 'cv', 'channel']; break;
        case 'channel.identity.query': fields = ['kind', 'cv', 'channel', 'query']; break;
        case 'channel.identity': fields = ['kind', 'cv', 'channel', 'query', 'desk']; break;
        case 'office.connected': fields = ['kind', 'cv', 'connection']; break;
        case 'office.attach':
        case 'office.attached': fields = ['kind', 'cv', 'connection', 'request', 'account', 'office']; break;
        case 'office.registry.query': fields = ['kind', 'cv', 'request', 'account']; break;
        case 'office.registry': fields = ['kind', 'cv', 'request', 'account', 'mounts']; break;
        case 'office.signout':
        case 'office.signedout': fields = ['kind', 'cv', 'request', 'connection', 'account', 'office']; break;
        default: return fail('UNSUPPORTED');
    }
    if (Reflect.ownKeys(descriptors).length !== fields.length ||
        fields.some(key => !Object.hasOwn(descriptors, key))) fail('MALFORMED');

    const mounts = descriptors.mounts?.value;
    const registry = kind === 'office.registry';
    if (registry && (!Array.isArray(mounts) || Object.getPrototypeOf(mounts) !== Array.prototype)) fail('MALFORMED');
    // A genuine ordinary array has an own data length; never read element values.
    const count = registry ? Object.getOwnPropertyDescriptor(mounts, 'length')?.value : 0;
    const depth = registry ? (count ? 3 : 2) : 1;
    const tokens = registry ? 22 + 21 * count + Math.max(0, count - 1) : 4 * fields.length + 1;
    if (limits && (depth > limits.maxDepth || tokens > limits.maxTokens || count > limits.maxBytes)) {
        fail('LIMIT_EXCEEDED');
    }
    if (registry && Reflect.ownKeys(mounts).length !== count + 1) fail('MALFORMED');

    // Every accepted scalar is ASCII. Measure exact JSON bytes including escaping
    // without ever stringifying caller objects. Stop before copying/serializing them.
    let byteLength = 0;
    /** @param {number} size */
    const addBytes = function (size) {
        if (limits) {
            byteLength += size;
            if (byteLength > limits.maxBytes) fail('LIMIT_EXCEEDED');
        }
    };
    /** @param {PropertyDescriptorMap} data @param {ReadonlyArray<string>} names */
    const checkScalars = function (data, names) {
        addBytes(2 + Math.max(0, names.length - 1)); // braces and commas
        for (const key of names) {
            addBytes(key.length + 3); // quoted ASCII name and colon
            if (key === 'mounts') continue;
            const value = data[key].value;
            // An origin has no protocol-wide length maximum. Bound its lexical/
            // URL/escaping work by the explicit byte ceiling first.
            if (limits && typeof value === 'string' && value.length > limits.maxBytes - byteLength) {
                fail('LIMIT_EXCEEDED');
            }
            if (key !== 'kind' && key !== 'cv') scalar(key, value);
            if (limits) addBytes(JSON.stringify(value).length);
        }
    };
    checkScalars(descriptors, fields);
    const mountFields = ['desk', 'origin', 'office', 'officeCode', 'mountCode'];
    if (registry) {
        addBytes(2 + Math.max(0, count - 1)); // brackets and commas
        for (let index = 0; index < count; index++) {
            const element = Object.getOwnPropertyDescriptor(mounts, String(index));
            if (!element || !Object.hasOwn(element, 'value') || !element.enumerable) fail('MALFORMED');
            checkScalars(record(element.value, mountFields), mountFields);
        }
    }
    // All fields and all ceilings passed. Plain synchronous inputs cannot change
    // during this copy; hostile Proxies/compromised intrinsics are outside the model.
    const result = copy(descriptors, fields);
    if (registry) {
        const output = [];
        for (let index = 0; index < count; index++) {
            const element = Object.getOwnPropertyDescriptor(mounts, String(index));
            output.push(Object.freeze(copy(Object.getOwnPropertyDescriptors(element?.value), mountFields)));
        }
        result.mounts = Object.freeze(output);
    }
    return /** @type {Pde_Wire_SupportedCommunicationMessage} */ (Object.freeze(result));
}
