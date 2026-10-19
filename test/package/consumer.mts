import type {JsonValue, ChannelCommunicationMessage, ChannelIdentity, SupportedCommunicationMessage, OfficeCommunicationMessage, OfficeRegistry, MountView,
    OfficeConnected, OfficeAttach, OfficeAttached, OfficeRegistryQuery, OfficeSignout, OfficeSignedout,
    Code, Origin, Digest, UUID, Limits, JWS, Millis, Route, GateTransit, OfficeTransit, ChannelTransit, GatePrepare, OfficePrepared, GatePrepared,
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
const route: Route = {office: uuid, attempt: digest};
const jws: JWS = 'a.b.c';
const time: Millis = 0;
const gateTransit: GateTransit = {kind: 'gate.transit', cv: 1, account: uuid, office: uuid, desk: uuid, jws};
const officeTransit: OfficeTransit = {...gateTransit, kind: 'office.transit', connection: digest};
const channelTransit: ChannelTransit = {...gateTransit, kind: 'channel.transit', channel: digest};
const prepare: GatePrepare = {kind: 'gate.prepare', cv: 1, account: uuid, office: uuid, desk: uuid,
    invocation: uuid, route, authorization: digest, startMs: time, timeoutMs: time};
const ready: OfficePrepared = {kind: 'office.prepared', cv: 1, account: uuid, office: uuid, desk: uuid,
    connection: digest, invocation: uuid, route, authorization: digest, status: 'ready', session: null};
const candidate: OfficePrepared = {...ready, session: digest};
const failed: OfficePrepared = {...ready, status: 'failed', session: null, reason: ''};
const gatePrepared: GatePrepared = {kind: 'gate.prepared', cv: 1, account: uuid, office: uuid, desk: uuid,
    invocation: uuid, route, authorization: digest, session: digest, gateMs: time};
const supported: SupportedCommunicationMessage[] = [...channels, ...offices, gateTransit, officeTransit,
    channelTransit, prepare, ready, candidate, failed, gatePrepared];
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
// @ts-expect-error Transit requires its correlation labels and Compact string.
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

if (decoded.kind === 'office.prepared') {
    const correlation: Route = decoded.route;
    // @ts-expect-error Decoded nested Route is readonly.
    correlation.attempt = digest;
    if (decoded.status === 'failed') {
        const reason: string = decoded.reason;
        const session: null = decoded.session;
        void [reason, session];
    } else {
        const session: Digest | null = decoded.session;
        const reason: undefined = decoded.reason;
        void [reason, session];
    }
}
if (decoded.kind === 'gate.prepare') {
    const time: Millis = decoded.timeoutMs;
    void time;
}
if (decoded.kind === 'gate.transit') {
    const compact: JWS = decoded.jws;
    void compact;
}
// @ts-expect-error Route requires attempt.
const incompleteRoute: Route = {office: uuid};
// @ts-expect-error Fresh Route is closed.
const extraRoute: Route = {...route, extra: true};
// @ts-expect-error Ready forbids reason.
const readyReason: OfficePrepared = {...ready, reason: ''};
// @ts-expect-error Failed requires reason.
const missingReason: OfficePrepared = {...ready, status: 'failed'};
// @ts-expect-error Failed requires null session.
const failedSession: OfficePrepared = {...failed, session: digest};
// @ts-expect-error Selected Gate session cannot be null.
const missingSession: GatePrepared = {...gatePrepared, session: null};
// @ts-expect-error Preparation has no arguments field.
const extraPrepare: GatePrepare = {...prepare, arguments: {}};
// @ts-expect-error Preparation requires Route.
encode({message: {kind: 'gate.prepare', cv: 1, account: uuid, office: uuid, desk: uuid,
    invocation: uuid, authorization: digest, startMs: 0, timeoutMs: 0}, limits});
type Remaining = 'office.not-forwarded' | 'office.observation' | 'communication.unsupported' | 'admin.request' | 'admin.evidence';
type AssertNever<T extends never> = T;
type NoRemainingKinds = AssertNever<Extract<SupportedCommunicationMessage['kind'], Remaining>>;
void [incompleteRoute, extraRoute, readyReason, missingReason, failedSession, missingSession, extraPrepare];
