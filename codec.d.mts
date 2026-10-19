import type {DecodeLogicalProducer, EncodeLogicalProducer, CheckDefinitionProducer, DecodeCommunicationProducer, EncodeCommunicationProducer} from './types.js';
/**
 * TeqFW producers, not their callable products: resolve the named `$` DI identifiers.
 * Supports all twenty-two structural cv:1 communication kinds, including opaque transit and structural preparation.
 * Logical producers support all twelve structural lv:1 kinds, without authentication.
 * checkDefinition qualifies complete Definitions without certifying external projection.
 * Structural coverage cannot establish complete cv:1 interoperability, channel trust or authority.
 * Products are synchronous, require explicit Limits, and throw bounded WireFailure errors.
 */
export declare const decodeLogical: DecodeLogicalProducer;
export declare const encodeLogical: EncodeLogicalProducer;
export declare const checkDefinition: CheckDefinitionProducer;
export declare const decodeCommunication: DecodeCommunicationProducer;
export declare const encodeCommunication: EncodeCommunicationProducer;
export declare const __deps__: Readonly<{
    decodeLogical: Readonly<{raw: 'Pde_Wire_Internal_Raw$'; logical: 'Pde_Wire_Internal_Logical$'}>;
    encodeLogical: Readonly<{logical: 'Pde_Wire_Internal_Logical$'; json: 'Pde_Wire_Internal_Json'}>;
    checkDefinition: Readonly<{definition: 'Pde_Wire_Internal_Definition$'}>;
    decodeCommunication: Readonly<{raw: 'Pde_Wire_Internal_Raw$'; communication: 'Pde_Wire_Internal_Communication'}>;
    encodeCommunication: Readonly<{communication: 'Pde_Wire_Internal_Communication'}>;
}>;
