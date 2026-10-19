// @ts-check
/**
 * @namespace Pde_Wire_Codec
 * @description Dependency-bearing producers for the four-kind Wire v1 channel subset.
 */

/**
 * @param {object} deps
 * @param {Pde_Wire_Internal_Raw} deps.raw
 * @param {Pde_Wire_Internal_Communication} deps.communication
 * @returns {Pde_Wire_DecodeCommunication}
 */
export function decodeCommunication({raw, communication}) {
    return function (input) {
        // Raw owns local input validation and all byte/lexical limits, once.
        return communication.validate(raw.parse(input));
    };
}

/**
 * @param {object} deps
 * @param {Pde_Wire_Internal_Communication} deps.communication
 * @returns {Pde_Wire_EncodeCommunication}
 */
export function encodeCommunication({communication}) {
    const encoder = new TextEncoder();
    return function (input) {
        if (input === null || typeof input !== 'object') {
            throw Object.assign(new Error('Wire communication: INVALID_INPUT'), {code: 'INVALID_INPUT'});
        }
        const message = Object.getOwnPropertyDescriptor(input, 'message');
        const limits = Object.getOwnPropertyDescriptor(input, 'limits');
        if (!message || !Object.hasOwn(message, 'value') || !limits || !Object.hasOwn(limits, 'value')) {
            throw Object.assign(new Error('Wire communication: INVALID_INPUT'), {code: 'INVALID_INPUT'});
        }
        const ceilings = communication.readLimits(limits.value);
        const data = communication.validate(message.value);
        // These closed, flat objects have n members: 2 braces, n names, n colons,
        // n scalar values and n-1 commas = 4n+1 tokens; depth is exactly one.
        if (4 * Object.keys(data).length + 1 > ceilings.maxTokens) {
            throw Object.assign(new Error('Wire communication: LIMIT_EXCEEDED'), {code: 'LIMIT_EXCEEDED'});
        }
        // validate() created a null-prototype record of checked scalars. It cannot
        // call caller-owned toJSON hooks, drop fields, or coerce unsupported values.
        const bytes = encoder.encode(JSON.stringify(data));
        if (bytes.byteLength > ceilings.maxBytes) {
            throw Object.assign(new Error('Wire communication: LIMIT_EXCEEDED'), {code: 'LIMIT_EXCEEDED'});
        }
        return bytes;
    };
}

export const __deps__ = Object.freeze({
    decodeCommunication: Object.freeze({
        raw: 'Pde_Wire_Internal_Raw$',
        communication: 'Pde_Wire_Internal_Communication',
    }),
    encodeCommunication: Object.freeze({communication: 'Pde_Wire_Internal_Communication'}),
});
