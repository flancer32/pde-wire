// @ts-check
/**
 * @namespace Pde_Wire_Internal_Json
 * @description Bounded descriptor-only immutable I-JSON detachment shared by untrusted value boundaries.
 */

/**
 * Iterative descriptor-only copy. Account for the exact compact JSON representation
 * before allocating children. Shared acyclic subtrees are copied independently.
 * @param {unknown} source
 * @param {Pde_Wire_Limits} limits
 * @param {boolean} [logical=false] Use the trusted internal Logical caller context.
 * @returns {Pde_Wire_Internal_JsonValue}
 */
export const detach = function (source, limits, logical = false) {
    /** @param {Pde_Wire_FailureCode} code @returns {never} */
    const fail = function (code) {
        const prefix = logical ? 'Wire logical' : 'Wire Definition';
        throw Object.assign(new Error(`${prefix}: ${code}`), {code});
    };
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


/**
 * Serialize only an already detached checked graph without native recursive traversal.
 * The caller has charged the entire compact output and tokens before this operation.
 * @param {Pde_Wire_Internal_JsonValue} value
 * @returns {string}
 */
export function stringify(value) {
    /** @type {Array<{value?: Pde_Wire_Internal_JsonValue, text?: string}>} */
    const pending = [{value}];
    const chunks = [];
    while (pending.length) {
        const task = /** @type {NonNullable<ReturnType<typeof pending.pop>>} */ (pending.pop());
        if (task.text !== undefined) { chunks.push(task.text); continue; }
        const current = task.value;
        if (current === null || typeof current !== 'object') { chunks.push(JSON.stringify(current)); continue; }
        const array = Array.isArray(current);
        const keys = Object.keys(current);
        chunks.push(array ? '[' : '{');
        pending.push({text: array ? ']' : '}'});
        for (let index = keys.length - 1; index >= 0; index--) {
            const key = keys[index];
            pending.push({value: /** @type {any} */ (current)[key]});
            if (!array) pending.push({text: JSON.stringify(key) + ':'});
            if (index) pending.push({text: ','});
        }
    }
    return chunks.join('');
}
