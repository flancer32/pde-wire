// @ts-check
/**
 * @namespace Pde_Wire_Internal_Communication
 * @description Fixed communication shapes derived from the reviewed Wire v1 schemas.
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
    if (['startMs', 'timeoutMs', 'gateMs'].includes(key)) {
        if (!Number.isSafeInteger(value) || /** @type {number} */ (value) < 0) fail('MALFORMED');
        return;
    }
    if (key === 'session' && value === null) return;
    if (typeof value !== 'string') fail('MALFORMED');
    if (['channel', 'query', 'deskPublicKey', 'connection', 'request', 'authorization', 'attempt', 'session',
        'requestHash', 'action', 'expectedAuthorization'].includes(key)) {
        // 256 bits: the final sextet's low two bits must be zero.
        if (value.length !== 43 || !/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(value)) fail('MALFORMED');
    } else if (['desk', 'account', 'office', 'invocation', 'targetOffice'].includes(key)) {
        if (value.length !== 36 ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)) fail('MALFORMED');
    } else if (['officeCode', 'mountCode', 'grant'].includes(key)) {
        if (value.length > 32 || !/^[a-z]/.test(value) || /[^a-z0-9_]/.test(value)) fail('MALFORMED');
    } else if (key === 'jws') {
        // Opaque lexical Compact envelope only: no binary decoding or verification.
        if (/[^A-Za-z0-9_.-]/.test(value) || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value)) {
            fail('MALFORMED');
        }
    } else if (key === 'reason' || key === 'stage') {
        if (!value.isWellFormed()) fail('MALFORMED');
    } else if (key === 'status') {
        if (value !== 'ready' && value !== 'failed') fail('MALFORMED');
    } else if (key === 'certainty') {
        if (!['confirmed', 'inferred', 'unknown', 'contradictory'].includes(value)) fail('MALFORMED');
    } else if (key === 'layer') {
        if (value !== 'communication' && value !== 'logical') fail('MALFORMED');
    } else if (key === 'operation') {
        if (!['remove-gate', 'remove-desk', 'reassociate', 'set-grants'].includes(value)) fail('MALFORMED');
    } else if (key === 'endpoint') {
        if (value !== 'gate' && value !== 'desk') fail('MALFORMED');
    } else if (key === 'result') {
        if (!['applied', 'rejected', 'unknown'].includes(value)) fail('MALFORMED');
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
 * Correspondence: schemas.json selected communication kinds, MountView, Route and scalars;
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
    if (cv !== 1 && !(cv === 2 && ['gate.prepare', 'gate.prepare.cancel', 'office.prepared', 'gate.prepared'].includes(kind))) fail('UNSUPPORTED');
    if (kind === 'gate.prepare.cancel' && cv !== 2) fail('UNSUPPORTED');
    let fields;
    switch (kind) {
        case 'channel.hello':
        case 'channel.ready': fields = ['kind', 'cv', 'channel']; break;
        case 'channel.identity.query': fields = ['kind', 'cv', 'channel', 'query']; break;
        case 'channel.identity': fields = ['kind', 'cv', 'channel', 'query', 'desk']; break;
        case 'channel.key': fields = ['kind', 'cv', 'channel', 'query', 'desk', 'deskPublicKey']; break;
        case 'office.connected': fields = ['kind', 'cv', 'connection']; break;
        case 'office.attach':
        case 'office.attached': fields = ['kind', 'cv', 'connection', 'request', 'account', 'office']; break;
        case 'office.registry.query': fields = ['kind', 'cv', 'request', 'account']; break;
        case 'office.registry': fields = ['kind', 'cv', 'request', 'account', 'mounts']; break;
        case 'office.signout':
        case 'office.signedout': fields = ['kind', 'cv', 'request', 'connection', 'account', 'office']; break;
        case 'gate.transit': fields = ['kind', 'cv', 'account', 'office', 'desk', 'jws']; break;
        case 'office.transit': fields = ['kind', 'cv', 'connection', 'account', 'office', 'desk', 'jws']; break;
        case 'channel.transit': fields = ['kind', 'cv', 'channel', 'account', 'office', 'desk', 'jws']; break;
        case 'gate.prepare': fields = ['kind', 'cv', 'account', 'office', 'desk', 'invocation', 'route',
            'authorization', ...(cv === 1 ? ['startMs', 'timeoutMs'] : ['active'])]; break;
        case 'gate.prepare.cancel': fields = ['kind', 'cv', 'connection', 'account', 'office', 'desk', 'invocation']; break;
        case 'office.prepared':
            fields = ['kind', 'cv', 'connection', 'account', 'office', 'desk', 'invocation', 'route',
                'authorization', 'status', 'session'];
            if (descriptors.status?.value === 'failed') fields.push('reason');
            break;
        case 'gate.prepared': fields = ['kind', 'cv', 'account', 'office', 'desk', 'invocation', 'route',
            'authorization', 'session', ...(cv === 1 ? ['gateMs'] : [])]; break;
        case 'office.not-forwarded': fields = ['kind', 'cv', 'connection', 'account', 'office', 'invocation',
            'requestHash', 'route', 'reason']; break;
        case 'office.observation': fields = ['kind', 'cv', 'connection', 'account', 'office', 'invocation',
            'stage', 'certainty']; break;
        case 'communication.unsupported': fields = ['kind', 'cv', 'layer', 'supported']; break;
        case 'admin.request':
            fields = ['kind', 'cv', 'action', 'account', 'desk', 'expectedAuthorization', 'operation'];
            if (descriptors.operation?.value === 'reassociate') fields.push('targetOffice');
            if (descriptors.operation?.value === 'set-grants') fields.push('grants');
            break;
        case 'admin.evidence': fields = ['kind', 'cv', 'action', 'account', 'desk', 'authorization',
            'endpoint', 'operation', 'result', 'reason']; break;
        default: return fail('UNSUPPORTED');
    }
    if (Reflect.ownKeys(descriptors).length !== fields.length ||
        fields.some(key => !Object.hasOwn(descriptors, key))) fail('MALFORMED');

    const arrayKey = fields.find(key => ['mounts', 'grants', 'supported', 'active'].includes(key));
    const array = arrayKey ? descriptors[arrayKey].value : null;
    if (arrayKey && (!Array.isArray(array) || Object.getPrototypeOf(array) !== Array.prototype)) fail('MALFORMED');
    // Genuine ordinary arrays have an own data length; do not read elements yet.
    const count = arrayKey ? Object.getOwnPropertyDescriptor(array, 'length')?.value : 0;
    const registry = arrayKey === 'mounts';
    const hasRoute = fields.includes('route');
    const depth = registry ? (count ? 3 : 2) : hasRoute || arrayKey ? 2 : 1;
    // Each nested value replaces one scalar token in the flat object formula.
    const tokens = 4 * fields.length + 1 + (hasRoute ? 8 : 0) +
        (arrayKey ? 1 + (registry ? 21 : 1) * count + Math.max(0, count - 1) : 0);
    if (limits && (depth > limits.maxDepth || tokens > limits.maxTokens || count > limits.maxBytes)) {
        fail('LIMIT_EXCEEDED');
    }
    if (arrayKey && Reflect.ownKeys(array).length !== count + 1) fail('MALFORMED');
    if (arrayKey === 'active' && (count < 1 || count > 1024)) fail('MALFORMED');
    if (arrayKey === 'supported' && count !== 1) fail('MALFORMED');
    if (kind === 'admin.evidence') {
        const owner = ['remove-gate', 'reassociate'].includes(descriptors.operation.value) ? 'gate' : 'desk';
        if (descriptors.endpoint.value !== owner) fail('MALFORMED');
    }

    if ((kind === 'office.prepared' && descriptors.status.value === 'failed' && descriptors.session.value !== null) ||
        (kind === 'gate.prepared' && descriptors.session.value === null)) fail('MALFORMED');

    // Measure exact JSON UTF-8 bytes without serializing caller objects or creating
    // oversized escaped strings/buffers. Stop before copying the checked graph.
    let byteLength = 0;
    /** @param {number} size */
    const addBytes = function (size) {
        if (limits) {
            byteLength += size;
            if (byteLength > limits.maxBytes) fail('LIMIT_EXCEEDED');
        }
    };
    /** @param {string} value */
    const stringBytes = function (value) {
        addBytes(2); // quotes
        for (let index = 0; index < value.length; index++) {
            const unit = value.charCodeAt(index);
            if (unit === 34 || unit === 92 || [8, 9, 10, 12, 13].includes(unit)) addBytes(2);
            else if (unit < 32) addBytes(6);
            else if (unit < 128) addBytes(1);
            else if (unit < 2048) addBytes(2);
            else if (unit >= 0xd800 && unit <= 0xdbff) { addBytes(4); index++; }
            else addBytes(3);
        }
    };
    /** @param {PropertyDescriptorMap} data @param {ReadonlyArray<string>} names */
    const checkScalars = function (data, names) {
        addBytes(2 + Math.max(0, names.length - 1)); // braces and commas
        for (const key of names) {
            addBytes(key.length + 3); // quoted ASCII name and colon
            if (key === arrayKey || key === 'route') continue;
            const value = data[key].value;
            // Cheap lower bound before inspecting unbounded Origin/JWS/reason/stage strings.
            if (limits && typeof value === 'string' && value.length > limits.maxBytes - byteLength) {
                fail('LIMIT_EXCEEDED');
            }
            if (key !== 'kind' && key !== 'cv') scalar(key, value);
            if (limits) {
                if (typeof value === 'string') stringBytes(value);
                else addBytes(JSON.stringify(value).length);
            }
        }
    };
    checkScalars(descriptors, fields);
    const mountFields = ['desk', 'origin', 'office', 'officeCode', 'mountCode'];
    if (arrayKey) {
        const seen = new Set();
        addBytes(2 + Math.max(0, count - 1)); // brackets and commas
        for (let index = 0; index < count; index++) {
            const element = Object.getOwnPropertyDescriptor(array, String(index));
            if (!element || !Object.hasOwn(element, 'value') || !element.enumerable) fail('MALFORMED');
            if (registry) checkScalars(record(element.value, mountFields), mountFields);
            else if (arrayKey === 'supported') {
                if (element.value !== 1) fail('MALFORMED');
                addBytes(1);
            } else {
                scalar(arrayKey === 'active' ? 'invocation' : 'grant', element.value);
                if (seen.has(element.value)) fail('MALFORMED');
                seen.add(element.value);
                stringBytes(element.value);
            }
        }
        if (arrayKey === 'active' && !seen.has(descriptors.invocation.value)) fail('MALFORMED');
    }
    const routeFields = ['office', 'attempt'];
    const route = hasRoute ? record(descriptors.route.value, routeFields) : null;
    if (route) {
        checkScalars(route, routeFields);
        if (route.office.value !== descriptors.office.value) fail('MALFORMED');
    }
    // All fields and all ceilings passed. Plain synchronous inputs cannot change
    // during this copy; hostile Proxies/compromised intrinsics are outside the model.
    const result = copy(descriptors, fields);
    if (arrayKey) {
        const output = [];
        for (let index = 0; index < count; index++) {
            const element = Object.getOwnPropertyDescriptor(array, String(index));
            output.push(registry ? Object.freeze(copy(Object.getOwnPropertyDescriptors(element?.value), mountFields)) : element?.value);
        }
        result[arrayKey] = Object.freeze(output);
    }
    if (route) result.route = Object.freeze(copy(route, routeFields));
    return /** @type {Pde_Wire_SupportedCommunicationMessage} */ (Object.freeze(result));
}
