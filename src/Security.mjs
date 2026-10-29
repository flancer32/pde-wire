// @ts-check
/**
 * @namespace Pde_Wire_Security
 * @description Strict PDE Compact JWS and verified deterministic derivations; no authority state.
 */

/**
 * @param {object} deps
 * @param {Pde_Wire_Crypto} deps.crypto
 * @param {Pde_Wire_DecodeLogical} deps.decodeLogical
 * @param {Pde_Wire_EncodeLogical} deps.encodeLogical
 * @param {Pde_Wire_Internal_Raw} deps.raw
 * @param {Pde_Wire_Internal_Logical} deps.logical
 * @param {Pde_Wire_Internal_SecurityJcs} deps.jcs
 * @returns {Pde_Wire_Security}
 */
export default function Security({crypto, decodeLogical, encodeLogical, raw, logical, jcs}) {
    const encoder = new TextEncoder();
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const typed = Object.getPrototypeOf(Uint8Array.prototype);
    const getBuffer = /** @type {() => ArrayBuffer} */ (Object.getOwnPropertyDescriptor(typed, 'buffer')?.get);
    const getLength = /** @type {() => number} */ (Object.getOwnPropertyDescriptor(typed, 'byteLength')?.get);
    const getOffset = /** @type {() => number} */ (Object.getOwnPropertyDescriptor(typed, 'byteOffset')?.get);
    const getResizable = /** @type {() => boolean} */ (Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'resizable')?.get);
    /** @param {Pde_Wire_FailureCode} code @returns {never} */
    const fail = function (code) { throw Object.assign(new Error(`Wire security: ${code}`), {code}); };
    /** @param {unknown} error @returns {never} */
    const sanitize = function (error) {
        const code = error && typeof error === 'object' ? Object.getOwnPropertyDescriptor(error, 'code')?.value : undefined;
        if (['INVALID_INPUT', 'MALFORMED', 'UNSUPPORTED', 'LIMIT_EXCEEDED', 'VERIFICATION_FAILED',
            'SIGNATURE_INVALID', 'PROVIDER_UNAVAILABLE', 'CONTEXT_MISMATCH'].includes(code)) fail(code);
        return fail('PROVIDER_UNAVAILABLE');
    };
    /** @param {unknown} input @param {string} name @returns {any} */
    const field = function (input, name) {
        if (input === null || typeof input !== 'object') fail('INVALID_INPUT');
        const descriptor = Object.getOwnPropertyDescriptor(input, name);
        if (!descriptor || !Object.hasOwn(descriptor, 'value')) fail('INVALID_INPUT');
        return descriptor.value;
    };
    /** New derivation argument records are closed local descriptors.
     * @param {unknown} input @param {Array<string>} names @returns {any} */
    const argumentsOf = function (input, names) {
        if (!input || typeof input !== 'object' || ![null, Object.prototype].includes(Object.getPrototypeOf(input))) fail('INVALID_INPUT');
        const keys = Reflect.ownKeys(input);
        if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key))) fail('INVALID_INPUT');
        const result = Object.create(null);
        for (const name of names) {
            result[name] = field(input, name);
            if (!Object.getOwnPropertyDescriptor(input, name)?.enumerable) fail('INVALID_INPUT');
        }
        return result;
    };
    /** @param {unknown} input @returns {Pde_Wire_Limits} */
    const readLimits = function (input) {
        const limits = {maxBytes: field(input, 'maxBytes'), maxDepth: field(input, 'maxDepth'), maxTokens: field(input, 'maxTokens')};
        for (const value of Object.values(limits)) if (!Number.isSafeInteger(value) || value <= 0) fail('INVALID_INPUT');
        return limits;
    };
    /** @param {unknown} input @param {Pde_Wire_FailureCode} code @returns {Uint8Array} */
    const copyBytes = function (input, code) {
        if (!(input instanceof Uint8Array) || Object.getPrototypeOf(input) !== Uint8Array.prototype) fail(code);
        try {
            const buffer = getBuffer.call(input);
            if (Object.getPrototypeOf(buffer) !== ArrayBuffer.prototype || getResizable.call(buffer)) fail(code);
            return new Uint8Array(new Uint8Array(buffer, getOffset.call(input), getLength.call(input)));
        } catch { return fail(code); }
    };
    /** @param {Uint8Array} bytes @returns {string} */
    const encode = function (bytes) {
        const characters = [];
        for (const byte of bytes) characters.push(String.fromCharCode(byte));
        return btoa(characters.join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    };
    /** @param {string} text @param {Pde_Wire_FailureCode} code @returns {void} */
    const canonical = function (text, code) {
        const remainder = text.length % 4;
        if (!text.length || remainder === 1 || !/^[A-Za-z0-9_-]+$/.test(text) ||
            remainder === 2 && (alphabet.indexOf(text.at(-1) || '') & 15) !== 0 ||
            remainder === 3 && (alphabet.indexOf(text.at(-1) || '') & 3) !== 0) fail(code);
    };
    /** @param {string} text @returns {Uint8Array} */
    const decode = function (text) {
        const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
        return bytes;
    };
    /** @param {unknown} input @returns {Pde_Wire_PublicJwk} */
    const publicKey = function (input) {
        if (!input || typeof input !== 'object' || ![null, Object.prototype].includes(Object.getPrototypeOf(input))) fail('INVALID_INPUT');
        const names = Reflect.ownKeys(input);
        if (names.length !== 3 || names.some(name => !['kty', 'crv', 'x'].includes(/** @type {string} */ (name)))) fail('INVALID_INPUT');
        const kty = field(input, 'kty'), crv = field(input, 'crv'), x = field(input, 'x');
        if (kty !== 'OKP' || crv !== 'Ed25519' || typeof x !== 'string' || x.length !== 43) fail('INVALID_INPUT');
        for (const name of names) if (!Object.getOwnPropertyDescriptor(input, name)?.enumerable) fail('INVALID_INPUT');
        canonical(x, 'INVALID_INPUT');
        return Object.freeze({kty, crv, x});
    };
    /** @param {Uint8Array} bytes @returns {Promise<string>} */
    const hash = async function (bytes) {
        const digest = copyBytes(await crypto.sha256({bytes}), 'PROVIDER_UNAVAILABLE');
        if (digest.length !== 32) fail('PROVIDER_UNAVAILABLE');
        return encode(digest);
    };
    /** @param {Pde_Wire_PublicJwk} jwk @returns {Promise<string>} */
    const thumbprint = async function (jwk) {
        return hash(encoder.encode(`{"crv":"Ed25519","kty":"OKP","x":"${jwk.x}"}`));
    };
    /** @param {unknown} compact @param {Pde_Wire_Limits} limits @returns {Pde_Wire_Internal_SecurityCompact} */
    const framing = function (compact, limits) {
        if (typeof compact !== 'string') fail('INVALID_INPUT');
        // ASCII canonical alphabet validation follows; bound the complete input before splitting/decoding.
        if (compact.length > limits.maxBytes) fail('LIMIT_EXCEEDED');
        const parts = compact.split('.');
        if (parts.length !== 3) fail('MALFORMED');
        for (const part of parts) canonical(part, 'MALFORMED');
        if (parts[2].length !== 86) fail('MALFORMED');
        for (const part of parts.slice(0, 2)) if (Math.floor(part.length * 3 / 4) > limits.maxBytes) fail('LIMIT_EXCEEDED');
        return {compact, headerBytes: decode(parts[0]), payloadBytes: decode(parts[1])};
    };
    /** @param {Uint8Array} bytes @param {Pde_Wire_Limits} limits @returns {Pde_Wire_ProtectedHeader} */
    const readHeader = function (bytes, limits) {
        const header = raw.parse({bytes, limits});
        if (header === null || typeof header !== 'object' || Array.isArray(header) ||
            Object.keys(header).length !== 3 || !['alg', 'typ', 'kid'].every(name => Object.hasOwn(header, name))) fail('MALFORMED');
        const data = /** @type {Record<string, unknown>} */ (header);
        if (typeof data.alg !== 'string' || typeof data.typ !== 'string' || typeof data.kid !== 'string') fail('MALFORMED');
        if (data.alg !== 'Ed25519' || data.typ !== 'pde+jws') fail('UNSUPPORTED');
        if (data.kid.length !== 43) fail('MALFORMED');
        canonical(data.kid, 'MALFORMED');
        return Object.freeze({alg: 'Ed25519', typ: 'pde+jws', kid: data.kid});
    };
    /** @param {Uint8Array} left @param {Uint8Array} right @returns {boolean} */
    const equal = function (left, right) { return left.length === right.length && left.every((value, index) => value === right[index]); };
    /**
     * Capture only validated identity scalars synchronously before the first await.
     * The encoder has already validated the complete caller message without executing hooks.
     * @param {Pde_Wire_SupportedLogicalMessage} message
     * @returns {Pde_Wire_Internal_SecurityIdentity}
     */
    const identity = function (message) {
        const kind = field(message, 'kind');
        return {kind, gate: field(message, 'gate'),
            view: kind === 'snapshot.revision' ? field(message, 'view') : undefined,
            embedded: kind === 'session.hello' ? field(field(message, 'gateKey'), 'x') :
                kind === 'session.challenge' ? field(field(message, 'deskKey'), 'x') : undefined};
    };
    /** @param {Pde_Wire_Internal_SecurityIdentity} data @param {Pde_Wire_PublicJwk} jwk @param {string} signer @returns {void} */
    const checkIdentity = function (data, jwk, signer) {
        const gateSigner = ['session.hello', 'session.confirm', 'snapshot.accepted', 'invocation.request', 'gate.observation'].includes(data.kind) ||
            data.kind === 'snapshot.revision' && data.view === 'accepted';
        if (gateSigner && data.gate !== signer || data.embedded !== undefined && data.embedded !== jwk.x) fail('MALFORMED');
        // Other fixed Desk directions have no independently pinned Desk key in S2 inputs.
        // relationship.status requires trusted requested-direction context at S5.
    };
    /** Only detached validated data may reach this injected RFC 8785 serializer.
     * @param {unknown} value @returns {Uint8Array} */
    const canonicalBytes = function (value) {
        const text = jcs(value);
        if (typeof text !== 'string' || !text.isWellFormed()) fail('PROVIDER_UNAVAILABLE');
        return encoder.encode(text);
    };
    /** The label is private and fixed by the four call sites.
     * @param {Pde_Wire_Internal_SecurityDomain} label
     * @param {Uint8Array} bytes @returns {Promise<string>} */
    const domain = async function (label, bytes) {
        const prefix = encoder.encode(`PDE3-WIRE1/${label}\u0000`);
        const combined = new Uint8Array(prefix.length + bytes.length);
        combined.set(prefix); combined.set(bytes, prefix.length);
        return hash(combined);
    };
    const service = Object.freeze({
        /** @param {Pde_Wire_CompactHashInput} input */
        async compactHash(input) {
            try {
                const data = argumentsOf(input, ['compact', 'limits']);
                const received = framing(data.compact, readLimits(data.limits));
                return await hash(encoder.encode(received.compact));
            } catch (error) { return sanitize(error); }
        },
        /** @param {{publicJwk: Pde_Wire_PublicJwk}} input */
        async thumbprint(input) {
            try { return await thumbprint(publicKey(argumentsOf(input, ['publicJwk']).publicJwk)); }
            catch (error) { return sanitize(error); }
        },
        /** @param {Pde_Wire_DeriveSessionInput} input */
        async deriveSession(input) {
            try {
                const data = argumentsOf(input, ['hello', 'challenge', 'confirm', 'gateKey', 'deskKey', 'limits']);
                const limits = readLimits(data.limits);
                const gateKey = publicKey(data.gateKey), deskKey = publicKey(data.deskKey);
                // Preflight every local argument before asynchronous verification; snapshot all inputs.
                const hello = framing(data.hello, limits).compact;
                const challenge = framing(data.challenge, limits).compact;
                const confirm = framing(data.confirm, limits).compact;
                const h = await service.verifySignature({compact: hello, publicJwk: gateKey, limits});
                const c = await service.verifySignature({compact: challenge, publicJwk: deskKey, limits});
                const f = await service.verifySignature({compact: confirm, publicJwk: gateKey, limits});
                const hm = h.message, cm = c.message, fm = f.message;
                if (hm.kind !== 'session.hello' || cm.kind !== 'session.challenge' || fm.kind !== 'session.confirm') fail('CONTEXT_MISMATCH');
                if (hm.lv !== cm.lv || hm.lv !== fm.lv) fail('CONTEXT_MISMATCH');
                for (const message of [cm, fm]) {
                    if (message.gate !== hm.gate || message.account !== hm.account || message.desk !== hm.desk ||
                        message.attempt !== hm.attempt) fail('CONTEXT_MISMATCH');
                }
                if (hm.gate !== h.signerKey || hm.gateKey.x !== gateKey.x || cm.deskKey.x !== deskKey.x ||
                    hm.mode !== 'new' && hm.deskKey !== c.signerKey ||
                    cm.helloHash !== h.messageHash || fm.helloHash !== h.messageHash || fm.challengeHash !== c.messageHash ||
                    (hm.lv === 1 && cm.lv === 1 && fm.lv === 1 && (cm.d3Ms < cm.d2Ms || fm.g4Ms < hm.g1Ms))) fail('CONTEXT_MISMATCH');
                const hashes = Object.freeze({helloHash: h.messageHash, challengeHash: c.messageHash, confirmHash: f.messageHash});
                const session = await domain('session', canonicalBytes(hashes));
                if (hm.lv === 1 && cm.lv === 1 && fm.lv === 1) {
                    const readings = Object.freeze({g1Ms: hm.g1Ms, d2Ms: cm.d2Ms, d3Ms: cm.d3Ms, g4Ms: fm.g4Ms});
                    return Object.freeze({session, ...hashes, readings});
                }
                return Object.freeze({session, ...hashes});
            } catch (error) { return sanitize(error); }
        },
        /** @param {Pde_Wire_DeriveAuthorizationInput} input */
        async deriveAuthorization(input) {
            try {
                const data = argumentsOf(input, ['gate', 'account', 'desk', 'gateKey', 'deskKey', 'establishment', 'authorizationNonce', 'initialGrants']);
                const qualified = logical.validateAuthorization(data);
                const {initialGrants, ...binding} = qualified;
                const approvalHash = await domain('approval', canonicalBytes(Object.freeze({initialGrants})));
                const authorization = await domain('authorization', canonicalBytes(Object.freeze({...binding, approvalHash})));
                return Object.freeze({approvalHash, authorization});
            } catch (error) { return sanitize(error); }
        },
        /** @param {Pde_Wire_SnapshotDigestInput} input */
        async snapshotDigest(input) {
            try {
                const data = argumentsOf(input, ['snapshot', 'limits']);
                const limits = readLimits(data.limits);
                const snapshot = logical.validateSnapshot(data.snapshot, limits);
                const bytes = canonicalBytes(snapshot);
                if (bytes.length > limits.maxBytes) fail('LIMIT_EXCEEDED');
                const contentHash = await domain('snapshot', bytes);
                return Object.freeze({canonicalBytes: bytes, contentHash});
            } catch (error) { return sanitize(error); }
        },
        async nonce() {
            try {
                const bytes = copyBytes(crypto.randomBytes({length: 32}), 'PROVIDER_UNAVAILABLE');
                if (bytes.length !== 32) fail('PROVIDER_UNAVAILABLE');
                return encode(bytes);
            } catch (error) { return sanitize(error); }
        },
        /** @param {Pde_Wire_SignLogicalInput} input */
        async signLogical(input) {
            try {
                const message = field(input, 'message'), key = field(input, 'key');
                const jwk = publicKey(field(input, 'publicJwk')), limits = readLimits(field(input, 'limits'));
                if (!key || typeof key !== 'object') fail('INVALID_INPUT');
                const payload = copyBytes(encodeLogical({message, limits}), 'PROVIDER_UNAVAILABLE');
                const evidence = identity(message);
                const kid = await thumbprint(jwk);
                checkIdentity(evidence, jwk, kid);
                const header = Object.freeze({alg: /** @type {const} */ ('Ed25519'), typ: /** @type {const} */ ('pde+jws'), kid});
                const headerBytes = encoder.encode(JSON.stringify(header));
                // Apply strict JSON ceilings to the generated header before the provider signs.
                readHeader(headerBytes, limits);
                /** @param {number} length @returns {number} */
                const encodedLength = function (length) { return Math.ceil(length * 4 / 3); };
                if (encodedLength(headerBytes.length) + encodedLength(payload.length) + 88 > limits.maxBytes) fail('LIMIT_EXCEEDED');
                const expectedPayload = payload.slice();
                const output = framing(await crypto.signCompact({payloadBytes: payload, protectedHeader: header, key, publicJwk: jwk}), limits);
                if (readHeader(output.headerBytes, limits).kid !== kid || !equal(output.payloadBytes, expectedPayload)) fail('PROVIDER_UNAVAILABLE');
                return output.compact;
            } catch (error) { return sanitize(error); }
        },
        /** @param {Pde_Wire_VerifySignatureInput} input */
        async verifySignature(input) {
            try {
                const limits = readLimits(field(input, 'limits'));
                const received = framing(field(input, 'compact'), limits);
                const jwk = publicKey(field(input, 'publicJwk'));
                const header = readHeader(received.headerBytes, limits);
                const signerKey = await thumbprint(jwk);
                if (header.kid !== signerKey) fail('MALFORMED');
                const authenticated = copyBytes(await crypto.verifyCompact({compact: received.compact, publicJwk: jwk}), 'PROVIDER_UNAVAILABLE');
                if (!equal(authenticated, received.payloadBytes)) fail('PROVIDER_UNAVAILABLE');
                const message = decodeLogical({bytes: received.payloadBytes, limits});
                checkIdentity(identity(message), jwk, signerKey);
                // Only the frozen Codec product supplies protocol structures; bytes remain a caller-owned copy.
                const messageHash = await hash(encoder.encode(received.compact));
                return Object.freeze({compact: received.compact, header, message,
                    payloadBytes: received.payloadBytes.slice(), messageHash, signerKey});
            } catch (error) { return sanitize(error); }
        },
    });
    return service;
}

export const __deps__ = Object.freeze({
    default: Object.freeze({crypto: 'Pde_Wire_Api_Crypto$',
        decodeLogical: 'Pde_Wire_Codec__decodeLogical$', encodeLogical: 'Pde_Wire_Codec__encodeLogical$',
        raw: 'Pde_Wire_Internal_Raw$', logical: 'Pde_Wire_Internal_Logical$', jcs: 'npm:canonicalize__default'}),
});
