import type {JsonValue, ChannelCommunicationMessage, ChannelIdentity, Limits,
    DecodeCommunication, EncodeCommunication, DecodeCommunicationProducer, EncodeCommunicationProducer,
    RawBoundary, CommunicationValidator, WireFailureCode} from '@flancer32/pde-wire';
import {decodeCommunication, encodeCommunication, __deps__} from '@flancer32/pde-wire/codec';
const value: JsonValue = {extension: [null, true, 1.5, '雪']};
// @ts-expect-error JSON values cannot contain functions.
const invalid: JsonValue = {callback: () => 1};
const decodeProducer: DecodeCommunicationProducer = decodeCommunication;
const encodeProducer: EncodeCommunicationProducer = encodeCommunication;
declare const raw: RawBoundary;
declare const communication: CommunicationValidator;
const decode: DecodeCommunication = decodeProducer({raw, communication});
const encode: EncodeCommunication = encodeProducer({communication});
const limits: Limits = {maxBytes: 4096, maxDepth: 1, maxTokens: 100};
const supported: ChannelCommunicationMessage[] = [
    {kind: 'channel.hello', cv: 1, channel: 'A'.repeat(43)},
    {kind: 'channel.ready', cv: 1, channel: 'A'.repeat(43)},
    {kind: 'channel.identity.query', cv: 1, channel: 'A'.repeat(43), query: 'A'.repeat(43)},
    {kind: 'channel.identity', cv: 1, channel: 'A'.repeat(43), query: 'A'.repeat(43), desk: '11111111-1111-4111-8111-111111111111'},
];
for (const message of supported) {
    const decoded: ChannelCommunicationMessage = decode({bytes: encode({message, limits}), limits});
    if (decoded.kind === 'channel.identity') {
        const identity: ChannelIdentity = decoded;
        const desk: string = identity.desk;
        void desk;
        // @ts-expect-error Decoded data is immutable.
        identity.channel = 'changed';
    }
}
// @ts-expect-error The producer is not its callable product.
const mistaken: DecodeCommunication = decodeCommunication;
// @ts-expect-error The package does not promise all CommunicationMessage kinds.
const unsupported: ChannelCommunicationMessage = {kind: 'office.signout', cv: 1, channel: 'A'.repeat(43)};
// @ts-expect-error Identity requires query and desk.
encode({message: {kind: 'channel.identity', cv: 1, channel: 'A'.repeat(43)}, limits});
// @ts-expect-error Extra protocol fields are closed for fresh object literals.
encode({message: {kind: 'channel.hello', cv: 1, channel: 'A'.repeat(43), extra: true}, limits});
const rawIdentifier: 'Pde_Wire_Internal_Raw$' = __deps__.decodeCommunication.raw;
const code: WireFailureCode = 'UNSUPPORTED';
void [value, invalid, mistaken, unsupported, rawIdentifier, code];
