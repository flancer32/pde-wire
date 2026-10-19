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

/** @param {unknown} value @returns {value is Record<string, any>} */
const record = function (value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
};

/**
 * Qualify trusted detached JSON without copying or revalidating its data graph.
 * @param {object} deps
 * @param {Pde_Wire_Internal_Schema} deps.schema
 * @param {Pde_Wire_Internal_Schema_Formats} deps.formats
 * @returns {Pde_Wire_Internal_DefinitionQualifier}
 */
export function qualify({schema, formats}) {
    const uri = formats.get('uri');
    return function (value) {
        const data = /** @type {unknown} */ (value);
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

/**
 * @param {object} deps
 * @param {Pde_Wire_Internal_Json} deps.json
 * @param {Pde_Wire_Internal_DefinitionQualifier} deps.qualifier
 * @param {Pde_Wire_Internal_Communication} deps.communication
 * @returns {Pde_Wire_CheckDefinition}
 */
export default function Definition({json, qualifier, communication}) {
    return function (input) {
        const source = field(input, 'definition');
        const limits = communication.readLimits(field(input, 'limits'));
        return qualifier(json.detach(source, limits));
    };
}

export const __deps__ = Object.freeze({
    default: Object.freeze({json: 'Pde_Wire_Internal_Json', qualifier: 'Pde_Wire_Internal_Definition__qualify$',
        communication: 'Pde_Wire_Internal_Communication'}),
    qualify: Object.freeze({schema: 'Pde_Wire_Internal_Schema$', formats: 'npm:ajv-formats__default'}),
});
