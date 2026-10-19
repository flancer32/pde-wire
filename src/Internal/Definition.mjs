// @ts-check
/**
 * @namespace Pde_Wire_Internal_Definition
 * @description Safe complete Definition materialization, wrapper validation and baseline qualification.
 */

/** @param {Pde_Wire_FailureCode} code @returns {never} */
const fail = function (code) {
    throw Object.assign(new Error(`Wire Definition: ${code}`), {code});
};

/** @param {unknown} value @param {string} key @returns {unknown} */
const field = function (value, key) {
    if (value === null || typeof value !== 'object') fail('INVALID_INPUT');
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) fail('INVALID_INPUT');
    return descriptor.value;
};

/**
 * Iterative descriptor-only copy. Account for the exact compact JSON representation
 * before allocating children. Shared acyclic subtrees are copied independently.
 * @param {unknown} source
 * @param {Pde_Wire_Limits} limits
 * @returns {Pde_Wire_Internal_JsonValue}
 */
const detach = function (source, limits) {
    let bytes = 0;
    let tokens = 0;
    const active = new Set();
    /** @type {{value: any}} */
    const result = {value: undefined};
    /** @type {Array<{value: any, parent?: any, key?: string, depth: number, leave?: boolean}>} */
    const stack = [{value: source, parent: result, key: 'value', depth: 0}];
    /** @param {number} size @param {number} count */
    const charge = function (size, count) {
        if (size > limits.maxBytes - bytes || count > limits.maxTokens - tokens) fail('LIMIT_EXCEEDED');
        bytes += size;
        tokens += count;
    };
    /** @param {number} count @param {boolean} array */
    const preflight = function (count, array) {
        // Nonempty arrays need at least 2n+1 bytes/tokens (one-byte values).
        // Objects need at least 5n+1 bytes and 4n+1 tokens (empty keys).
        // Divide remaining safe-integer budgets rather than multiplying counts.
        if (count === 0) {
            if (limits.maxBytes - bytes < 2 || limits.maxTokens - tokens < 2) fail('LIMIT_EXCEEDED');
        } else if (count > Math.floor((limits.maxBytes - bytes - 1) / (array ? 2 : 5)) ||
            count > Math.floor((limits.maxTokens - tokens - 1) / (array ? 2 : 4))) fail('LIMIT_EXCEEDED');
    };
    /** @param {string} text @returns {number} */
    const stringSize = function (text) {
        if (text.length > limits.maxBytes - bytes) fail('LIMIT_EXCEEDED');
        if (!text.isWellFormed()) fail('MALFORMED');
        let size = 2;
        for (const character of text) {
            const cp = /** @type {number} */ (character.codePointAt(0));
            size += cp === 34 || cp === 92 || [8, 9, 10, 12, 13].includes(cp) ? 2 :
                cp < 32 ? 6 : cp < 128 ? 1 : cp < 2048 ? 2 : cp < 65536 ? 3 : 4;
            if (size > limits.maxBytes - bytes) fail('LIMIT_EXCEEDED');
        }
        return size;
    };
    while (stack.length) {
        const task = /** @type {NonNullable<ReturnType<typeof stack.pop>>} */ (stack.pop());
        const {value, parent, key, depth, leave} = task;
        if (leave) {
            active.delete(value);
            Object.freeze(parent);
            continue;
        }
        let output = value;
        if (value === null || typeof value === 'boolean') charge(value === null ? 4 : value ? 4 : 5, 1);
        else if (typeof value === 'string') charge(stringSize(value), 1);
        else if (typeof value === 'number') {
            if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) fail('MALFORMED');
            charge(JSON.stringify(value).length, 1);
        } else if (typeof value === 'object') {
            if (active.has(value)) fail('MALFORMED');
            const array = Array.isArray(value);
            if (array ? Object.getPrototypeOf(value) !== Array.prototype :
                ![null, Object.prototype].includes(Object.getPrototypeOf(value))) fail('MALFORMED');
            if (depth + 1 > limits.maxDepth) fail('LIMIT_EXCEEDED');
            // Real array length is an own data property; no getter is invoked.
            // Proxies/modified intrinsics remain outside the caller model.
            if (array) preflight(value.length, true);
            const keys = Reflect.ownKeys(value);
            const count = array ? value.length : keys.length;
            if (!array) preflight(count, false);
            if (array && keys.length !== count + 1) fail('MALFORMED');
            charge(2 + Math.max(0, count - 1) + (array ? 0 : count),
                2 + Math.max(0, count - 1) + (array ? 0 : count * 2));
            output = array ? [] : Object.create(null);
            active.add(value);
            stack.push({value, parent: output, depth, leave: true});
            for (let index = count - 1; index >= 0; index--) {
                const name = array ? String(index) : keys[index];
                if (typeof name !== 'string') fail('MALFORMED');
                if (!array) charge(stringSize(name), 0);
                const descriptor = Object.getOwnPropertyDescriptor(value, name);
                if (!descriptor || !Object.hasOwn(descriptor, 'value') || !descriptor.enumerable) fail('MALFORMED');
                stack.push({value: descriptor.value, parent: output, key: name, depth: depth + 1});
            }
        } else fail('MALFORMED');
        Object.defineProperty(parent, /** @type {string} */ (key),
            {value: output, enumerable: true, writable: true, configurable: true});
    }
    return result.value;
};

/** @param {unknown} value @returns {value is Record<string, any>} */
const record = function (value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
};

/**
 * @param {object} deps
 * @param {Pde_Wire_Internal_Schema} deps.schema
 * @param {Pde_Wire_Internal_Communication} deps.communication
 * @param {Pde_Wire_Internal_Schema_Formats} deps.formats
 * @returns {Pde_Wire_CheckDefinition}
 */
export default function Definition({schema, communication, formats}) {
    const uri = formats.get('uri');
    return function (input) {
        const source = field(input, 'definition');
        const limits = communication.readLimits(field(input, 'limits'));
        const data = /** @type {unknown} */ (detach(source, limits));
        if (!record(data) || Object.keys(data).length !== 2 ||
            !Object.hasOwn(data, 'format') || !Object.hasOwn(data, 'document') ||
            typeof data.format !== 'string' || !/^[a-zA-Z][a-zA-Z0-9+.-]*:.+$/.test(data.format) ||
            !(typeof uri === 'function' && uri(data.format))) fail('MALFORMED');
        /** @type {Set<import('../../types.js').DefinitionIssue>} */
        const issues = new Set();
        if (data.format !== 'urn:pde:definition:json-schema:1') issues.add('FORMAT_UNSUPPORTED');
        else {
            const doc = data.document;
            if (!record(doc) || typeof doc.description !== 'string' || !doc.description.length ||
                !record(doc.input) || doc.input.type !== 'object' ||
                (Object.hasOwn(doc, 'output') && !record(doc.output)) ||
                (Object.hasOwn(doc, 'constraints') && (!Array.isArray(doc.constraints) ||
                    doc.constraints.some(item => typeof item !== 'string' || !item.length))) ||
                (Object.hasOwn(doc, 'annotations') && !record(doc.annotations))) fail('MALFORMED');
            schema(doc.input, issues);
            if (Object.hasOwn(doc, 'output')) schema(doc.output, issues);
            if (Object.keys(doc).some(key => !['description', 'input', 'output', 'constraints', 'annotations'].includes(key))) {
                issues.add('EXTENSION_REVIEW_REQUIRED');
            }
        }
        const ordered = Object.freeze([...issues].sort());
        return Object.freeze({definition: /** @type {import('../../types.js').OperationDefinition} */ (data),
            support: ordered.length ? 'translator-required' : 'baseline', issues: ordered});
    };
}

export const __deps__ = Object.freeze({
    schema: 'Pde_Wire_Internal_Schema$',
    formats: 'npm:ajv-formats__default',
    communication: 'Pde_Wire_Internal_Communication',
});
