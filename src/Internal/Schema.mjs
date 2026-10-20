// @ts-check
/**
 * @namespace Pde_Wire_Internal_Schema
 * @description Fixed Draft 2020-12 meta-validation and document-local reference/support qualification.
 */

const dialect = 'https://json-schema.org/draft/2020-12/schema';
const vocabulary = new Set(['core', 'applicator', 'unevaluated', 'validation', 'meta-data',
    'format-annotation', 'content'].map(name => `https://json-schema.org/draft/2020-12/vocab/${name}`));
const maps = ['$defs', 'definitions', 'properties', 'patternProperties', 'dependentSchemas'];
const lists = ['allOf', 'anyOf', 'oneOf', 'prefixItems'];
const singles = ['additionalProperties', 'unevaluatedProperties', 'propertyNames', 'contains',
    'items', 'unevaluatedItems', 'not', 'if', 'then', 'else', 'contentSchema'];

/** @param {Pde_Wire_FailureCode} code @returns {never} */
const fail = function (code) {
    throw Object.assign(new Error(`Wire Definition schema: ${code}`), {code});
};

/**
 * Only the fixed bundled meta-schema is compiled, once per injected product.
 * Caller schemas are data; their regexes are syntax-checked, never run on instances.
 * @param {object} deps
 * @param {Pde_Wire_Internal_Schema_Ajv} deps.Ajv
 * @param {Pde_Wire_Internal_Schema_Formats} deps.addFormats
 * @returns {Pde_Wire_Internal_Schema}
 */
export default function Schema({Ajv, addFormats}) {
    const ajv = new Ajv({strict: false, allErrors: false, validateFormats: false,
        coerceTypes: false, useDefaults: false, removeAdditional: false, ownProperties: true});
    // Ajv deliberately disables format assertions for its built-in meta-schemas.
    // Apply only the normative core URI formats explicitly, using maintained formats.
    const uri = /** @type {Pde_Wire_Internal_Schema_Format} */ (addFormats.get('uri'));
    const uriReference = /** @type {Pde_Wire_Internal_Schema_Format} */ (addFormats.get('uri-reference'));
    /** @param {Pde_Wire_Internal_Schema_Format} format @param {string} value @returns {boolean} */
    const matches = function (format, value) {
        return format instanceof RegExp ? format.test(value) : typeof format === 'function' ?
            format(value) : false;
    };
    const meta = ajv.getSchema(dialect);
    if (!meta) fail('UNSUPPORTED');

    return function (root, issues) {
        // A reference may repeatedly reach one large non-schema-position object.
        // Remember successful checks only inside this qualification call.
        const validated = new Set();
        /** @type {Map<any, {root: any, anchors: Map<string, any>, id: string}>} */
        const locations = new Map();
        /** @type {Array<{node: any, resource: {root: any, anchors: Map<string, any>, id: string}}> } */
        const references = [];
        const initial = {root, anchors: new Map(), id: 'https://pde.invalid/definition'};
        const identifiers = new Map();
        /** @type {Array<{node: any, resource: typeof initial}>} */
        const pending = [{node: root, resource: initial}];
        /** @param {any} schema */
        const validateMeta = function (schema) {
            if (validated.has(schema)) return;
            try {
                if (!/** @type {NonNullable<typeof meta>} */ (meta)(schema)) fail('MALFORMED');
                validated.add(schema);
            } catch (error) {
                if (error instanceof RangeError) fail('LIMIT_EXCEEDED');
                fail('MALFORMED');
            } finally {
                // Clear the root validator error list; library diagnostics never cross the boundary.
                /** @type {NonNullable<typeof meta>} */ (meta).errors = null;
            }
        };
        validateMeta(root);
        let refIndex = 0;
        while (pending.length || refIndex < references.length) {
            while (pending.length) {
                let {node, resource} = /** @type {NonNullable<ReturnType<typeof pending.pop>>} */ (pending.pop());
                if (typeof node === 'boolean') continue;
                if (!node || typeof node !== 'object' || Array.isArray(node)) fail('MALFORMED');
                if (locations.has(node)) continue;
                for (const key of ['$id', '$schema', '$ref', '$dynamicRef']) {
                    if (Object.hasOwn(node, key) && !matches(key === '$schema' ? uri : uriReference, node[key])) fail('MALFORMED');
                }
                if (Object.hasOwn(node, '$id')) {
                    if (typeof node.$id !== 'string') fail('MALFORMED');
                    let id;
                    try { id = ajv.opts.uriResolver.resolve(resource.id, node.$id).replace(/#$/, ''); }
                    catch { fail('MALFORMED'); }
                    if (identifiers.has(id) && identifiers.get(id) !== node) fail('MALFORMED');
                    identifiers.set(id, node);
                    resource = {root: node, anchors: new Map(), id};
                }
                if (Object.hasOwn(node, '$schema') && node !== resource.root) fail('MALFORMED');
                locations.set(node, resource);
                if (Object.hasOwn(node, '$schema') && node.$schema !== dialect) fail('MALFORMED');
                for (const key of ['$anchor', '$dynamicAnchor']) {
                    if (Object.hasOwn(node, key)) {
                        const old = resource.anchors.get(node[key]);
                        if (old && old !== node) fail('MALFORMED');
                        resource.anchors.set(node[key], node);
                    }
                }
                if (node.$vocabulary) {
                    // Core 8.1.2 forbids subschema declarations; an embedded $id
                    // starts its own resource (Core 8.2.1 / 9.3).
                    if (node !== resource.root) fail('MALFORMED');
                    for (const [name, required] of Object.entries(node.$vocabulary)) {
                        if (!matches(uri, name)) fail('MALFORMED');
                        if (required && !vocabulary.has(name)) {
                            issues.add('VOCABULARY_UNSUPPORTED');
                            if (name === 'https://json-schema.org/draft/2020-12/vocab/format-assertion') {
                                issues.add('ASSERTION_UNSUPPORTED');
                            }
                        }
                    }
                }
                if (Object.hasOwn(node, '$recursiveRef') || Object.hasOwn(node, '$recursiveAnchor') ||
                    Object.hasOwn(node, 'nullable') || Object.hasOwn(node, 'discriminator')) issues.add('ASSERTION_UNSUPPORTED');
                references.push({node, resource});
                const children = [];
                for (const key of maps) if (node[key]) for (const child of Object.values(node[key])) children.push(child);
                for (const key of lists) if (node[key]) for (const child of node[key]) children.push(child);
                for (const key of singles) if (Object.hasOwn(node, key)) children.push(node[key]);
                if (node.dependencies) {
                    for (const value of Object.values(node.dependencies)) if (!Array.isArray(value)) children.push(value);
                }
                try {
                    if (Object.hasOwn(node, 'pattern')) new RegExp(node.pattern, 'u');
                    if (node.patternProperties) for (const key of Object.keys(node.patternProperties)) new RegExp(key, 'u');
                } catch { fail('MALFORMED'); }
                for (const child of children) pending.push({node: child, resource});
            }
            if (refIndex >= references.length) break;
            const {node, resource} = references[refIndex++];
            for (const key of ['$ref', '$dynamicRef']) {
                if (!Object.hasOwn(node, key)) continue;
                const ref = node[key];
                if (!ref.startsWith('#')) { issues.add('REFERENCE_UNSUPPORTED'); continue; }
                let fragment;
                try { fragment = decodeURIComponent(ref.slice(1)); } catch { fail('MALFORMED'); }
                let target = resource.root;
                // Track vocabulary-defined schema positions, not merely meta-valid
                // objects. Core 9.4.2 leaves references into other data undefined.
                let position = 'schema';
                let crossedResource = false;
                if (fragment.startsWith('/')) {
                    for (const part of fragment.slice(1).split('/')) {
                        if (/~(?![01])/.test(part)) fail('MALFORMED');
                        const name = part.replace(/~1/g, '/').replace(/~0/g, '~');
                        if (target === null || typeof target !== 'object' || !Object.hasOwn(target, name) ||
                            (Array.isArray(target) && !/^(0|[1-9][0-9]*)$/.test(name))) fail('MALFORMED');
                        if (position === 'schema') {
                            position = maps.includes(name) ? 'map' : lists.includes(name) ? 'list' :
                                singles.includes(name) ? 'schema' : name === 'dependencies' ? 'dependencies' : 'data';
                        } else if (position === 'map' || position === 'list') position = 'schema';
                        else if (position === 'dependencies') position = Array.isArray(target[name]) ? 'data' : 'schema';
                        target = target[name];
                        if (locations.has(target) && locations.get(target) !== resource) crossedResource = true;
                    }
                } else if (fragment) target = resource.anchors.get(fragment);
                if (typeof target !== 'boolean' && (!target || typeof target !== 'object' || Array.isArray(target))) fail('MALFORMED');
                if (position !== 'schema') {
                    // Preserve the existing malformed-target check, but do not
                    // discover identifiers/anchors or interpret unknown structures.
                    validateMeta(target);
                    issues.add('REFERENCE_UNSUPPORTED');
                }
                // Core 9.2.1 permits implementations to decline noncanonical
                // pointers across embedded $id boundaries. Do not rewrite them.
                if (crossedResource) issues.add('REFERENCE_UNSUPPORTED');
            }
        }
    };
}

export const __deps__ = Object.freeze({
    Ajv: 'npm:ajv/dist/2020.js__Ajv2020',
    addFormats: 'npm:ajv-formats__default',
});
