import type {SecurityProducer} from './types.js';
/** Strict S2/S3 JWS and derivation producer; the host selects Crypto. Verification grants no authority. */
declare const Security: SecurityProducer;
export default Security;
export declare const __deps__: Readonly<{
    default: Readonly<{crypto: 'Pde_Wire_Api_Crypto$';
        decodeLogical: 'Pde_Wire_Codec__decodeLogical$'; encodeLogical: 'Pde_Wire_Codec__encodeLogical$';
        raw: 'Pde_Wire_Internal_Raw$'; logical: 'Pde_Wire_Internal_Logical$'; jcs: 'npm:canonicalize__default'}>;
}>;
