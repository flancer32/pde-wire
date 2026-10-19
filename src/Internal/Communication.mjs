// @ts-check
/**
 * @namespace Pde_Wire_Internal_Communication
 * @description Fixed four-kind communication shapes derived from the reviewed Wire v1 schemas.
 */

/**
 * @param {Pde_Wire_FailureCode} code
 * @returns {never}
 */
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
 * Validate all own fields before constructing detached, immutable data.
 * Schema correspondence: resources/wire-v1/schemas.json #/$defs/channel.*,
 * Digest plus wire-v1.md pad-bit rule, UUID without version/variant restrictions.
 * @param {unknown} message
 * @returns {Pde_Wire_ChannelCommunicationMessage}
 */
export function validate(message) {
    if (message === null || typeof message !== 'object' ||
        ![null, Object.prototype].includes(Object.getPrototypeOf(message))) fail('MALFORMED');
    // Descriptors include symbols and nonenumerable own fields: none may disappear
    // silently during JSON serialization. Never read message properties directly.
    const descriptors = Object.getOwnPropertyDescriptors(message);
    for (const key of Reflect.ownKeys(descriptors)) {
        const field = Reflect.get(descriptors, key);
        if (typeof key !== 'string' || !Object.hasOwn(field, 'value') || !field.enumerable) fail('MALFORMED');
    }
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
        default: return fail('UNSUPPORTED');
    }
    if (Reflect.ownKeys(descriptors).length !== fields.length ||
        fields.some(key => !Object.hasOwn(descriptors, key))) fail('MALFORMED');
    const result = Object.create(null);
    for (const key of fields) {
        const value = descriptors[key].value;
        if (key === 'channel' || key === 'query') {
            // 32 bytes = 256 bits = 42 sextets plus four data bits. The final
            // sextet's low two bits must be zero; regex length alone is insufficient.
            if (typeof value !== 'string' || value.length !== 43 ||
                !/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(value)) fail('MALFORMED');
        } else if (key === 'desk') {
            if (typeof value !== 'string' || value.length !== 36 ||
                !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)) fail('MALFORMED');
        }
        result[key] = value;
    }
    return Object.freeze(result);
}
