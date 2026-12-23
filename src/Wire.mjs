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
    const maxBytes = 100 * 1024 * 1024;
    const maxOperationCodeLength = 1048576;
    const requestTypes = ['discovery.request', 'invocation.request'];
    const resultTypes = ['discovery.result', 'invocation.result'];
    /** @param {string} [code] @param {Record<string,number>} [details] @returns {never} */
    const fail = function (code = 'WIRE_INVALID_CONTENT', details = {}) {
        const error = Error('Invalid PDE v4 Wire content');
        Object.defineProperty(error,'code',{value:code});
        for (const [key,value] of Object.entries(details)) if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0)
            Object.defineProperty(error,key,{value});
        throw error;
    };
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
    const array = function (value) { if (!Array.isArray(value)) fail(); if (value.length > 1024) fail('WIRE_OPERATION_COUNT_LIMIT',{actualCount:value.length}); };
    /** @param {any} value @returns {void} */
    const route = function (value) { text(value, 32); if (!/^[a-z][a-z0-9_]*$/.test(value)) fail(); };
    /** @param {any} value @returns {void} */
    const operationCode = function (value) { text(value, maxOperationCodeLength); };
    /** @param {any} value @returns {void} */
    const uuid = function (value) { text(value, 36); if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) fail(); };
    /** @param {any} value @returns {void} */
    const operations = function (value) {
        array(value); const codes = new Set();
        for (const op of value) { object(op); fields(op, ['code', 'definition']); operationCode(op.code); object(op.definition); text(op.definition.format); object(op.definition.document); if (codes.has(op.code)) fail(); codes.add(op.code); }
    };
    /** Count UTF-8 bytes without allocating an encoded copy.
     * @param {string} value @returns {number} */
    const utf8ByteLength = function (value) {
        let bytes = 0;
        for (let index = 0; index < value.length; index++) {
            const code = value.charCodeAt(index);
            if (code < 0x80) bytes++;
            else if (code < 0x800) bytes += 2;
            else if (code >= 0xd800 && code <= 0xdbff && index + 1 < value.length &&
                value.charCodeAt(index + 1) >= 0xdc00 && value.charCodeAt(index + 1) <= 0xdfff) {bytes += 4; index++;}
            else bytes += 3;
        }
        return bytes;
    };
    /** Strict JSON scanner: duplicate names, invalid Unicode and unsafe numbers fail before use.
     * @param {string} input @returns {any} */
    const parse = function (input) {
        const inputBytes = utf8ByteLength(input);
        if (inputBytes > maxBytes) fail('WIRE_JSON_TOO_LARGE',{actualBytes:inputBytes,limitBytes:maxBytes});
        if (input.charCodeAt(0) === 0xfeff) fail();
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
            whitespace(); if (++tokens > 100000) fail('WIRE_TOKEN_LIMIT',{actualCount:tokens,limitCount:100000});
            if (depth > 64) fail('WIRE_DEPTH_LIMIT',{actualDepth:depth,limitDepth:64});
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
            if (++tokens > 100000) fail('WIRE_TOKEN_LIMIT',{actualCount:tokens,limitCount:100000});
            if (depth > 64) fail('WIRE_DEPTH_LIMIT',{actualDepth:depth,limitDepth:64});
            if (value === null || typeof value === 'boolean') return value;
            if (typeof value === 'string') {if (!value.isWellFormed()) fail(); return value;}
            if (typeof value === 'number') {if (!Number.isFinite(value) || Number.isInteger(value) && !Number.isSafeInteger(value)) fail(); return Object.is(value,-0) ? 0 : value;}
            if (!value || typeof value !== 'object' || seen.has(value) || ![Object.prototype, Array.prototype, null].includes(Object.getPrototypeOf(value))) fail();
            seen.add(value);
            /** @type {any} */ const result = Array.isArray(value) ? [] : {};
            const descriptors = Object.getOwnPropertyDescriptors(value);
            for (const key of Reflect.ownKeys(descriptors)) {
                if (Array.isArray(value) && key === 'length') continue;
                if (Array.isArray(value) && (typeof key !== 'string' || !/^(0|[1-9][0-9]*)$/.test(key) || Number(key) >= value.length)) fail();
                if (typeof key !== 'string' || !key.isWellFormed()) fail();
                const descriptor = descriptors[/** @type {string} */ (key)];
                if (!descriptor.enumerable || !Object.hasOwn(descriptor, 'value')) fail();
                Object.defineProperty(result, key, {value: copy(descriptor.value, depth + 1), enumerable: true, writable: true, configurable: true});
            }
            if (Array.isArray(value) && Object.keys(result).length !== value.length) fail();
            seen.delete(value); return result;
        };
        const result = copy(input,0), serialized = JSON.stringify(result), serializedBytes = utf8ByteLength(serialized);
        if (serializedBytes > maxBytes) fail('WIRE_JSON_TOO_LARGE',{actualBytes:serializedBytes,limitBytes:maxBytes});
        return result;
    };
    /** @param {unknown} input @returns {Pde_Wire_Message} */
    const validate = function (input) {
        const m = detach(input); object(m);
        fields(m, ['version', 'type', 'id', 'context', 'body'], ['replyTo']);
        if (m.version !== 4 || ![...requestTypes, ...resultTypes, 'consumer.deleted'].includes(m.type)) fail();
        text(m.id); object(m.context); object(m.body);
        const c = m.context, b = m.body;
        const hasConsumer = ['consumer.deleted', 'discovery.request', 'discovery.result', 'invocation.request', 'invocation.result'].includes(m.type);
        const hasDesk = hasConsumer;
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
        case 'consumer.deleted': fields(b, ['deskId']); uuid(b.deskId); break;
        case 'discovery.request': fields(b, ['deskId']); uuid(b.deskId); break;
        case 'discovery.result':
            fields(b, ['deskId', 'ok', 'operations'], ['reason']); uuid(b.deskId); ok(); operations(b.operations); if (!b.ok && b.operations.length) fail();
            break;
        case 'invocation.request':
            fields(b, ['deskId', 'invocation', 'operation', 'arguments']); uuid(b.deskId); text(b.invocation); operationCode(b.operation); object(b.arguments); break;
        case 'invocation.result':
            fields(b, ['deskId', 'invocation', 'outcome', 'source'], ['reason', 'result']); uuid(b.deskId); text(b.invocation);
            if (!['success', 'not_executed', 'execution_error', 'unknown'].includes(b.outcome) || !['desk', 'office'].includes(b.source) ||
                b.source === 'office' && !['not_executed', 'unknown'].includes(b.outcome)) fail();
            if (b.outcome === 'success' && !Object.hasOwn(b, 'result')) fail(); reason(b.outcome === 'success'); break;
        }
        return /** @type {Pde_Wire_Message} */ (m);
    };
    /** @param {Uint8Array} bytes @returns {string} */
    const encode = function (bytes) {
        const parts = [], chunkBytes = 49152;
        for (let offset = 0; offset < bytes.length; offset += chunkBytes) {
            const chunk = bytes.subarray(offset,Math.min(offset + chunkBytes,bytes.length));
            parts.push(btoa(String.fromCharCode(...chunk)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,''));
        }
        return parts.join('');
    };
    /** @param {string} value @returns {Pde_Wire_Bytes} */
    const decode = function (value) {
        if (!value.length || /[^A-Za-z0-9_-]/.test(value) || value.length % 4 === 1) fail();
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', last = alphabet.indexOf(value[value.length - 1]);
        if (value.length % 4 === 2 && (last & 15) !== 0 || value.length % 4 === 3 && (last & 3) !== 0) fail();
        const bytes = new Uint8Array(Math.floor(value.length * 3 / 4)); let written = 0;
        const chunkChars = 65536;
        for (let offset = 0; offset < value.length; offset += chunkChars) {
            const end = Math.min(offset + chunkChars,value.length), isLast = end === value.length;
            let chunk = value.slice(offset,end).replaceAll('-','+').replaceAll('_','/');
            if (isLast) chunk = chunk.padEnd(Math.ceil(chunk.length / 4) * 4,'=');
            const binary = atob(chunk);
            for (let index = 0; index < binary.length; index++) bytes[written++] = binary.charCodeAt(index);
        }
        if (written !== bytes.length) fail();
        return bytes;
    };
    /** @param {Pde_Wire_PublicJwk} publicJwk @returns {Promise<string>} */
    const thumbprint = async function (publicJwk) {
        if (publicJwk?.kty !== 'OKP' || publicJwk.crv !== 'Ed25519' || typeof publicJwk.x !== 'string' || Object.hasOwn(publicJwk, 'd') || decode(publicJwk.x).length !== 32) fail();
        return encode(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(JSON.stringify({crv: 'Ed25519', kty: 'OKP', x: publicJwk.x})))));
    };
    /** @param {string} compact @param {boolean} [includeSigningInput] @returns {Pde_Wire_Frame} */
    const framing = function (compact, includeSigningInput = false) {
        if (typeof compact === 'string' && compact.length > maxBytes) fail('WIRE_COMPACT_TOO_LARGE',{actualBytes:compact.length,limitBytes:maxBytes});
        text(compact, maxBytes); const parts = compact.split('.'); if (parts.length !== 3) fail();
        const [headerPart, payloadPart, signaturePart] = parts;
        const header = parse(decoder.decode(decode(headerPart))); object(header); fields(header, ['alg', 'kid']);
        if (header.alg !== 'EdDSA') fail(); text(header.kid);
        const signature = decode(signaturePart); if (signature.length !== 64) fail();
        return {header,payload:decoder.decode(decode(/** @type {string} */ (payloadPart))),signature,
            signingInput:includeSigningInput ? encoder.encode(headerPart + '.' + payloadPart) : new Uint8Array(0)};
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
            const header=encode(encoder.encode(JSON.stringify({alg:'EdDSA',kid})));
            let payloadPart, jsonBytes;
            {
                const serialized=JSON.stringify(payload);
                jsonBytes=utf8ByteLength(serialized);
                const estimatedCompactBytes=header.length+1+Math.ceil(jsonBytes*4/3)+1+86;
                if (estimatedCompactBytes>maxBytes)
                    fail('WIRE_COMPACT_TOO_LARGE',{actualBytes:estimatedCompactBytes,limitBytes:maxBytes,jsonBytes});
                payloadPart=encode(encoder.encode(serialized));
            }
            const input=header+'.'+payloadPart;
            const estimatedCompactBytes=input.length+1+86;
            if (estimatedCompactBytes > maxBytes)
                fail('WIRE_COMPACT_TOO_LARGE',{actualBytes:estimatedCompactBytes,limitBytes:maxBytes,jsonBytes});
            const signature = new Uint8Array(await crypto.subtle.sign('Ed25519', identity.privateKey, encoder.encode(input)));
            if (signature.length !== 64) fail();
            return input + '.' + encode(signature);
        },
        /** @param {string} compact @param {Pde_Wire_PublicJwk} publicJwk @returns {Promise<Pde_Wire_Message>} */
        async verify(compact, publicJwk) {
            const frame = framing(compact,true);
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
                ['discovery.request', 'invocation.request'].includes(original.type) && result.body.deskId !== original.body.deskId ||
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
