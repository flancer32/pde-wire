import type {DecodeCommunicationProducer, EncodeCommunicationProducer} from './types.js';
/**
 * TeqFW producers, not their callable products: resolve the named `$` DI identifiers.
 * Supports all twenty-two structural cv:1 communication kinds, including opaque transit and structural preparation.
 * Structural coverage cannot establish complete cv:1 interoperability, channel trust or authority.
 * Products are synchronous, require explicit Limits, and throw bounded WireFailure errors.
 */
export declare const decodeCommunication: DecodeCommunicationProducer;
export declare const encodeCommunication: EncodeCommunicationProducer;
export declare const __deps__: Readonly<{
    decodeCommunication: Readonly<{raw: 'Pde_Wire_Internal_Raw$'; communication: 'Pde_Wire_Internal_Communication'}>;
    encodeCommunication: Readonly<{communication: 'Pde_Wire_Internal_Communication'}>;
}>;
