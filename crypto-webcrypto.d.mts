import type {WebCryptoProducer} from './types.js';
/** JOSE 6.2.13 adapter: negative verification is SIGNATURE_INVALID; provider exceptions
 * are PROVIDER_UNAVAILABLE. Unsafe public points are INVALID_INPUT before import.
 * Alternative Crypto providers may retain VERIFICATION_FAILED for uncertain diagnostics. */
declare const WebCrypto: WebCryptoProducer;
export default WebCrypto;
export declare const __deps__: Readonly<{
    default: Readonly<{webCrypto: 'Pde_Wire_Api_WebCrypto'; jose: 'npm:jose';
        ed25519: 'npm:@noble/curves/ed25519.js__ed25519'}>;
}>;
