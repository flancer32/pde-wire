import type {JsonValue, ChannelCommunicationMessage, ChannelIdentity, SupportedCommunicationMessage, OfficeCommunicationMessage, OfficeRegistry, MountView,
    OfficeConnected, OfficeAttach, OfficeAttached, OfficeRegistryQuery, OfficeSignout, OfficeSignedout,
    OfficeNotForwarded, OfficeObservation, CommunicationUnsupported, AdminRequest, AdminEvidence,
    Code, Origin, Digest, UUID, Limits, JWS, Millis, Route, GateTransit, OfficeTransit, ChannelTransit, GatePrepare, OfficePrepared, GatePrepared,
    DefinitionCheck, OperationDefinition, DefinitionIssue, CheckDefinition, CheckDefinitionProducer,
    DecodeCommunication, EncodeCommunication, DecodeCommunicationProducer, EncodeCommunicationProducer,
    RawBoundary, CommunicationValidator, WireFailureCode} from '@flancer32/pde-wire';
import {checkDefinition, decodeCommunication, encodeCommunication, __deps__} from '@flancer32/pde-wire/codec';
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
    {kind: 'channel.key', cv: 1, channel: 'A'.repeat(43), query: 'A'.repeat(43), desk: '11111111-1111-4111-8111-111111111111', deskPublicKey: 'A'.repeat(43)},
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
// @ts-expect-error The channel-only union excludes Office messages.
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
    if (decoded.cv === 1) {const time: Millis = decoded.timeoutMs; void time;}
    else {const active: readonly UUID[] = decoded.active; void active;}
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
type AllFinalKinds = AssertNever<Exclude<Remaining, SupportedCommunicationMessage['kind']>>;
type ExpectedKinds = 'channel.hello' | 'channel.ready' | 'channel.identity.query' | 'channel.identity' | 'channel.key' |
    'office.connected' | 'office.attach' | 'office.attached' | 'office.registry.query' | 'office.registry' |
    'office.signout' | 'office.signedout' | 'gate.transit' | 'office.transit' | 'channel.transit' |
    'gate.prepare' | 'gate.prepare.cancel' | 'office.prepared' | 'gate.prepared' | Remaining;
type NoMissingKinds = AssertNever<Exclude<ExpectedKinds, SupportedCommunicationMessage['kind']>>;
type NoExtraKinds = AssertNever<Exclude<SupportedCommunicationMessage['kind'], ExpectedKinds>>;
type ExactChannelKinds = AssertNever<Exclude<ChannelCommunicationMessage['kind'],
    'channel.hello' | 'channel.ready' | 'channel.identity.query' | 'channel.identity' | 'channel.key'>>;
type ExactOfficeKinds = AssertNever<Exclude<OfficeCommunicationMessage['kind'],
    'office.connected' | 'office.attach' | 'office.attached' | 'office.registry.query' | 'office.registry' |
    'office.signout' | 'office.signedout'>>;
void [incompleteRoute, extraRoute, readyReason, missingReason, failedSession, missingSession, extraPrepare];

const notForwarded: OfficeNotForwarded = {kind: 'office.not-forwarded', cv: 1, connection: digest,
    account: uuid, office: uuid, invocation: uuid, requestHash: digest, route, reason: ''};
const observation: OfficeObservation = {kind: 'office.observation', cv: 1, connection: digest,
    account: uuid, office: uuid, invocation: uuid, stage: '', certainty: 'unknown'};
const hint: CommunicationUnsupported = {kind: 'communication.unsupported', cv: 1, layer: 'logical', supported: [1]};
const remove: AdminRequest = {kind: 'admin.request', cv: 1, action: digest, account: uuid, desk: uuid,
    expectedAuthorization: digest, operation: 'remove-gate'};
const removeDesk: AdminRequest = {...remove, operation: 'remove-desk'};
const reassociate: AdminRequest = {...remove, operation: 'reassociate', targetOffice: uuid};
const setGrants: AdminRequest = {...remove, operation: 'set-grants', grants: ['z', 'a']};
const evidence: AdminEvidence = {kind: 'admin.evidence', cv: 1, action: digest, account: uuid, desk: uuid,
    authorization: digest, endpoint: 'gate', operation: 'remove-gate', result: 'applied', reason: ''};
const deskEvidence: AdminEvidence = {...evidence, endpoint: 'desk', operation: 'set-grants', result: 'rejected'};
const reassociated: AdminEvidence = {...evidence, operation: 'reassociate', result: 'unknown'};
const removedDesk: AdminEvidence = {...deskEvidence, operation: 'remove-desk'};
const allFinal: SupportedCommunicationMessage[] = [notForwarded, observation, hint, remove, removeDesk, reassociate, setGrants,
    evidence, deskEvidence, reassociated, removedDesk];
for (const message of allFinal) encode({message, limits});
if (decoded.kind === 'admin.request') {
    if (decoded.operation === 'reassociate') { const target: UUID = decoded.targetOffice; void target; }
    else if (decoded.operation === 'set-grants') {
        const grants: readonly Code[] = decoded.grants;
        // @ts-expect-error Grants arrays are readonly.
        grants.push('a');
    } else { const target: undefined = decoded.targetOffice; const grants: undefined = decoded.grants; void [target, grants]; }
}
if (decoded.kind === 'admin.evidence' && decoded.endpoint === 'gate') {
    const operation: 'remove-gate' | 'reassociate' = decoded.operation; void operation;
}
// @ts-expect-error Reassociation requires targetOffice.
const missingTarget: AdminRequest = {kind: 'admin.request', cv: 1, action: digest, account: uuid, desk: uuid, expectedAuthorization: digest, operation: 'reassociate'};
// @ts-expect-error set-grants requires grants.
const missingGrants: AdminRequest = {kind: 'admin.request', cv: 1, action: digest, account: uuid, desk: uuid, expectedAuthorization: digest, operation: 'set-grants'};
// @ts-expect-error Removal forbids targetOffice.
const forbiddenTarget: AdminRequest = {...remove, targetOffice: uuid};
// @ts-expect-error Removal forbids grants.
const forbiddenGrants: AdminRequest = {...remove, grants: []};
// @ts-expect-error Reassociation forbids grants.
const extraGrants: AdminRequest = {...reassociate, grants: []};
// @ts-expect-error set-grants forbids targetOffice.
const extraTarget: AdminRequest = {...setGrants, targetOffice: uuid};
// @ts-expect-error Exact supported tuple cannot be empty.
const emptyHint: CommunicationUnsupported = {...hint, supported: []};
// @ts-expect-error Exact supported tuple cannot include more versions.
const longHint: CommunicationUnsupported = {...hint, supported: [1, 2]};
// @ts-expect-error Exact supported tuple requires numeric 1.
const wrongHint: CommunicationUnsupported = {...hint, supported: [2]};
// @ts-expect-error Tuple is readonly.
hint.supported[0] = 1;
// @ts-expect-error Nested Route is readonly.
notForwarded.route.office = uuid;
// @ts-expect-error Certainty has four exact values.
const badCertainty: OfficeObservation = {...observation, certainty: 'certain'};
// @ts-expect-error Operation is a closed enumeration.
const badOperation: AdminRequest = {...remove, operation: 'remove'};
// @ts-expect-error Result is a closed enumeration.
const badResult: AdminEvidence = {...evidence, result: 'success'};
// @ts-expect-error Endpoint and operation must have the same normative owner.
const wrongOwner: AdminEvidence = {...evidence, endpoint: 'desk'};
void [missingTarget, missingGrants, forbiddenTarget, forbiddenGrants, extraGrants, extraTarget,
    emptyHint, longHint, wrongHint, badCertainty, badOperation, badResult, wrongOwner];

const definitionProducer: CheckDefinitionProducer = checkDefinition;
declare const definitionChecker: CheckDefinition;
const check: CheckDefinition = definitionProducer({definition: definitionChecker});
const definition: OperationDefinition = {format: 'urn:pde:definition:json-schema:1',
    document: {description: 'Read', input: {type: 'object'}, output: {type: 'array'}}};
const checked: DefinitionCheck = check({definition, limits});
const support: 'baseline' | 'translator-required' = checked.support;
const issue: DefinitionIssue | undefined = checked.issues[0];
const definitionIdentifier: 'Pde_Wire_Internal_Definition$' = __deps__.checkDefinition.definition;
const checkAlias: Pde_Wire_Codec__checkDefinition = checkDefinition;
// @ts-expect-error Producer expects collaborators, not a Definition call.
checkDefinition({definition, limits});
// @ts-expect-error Explicit limits are required.
check({definition});
// @ts-expect-error Returned data is readonly.
checked.definition.format = 'urn:changed';
// @ts-expect-error Issues cannot be modified.
checked.issues.push('FORMAT_UNSUPPORTED');
// @ts-expect-error Support is not a projection certification.
const projection: 'mcp-supported' = checked.support;
// @ts-expect-error Issue identifiers are closed.
const unknownIssue: DefinitionIssue = 'secret-schema-source';
// @ts-expect-error Returned nested JSON is readonly.
(checked.definition.document as {readonly input: {readonly type: string}}).input.type = 'array';
void [support, issue, definitionIdentifier, checkAlias, projection, unknownIssue];

import type {SessionHello, SessionChallenge, SessionConfirm, TrustAcceptance, SupportedLogicalMessage,
    PublicJwk, Counter, DecodeLogical, EncodeLogical, DecodeLogicalProducer, EncodeLogicalProducer,
    LogicalValidator} from '@flancer32/pde-wire';
import {decodeLogical, encodeLogical} from '@flancer32/pde-wire/codec';
declare const logical: LogicalValidator;
declare const json: import('@flancer32/pde-wire').JsonDetacher;
const logicalDecodeProducer: DecodeLogicalProducer = decodeLogical;
const logicalEncodeProducer: EncodeLogicalProducer = encodeLogical;
const logicalDecode: DecodeLogical = logicalDecodeProducer({raw, logical});
const logicalEncode: EncodeLogical = logicalEncodeProducer({logical, json});
const publicJwk: PublicJwk = {kty: 'OKP', crv: 'Ed25519', x: digest};
const counter: Counter = '18446744073709551615';
const hello: SessionHello = {kind: 'session.hello', lv: 1, gate: digest, account: uuid, desk: uuid,
    attempt: digest, mode: 'new', establishment: digest, g1Ms: time, priorAuthorization: null,
    gateKey: publicJwk, deskKey: null, gateNonce: digest};
const challenge: SessionChallenge = {kind: 'session.challenge', lv: 1, gate: digest, account: uuid, desk: uuid,
    attempt: digest, helloHash: digest, deskKey: publicJwk, deskNonce: digest, d2Ms: time, d3Ms: time};
const confirm: SessionConfirm = {kind: 'session.confirm', lv: 1, gate: digest, account: uuid, desk: uuid,
    attempt: digest, helloHash: digest, challengeHash: digest, g4Ms: time};
const acceptance: TrustAcceptance = {kind: 'trust.acceptance', lv: 1, gate: digest, account: uuid, desk: uuid,
    session: digest, seq: counter, authorization: digest, establishment: digest, authorizationNonce: digest,
    helloHash: digest, challengeHash: digest, confirmHash: digest, initialGrants: [], approvalHash: digest};
for (const message of [hello, challenge, confirm, acceptance] satisfies SupportedLogicalMessage[]) {
    const result: SupportedLogicalMessage = logicalDecode({bytes: logicalEncode({message, limits}), limits});
    if (result.kind === 'session.hello') {
        const typed: SessionHello = result;
        const key: PublicJwk = typed.gateKey;
        // @ts-expect-error Nested keys are immutable.
        key.x = digest;
    }
    if (result.kind === 'session.challenge') {const typed: SessionChallenge = result; void typed;}
    if (result.kind === 'session.confirm') {const typed: SessionConfirm = result; void typed;}
    if (result.kind === 'trust.acceptance') {
        const typed: TrustAcceptance = result;
        const value: Counter = typed.seq;
        // @ts-expect-error Decoded Grants are immutable.
        typed.initialGrants.push('a');
        // @ts-expect-error Top-level fields are immutable.
        typed.seq = value;
    }
}
const logicalId: 'Pde_Wire_Internal_Logical$' = __deps__.decodeLogical.logical;
const logicalRawId: 'Pde_Wire_Internal_Raw$' = __deps__.decodeLogical.raw;
const logicalEncodeId: 'Pde_Wire_Internal_Logical$' = __deps__.encodeLogical.logical;
const logicalAlias: Pde_Wire_Codec__decodeLogical = decodeLogical;
const logicalEncodeAlias: Pde_Wire_Codec__encodeLogical = encodeLogical;
type ExpectedLogicalKinds = 'session.hello' | 'session.challenge' | 'session.confirm' | 'trust.acceptance' |
    'snapshot.revision' | 'snapshot.publish' | 'snapshot.accepted' | 'invocation.request' | 'invocation.result' |
    'relationship.status' | 'gate.observation' | 'desk.observation';
type NoMissingLogicalKinds = AssertNever<Exclude<ExpectedLogicalKinds, SupportedLogicalMessage['kind']>>;
type NoExtraLogicalKinds = AssertNever<Exclude<SupportedLogicalMessage['kind'], ExpectedLogicalKinds>>;
// @ts-expect-error Producer is not its callable product.
const wrongLogicalProducer: DecodeLogical = decodeLogical;
// @ts-expect-error Explicit limits are required.
logicalDecode({bytes: new Uint8Array()});
// @ts-expect-error Decoder requires bytes, not transport strings.
logicalDecode({bytes: '{}', limits});
// @ts-expect-error Counter is a decimal string.
const numericCounter: Counter = 1;
// @ts-expect-error Snapshot publication requires its complete fields.
const incompleteLogical: SupportedLogicalMessage = {kind: 'snapshot.publish', lv: 1};
// @ts-expect-error Logical version is independent of cv.
const wrongVersion: SessionConfirm = {...confirm, lv: 2};
// @ts-expect-error The exact JWK rejects private material in fresh literals.
const privateJwk: PublicJwk = {...publicJwk, d: digest};
// @ts-expect-error Exact public JWK is required on Challenge.
const digestAsJwk: SessionChallenge = {...challenge, deskKey: digest};
// @ts-expect-error Hello deskKey is a fingerprint, not a public JWK.
const jwkAsDigest: SessionHello = {...hello, deskKey: publicJwk};
void [logicalId, logicalRawId, logicalEncodeId, logicalAlias, logicalEncodeAlias, wrongLogicalProducer,
    numericCounter, incompleteLogical, wrongVersion, privateJwk, digestAsJwk, jwkAsDigest];

import type {SnapshotRevision, SnapshotPublish, SnapshotAccepted, Snapshot, Operation, OperatorMetadata,
    Evidence, InvocationRequest, InvocationResult, RelationshipStatus, GateObservation, DeskObservation} from '@flancer32/pde-wire';
const established = {lv: 1, gate: digest, account: hello.account, desk: hello.desk,
    session: digest, seq: '0', authorization: digest} as const;
const revision: SnapshotRevision = {...established, kind: 'snapshot.revision', check: digest,
    view: 'accepted', revision: null, contentHash: null};
const operation: Operation = {code: 'read', definition: {format: 'urn:example:native', document: {ordered: [2, 1]}}};
const snapshot: Snapshot = {operations: [operation]};
const publication: SnapshotPublish = {...established, kind: 'snapshot.publish', revision: '0', contentHash: digest, snapshot};
const acceptedSnapshot: SnapshotAccepted = {...established, kind: 'snapshot.accepted', revision: '0', contentHash: digest};
const operator: OperatorMetadata = {id: hello.account};
const logicalRoute: Route = {office: hello.account, attempt: digest};
const request: InvocationRequest = {...established, kind: 'invocation.request', invocation: hello.account,
    route: logicalRoute, operation: 'read', operator, startMs: 0, timeoutMs: 0, arguments: {lv: 0.5, constructor: [null, true]}};
const logicalEvidence: Evidence = {origin: 'desk', reason: '', effects: 'none'};
const resultBase = {...established, kind: 'invocation.result', invocation: hello.account, route: logicalRoute, requestHash: digest} as const;
const success: InvocationResult = {...resultBase, outcome: 'execution-success', evidence: logicalEvidence, data: null};
const notExecuted: InvocationResult = {...resultBase, outcome: 'not-executed', evidence: {origin: 'desk', reason: '', effects: 'none'}};
const unknownResult: InvocationResult = {...resultBase, outcome: 'unknown-outcome', evidence: {origin: 'unknown', reason: '', effects: 'unknown'}};
const errorResult: InvocationResult = {...resultBase, outcome: 'execution-error', evidence: {origin: 'desk', reason: '', effects: 'none'}, data: {error: 0.5}};
const relationship: RelationshipStatus = {...established, kind: 'relationship.status', check: digest, recognized: true};
const logicalObservation: GateObservation = {...established, kind: 'gate.observation', invocation: hello.account, stage: '', certainty: 'unknown', timeMs: 0};
const deskObservation: DeskObservation = {...logicalObservation, kind: 'desk.observation', classification: '雪😀'};
for (const message of [revision, publication, acceptedSnapshot, request, success, notExecuted, unknownResult, errorResult,
    relationship, logicalObservation, deskObservation] satisfies SupportedLogicalMessage[]) logicalEncode({message, limits});
// @ts-expect-error Null revision requires accepted view.
const wrongRevision: SnapshotRevision = {...revision, view: 'current'};
// @ts-expect-error Null revision cannot carry a nonnull content hash.
const wrongHashPair: SnapshotRevision = {...revision, contentHash: digest};
// @ts-expect-error Success requires present data; explicit null is admitted above.
const missingSuccessData: InvocationResult = {...resultBase, outcome: 'execution-success', evidence: logicalEvidence};
// @ts-expect-error Not Executed requires Desk and none.
const wrongNotExecuted: InvocationResult = {...resultBase, outcome: 'not-executed', evidence: {origin: 'office', reason: '', effects: 'none'}};
// @ts-expect-error Unknown outcome cannot assert no effects.
const wrongUnknown: InvocationResult = {...resultBase, outcome: 'unknown-outcome', evidence: {origin: 'desk', reason: '', effects: 'none'}};
// @ts-expect-error Error with no effects requires explicit Desk evidence.
const wrongError: InvocationResult = {...resultBase, outcome: 'execution-error', evidence: {origin: 'gate', reason: '', effects: 'none'}};
// @ts-expect-error Snapshot is deeply readonly.
snapshot.operations.push(operation);
// @ts-expect-error Operation metadata is readonly.
operation.timeoutMs = 1;
// @ts-expect-error Recognition is exactly true.
const wrongRecognition: RelationshipStatus = {...relationship, recognized: false};
// @ts-expect-error Counter is canonical text, not Number.
const wrongSnapshotCounter: SnapshotAccepted = {...acceptedSnapshot, revision: 1};
// @ts-expect-error Optional name must be string.
const wrongOperator: OperatorMetadata = {id: hello.account, name: null};
void [wrongRevision, wrongHashPair, missingSuccessData, wrongNotExecuted, wrongUnknown, wrongError,
    wrongRecognition, wrongSnapshotCounter, wrongOperator];

import WebCrypto from '@flancer32/pde-wire/crypto/webcrypto';
import type {Crypto, WebCryptoProducer, WebCryptoDependencies, SigningKey} from '@flancer32/pde-wire';
import * as jose from 'jose';
const cryptoProducer: WebCryptoProducer = WebCrypto;
const dependencies: WebCryptoDependencies = {webCrypto: globalThis.crypto, jose,
    ed25519: (await import('@noble/curves/ed25519.js')).ed25519};
const cryptoCapability: Crypto = cryptoProducer(dependencies);
declare const signingHandle: CryptoKey;
const opaqueHandle: SigningKey = signingHandle;
declare const publicKey: PublicJwk;
const signed: Promise<string> = cryptoCapability.signCompact({payloadBytes: new Uint8Array([0, 255]),
    protectedHeader: {alg: 'Ed25519', typ: 'pde+jws', kid: 'explicit-thumbprint'}, key: signingHandle, publicJwk: publicKey});
const verified: Promise<Uint8Array> = cryptoCapability.verifyCompact({compact: 'a.b.c', publicJwk: publicKey});
const hashed: Promise<Uint8Array> = cryptoCapability.sha256({bytes: new Uint8Array()});
const random: Uint8Array = cryptoCapability.randomBytes({length: 32});
// @ts-expect-error A string is not an opaque key handle.
cryptoCapability.signCompact({payloadBytes: new Uint8Array(), protectedHeader: {alg: 'Ed25519'}, key: "private-key-text", publicJwk: publicKey});
const cryptoCodes: WireFailureCode[] = ['VERIFICATION_FAILED', 'SIGNATURE_INVALID', 'PROVIDER_UNAVAILABLE'];
void [signed, verified, hashed, random, cryptoCodes];


import SecurityProducerDefault, {__deps__ as securityMetadata} from '@flancer32/pde-wire/security';
import type {Security, SecurityProducer, SecurityDependencies, ProtectedHeader, VerifiedLogical,
    SignLogicalInput, VerifySignatureInput} from '@flancer32/pde-wire';
const securityProducer: SecurityProducer = SecurityProducerDefault;
declare const securityDependencies: SecurityDependencies;
const securityService: Security = securityProducer(securityDependencies);
const securityProduct: Pde_Wire_Security = securityService;
const producerAlias: Pde_Wire_Security__Producer = securityProducer;
const abstractCryptoAlias: Pde_Wire_Api_Crypto = cryptoCapability;
const protectedHeader: ProtectedHeader = {alg: 'Ed25519', typ: 'pde+jws', kid: 'expected-thumbprint'};
const signRequest: SignLogicalInput = {message: hello, key: opaqueHandle, publicJwk: publicKey, limits};
const verifyRequest: VerifySignatureInput = {compact: 'received', publicJwk: publicKey, limits};
const signedLogical: Promise<string> = securityProduct.signLogical(signRequest);
const verifiedRecord: Promise<VerifiedLogical> = securityProduct.verifySignature(verifyRequest);
declare const record: VerifiedLogical;
const supportedMessage: SupportedLogicalMessage = record.message;
const returnedPayload: Uint8Array = record.payloadBytes;
returnedPayload[0] = 0; // Caller-owned mutable bytes; readonly applies to the property only.
// @ts-expect-error Returned protocol data is readonly.
record.header.kid = 'changed';
// @ts-expect-error Returned Logical data is readonly.
record.message.gate = 'changed';
securityService.thumbprint({publicJwk: publicKey});
securityService.compactHash({compact: 'x', limits});
// @ts-expect-error The PDE header rejects EdDSA alias.
const aliasHeader: ProtectedHeader = {alg: 'EdDSA', typ: 'pde+jws', kid: 'x'};
// @ts-expect-error The abstract Crypto interface uses the closed PDE header, not JOSE's open header.
cryptoCapability.signCompact({payloadBytes: new Uint8Array(), protectedHeader: {...protectedHeader, jku: 'https://invalid.example'}, key: opaqueHandle, publicJwk: publicKey});
// @ts-expect-error The Security producer is not its product.
const producerAsService: Security = SecurityProducerDefault;
const token: 'Pde_Wire_Api_Crypto$' = securityMetadata.default.crypto;
void [producerAlias, abstractCryptoAlias, signedLogical, verifiedRecord, supportedMessage, token, aliasHeader, producerAsService];

import type {DerivedSession, DeriveSessionInput, DeriveAuthorizationInput, DerivedAuthorization, SnapshotDigest} from '@flancer32/pde-wire';
declare const sessionDerivationInput: DeriveSessionInput;
declare const approvalInput: DeriveAuthorizationInput;
const sessionDerivation: Promise<DerivedSession> = securityService.deriveSession(sessionDerivationInput);
const authorizationDerivation: Promise<DerivedAuthorization> = securityService.deriveAuthorization(approvalInput);
const snapshotDerivation: Promise<SnapshotDigest> = securityService.snapshotDigest({snapshot, limits});
const nonceValue: Promise<string> = securityService.nonce();
// @ts-expect-error Session derivation takes public JWKs, not thumbprint strings.
securityService.deriveSession({...sessionDerivationInput, gateKey: 'thumbprint'});
// @ts-expect-error Authorization derivation takes thumbprints, not public JWKs.
securityService.deriveAuthorization({...approvalInput, deskKey: publicKey});
declare const derived: DerivedSession;
// @ts-expect-error Derived readings are readonly.
derived.readings.g1Ms = 0;
// @ts-expect-error No generic caller-selected domain API.
securityService.hashDomain('arbitrary', {});
void [sessionDerivation, authorizationDerivation, snapshotDerivation, nonceValue];

import type {ReplayState, SequenceState, AllocatedSequence, AdvanceReplay, AllocateSequence} from '@flancer32/pde-wire';
import {advanceReplay, allocateSequence} from '@flancer32/pde-wire/rules';
import * as rules from '@flancer32/pde-wire/rules';
const advance: AdvanceReplay = advanceReplay;
const allocate: AllocateSequence = allocateSequence;
const replayState: ReplayState = advance({state: {top: -1n, bitmap: 0n}, sequence: '0'});
const sequenceState: SequenceState = {next: 0n};
const allocated: AllocatedSequence = allocate({state: sequenceState});
const directAdvance: Pde_Wire_Rules__advanceReplay = rules.advanceReplay;
const directAllocate: Pde_Wire_Rules__allocateSequence = rules.allocateSequence;
const directNamespace: Pde_Wire_Rules = rules;
const replayCode: WireFailureCode = 'REPLAY_REJECTED';
const exhaustedCode: WireFailureCode = 'SEQUENCE_EXHAUSTED';
// @ts-expect-error Canonical wire sequence input is a string.
advance({state: replayState, sequence: 0n});
// @ts-expect-error Replay fields use BigInt.
advance({state: {top: 0, bitmap: 1n}, sequence: '0'});
// @ts-expect-error Allocator state uses BigInt or null, never a wire string.
allocate({state: {next: '0'}});
// @ts-expect-error Replay state fields are readonly.
replayState.bitmap = 0n;
// @ts-expect-error Allocated records and their state are readonly.
allocated.state.next = 0n;
// @ts-expect-error Sequence is readonly.
allocated.sequence = '0';
// @ts-expect-error Rules is synchronous, never a Promise.
const promise: Promise<ReplayState> = replayState;
rules.deskTime;
// @ts-expect-error No default runtime aggregator.
rules.default;
// @ts-expect-error Pure functions have no producer metadata.
rules.__deps__;
void [allocated, directAdvance, directAllocate, directNamespace, replayCode, exhaustedCode, promise];


import type {HandshakeContext, EstablishedSessionContext, AuthenticatedDelivery, ApprovalEvidence,
    CheckHandshakeContext, CheckSessionContext, HandshakeContextResult, SessionContextResult} from '@flancer32/pde-wire';
const checkHandshake: CheckHandshakeContext = rules.checkHandshakeContext;
const checkSession: CheckSessionContext = rules.checkSessionContext;
declare const pendingContext: HandshakeContext;
declare const sessionContext: EstablishedSessionContext;
declare const authenticatedDelivery: AuthenticatedDelivery;
declare const approvalEvidence: ApprovalEvidence;
const handshakeResult: HandshakeContextResult = checkHandshake({record, pending: pendingContext, delivery: authenticatedDelivery});
const sessionResult: SessionContextResult = checkSession({record, session: sessionContext, delivery: authenticatedDelivery});
const directHandshake: Pde_Wire_Rules__checkHandshakeContext = checkHandshake;
const directSession: Pde_Wire_Rules__checkSessionContext = checkSession;
// @ts-expect-error Approval evidence is readonly.
approvalEvidence.initialGrants.push('read');
// @ts-expect-error Context output is readonly.
sessionResult.domain = 'protocol';
// @ts-expect-error Pure synchronous checks never return promises.
const contextPromise: Promise<SessionContextResult> = sessionResult;
if (pendingContext.phase === 'acceptance') {
    const hashes: string = pendingContext.transcript.confirmHash;
    const mode: 'new' | 'continue' = pendingContext.handshakeMode;
    const nonce: string = pendingContext.approval.authorizationNonce;
    void [hashes, mode, nonce];
}
// @ts-expect-error Acceptance cannot use existing mode.
const invalidPending: HandshakeContext = {...pendingContext, phase: 'acceptance', handshakeMode: 'existing'};
// @ts-expect-error Session context needs explicit pinned keys.
const incompleteSession: EstablishedSessionContext = {signer: 'desk', gate: '', account: '', desk: '', authorization: '', session: '', sessionMode: 'new', office: '', allowedKinds: [], expected: {}};
void [handshakeResult, sessionResult, directHandshake, directSession, contextPromise, invalidPending, incompleteSession];

import type {CommunicationContext, HttpCommunicationContext, FrameCommunicationContext, CheckCommunicationContext,
    OriginalDispatchAttempt, AuthenticatedResultDelivery, DeskResultInput, OfficeResultInput, CheckResult, ResultEvidence} from '@flancer32/pde-wire';
const communicationCheck: CheckCommunicationContext = rules.checkCommunicationContext;
const resultCheck: CheckResult = rules.checkResult;
declare const communicationContext: CommunicationContext;
declare const communicationMessage: import('@flancer32/pde-wire').SupportedCommunicationMessage;
declare const originalAttempt: OriginalDispatchAttempt;
declare const resultDelivery: AuthenticatedResultDelivery;
const deskSource: DeskResultInput = {kind: 'desk', record};
declare const officeSource: OfficeResultInput;
const checkedEvidence: ResultEvidence = resultCheck({result: deskSource, attempt: originalAttempt, delivery: resultDelivery});
resultCheck({result: officeSource, attempt: originalAttempt, delivery: resultDelivery});
const communicationReturn: undefined = communicationCheck({message: communicationMessage, context: communicationContext});
const aliasCommunication: Pde_Wire_Rules__checkCommunicationContext = communicationCheck;
const aliasResult: Pde_Wire_Rules__checkResult = resultCheck;
if (communicationContext.mode === 'frame') {
    const windowSource: object = communicationContext.expectedSource;
    const phase: 'opening' | 'ready' | 'identified' = communicationContext.phase;
    void [windowSource, phase];
}
if (communicationContext.expectedKind === 'gate.prepared') {
    const post: 'office.prepared' = communicationContext.expected.post;
    const ready: 'ready' = communicationContext.expected.status;
    const session: string = communicationContext.expected.session;
    void [post, ready, session];
}
if (checkedEvidence.signer === 'desk') {
    const kind: 'invocation.result' = checkedEvidence.message.kind;
    const domain: 'protocol' = checkedEvidence.domain;
    void [kind, domain];
} else {
    const kind: 'office.not-forwarded' = checkedEvidence.message.kind;
    const domain: null = checkedEvidence.domain;
    void [kind, domain];
}
// @ts-expect-error The original attempt cannot be rebound.
originalAttempt.route.office = '';
// @ts-expect-error Delivery facts are immutable.
resultDelivery.connection = '';
// @ts-expect-error Result is synchronous.
const resultPromise: Promise<ResultEvidence> = checkedEvidence;
// @ts-expect-error HTTP path and operation must agree; gate.prepared is a direct response.
const wrongResponse: HttpCommunicationContext = {mode: 'http', path: 'sse', source: 'gate', endpoint: 'office', connection: '', account: '', office: '', desk: '', expectedKind: 'gate.prepared', expected: {invocation: '', route: {office: '', attempt: ''}, authorization: '', startMs: 0, timeoutMs: 0, post: 'office.prepared', status: 'ready', session: ''}};
// @ts-expect-error Frame facts cannot be replaced by HTTP connection evidence.
const wrongFrame: FrameCommunicationContext = {mode: 'frame', path: 'message', connection: '', account: '', office: '', desk: '', endpoint: 'office', peer: 'desk', phase: 'opening', expectedKind: 'channel.ready', expected: {}};
// @ts-expect-error Reconnect must name original connection.
const missingContinuity: AuthenticatedResultDelivery = {account: '', office: '', desk: '', connection: '', association: {kind: 'reattached'}};
// @ts-expect-error Office is not a VerifiedLogical source.
const fakeDesk: DeskResultInput = officeSource;
// S6.1 extends the preserved S5.2 surface with Snapshot comparison.
rules.compareSnapshot;
void [communicationReturn, aliasCommunication, aliasResult, resultPromise, wrongResponse, wrongFrame, missingContinuity, fakeDesk];

import type {AcceptedSnapshot, IncomingSnapshotPublication, IncomingSnapshotCurrentReport, CompareSnapshotInput,
    SnapshotComparison, CompareSnapshot} from '@flancer32/pde-wire';
import {compareSnapshot} from '@flancer32/pde-wire/rules';
const compare: CompareSnapshot = compareSnapshot;
const compareAlias: Pde_Wire_Rules__compareSnapshot = compare;
declare const acceptedSnapshotState: AcceptedSnapshot;
const publicationInput: IncomingSnapshotPublication = {kind: 'publication', ...acceptedSnapshotState};
const currentInput: IncomingSnapshotCurrentReport = {kind: 'current-report', revision: '0', contentHash: 'A'.repeat(43)};
const comparisonInput: CompareSnapshotInput = {accepted: null, incoming: publicationInput};
const snapshotComparison: SnapshotComparison = compare(comparisonInput);
compareAlias({accepted: acceptedSnapshotState, incoming: currentInput});
// @ts-expect-error removal proposals are readonly.
snapshotComparison.removedCodes.push('read');
// @ts-expect-error result action is readonly.
snapshotComparison.action = 'apply';
// @ts-expect-error Desk reports cannot have null revision/hash.
const noCurrent: IncomingSnapshotCurrentReport = {kind: 'current-report', revision: null, contentHash: null};
// @ts-expect-error full publication requires canonical bytes and Snapshot.
compare({accepted: null, incoming: {kind: 'publication', revision: '0', contentHash: 'A'.repeat(43)}});
// @ts-expect-error accepted state must be explicit, nullable rather than optional.
compare({incoming: currentInput});
if (comparisonInput.incoming.kind === 'publication') {
    const bytes: Uint8Array = comparisonInput.incoming.canonicalBytes;
} else {
    // @ts-expect-error current report contains no canonical bytes.
    comparisonInput.incoming.canonicalBytes;
}

import {deskTime, officeTime} from '@flancer32/pde-wire/rules';
import type {QualifiedTimeSample, RationalRate, DeskTimeReadings, DeskTimeBounds, OfficeTimePreparedEvidence,
    OfficeTimeConfirmEvidence, OfficeTimeEvidence, OfficeTimeBounds, DeskTimeInput, OfficeTimeInput,
    TimeDecision, DeskTime, OfficeTime} from '@flancer32/pde-wire';
const timeSample: QualifiedTimeSample = {epoch: 'desk', ms: 1748, continuous: true};
const timeRate: RationalRate = {numerator: 200n, denominator: 1000000n};
const timeReadings: DeskTimeReadings = {g1Ms: 1000, d2Ms: 750, d3Ms: 752, g4Ms: 1008, deskEpoch: 'desk'};
const deskBounds: DeskTimeBounds = {rate: timeRate, epsilonMs: 2, epsilonNowMs: 1};
const deskTimeInput: DeskTimeInput = {readings: timeReadings, bounds: deskBounds, sample: timeSample, startMs: 1010, timeoutMs: 1000};
const deskCallable: DeskTime = deskTime;
const deskDirect: Pde_Wire_Rules__deskTime = deskCallable;
const timeDecision: TimeDecision = deskDirect(deskTimeInput);
const timeDecisionAlias: Pde_Wire_TimeDecision = timeDecision;
const officePrepared: OfficeTimePreparedEvidence = {kind: 'prepared', epoch: 'office', oReadyMs: 1000, gateMs: 1400};
const officeConfirm: OfficeTimeConfirmEvidence = {kind: 'confirm', epoch: 'office', o3Ms: 1000, g4Ms: 1400};
const officeBounds: OfficeTimeBounds = {rate: timeRate, epsilonMs: 2};
const officeTimeInput: OfficeTimeInput = {evidence: officeConfirm, bounds: officeBounds, sample: timeSample, startMs: 0, timeoutMs: 0};
const officeCallable: OfficeTime = officeTime;
const officeDirect: Pde_Wire_Rules__officeTime = officeCallable;
const officeDecision: TimeDecision = officeDirect(officeTimeInput);
const timeUnsafe: WireFailureCode = 'TIME_UNSAFE';
const rulesTime: Pde_Wire_Rules = rules;
rulesTime.deskTime; rulesTime.officeTime;
function narrowTimeEvidence(evidence: OfficeTimeEvidence) {
    if (evidence.kind === 'prepared') {
        const reference: number = evidence.oReadyMs;
        // @ts-expect-error Confirm fields are absent from prepared evidence.
        evidence.o3Ms;
    } else {
        const reference: number = evidence.o3Ms;
        // @ts-expect-error Prepared fields are absent from Confirm evidence.
        evidence.gateMs;
    }
}
// @ts-expect-error Decision is synchronous, not Promise.
const promisedTime: Promise<TimeDecision> = timeDecision;
// @ts-expect-error Result is readonly.
timeDecision.withinBudget = true;
// @ts-expect-error Sample is readonly.
timeSample.ms = 0;
// @ts-expect-error Nested bounds are readonly.
deskBounds.rate.numerator = 1n;
// @ts-expect-error Evidence is readonly.
officeConfirm.g4Ms = 1;
// @ts-expect-error Input is readonly.
officeTimeInput.startMs = 1;
// @ts-expect-error Rational numerator must be bigint.
const numberRate: RationalRate = {numerator: 200, denominator: 1000000n};
// @ts-expect-error Wire milliseconds remain Number.
const bigintSample: QualifiedTimeSample = {epoch: 'desk', ms: 1n, continuous: true};
// @ts-expect-error Only two evidence variants exist.
const thirdEvidence: OfficeTimeEvidence = {kind: 'other', epoch: 'office', gateMs: 1, oReadyMs: 0};
