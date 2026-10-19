/** JSON data; runtime boundaries enforce the restricted numeric/Unicode domain. */
export type JsonValue = null | boolean | number | string |
    readonly JsonValue[] | {readonly [key: string]: JsonValue};
export interface Limits {
    readonly maxBytes: number;
    readonly maxDepth: number;
    readonly maxTokens: number;
}
export type WireFailureCode = 'INVALID_INPUT' | 'MALFORMED' | 'UNSUPPORTED' | 'LIMIT_EXCEEDED';
/** Ordinary Error carrying a fixed code and bounded message. */
export interface WireFailure extends Error {readonly code: WireFailureCode}
/** Canonical scalar strings are checked at runtime; types do not confer authority. */
export type Digest = string;
export type UUID = string;
export interface ChannelHello {
    readonly kind: 'channel.hello'; readonly cv: 1; readonly channel: Digest;
}
export interface ChannelReady {
    readonly kind: 'channel.ready'; readonly cv: 1; readonly channel: Digest;
}
export interface ChannelIdentityQuery {
    readonly kind: 'channel.identity.query'; readonly cv: 1; readonly channel: Digest; readonly query: Digest;
}
export interface ChannelIdentity {
    readonly kind: 'channel.identity'; readonly cv: 1; readonly channel: Digest; readonly query: Digest; readonly desk: UUID;
}
/** Only the four implemented channel kinds, not the full CommunicationMessage schema. */
export type ChannelCommunicationMessage = ChannelHello | ChannelReady | ChannelIdentityQuery | ChannelIdentity;
export type DecodeCommunication = (input: {readonly bytes: Uint8Array; readonly limits: Limits}) => ChannelCommunicationMessage;
export type EncodeCommunication = (input: {readonly message: ChannelCommunicationMessage; readonly limits: Limits}) => Uint8Array;
/** Structural collaborator contracts keep public declarations independent of private sources. */
export interface RawBoundary {parse(input: {readonly bytes: Uint8Array; readonly limits: Limits}): JsonValue}
export interface CommunicationValidator {
    validate(message: unknown): ChannelCommunicationMessage;
    readLimits(limits: unknown): Limits;
}
export type DecodeCommunicationProducer = (dependencies: {raw: RawBoundary; communication: CommunicationValidator}) => DecodeCommunication;
export type EncodeCommunicationProducer = (dependencies: {communication: CommunicationValidator}) => EncodeCommunication;
declare global {
    type Pde_Wire_Internal_JsonValue = JsonValue;
    type Pde_Wire_Internal_FailureCode = 'INVALID_INPUT' | 'MALFORMED' | 'LIMIT_EXCEEDED';
    type Pde_Wire_FailureCode = WireFailureCode;
    type Pde_Wire_Limits = Limits;
    type Pde_Wire_ChannelCommunicationMessage = ChannelCommunicationMessage;
    type Pde_Wire_DecodeCommunication = DecodeCommunication;
    type Pde_Wire_EncodeCommunication = EncodeCommunication;
    type Pde_Wire_Codec__decodeCommunication = DecodeCommunicationProducer;
    type Pde_Wire_Codec__encodeCommunication = EncodeCommunicationProducer;
    type Pde_Wire_Internal_Raw = RawBoundary;
    type Pde_Wire_Internal_Communication = CommunicationValidator;
}
