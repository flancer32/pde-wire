// @ts-check
/**
 * @namespace Pde_Wire_Internal_Raw
 * @description Strict bounded JSON byte boundary; no message or authority semantics.
 */

export default class Raw {
    /** Construct a dependency-free raw byte boundary. */
    constructor() {
        const decoder = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true});
        const typed = Object.getPrototypeOf(Uint8Array.prototype);
        const getBuffer = /** @type {() => ArrayBuffer} */ (Object.getOwnPropertyDescriptor(typed, 'buffer')?.get);
        const getLength = /** @type {() => number} */ (Object.getOwnPropertyDescriptor(typed, 'byteLength')?.get);
        const getResizable = /** @type {() => boolean} */ (Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'resizable')?.get);
        const getOffset = /** @type {() => number} */ (Object.getOwnPropertyDescriptor(typed, 'byteOffset')?.get);

        /**
         * @param {Pde_Wire_Internal_FailureCode} code
         * @returns {never}
         */
        const fail = function (code) {
            throw Object.assign(new Error(`Wire raw JSON: ${code}`), {code});
        };

        // Read only own data properties. Local argument validation never executes getters.
        /**
         * @param {unknown} object
         * @param {string} key
         * @returns {any}
         */
        const field = function (object, key) {
            if (object === null || typeof object !== 'object') fail('INVALID_INPUT');
            const descriptor = Object.getOwnPropertyDescriptor(object, key);
            if (!descriptor || !Object.hasOwn(descriptor, 'value')) fail('INVALID_INPUT');
            return descriptor.value;
        };

        /**
         * @param {string} text
         * @param {boolean} integerOnly
         * @param {boolean} nonnegative
         * @returns {void}
         */
        const number = function (text, integerOnly, nonnegative) {
            // The lexical scanner has already checked JSON number syntax. Work and
            // storage are linear in the input, never in the exponent's numeric value.
            const match = /^-?(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(text);
            if (!match) return fail('MALFORMED');
            const fraction = match[2] || '';
            const digits = (match[1] + fraction).replace(/^0+/, '');
            if (!digits) return; // Includes zero with an arbitrarily long exponent.
            const exponentText = match[3] || '0';
            const negative = exponentText[0] === '-';
            const cap = text.length + 32;
            let exponent = 0;
            for (let i = /^[+-]/.test(exponentText) ? 1 : 0; i < exponentText.length; i++) {
                exponent = Math.min(cap, exponent * 10 + exponentText.charCodeAt(i) - 48);
            }
            if (negative) exponent = -exponent;
            let end = digits.length;
            while (digits[end - 1] === '0') end--;
            const shift = exponent - fraction.length + digits.length - end;
            if ((integerOnly && shift < 0) || (nonnegative && text[0] === '-')) fail('MALFORMED');
            if (shift >= 0) {
                const length = end + shift;
                if (length > 16 || (length === 16 &&
                    digits.slice(0, end).padEnd(16, '0') > '9007199254740991')) fail('MALFORMED');
            }
            const value = Number(text);
            if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) {
                fail('MALFORMED');
            }
        };

        /**
         * @param {unknown} input Own data properties bytes and limits; ordinary, nonshared Uint8Array.
         * @param {ReadonlyArray<string>} [integerFields] Root numeric fields requiring exact nonnegative integer tokens.
         * @param {boolean} [integersOnly] Require exact signed safe integers for every numeric token.
         * @param {ReadonlyArray<string>} [signedIntegerFields] Root numeric fields requiring exact signed safe integer tokens.
         * @param {boolean} [snapshotTimeouts] Select only snapshot.operations[*].timeoutMs numeric tokens.
         * @returns {Pde_Wire_Internal_JsonValue}
         */
        this.parse = function (input, integerFields = [], integersOnly = false, signedIntegerFields = [], snapshotTimeouts = false) {
            const bytes = field(input, 'bytes');
            const limits = field(input, 'limits');
            const maxBytes = field(limits, 'maxBytes');
            const maxDepth = field(limits, 'maxDepth');
            const maxTokens = field(limits, 'maxTokens');
            for (const limit of [maxBytes, maxDepth, maxTokens]) {
                if (!Number.isSafeInteger(limit) || limit <= 0) fail('INVALID_INPUT');
            }
            if (!Array.isArray(integerFields) || !Array.isArray(signedIntegerFields) || typeof integersOnly !== 'boolean' || typeof snapshotTimeouts !== 'boolean') fail('INVALID_INPUT');
            const selectedFields = new Set();
            const signedFields = new Set();
            for (const [fields, selected] of /** @type {const} */ ([[integerFields, selectedFields], [signedIntegerFields, signedFields]])) {
                for (let index = 0; index < fields.length; index++) {
                    const descriptor = Object.getOwnPropertyDescriptor(fields, String(index));
                    if (!descriptor || !Object.hasOwn(descriptor, 'value') || typeof descriptor.value !== 'string') {
                        fail('INVALID_INPUT');
                    }
                    selected.add(descriptor.value);
                }
            }
            if (!(bytes instanceof Uint8Array) || Object.getPrototypeOf(bytes) !== Uint8Array.prototype) {
                fail('INVALID_INPUT');
            }
            let view;
            try {
                const buffer = getBuffer.call(bytes);
                if (Object.getPrototypeOf(buffer) !== ArrayBuffer.prototype || getResizable.call(buffer)) fail('INVALID_INPUT');
                view = new Uint8Array(buffer, getOffset.call(bytes), getLength.call(bytes));
            } catch { fail('INVALID_INPUT'); }
            if (view.byteLength > maxBytes) fail('LIMIT_EXCEEDED');
            if (view[0] === 0xef && view[1] === 0xbb && view[2] === 0xbf) fail('MALFORMED');

            let text;
            try { text = decoder.decode(view); }
            catch { fail('MALFORMED'); }
            // This guard intentionally does not implement JSON grammar: no value,
            // comma, colon, or object-member grammar state. JSON.parse owns grammar.
            /** @type {(Set<string>|null)[]} */
            const stack = [];
            const lexeme = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|true|false|null/y;
            // Scope states: root object=0, snapshot object=1, operations array=2,
            // operation object=3, everything else=-1. Decoded member names make
            // escaped spellings identical; no Definition/Resource subtree inherits 3.
            /** @type {number[]} */
            const scopes = [];
            /** @type {string[]} */
            const members = [];
            let rootField = '';
            let tokens = 0;
            for (let i = 0; i < text.length;) {
                const c = text[i];
                if (c === ' ' || c === '\t' || c === '\r' || c === '\n') { i++; continue; }
                if (++tokens > maxTokens) fail('LIMIT_EXCEEDED');
                if (c === '{' || c === '[') {
                    if (stack.length >= maxDepth) fail('LIMIT_EXCEEDED');
                    const parent = scopes.at(-1);
                    const member = members.at(-1);
                    const scope = !stack.length && c === '{' ? 0 :
                        parent === 0 && member === 'snapshot' && c === '{' ? 1 :
                        parent === 1 && member === 'operations' && c === '[' ? 2 :
                        parent === 2 && c === '{' ? 3 : -1;
                    scopes.push(scope); members.push('');
                    stack.push(c === '{' ? new Set() : null);
                    i++;
                } else if (c === '}' || c === ']') {
                    if (!stack.length || (c === '}' ? stack.at(-1) === null : stack.at(-1) !== null)) {
                        fail('MALFORMED');
                    }
                    stack.pop(); scopes.pop(); members.pop();
                    i++;
                } else if (c === ':' || c === ',') {
                    i++;
                } else if (c === '"') {
                    const start = i++;
                    while (i < text.length && text[i] !== '"') {
                        if (text[i] === '\\') i++;
                        i++;
                    }
                    if (i >= text.length) fail('MALFORMED');
                    let value;
                    try { value = JSON.parse(text.slice(start, ++i)); }
                    catch { fail('MALFORMED'); }
                    if (!value.isWellFormed()) fail('MALFORMED');
                    let next = i;
                    while (/[\x20\t\r\n]/.test(text[next] || '') && next < text.length) next++;
                    if (text[next] === ':') {
                        const keys = stack.at(-1);
                        if (!keys) fail('MALFORMED');
                        if (keys.has(value)) fail('MALFORMED');
                        keys.add(value);
                        members[members.length - 1] = value;
                        if (stack.length === 1) rootField = value;
                    }
                } else {
                    lexeme.lastIndex = i;
                    const match = lexeme.exec(text);
                    if (!match) fail('MALFORMED');
                    if (c === '-' || (c >= '0' && c <= '9')) {
                        const selected = stack.length === 1 && stack[0] !== null && selectedFields.has(rootField);
                        const signed = stack.length === 1 && stack[0] !== null && signedFields.has(rootField);
                        const nested = snapshotTimeouts && scopes.at(-1) === 3 && members.at(-1) === 'timeoutMs';
                        number(match[0], integersOnly || selected || signed || nested, selected || nested);
                    }
                    i = lexeme.lastIndex;
                }
            }
            let value;
            try { value = JSON.parse(text); }
            catch { fail('MALFORMED'); }
            // Native parse creates detached ordinary own data properties, including
            // __proto__. Iterative freezing avoids call-stack dependence on maxDepth.
            const pending = [value];
            while (pending.length) {
                const current = pending.pop();
                if (current !== null && typeof current === 'object') {
                    Object.freeze(current);
                    for (const key of Object.keys(current)) pending.push(current[key]);
                }
            }
            return value;
        };
    }
}
