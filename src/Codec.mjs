// @ts-check
/**
 * @namespace Pde_Wire_Codec
 * @description Dependency-bearing producers for Wire v1 communication, unsigned logical payloads and Definition qualification.
 */

/**
 * @param {object} deps
 * @param {Pde_Wire_Internal_Raw} deps.raw
 * @param {Pde_Wire_Internal_Communication} deps.communication
 * @returns {Pde_Wire_DecodeCommunication}
 */
export function decodeCommunication({raw, communication}) {
    return function (input) {
        // Every communication number is an integer, including version constants
        // inside arrays. Preserve that evidence before binary64 rounding.
        return communication.validate(raw.parse(input, [], true));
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
        // The validator checks the nested shape and exact output ceilings before
        // copying. Only fresh records/arrays of checked scalars reach serialization.
        const data = communication.validate(message.value, ceilings);
        const bytes = encoder.encode(JSON.stringify(data));
        if (bytes.byteLength > ceilings.maxBytes) {
            throw Object.assign(new Error('Wire communication: LIMIT_EXCEEDED'), {code: 'LIMIT_EXCEEDED'});
        }
        return bytes;
    };
}

/**
 * @param {object} deps
 * @param {Pde_Wire_Internal_Raw} deps.raw
 * @param {Pde_Wire_Internal_Logical} deps.logical
 * @returns {Pde_Wire_DecodeLogical}
 */
export function decodeLogical({raw, logical}) {
    return function (input) {
        // Scope protocol integers to roots and direct Snapshot Operations; Resource fractions remain valid.
        return logical.validate(raw.parse(input, ['g1Ms', 'd2Ms', 'd3Ms', 'g4Ms', 'startMs', 'timeoutMs', 'timeMs'], false, ['lv'], true));
    };
}

/**
 * @param {object} deps
 * @param {Pde_Wire_Internal_Logical} deps.logical
 * @param {Pde_Wire_Internal_Json} deps.json
 * @returns {Pde_Wire_EncodeLogical}
 */
export function encodeLogical({logical, json}) {
    const encoder = new TextEncoder();
    return function (input) {
        if (input === null || typeof input !== 'object') {
            throw Object.assign(new Error('Wire logical: INVALID_INPUT'), {code: 'INVALID_INPUT'});
        }
        const message = Object.getOwnPropertyDescriptor(input, 'message');
        const limits = Object.getOwnPropertyDescriptor(input, 'limits');
        if (!message || !Object.hasOwn(message, 'value') || !limits || !Object.hasOwn(limits, 'value')) {
            throw Object.assign(new Error('Wire logical: INVALID_INPUT'), {code: 'INVALID_INPUT'});
        }
        const ceilings = logical.readLimits(limits.value);
        const data = logical.validate(message.value, ceilings);
        const bytes = encoder.encode(json.stringify(/** @type {Pde_Wire_Internal_JsonValue} */ (/** @type {unknown} */ (data))));
        if (bytes.byteLength > ceilings.maxBytes) {
            throw Object.assign(new Error('Wire logical: LIMIT_EXCEEDED'), {code: 'LIMIT_EXCEEDED'});
        }
        return bytes;
    };
}

/**
 * @param {object} deps
 * @param {Pde_Wire_CheckDefinition} deps.definition
 * @returns {Pde_Wire_CheckDefinition}
 */
export function checkDefinition({definition}) {
    return function (input) { return definition(input); };
}

export const __deps__ = Object.freeze({
    decodeLogical: Object.freeze({raw: 'Pde_Wire_Internal_Raw$', logical: 'Pde_Wire_Internal_Logical$'}),
    encodeLogical: Object.freeze({logical: 'Pde_Wire_Internal_Logical$', json: 'Pde_Wire_Internal_Json'}),
    checkDefinition: Object.freeze({definition: 'Pde_Wire_Internal_Definition$'}),
    decodeCommunication: Object.freeze({
        raw: 'Pde_Wire_Internal_Raw$',
        communication: 'Pde_Wire_Internal_Communication',
    }),
    encodeCommunication: Object.freeze({communication: 'Pde_Wire_Internal_Communication'}),
});
