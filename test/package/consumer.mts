import type {JsonValue, ChannelCommunicationMessage, ChannelIdentity, SupportedCommunicationMessage, OfficeCommunicationMessage, OfficeRegistry, MountView,
    OfficeConnected, OfficeAttach, OfficeAttached, OfficeRegistryQuery, OfficeSignout, OfficeSignedout,
    Code, Origin, Digest, UUID, Limits,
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
const limits: Limits = {maxBytes: 4096, maxDepth: 3, maxTokens: 100};
const channels: ChannelCommunicationMessage[] = [
    {kind: 'channel.hello', cv: 1, channel: 'A'.repeat(43)},
    {kind: 'channel.ready', cv: 1, channel: 'A'.repeat(43)},
    {kind: 'channel.identity.query', cv: 1, channel: 'A'.repeat(43), query: 'A'.repeat(43)},
    {kind: 'channel.identity', cv: 1, channel: 'A'.repeat(43), query: 'A'.repeat(43), desk: '11111111-1111-4111-8111-111111111111'},
];
const digest: Digest = 'A'.repeat(43);
const uuid: UUID = 'abcdef01-abcd-7abc-8abc-0123456789ab';
const codeValue: Code = 'home_desk';
const origin: Origin = 'https://[::1]:8443';
const mount: MountView = {desk: uuid, office: uuid, origin, officeCode: codeValue, mountCode: codeValue};
const connected: OfficeConnected = {kind: 'office.connected', cv: 1, connection: digest};
const attach: OfficeAttach = {kind: 'office.attach', cv: 1, connection: digest, request: digest, account: uuid, office: uuid};
const attached: OfficeAttached = {...attach, kind: 'office.attached'};
const query: OfficeRegistryQuery = {kind: 'office.registry.query', cv: 1, request: digest, account: uuid};
const registry: OfficeRegistry = {kind: 'office.registry', cv: 1, request: digest, account: uuid, mounts: [mount]};
const signout: OfficeSignout = {...attach, kind: 'office.signout'};
const signedout: OfficeSignedout = {...signout, kind: 'office.signedout'};
const offices: OfficeCommunicationMessage[] = [connected, attach, attached, query, registry, signout, signedout];
const supported: SupportedCommunicationMessage[] = [...channels, ...offices];
for (const message of supported) {
    const decoded: SupportedCommunicationMessage = decode({bytes: encode({message, limits}), limits});
    if (decoded.kind === 'channel.identity') {
        const identity: ChannelIdentity = decoded;
        const desk: string = identity.desk;
        void desk;
        // @ts-expect-error Decoded data is immutable.
        identity.channel = 'changed';
    }
}
// Decoder results require discriminant narrowing after the deliberate union widening.
const decoded = decode({bytes: encode({message: registry, limits}), limits});
// @ts-expect-error Decoder can now return Office messages; a channel-only assumption is invalid.
const channelOnly: ChannelCommunicationMessage = decoded;
if (decoded.kind === 'office.registry') {
    const registry: OfficeRegistry = decoded;
    const mounts: readonly MountView[] = registry.mounts;
    const first: MountView | undefined = mounts[0];
    // @ts-expect-error Registry entries are immutable.
    if (first) first.origin = 'https://changed.example';
    // @ts-expect-error Registry arrays are immutable.
    registry.mounts.push(mount);
}
// @ts-expect-error ChannelCommunicationMessage remains the exact original four-kind union.
const officeAsChannel: ChannelCommunicationMessage = connected;
// @ts-expect-error Exactly eleven kinds are implemented; transit remains unsupported.
const transit: SupportedCommunicationMessage = {kind: 'office.transit', cv: 1};
// @ts-expect-error MountView requires all five fields.
const missingMount: MountView = {desk: uuid, origin, office: uuid, officeCode: codeValue};
// @ts-expect-error MountView is closed for fresh object literals.
const extraMount: MountView = {...mount, extra: true};
// @ts-expect-error Office attachment requires request, account and office.
encode({message: {kind: 'office.attach', cv: 1, connection: digest}, limits});
void [channelOnly, officeAsChannel, transit, missingMount, extraMount];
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
