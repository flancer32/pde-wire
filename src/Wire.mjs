// @ts-check
/**
 * @namespace Pde_Wire_Wire
 * @description Portable current-protocol representation and cryptographic integrity.
 */
/** Portable protocol service. The host supplies key custody and trusted public keys.
 * @param {object} deps
 * @param {Pde_Wire_Crypto} deps.crypto
 * @returns {Pde_Wire_Service} */
export function createWire({crypto}) {
    const encoder = new TextEncoder();
    const decoder = new TextDecoder('utf-8', {fatal: true});
    const maxBytes = 1048576;
    const requestTypes = ['consent.inventory.request', 'consumer.enroll', 'consumer.inventory.request', 'policy.refresh.request', 'discovery.request', 'invocation.request'];
    const resultTypes = ['consent.inventory.result', 'consumer.enrolled', 'consumer.inventory.result', 'policy.refresh.result', 'discovery.result', 'invocation.result'];
    /** @returns {never} */
    const fail = function () { throw new Error('Invalid PDE v4 Wire content'); };
    /** @param {any} value @returns {void} */
    const object = function (value) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) fail();
    };
    /** @param {any} value @param {number} [limit] @returns {void} */
    const text = function (value, limit = 1024) {
        if (typeof value !== 'string' || !value.length || value.length > limit || !value.isWellFormed()) fail();
    };
    /** @param {any} value @param {Array<string>} required @param {Array<string>} [optional] @returns {void} */
    const fields = function (value, required, optional = []) {
        if (required.some(key => !Object.hasOwn(value, key)) || Object.keys(value).some(key => !required.includes(key) && !optional.includes(key))) fail();
    };
    /** @param {any} value @returns {void} */
    const array = function (value) { if (!Array.isArray(value) || value.length > 1024) fail(); };
    /** @param {any} value @returns {void} */
    const route = function (value) { text(value, 32); if (!/^[a-z][a-z0-9_]*$/.test(value)) fail(); };
    /** @param {any} value @returns {void} */
    const uuid = function (value) { text(value, 36); if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) fail(); };
    /** @param {any} value @returns {void} */
    const operations = function (value) {
        array(value); const codes = new Set();
        for (const op of value) { object(op); fields(op, ['code', 'definition']); route(op.code); object(op.definition); text(op.definition.format); object(op.definition.document); if (codes.has(op.code)) fail(); codes.add(op.code); }
    };
    /** Strict JSON scanner: duplicate names, invalid Unicode and unsafe numbers fail before use.
     * @param {string} input @returns {any} */
    const parse = function (input) {
        if (encoder.encode(input).length > maxBytes || input.charCodeAt(0) === 0xfeff) fail();
        let index = 0, tokens = 0;
        /** @returns {void} */
        const whitespace = function () { while (/[\x20\t\r\n]/.test(input[index] ?? '') && index < input.length) index++; };
        /** @returns {string} */
        const string = function () {
            const start = index++;
            while (index < input.length && input[index] !== '"') {if (input[index] === '\\') index++; index++;}
            if (index >= input.length) fail();
            const value = JSON.parse(input.slice(start, ++index));
            if (!value.isWellFormed()) fail();
            return value;
        };
        /** @param {number} depth @returns {any} */
        const value = function (depth) {
            whitespace(); if (++tokens > 100000 || depth > 64) fail();
            const current = input[index];
            if (current === '"') return string();
            if (current === '{' || current === '[') {
                const isObject = current === '{', end = isObject ? '}' : ']';
                /** @type {any} */ const result = isObject ? {} : [];
                const keys = new Set(); index++; whitespace();
                if (input[index] === end) {index++; return result;}
                for (;;) {
                    whitespace(); let key = '';
                    if (isObject) {
                        if (input[index] !== '"') fail(); key = string();
                        if (keys.has(key)) fail(); keys.add(key); whitespace();
                        if (input[index++] !== ':') fail();
                    }
                    const child = value(depth + 1);
                    if (isObject) Object.defineProperty(result, key, {value: child, enumerable: true, writable: true, configurable: true});
                    else result.push(child);
                    whitespace(); if (input[index] === end) {index++; return result;}
                    if (input[index++] !== ',') fail();
                }
            }
            const match = /^(?:true|false|null|-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?)/.exec(input.slice(index));
            if (!match) return fail();
            index += match[0].length; const scalar = JSON.parse(match[0]);
            if (typeof scalar === 'number' && (!Number.isFinite(scalar) || Number.isInteger(scalar) && !Number.isSafeInteger(scalar))) fail();
            return scalar;
        };
        const result = value(0); whitespace(); if (index !== input.length) fail(); return result;
    };
    /** Validate local input without executing accessors or toJSON hooks.
     * @param {unknown} input @returns {any} */
    const detach = function (input) {
        const seen = new Set(); let tokens = 0;
        /** @param {any} value @param {number} depth @returns {any} */
        const copy = function (value, depth) {
            if (++tokens > 100000 || depth > 64) fail();
            if (value === null || typeof value === 'boolean') return value;
            if (typeof value === 'string') {if (!value.isWellFormed()) fail(); return value;}
            if (typeof value === 'number') {if (!Number.isFinite(value) || Number.isInteger(value) && !Number.isSafeInteger(value)) fail(); return value;}
            if (!value || typeof value !== 'object' || seen.has(value) || ![Object.prototype, Array.prototype, null].includes(Object.getPrototypeOf(value))) fail();
            seen.add(value);
            /** @type {any} */ const result = Array.isArray(value) ? [] : {};
            const descriptors = Object.getOwnPropertyDescriptors(value);
            for (const key of Reflect.ownKeys(descriptors)) {
                if (Array.isArray(value) && key === 'length') continue;
                if (Array.isArray(value) && (typeof key !== 'string' || !/^(0|[1-9][0-9]*)$/.test(key) || Number(key) >= value.length)) fail();
                if (typeof key !== 'string') fail();
                const descriptor = descriptors[/** @type {string} */ (key)];
                if (!descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) fail();
                Object.defineProperty(result, key, {value: copy(descriptor.value, depth + 1), enumerable: true, writable: true, configurable: true});
            }
            if (Array.isArray(value) && Object.keys(result).length !== value.length) fail();
            seen.delete(value); return result;
        };
        return parse(JSON.stringify(copy(input, 0)));
    };
    /** @param {unknown} input @returns {Pde_Wire_Message} */
    const validate = function (input) {
        const m = detach(input); object(m);
        fields(m, ['version', 'type', 'id', 'context', 'body'], ['replyTo']);
        if (m.version !== 4 || ![...requestTypes, ...resultTypes, 'consumer.deleted', 'policy.snapshot'].includes(m.type)) fail();
        text(m.id); object(m.context); object(m.body);
        const c = m.context, b = m.body;
        const hasConsumer = ['consumer.enroll', 'consumer.enrolled', 'consumer.deleted', 'policy.snapshot', 'policy.refresh.request', 'policy.refresh.result', 'discovery.request', 'discovery.result', 'invocation.request', 'invocation.result'].includes(m.type);
        const hasDesk = hasConsumer || m.type.startsWith('consumer.inventory.');
        fields(c, ['gate', 'account', 'office', ...(hasConsumer ? ['consumer'] : []), ...(hasDesk ? ['desk'] : [])]);
        text(c.gate, 43); if (!/^[A-Za-z0-9_-]{43}$/.test(c.gate)) fail(); uuid(c.account); uuid(c.office);
        if (hasConsumer) uuid(c.consumer);
        if (hasDesk) route(c.desk);
        const result = resultTypes.includes(m.type);
        if (result) text(m.replyTo); else if (Object.hasOwn(m, 'replyTo')) fail();
        /** @param {boolean} success @returns {void} */
        const reason = function (success) {if (!success) text(b.reason, 2048); else if (Object.hasOwn(b, 'reason')) text(b.reason, 2048);};
        /** @returns {boolean} */
        const ok = function () {if (typeof b.ok !== 'boolean') fail(); reason(b.ok); return b.ok;};
        switch (m.type) {
        case 'consent.inventory.request': fields(b, []); break;
        case 'consent.inventory.result':
            fields(b, ['ok', 'desks'], ['reason']); ok(); array(b.desks);
            if (!b.ok && b.desks.length) fail();
            for (const desk of b.desks) {object(desk); fields(desk, ['desk', 'deskId', 'label']); route(desk.desk); uuid(desk.deskId); text(desk.label, 160);}
            if (new Set(b.desks.map(/** @param {any} d */ d => d.desk)).size !== b.desks.length) fail();
            break;
        case 'consumer.enroll': fields(b, ['attempt', 'deskId']); text(b.attempt); uuid(b.deskId); break;
        case 'consumer.enrolled':
            fields(b, ['attempt', 'deskId', 'enrolled', 'source'], ['reason']); text(b.attempt); uuid(b.deskId);
            if (typeof b.enrolled !== 'boolean' || !['desk', 'office'].includes(b.source) || b.source === 'office' && b.enrolled) fail();
            reason(b.enrolled); break;
        case 'consumer.deleted': fields(b, ['deskId']); uuid(b.deskId); break;
        case 'consumer.inventory.request': fields(b, ['deskId']); uuid(b.deskId); break;
        case 'consumer.inventory.result':
            fields(b, ['deskId', 'ok', 'complete', 'consumers'], ['reason']); uuid(b.deskId); ok(); array(b.consumers);
            if (typeof b.complete !== 'boolean' || b.ok !== b.complete || !b.ok && b.consumers.length) fail();
            for (const id of b.consumers) uuid(id);
            if (new Set(b.consumers).size !== b.consumers.length) fail(); break;
        case 'policy.snapshot': fields(b, ['deskId', 'operations']); uuid(b.deskId); operations(b.operations); break;
        case 'policy.refresh.request': fields(b, ['deskId']); uuid(b.deskId); break;
        case 'policy.refresh.result': fields(b, ['deskId', 'ok', 'operations'], ['reason']); uuid(b.deskId); ok(); operations(b.operations); if (!b.ok && b.operations.length) fail(); break;
        case 'discovery.request': fields(b, ['deskId']); uuid(b.deskId); break;
        case 'discovery.result':
            fields(b, ['deskId', 'ok', 'operations'], ['reason']); uuid(b.deskId); ok(); operations(b.operations); if (!b.ok && b.operations.length) fail();
            break;
        case 'invocation.request':
            fields(b, ['deskId', 'invocation', 'operation', 'arguments']); uuid(b.deskId); text(b.invocation); route(b.operation); object(b.arguments); break;
        case 'invocation.result':
            fields(b, ['deskId', 'invocation', 'outcome', 'source'], ['reason', 'result']); uuid(b.deskId); text(b.invocation);
            if (!['success', 'not_executed', 'execution_error', 'unknown'].includes(b.outcome) || !['desk', 'office'].includes(b.source) ||
                b.source === 'office' && !['not_executed', 'unknown'].includes(b.outcome)) fail();
            if (b.outcome === 'success' && !Object.hasOwn(b, 'result')) fail(); reason(b.outcome === 'success'); break;
        }
        return /** @type {Pde_Wire_Message} */ (m);
    };
    /** @param {Uint8Array} bytes @returns {string} */
    const encode = function (bytes) {return btoa(Array.from(bytes, value => String.fromCharCode(value)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');};
    /** @param {string} value @returns {Pde_Wire_Bytes} */
    const decode = function (value) {
        if (!/^[A-Za-z0-9_-]+$/.test(value) || value.length % 4 === 1) fail();
        const bytes = Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/').padEnd(Math.ceil(value.length / 4) * 4, '=')), c => c.charCodeAt(0));
        if (encode(bytes) !== value) fail(); return bytes;
    };
    /** @param {Pde_Wire_PublicJwk} publicJwk @returns {Promise<string>} */
    const thumbprint = async function (publicJwk) {
        if (publicJwk?.kty !== 'OKP' || publicJwk.crv !== 'Ed25519' || typeof publicJwk.x !== 'string' || Object.hasOwn(publicJwk, 'd') || decode(publicJwk.x).length !== 32) fail();
        return encode(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(JSON.stringify({crv: 'Ed25519', kty: 'OKP', x: publicJwk.x})))));
    };
    /** @param {string} compact @returns {Pde_Wire_Frame} */
    const framing = function (compact) {
        text(compact, maxBytes); const parts = compact.split('.'); if (parts.length !== 3) fail();
        const [headerPart, payloadPart, signaturePart] = parts;
        const header = parse(decoder.decode(decode(headerPart))); object(header); fields(header, ['alg', 'kid']);
        if (header.alg !== 'EdDSA') fail(); text(header.kid);
        const signature = decode(signaturePart); if (signature.length !== 64) fail();
        return {header, payload: decoder.decode(decode(payloadPart)), signature, signingInput: encoder.encode(headerPart + '.' + payloadPart)};
    };
    const service = {
        validate, thumbprint,
        /** @returns {Promise<Pde_Wire_Identity>} */
        async createIdentity() {
            const pair = /** @type {Pde_Wire_KeyPair} */ (await crypto.subtle.generateKey({name: 'Ed25519'}, false, ['sign', 'verify']));
            const exported = await crypto.subtle.exportKey('jwk', pair.publicKey);
            const publicJwk = {kty: exported.kty, crv: exported.crv, x: exported.x};
            return {id: await thumbprint(publicJwk), publicJwk, privateKey: pair.privateKey};
        },
        /** @param {string} type @param {Pde_Wire_Context} context @param {Pde_Wire_Body} body @param {string} [replyTo] @returns {Pde_Wire_Message} */
        message(type, context, body, replyTo) {return validate({version: 4, type, id: crypto.randomUUID(), context, body, ...(replyTo === undefined ? {} : {replyTo})});},
        /** @param {Pde_Wire_Message} message @param {Pde_Wire_Identity} identity @returns {Promise<string>} */
        async sign(message, identity) {
            const payload = validate(message), kid = await thumbprint(identity.publicJwk);
            if (identity.id !== kid) fail();
            const input = encode(encoder.encode(JSON.stringify({alg: 'EdDSA', kid}))) + '.' + encode(encoder.encode(JSON.stringify(payload)));
            const signature = new Uint8Array(await crypto.subtle.sign('Ed25519', identity.privateKey, encoder.encode(input)));
            const compact = input + '.' + encode(signature); text(compact, maxBytes); return compact;
        },
        /** @param {string} compact @param {Pde_Wire_PublicJwk} publicJwk @returns {Promise<Pde_Wire_Message>} */
        async verify(compact, publicJwk) {
            const frame = framing(compact);
            if (frame.header.kid !== await thumbprint(publicJwk)) fail();
            const key = await crypto.subtle.importKey('jwk', publicJwk, 'Ed25519', false, ['verify']);
            if (!await crypto.subtle.verify('Ed25519', key, frame.signature, frame.signingInput)) fail();
            return validate(parse(frame.payload));
        },
        /** Untrusted routing only. @param {string} compact @returns {Pde_Wire_Message} */
        inspect(compact) {return validate(parse(framing(compact).payload));},
        /** @param {Pde_Wire_Message} supplied @param {Pde_Wire_Message} request @returns {Pde_Wire_Message} */
        correlate(supplied, request) {
            const result = validate(supplied), original = validate(request);
            const position = requestTypes.indexOf(original.type);
            if (position < 0 || result.type !== resultTypes[position] || result.replyTo !== original.id ||
                Object.keys(original.context).length !== Object.keys(result.context).length ||
                Object.keys(original.context).some(key => original.context[key] !== result.context[key]) ||
                original.type === 'consumer.enroll' && (result.body.attempt !== original.body.attempt || result.body.deskId !== original.body.deskId) ||
                ['consumer.inventory.request', 'policy.refresh.request', 'discovery.request', 'invocation.request'].includes(original.type) && result.body.deskId !== original.body.deskId ||
                original.type === 'invocation.request' && result.body.invocation !== original.body.invocation) fail();
            return result;
        },
    };
    return Object.freeze(service);
}

/** TeqFW constructs the portable service with a host-selected cryptographic provider.
 * @param {object} deps
 * @param {Pde_Wire_Crypto} deps.crypto
 * @returns {Pde_Wire_Service} */
export default function Wire({crypto}) {return createWire({crypto});}
export const __deps__ = Object.freeze({createWire: Object.freeze({crypto: 'Pde_Wire_Api_Crypto$'}), default: Object.freeze({crypto: 'Pde_Wire_Api_Crypto$'})});
