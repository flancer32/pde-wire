// @ts-check
/**
 * @namespace Pde_Wire_Runtime_WebCrypto
 * @description Explicit global Web Crypto / JOSE adapter; JOSE verification distinguishes invalid signatures from provider failures.
 */

/**
 * @param {object} deps
 * @param {Pde_Wire_Api_WebCrypto} deps.webCrypto
 * @param {typeof import('jose')} deps.jose
 * @param {Pde_Wire_Internal_Ed25519} deps.ed25519
 * @returns {Pde_Wire_Crypto}
 */
export default function WebCrypto({webCrypto, jose, ed25519}) {
    /** @param {Pde_Wire_FailureCode} code @returns {Error} */
    const fail = function (code) {
        return Object.assign(new Error(`Wire crypto: ${code}`), {code});
    };
    /** @returns {void} */
    const available = function () {
        if (!webCrypto || !globalThis.crypto) throw fail('PROVIDER_UNAVAILABLE');
        if (webCrypto !== globalThis.crypto || typeof globalThis.CryptoKey !== 'function') throw fail('UNSUPPORTED');
        if (typeof webCrypto.subtle?.digest !== 'function' ||
            typeof webCrypto.subtle?.importKey !== 'function' ||
            typeof webCrypto.subtle?.sign !== 'function' ||
            typeof webCrypto.subtle?.verify !== 'function' ||
            typeof webCrypto.getRandomValues !== 'function' ||
            typeof jose?.importJWK !== 'function' || typeof jose?.compactVerify !== 'function' ||
            typeof jose?.CompactSign !== 'function' ||
            typeof ed25519?.Point?.fromBytes !== 'function' ||
            typeof ed25519?.Point?.prototype?.is0 !== 'function' ||
            typeof ed25519?.Point?.prototype?.isTorsionFree !== 'function') throw fail('PROVIDER_UNAVAILABLE');
    };
    /** @param {unknown} input @returns {Record<string, unknown>} */
    const record = function (input) {
        if (!input || typeof input !== 'object' ||
            ![Object.prototype, null].includes(Object.getPrototypeOf(input))) throw fail('INVALID_INPUT');
        const out = Object.create(null);
        for (const name of Reflect.ownKeys(input)) {
            const descriptor = Object.getOwnPropertyDescriptor(input, name);
            if (typeof name !== 'string' || !descriptor || !Object.hasOwn(descriptor, 'value')) throw fail('INVALID_INPUT');
            out[name] = descriptor.value;
        }
        return out;
    };
    /** @param {unknown} value @returns {Uint8Array} */
    const bytes = function (value) {
        try {
            if (!(value instanceof Uint8Array) || !(value.buffer instanceof ArrayBuffer)) throw fail('INVALID_INPUT');
            return new Uint8Array(value);
        } catch { throw fail('INVALID_INPUT'); }
    };
    /** @param {unknown} value @returns {Pde_Wire_PublicJwk} */
    const publicKey = function (value) {
        const data = record(value);
        if (Object.keys(data).length !== 3 || data.kty !== 'OKP' || data.crv !== 'Ed25519' ||
            typeof data.x !== 'string' || !/^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/.test(data.x)) throw fail('INVALID_INPUT');
        // RFC 8032 strict decoding plus nonidentity prime-subgroup membership.
        // Native import/verify differs across OpenSSL versions on weak points.
        // Only public-point qualification uses Noble; signatures remain native.
        const encoded = Uint8Array.from(atob(data.x.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
        let point;
        try { point = ed25519.Point.fromBytes(encoded, false); }
        catch { throw fail('INVALID_INPUT'); }
        let safe;
        try { safe = !point.is0() && point.isTorsionFree(); }
        catch { throw fail('PROVIDER_UNAVAILABLE'); }
        if (!safe) throw fail('INVALID_INPUT');
        return {kty: 'OKP', crv: 'Ed25519', x: data.x};
    };
    /** @param {unknown} error @returns {Error} */
    const joseFailure = function (error) {
        const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
        if (code === 'ERR_JOSE_ALG_NOT_ALLOWED' || code === 'ERR_JOSE_NOT_SUPPORTED' ||
            error instanceof DOMException && error.name === 'NotSupportedError') return fail('UNSUPPORTED');
        if (code === 'ERR_JWS_INVALID' || code === 'ERR_JOSE_INVALID') return fail('MALFORMED');
        // JOSE 6.2.13 attaches an own cause even when subtle.verify throws undefined.
        if (code === 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED') {
            return fail(error !== null && typeof error === 'object' && Object.hasOwn(error, 'cause') ? 'PROVIDER_UNAVAILABLE' : 'SIGNATURE_INVALID');
        }
        return fail('PROVIDER_UNAVAILABLE');
    };
    /** @param {string} compact @param {Pde_Wire_PublicJwk} jwk @returns {Promise<Uint8Array>} */
    const verify = async function (compact, jwk) {
        try {
            const key = await jose.importJWK(jwk, 'Ed25519');
            const result = await jose.compactVerify(compact, key, {algorithms: ['Ed25519']});
            return new Uint8Array(result.payload);
        } catch (error) {
            throw joseFailure(error);
        }
    };
    available();
    return Object.freeze({
        /** @param {unknown} input */
        async sha256(input) {
            const data = bytes(record(input).bytes);
            available();
            try {
                const digest = await webCrypto.subtle.digest('SHA-256', /** @type {ArrayBuffer} */ (data.buffer));
                if (!(digest instanceof ArrayBuffer) || digest.byteLength !== 32) throw fail('PROVIDER_UNAVAILABLE');
                return new Uint8Array(digest).slice();
            } catch {
                throw fail('PROVIDER_UNAVAILABLE');
            }
        },
        /** @param {unknown} input */
        async signCompact(input) {
            const data = record(input);
            const payload = bytes(data.payloadBytes);
            const header = record(data.protectedHeader);
            const jwk = publicKey(data.publicJwk);
            if (header.alg !== 'Ed25519' || header.typ !== 'pde+jws' ||
                header.b64 !== undefined || header.crit !== undefined) throw fail('UNSUPPORTED');
            // Header closure and kid binding belong to Security, but retain only
            // JSON scalar header values here so serialization cannot invoke hooks.
            if (Object.values(header).some(value => typeof value !== 'string')) throw fail('INVALID_INPUT');
            available();
            const key = data.key;
            if (!(key instanceof CryptoKey) || key.type !== 'private' || key.algorithm.name !== 'Ed25519' ||
                !key.usages.includes('sign')) throw fail('INVALID_INPUT');
            let compact;
            try {
                compact = await new jose.CompactSign(payload).setProtectedHeader(/** @type {import('jose').CompactJWSHeaderParameters} */ (header)).sign(key);
            } catch (error) {
                throw joseFailure(error);
            }
            // Mandatory key binding, without exporting or retaining private material.
            try {
                await verify(compact, jwk);
            } catch (error) {
                if (error && typeof error === 'object' && 'code' in error && error.code === 'SIGNATURE_INVALID') {
                    throw fail('INVALID_INPUT');
                }
                throw error;
            }
            return compact;
        },
        /** @param {unknown} input */
        async verifyCompact(input) {
            const data = record(input);
            const jwk = publicKey(data.publicJwk);
            if (typeof data.compact !== 'string') throw fail('INVALID_INPUT');
            available();
            return verify(data.compact, jwk);
        },
        /** @param {unknown} input */
        randomBytes(input) {
            const length = record(input).length;
            // Explicit adapter allocation bound, not a Wire payload/nonce limit.
            if (typeof length !== 'number' || !Number.isSafeInteger(length) || length < 0 || length > 2 ** 24) throw fail('INVALID_INPUT');
            available();
            try {
                const result = new Uint8Array(length);
                for (let offset = 0; offset < length; offset += 65536) {
                    webCrypto.getRandomValues(result.subarray(offset, Math.min(offset + 65536, length)));
                }
                return result;
            } catch {
                throw fail('PROVIDER_UNAVAILABLE');
            }
        },
    });
}

export const __deps__ = Object.freeze({
    default: Object.freeze({webCrypto: 'Pde_Wire_Api_WebCrypto', jose: 'npm:jose',
        ed25519: 'npm:@noble/curves/ed25519.js__ed25519'}),
});
