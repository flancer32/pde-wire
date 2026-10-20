import type {WebCryptoProducer} from './types.js';
/** JOSE adapter. Ambiguous verification failures reject with VERIFICATION_FAILED. */
declare const WebCrypto: WebCryptoProducer;
export default WebCrypto;
export declare const __deps__: Readonly<{
    default: Readonly<{webCrypto: 'Pde_Wire_Api_WebCrypto'; jose: 'npm:jose'}>;
}>;
