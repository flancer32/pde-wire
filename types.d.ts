/** JSON data; runtime boundaries enforce the restricted numeric/Unicode domain. */
export type JsonValue = null | boolean | number | string |
    readonly JsonValue[] | {readonly [key: string]: JsonValue};
export interface Limits {
    readonly maxBytes: number;
    readonly maxDepth: number;
    readonly maxTokens: number;
}
/** VERIFICATION_FAILED rejects without establishing authenticity, peer fault, provider
 * unavailability or permission to retry. SIGNATURE_INVALID requires reliable evidence
 * of a completed invalid-signature result; PROVIDER_UNAVAILABLE requires independent
 * evidence of provider failure or unavailability. */
export type WireFailureCode = 'INVALID_INPUT' | 'MALFORMED' | 'UNSUPPORTED' | 'LIMIT_EXCEEDED' | 'VERIFICATION_FAILED' | 'SIGNATURE_INVALID' | 'PROVIDER_UNAVAILABLE' | 'CONTEXT_MISMATCH' | 'REPLAY_REJECTED' | 'SEQUENCE_EXHAUSTED' | 'CONTENT_CONFLICT' | 'TIME_UNSAFE';
/** Ordinary Error carrying a fixed code and bounded message. */
export interface WireFailure extends Error {readonly code: WireFailureCode}
/** Canonical scalar strings are checked at runtime; types do not confer authority. */
export type Digest = string;
export type UUID = string;
export type Code = string;
export type Origin = string;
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
/** Untrusted key proposal, bound to the discovered installation and current channel query. */
export interface ChannelKey {
    readonly kind: 'channel.key'; readonly cv: 1; readonly channel: Digest; readonly query: Digest;
    readonly desk: UUID; readonly deskPublicKey: Digest;
}
export type ChannelCommunicationMessage = ChannelHello | ChannelReady | ChannelIdentityQuery | ChannelIdentity | ChannelKey;
export interface MountView {
    readonly desk: UUID;
    readonly origin: Origin;
    readonly office: UUID;
    readonly officeCode: Code;
    readonly mountCode: Code;
}
export interface OfficeConnected {
    readonly kind: 'office.connected'; readonly cv: 1; readonly connection: Digest;
}
export interface OfficeAttach {
    readonly kind: 'office.attach'; readonly cv: 1; readonly connection: Digest;
    readonly request: Digest; readonly account: UUID; readonly office: UUID;
}
export interface OfficeAttached {
    readonly kind: 'office.attached'; readonly cv: 1; readonly connection: Digest;
    readonly request: Digest; readonly account: UUID; readonly office: UUID;
}
export interface OfficeRegistryQuery {
    readonly kind: 'office.registry.query'; readonly cv: 1; readonly request: Digest; readonly account: UUID;
}
export interface OfficeRegistry {
    readonly kind: 'office.registry'; readonly cv: 1; readonly request: Digest;
    readonly account: UUID; readonly mounts: readonly MountView[];
}
export interface OfficeSignout {
    readonly kind: 'office.signout'; readonly cv: 1; readonly request: Digest;
    readonly connection: Digest; readonly account: UUID; readonly office: UUID;
}
export interface OfficeSignedout {
    readonly kind: 'office.signedout'; readonly cv: 1; readonly request: Digest;
    readonly connection: Digest; readonly account: UUID; readonly office: UUID;
}
export type OfficeCommunicationMessage = OfficeConnected | OfficeAttach | OfficeAttached |
    OfficeRegistryQuery | OfficeRegistry | OfficeSignout | OfficeSignedout;
/** Opaque Compact JWS; lexical acceptance does not verify its signature. */
export type JWS = string;
/** Runtime requires a nonnegative safe integer. */
export type Millis = number;
export interface Route {readonly office: UUID; readonly attempt: Digest}
export interface GateTransit {
    readonly kind: 'gate.transit'; readonly cv: 1;
    readonly account: UUID; readonly office: UUID; readonly desk: UUID; readonly jws: JWS;
}
export interface OfficeTransit {
    readonly kind: 'office.transit'; readonly cv: 1; readonly connection: Digest;
    readonly account: UUID; readonly office: UUID; readonly desk: UUID; readonly jws: JWS;
}
export interface ChannelTransit {
    readonly kind: 'channel.transit'; readonly cv: 1; readonly channel: Digest;
    readonly account: UUID; readonly office: UUID; readonly desk: UUID; readonly jws: JWS;
}
interface GatePrepareBase {
    readonly kind: 'gate.prepare'; readonly account: UUID; readonly office: UUID;
    readonly desk: UUID; readonly invocation: UUID; readonly route: Route; readonly authorization: Digest;
}
export type GatePrepare = GatePrepareBase & ({readonly cv: 1; readonly startMs: Millis; readonly timeoutMs: Millis} |
    {readonly cv: 2; readonly active: readonly UUID[]; readonly startMs?: never; readonly timeoutMs?: never});
export interface GatePrepareCancel {
    readonly kind: 'gate.prepare.cancel'; readonly cv: 2; readonly connection: Digest;
    readonly account: UUID; readonly office: UUID; readonly desk: UUID; readonly invocation: UUID;
}
interface OfficePreparedBase {
    readonly kind: 'office.prepared'; readonly cv: 1 | 2; readonly connection: Digest;
    readonly account: UUID; readonly office: UUID; readonly desk: UUID; readonly invocation: UUID;
    readonly route: Route; readonly authorization: Digest;
}
export type OfficePrepared = OfficePreparedBase & (
    {readonly status: 'ready'; readonly session: Digest | null; readonly reason?: never} |
    {readonly status: 'failed'; readonly session: null; readonly reason: string}
);
interface GatePreparedBase {
    readonly kind: 'gate.prepared'; readonly account: UUID; readonly office: UUID;
    readonly desk: UUID; readonly invocation: UUID; readonly route: Route; readonly authorization: Digest;
    readonly session: Digest;
}
export type GatePrepared = GatePreparedBase & ({readonly cv: 1; readonly gateMs: Millis} | {readonly cv: 2; readonly gateMs?: never});
export interface OfficeNotForwarded {
    readonly kind: 'office.not-forwarded'; readonly cv: 1; readonly connection: Digest;
    readonly account: UUID; readonly office: UUID; readonly invocation: UUID;
    readonly requestHash: Digest; readonly route: Route; readonly reason: string;
}
export interface OfficeObservation {
    readonly kind: 'office.observation'; readonly cv: 1; readonly connection: Digest;
    readonly account: UUID; readonly office: UUID; readonly invocation: UUID; readonly stage: string;
    readonly certainty: 'confirmed' | 'inferred' | 'unknown' | 'contradictory';
}
export interface CommunicationUnsupported {
    readonly kind: 'communication.unsupported'; readonly cv: 1;
    readonly layer: 'communication' | 'logical'; readonly supported: readonly [1];
}
export type AdminOperation = 'remove-gate' | 'remove-desk' | 'reassociate' | 'set-grants';
interface AdminRequestBase {
    readonly kind: 'admin.request'; readonly cv: 1; readonly action: Digest;
    readonly account: UUID; readonly desk: UUID; readonly expectedAuthorization: Digest;
}
export type AdminRequest = AdminRequestBase & (
    {readonly operation: 'remove-gate' | 'remove-desk'; readonly targetOffice?: never; readonly grants?: never} |
    {readonly operation: 'reassociate'; readonly targetOffice: UUID; readonly grants?: never} |
    {readonly operation: 'set-grants'; readonly targetOffice?: never; readonly grants: readonly Code[]}
);
interface AdminEvidenceBase {
    readonly kind: 'admin.evidence'; readonly cv: 1; readonly action: Digest;
    readonly account: UUID; readonly desk: UUID; readonly authorization: Digest;
    readonly result: 'applied' | 'rejected' | 'unknown'; readonly reason: string;
}
export type AdminEvidence = AdminEvidenceBase & (
    {readonly endpoint: 'gate'; readonly operation: 'remove-gate' | 'reassociate'} |
    {readonly endpoint: 'desk'; readonly operation: 'remove-desk' | 'set-grants'}
);
/** Complete structural cv:1 communication union; no logical/security/host conformance claim. */
export type SupportedCommunicationMessage = ChannelCommunicationMessage | OfficeCommunicationMessage |
    GateTransit | OfficeTransit | ChannelTransit | GatePrepare | GatePrepareCancel | OfficePrepared | GatePrepared |
    OfficeNotForwarded | OfficeObservation | CommunicationUnsupported | AdminRequest | AdminEvidence;
export type DecodeCommunication = (input: {readonly bytes: Uint8Array; readonly limits: Limits}) => SupportedCommunicationMessage;
export type EncodeCommunication = (input: {readonly message: SupportedCommunicationMessage; readonly limits: Limits}) => Uint8Array;
/** Canonical decimal uint64 text, never a JavaScript number. */
export type Counter = string;
/** Exact public key shape only; no key-possession or curve-point claim. */
export interface PublicJwk {readonly kty: 'OKP'; readonly crv: 'Ed25519'; readonly x: Digest}
interface SessionHelloFields {
    readonly kind: 'session.hello'; readonly gate: Digest;
    readonly account: UUID; readonly desk: UUID; readonly attempt: Digest;
    readonly mode: 'new' | 'continue' | 'existing'; readonly establishment: Digest | null;
    readonly priorAuthorization: Digest | null;
    readonly gateKey: PublicJwk; readonly deskKey: Digest | null; readonly gateNonce: Digest;
}
export type SessionHello = SessionHelloFields & ({readonly lv: 1; readonly g1Ms: Millis} | {readonly lv: 2; readonly g1Ms?: never});
interface SessionChallengeFields {
    readonly kind: 'session.challenge'; readonly gate: Digest;
    readonly account: UUID; readonly desk: UUID; readonly attempt: Digest; readonly helloHash: Digest;
    readonly deskKey: PublicJwk; readonly deskNonce: Digest;
}
export type SessionChallenge = SessionChallengeFields & ({readonly lv: 1; readonly d2Ms: Millis; readonly d3Ms: Millis} |
    {readonly lv: 2; readonly d2Ms?: never; readonly d3Ms?: never});
interface SessionConfirmFields {
    readonly kind: 'session.confirm'; readonly gate: Digest;
    readonly account: UUID; readonly desk: UUID; readonly attempt: Digest;
    readonly helloHash: Digest; readonly challengeHash: Digest;
}
export type SessionConfirm = SessionConfirmFields & ({readonly lv: 1; readonly g4Ms: Millis} | {readonly lv: 2; readonly g4Ms?: never});
/** Unsigned structural data; acceptance does not authenticate approval or sequence context. */
export interface TrustAcceptance {
    readonly kind: 'trust.acceptance'; readonly lv: 1; readonly gate: Digest;
    readonly account: UUID; readonly desk: UUID; readonly session: Digest; readonly seq: Counter;
    readonly authorization: Digest; readonly establishment: Digest; readonly authorizationNonce: Digest;
    readonly helloHash: Digest; readonly challengeHash: Digest; readonly confirmHash: Digest;
    readonly initialGrants: readonly Code[]; readonly approvalHash: Digest;
}
interface EstablishedLogical {
    readonly lv: 1; readonly gate: Digest; readonly account: UUID; readonly desk: UUID;
    readonly session: Digest; readonly seq: Counter; readonly authorization: Digest;
}
export type SnapshotRevision = EstablishedLogical & {readonly kind: 'snapshot.revision'; readonly check: Digest} & (
    {readonly revision: null; readonly contentHash: null; readonly view: 'accepted'} |
    {readonly revision: Counter; readonly contentHash: Digest; readonly view: 'current' | 'accepted'}
);
export interface Operation {
    readonly code: Code; readonly definition: OperationDefinition; readonly timeoutMs?: Millis;
}
export interface Snapshot {readonly operations: readonly Operation[]}
export interface SnapshotPublish extends EstablishedLogical {
    readonly kind: 'snapshot.publish'; readonly revision: Counter; readonly snapshot: Snapshot; readonly contentHash: Digest;
}
export interface SnapshotAccepted extends EstablishedLogical {
    readonly kind: 'snapshot.accepted'; readonly revision: Counter; readonly contentHash: Digest;
}
export interface OperatorMetadata {readonly id: UUID; readonly name?: string}
export interface Evidence {
    readonly origin: 'gate' | 'office' | 'desk' | 'resource' | 'unknown';
    readonly reason: string; readonly effects: 'none' | 'possible' | 'confirmed' | 'unknown';
}
interface InvocationRequestFields extends Omit<EstablishedLogical, 'lv'> {
    readonly kind: 'invocation.request'; readonly invocation: UUID; readonly route: Route;
    readonly operation: Code; readonly operator: OperatorMetadata;
    readonly arguments: JsonValue;
}
export type InvocationRequest = InvocationRequestFields & (
    {readonly lv: 1; readonly startMs: Millis; readonly timeoutMs: Millis} |
    {readonly lv: 2; readonly startMs?: never; readonly timeoutMs?: never}
);
interface InvocationResultBase extends EstablishedLogical {
    readonly kind: 'invocation.result'; readonly invocation: UUID; readonly route: Route; readonly requestHash: Digest;
}
/** These evidence fields remain unsigned assertions, never authenticated execution guarantees. */
export type InvocationResult = InvocationResultBase & (
    {readonly outcome: 'execution-success'; readonly data: JsonValue; readonly evidence: Evidence} |
    {readonly outcome: 'not-executed'; readonly data?: JsonValue;
        readonly evidence: Evidence & {readonly origin: 'desk'; readonly effects: 'none'}} |
    {readonly outcome: 'unknown-outcome'; readonly data?: JsonValue;
        readonly evidence: Evidence & {readonly effects: 'possible' | 'confirmed' | 'unknown'}} |
    {readonly outcome: 'execution-error'; readonly data?: JsonValue; readonly evidence: Evidence & (
        {readonly effects: 'possible' | 'confirmed' | 'unknown'} | {readonly origin: 'desk'; readonly effects: 'none'})}
);
export interface RelationshipStatus extends EstablishedLogical {
    readonly kind: 'relationship.status'; readonly check: Digest; readonly recognized: true;
}
interface LogicalObservation extends EstablishedLogical {
    readonly invocation: UUID; readonly stage: string;
    readonly certainty: 'confirmed' | 'inferred' | 'unknown' | 'contradictory';
    readonly timeMs: Millis; readonly classification?: string;
}
export interface GateObservation extends LogicalObservation {readonly kind: 'gate.observation'}
export interface DeskObservation extends LogicalObservation {readonly kind: 'desk.observation'}
/** Complete structural lv:1 union; no authentication or authority guarantee. */
export type SupportedLogicalMessage = SessionHello | SessionChallenge | SessionConfirm | TrustAcceptance |
    SnapshotRevision | SnapshotPublish | SnapshotAccepted | InvocationRequest | InvocationResult |
    RelationshipStatus | GateObservation | DeskObservation;
export type DecodeLogical = (input: {readonly bytes: Uint8Array; readonly limits: Limits}) => SupportedLogicalMessage;
export type EncodeLogical = (input: {readonly message: SupportedLogicalMessage; readonly limits: Limits}) => Uint8Array;
export interface LogicalValidator {
    validate(message: unknown, limits?: Limits): SupportedLogicalMessage;
    validateSnapshot(snapshot: unknown, limits: Limits): Snapshot;
    validateAuthorization(input: unknown): DeriveAuthorizationInput;
    readLimits(limits: unknown): Limits;
}
export type DecodeLogicalProducer = (dependencies: {raw: RawBoundary; logical: LogicalValidator}) => DecodeLogical;
export type EncodeLogicalProducer = (dependencies: {logical: LogicalValidator; json: JsonDetacher}) => EncodeLogical;
/** Complete exported Resource contract; format identifiers are never fetched. */
export interface OperationDefinition {
    readonly format: string;
    readonly document: JsonValue;
}
export type DefinitionIssue = 'FORMAT_UNSUPPORTED' |
    'VOCABULARY_UNSUPPORTED' | 'ASSERTION_UNSUPPORTED' | 'REFERENCE_UNSUPPORTED' |
    'EXTENSION_REVIEW_REQUIRED';
/** Baseline support never certifies external-protocol projection or authority. */
export interface DefinitionCheck {
    readonly definition: OperationDefinition;
    readonly support: 'baseline' | 'translator-required';
    readonly issues: readonly DefinitionIssue[];
}
export type CheckDefinition = (input: {readonly definition: unknown; readonly limits: Limits}) => DefinitionCheck;
export type CheckDefinitionProducer = (dependencies: {definition: CheckDefinition}) => CheckDefinition;
/** Private DI collaborator shape, without source-module dependencies. */
export type DefinitionSchemaChecker = (schema: Readonly<Record<string, JsonValue>>, issues: Set<DefinitionIssue>) => void;
/** Structural collaborator contracts keep public declarations independent of private sources. */
export interface RawBoundary {
    parse(input: {readonly bytes: Uint8Array; readonly limits: Limits}, integerFields?: readonly string[], integersOnly?: boolean, signedIntegerFields?: readonly string[], snapshotTimeouts?: boolean): JsonValue;
}
export interface CommunicationValidator {
    validate(message: unknown, limits?: Limits): SupportedCommunicationMessage;
    readLimits(limits: unknown): Limits;
}
export type DecodeCommunicationProducer = (dependencies: {raw: RawBoundary; communication: CommunicationValidator}) => DecodeCommunication;
export type EncodeCommunicationProducer = (dependencies: {communication: CommunicationValidator}) => EncodeCommunication;
/** Internal immutable JSON copier; no submitted hooks or schema interpretation. */
export interface JsonDetacher {detach(source: unknown, limits: Limits, logical?: boolean): JsonValue; stringify(value: JsonValue): string}
export type DefinitionQualifier = (data: JsonValue) => DefinitionCheck;
declare global {
    type Pde_Wire_Internal_Json = JsonDetacher;
    type Pde_Wire_Internal_DefinitionQualifier = DefinitionQualifier;
    type Pde_Wire_Internal_Logical = LogicalValidator;
    type Pde_Wire_SupportedLogicalMessage = SupportedLogicalMessage;
    type Pde_Wire_DecodeLogical = DecodeLogical;
    type Pde_Wire_EncodeLogical = EncodeLogical;
    type Pde_Wire_Codec__decodeLogical = DecodeLogicalProducer;
    type Pde_Wire_Codec__encodeLogical = EncodeLogicalProducer;
    type Pde_Wire_Internal_Schema_Ajv = typeof import('ajv/dist/2020.js').Ajv2020;
    type Pde_Wire_Internal_Schema_Formats = typeof import('ajv-formats').default;
    type Pde_Wire_Internal_Schema_Format = RegExp | ((value: string) => boolean);
    type Pde_Wire_CheckDefinition = CheckDefinition;
    type Pde_Wire_Codec__checkDefinition = CheckDefinitionProducer;
    type Pde_Wire_Internal_Definition = CheckDefinition;
    type Pde_Wire_Internal_Schema = DefinitionSchemaChecker;
    type Pde_Wire_Internal_JsonValue = JsonValue;
    type Pde_Wire_Internal_FailureCode = 'INVALID_INPUT' | 'MALFORMED' | 'LIMIT_EXCEEDED';
    type Pde_Wire_FailureCode = WireFailureCode;
    type Pde_Wire_Limits = Limits;
    type Pde_Wire_SupportedCommunicationMessage = SupportedCommunicationMessage;
    type Pde_Wire_ChannelCommunicationMessage = ChannelCommunicationMessage;
    type Pde_Wire_DecodeCommunication = DecodeCommunication;
    type Pde_Wire_EncodeCommunication = EncodeCommunication;
    type Pde_Wire_Codec__decodeCommunication = DecodeCommunicationProducer;
    type Pde_Wire_Codec__encodeCommunication = EncodeCommunicationProducer;
    type Pde_Wire_Internal_Raw = RawBoundary;
    type Pde_Wire_Internal_Communication = CommunicationValidator;
}

/** A key capability held by the host, never a Wire private JWK. This adapter accepts private Ed25519 CryptoKeys only. */
export type SigningKey = object;
export interface Crypto {
    sha256(input: {bytes: Uint8Array}): Promise<Uint8Array>;
    signCompact(input: {payloadBytes: Uint8Array; protectedHeader: Readonly<ProtectedHeader>;
        key: SigningKey; publicJwk: PublicJwk}): Promise<string>;
    verifyCompact(input: {compact: string; publicJwk: PublicJwk}): Promise<Uint8Array>;
    /** Integer length in [0, 16777216]; larger supported requests are split into <=65536-byte CSPRNG calls. */
    randomBytes(input: {length: number}): Uint8Array;
}
export interface WebCryptoDependencies {
    readonly webCrypto: globalThis.Crypto;
    readonly jose: typeof import('jose');
    /** Public-point qualification only; signing and verification remain in JOSE/WebCrypto. */
    readonly ed25519: typeof import('@noble/curves/ed25519.js').ed25519;
}
export type WebCryptoProducer = (dependencies: WebCryptoDependencies) => Crypto;
declare global {
    type Pde_Wire_Api_WebCrypto = globalThis.Crypto;
    type Pde_Wire_Internal_Ed25519 = typeof import('@noble/curves/ed25519.js').ed25519;
    type Pde_Wire_Crypto = Crypto;
    type Pde_Wire_PublicJwk = PublicJwk;
    type Pde_Wire_Runtime_WebCrypto = Crypto;
    type Pde_Wire_Runtime_WebCrypto__Producer = WebCryptoProducer;
}

/** Closed PDE header; no JWT claims, remote key selection or profile overrides. */
export interface ProtectedHeader {readonly alg: 'Ed25519'; readonly typ: 'pde+jws'; readonly kid: Digest}
export interface SignLogicalInput {
    readonly message: SupportedLogicalMessage; readonly key: SigningKey;
    readonly publicJwk: PublicJwk; readonly limits: Limits;
}
export interface VerifySignatureInput {readonly compact: string; readonly publicJwk: PublicJwk; readonly limits: Limits}
/** Signature and structural validity only. Never a transferable authorization token.
 * Protocol objects are deeply frozen; payloadBytes is a detached caller-owned mutable copy. */
export interface VerifiedLogical {
    readonly compact: string; readonly header: ProtectedHeader; readonly message: SupportedLogicalMessage;
    readonly payloadBytes: Uint8Array; readonly messageHash: Digest; readonly signerKey: Digest;
}
export interface CompactHashInput {readonly compact: string; readonly limits: Limits}
export interface DeriveSessionInput {
    readonly hello: string; readonly challenge: string; readonly confirm: string;
    readonly gateKey: PublicJwk; readonly deskKey: PublicJwk; readonly limits: Limits;
}
/** Matching authenticated inputs only; no live session or approval claim. */
export interface DerivedSession {
    readonly session: Digest; readonly helloHash: Digest; readonly challengeHash: Digest; readonly confirmHash: Digest;
    readonly readings?: Readonly<{g1Ms: Millis; d2Ms: Millis; d3Ms: Millis; g4Ms: Millis}>;
}
export interface DeriveAuthorizationInput {
    readonly gate: Digest; readonly account: UUID; readonly desk: UUID;
    readonly gateKey: Digest; readonly deskKey: Digest; readonly establishment: Digest;
    readonly authorizationNonce: Digest; readonly initialGrants: readonly Code[];
}
/** Fingerprints only; the host independently verifies current trusted approval. */
export interface DerivedAuthorization {readonly approvalHash: Digest; readonly authorization: Digest}
export interface SnapshotDigestInput {readonly snapshot: Snapshot; readonly limits: Limits}
export interface SnapshotDigest {readonly canonicalBytes: Uint8Array; readonly contentHash: Digest}
export interface Security {
    signLogical(input: SignLogicalInput): Promise<string>;
    verifySignature(input: VerifySignatureInput): Promise<VerifiedLogical>;
    compactHash(input: CompactHashInput): Promise<Digest>;
    thumbprint(input: {readonly publicJwk: PublicJwk}): Promise<Digest>;
    deriveSession(input: DeriveSessionInput): Promise<DerivedSession>;
    deriveAuthorization(input: DeriveAuthorizationInput): Promise<DerivedAuthorization>;
    snapshotDigest(input: SnapshotDigestInput): Promise<SnapshotDigest>;
    nonce(): Promise<string>;
}
export interface SecurityDependencies {
    readonly crypto: Crypto; readonly decodeLogical: DecodeLogical;
    readonly encodeLogical: EncodeLogical; readonly raw: RawBoundary;
    readonly logical: LogicalValidator; readonly jcs: typeof import('canonicalize').default;
}
export type SecurityProducer = (dependencies: SecurityDependencies) => Security;
declare global {
    type Pde_Wire_Internal_SecurityDomain = 'session' | 'approval' | 'authorization' | 'snapshot';
    type Pde_Wire_Internal_SecurityJcs = typeof import('canonicalize').default;
    type Pde_Wire_CompactHashInput = CompactHashInput;
    type Pde_Wire_DeriveSessionInput = DeriveSessionInput;
    type Pde_Wire_DeriveAuthorizationInput = DeriveAuthorizationInput;
    type Pde_Wire_SnapshotDigestInput = SnapshotDigestInput;
    type Pde_Wire_Snapshot = Snapshot;
    type Pde_Wire_Internal_SecurityCompact = {compact: string; headerBytes: Uint8Array; payloadBytes: Uint8Array};
    type Pde_Wire_Internal_SecurityIdentity = {kind: string; gate: string; view: string | undefined; embedded: string | undefined};
    type Pde_Wire_Api_Crypto = Crypto;
    type Pde_Wire_Security = Security;
    type Pde_Wire_Security__Producer = SecurityProducer;
    type Pde_Wire_SecurityDependencies = SecurityDependencies;
    type Pde_Wire_ProtectedHeader = ProtectedHeader;
    type Pde_Wire_SignLogicalInput = SignLogicalInput;
    type Pde_Wire_VerifySignatureInput = VerifySignatureInput;
}

/** Caller-selected receive window; a computed replacement is not a replay reservation. */
export interface ReplayState {readonly top: bigint; readonly bitmap: bigint}
/** Caller-owned outgoing allocator. Null means exhausted; never reset under the same session. */
export interface SequenceState {readonly next: bigint | null}
export interface AllocatedSequence {readonly sequence: string; readonly state: SequenceState}
export interface AdvanceReplayInput {readonly state: ReplayState; readonly sequence: string}
export type AdvanceReplay = (input: AdvanceReplayInput) => ReplayState;
export interface AllocateSequenceInput {readonly state: SequenceState}
export type AllocateSequence = (input: AllocateSequenceInput) => AllocatedSequence;
declare global {
    type Pde_Wire_AdvanceReplayInput = AdvanceReplayInput;
    type Pde_Wire_AllocateSequenceInput = AllocateSequenceInput;
    type Pde_Wire_ReplayState = ReplayState;
    type Pde_Wire_SequenceState = SequenceState;
    type Pde_Wire_AllocatedSequence = AllocatedSequence;
    type Pde_Wire_Rules__advanceReplay = AdvanceReplay;
    type Pde_Wire_Rules__allocateSequence = AllocateSequence;
    type Pde_Wire_SignerRole = SignerRole;
    type Pde_Wire_SessionMode = SessionMode;
    type Pde_Wire_Internal_RulesAuthenticated = {message: any; signerKey: string};
    type Pde_Wire_CheckHandshakeContextInput = CheckHandshakeContextInput;
    type Pde_Wire_CheckSessionContextInput = CheckSessionContextInput;
    type Pde_Wire_HandshakeContextResult = HandshakeContextResult;
    type Pde_Wire_SessionContextResult = SessionContextResult;
    type Pde_Wire_Rules__checkHandshakeContext = CheckHandshakeContext;
    type Pde_Wire_Rules__checkSessionContext = CheckSessionContext;
    type Pde_Wire_Rules = {readonly advanceReplay: AdvanceReplay; readonly allocateSequence: AllocateSequence;
        readonly checkHandshakeContext: CheckHandshakeContext; readonly checkSessionContext: CheckSessionContext; readonly checkCommunicationContext: CheckCommunicationContext;
        readonly checkResult: CheckResult; readonly compareSnapshot: CompareSnapshot; readonly deskTime: DeskTime; readonly officeTime: OfficeTime};
}


/** Caller-authenticated transport association; copied message labels are insufficient. */
export interface AuthenticatedDelivery {readonly account: UUID; readonly office: UUID; readonly desk: UUID}
export type SignerRole = 'gate' | 'desk';
export type SessionMode = 'new' | 'continue' | 'existing';
interface ContextIdentity {
    readonly gate: Digest; readonly account: UUID; readonly desk: UUID; readonly office: UUID;
    readonly gateKey: Digest;
}
export type HelloTranscript = Readonly<Record<string, never>>;
export interface ChallengeTranscript {readonly helloHash: Digest}
export interface ConfirmTranscript extends ChallengeTranscript {readonly challengeHash: Digest}
export interface AcceptanceTranscript extends ConfirmTranscript {readonly confirmHash: Digest; readonly session: Digest}
export type PendingApproval =
    {readonly handshakeMode: 'new'; readonly approval: {readonly establishment: Digest; readonly priorAuthorization: null}} |
    {readonly handshakeMode: 'continue'; readonly approval: {readonly establishment: Digest; readonly priorAuthorization: Digest | null}} |
    {readonly handshakeMode: 'existing'; readonly approval: {readonly establishment: null; readonly priorAuthorization: Digest}};
/** Trusted retained approval data and S3 derivations; no claim of current Person approval. */
export interface ApprovalEvidence {
    readonly establishment: Digest; readonly priorAuthorization: Digest | null;
    readonly gate: Digest; readonly account: UUID; readonly desk: UUID;
    readonly gateKey: Digest; readonly deskKey: Digest; readonly authorizationNonce: Digest;
    readonly initialGrants: readonly Code[]; readonly approvalHash: Digest; readonly authorization: Digest;
}
interface PendingIdentity extends ContextIdentity {readonly attempt: Digest}
/** In a new Challenge/Confirm deskKey is an explicitly expected proposal, not approval. */
export type HandshakeContext = PendingIdentity & (
    (PendingApproval & (
        {readonly phase: 'hello'; readonly signer: 'gate'; readonly transcript: HelloTranscript} &
            ({readonly handshakeMode: 'new'; readonly deskKey: null} |
             {readonly handshakeMode: 'continue' | 'existing'; readonly deskKey: Digest}) |
        {readonly phase: 'challenge'; readonly signer: 'desk'; readonly deskKey: Digest; readonly transcript: ChallengeTranscript} |
        {readonly phase: 'confirm'; readonly signer: 'gate'; readonly deskKey: Digest; readonly transcript: ConfirmTranscript}
    )) |
    {readonly phase: 'acceptance'; readonly signer: 'desk'; readonly deskKey: Digest;
        readonly transcript: AcceptanceTranscript} &
        ({readonly handshakeMode: 'new'; readonly approval: ApprovalEvidence & {readonly priorAuthorization: null}} |
         {readonly handshakeMode: 'continue'; readonly approval: ApprovalEvidence})
);
export interface HandshakeContextResult {readonly signer: SignerRole; readonly domain: null | 'protocol'}
export interface SessionContextResult {readonly signer: SignerRole; readonly domain: 'protocol' | 'observation'}
export type SessionContextKind = 'snapshot.publish' | 'snapshot.accepted' | 'invocation.request' |
    'gate.observation' | 'desk.observation' | 'snapshot.revision' | 'relationship.status';
interface SessionIdentity extends ContextIdentity {
    readonly signer: SignerRole; readonly deskKey: Digest; readonly authorization: Digest; readonly session: Digest;
    readonly sessionMode: SessionMode; readonly allowedKinds: readonly SessionContextKind[];
}
/** expected binds a host-selected handler; types establish neither liveness nor authority. */
export type EstablishedSessionContext = SessionIdentity & (
    {readonly expected: Readonly<Record<string, never>>} |
    {readonly expected: {readonly check: Digest; readonly view: 'current' | 'accepted'}} |
    {readonly expected: {readonly revision: string; readonly contentHash: Digest}} |
    {readonly expected: {readonly check: Digest; readonly signer: SignerRole}}
);
export interface CheckHandshakeContextInput {
    readonly record: VerifiedLogical; readonly pending: HandshakeContext; readonly delivery: AuthenticatedDelivery;
}
export interface CheckSessionContextInput {
    readonly record: VerifiedLogical; readonly session: EstablishedSessionContext; readonly delivery: AuthenticatedDelivery;
}
export type CheckHandshakeContext = (input: CheckHandshakeContextInput) => HandshakeContextResult;
export type CheckSessionContext = (input: CheckSessionContextInput) => SessionContextResult;

/** Trusted handler/delivery snapshots, never facts inferred from message identifiers. */
export type CommunicationKind = SupportedCommunicationMessage['kind'];
export type CommunicationEndpoint = 'gate' | 'office' | 'desk';
interface CommunicationAssociation {readonly account: UUID; readonly office: UUID; readonly desk: UUID}
export interface FrozenPreparationBase {
    readonly invocation: UUID; readonly route: Route; readonly authorization: Digest;
}
export type FrozenPreparation = FrozenPreparationBase & ({readonly startMs: Millis; readonly timeoutMs: Millis} |
    {readonly startMs?: never; readonly timeoutMs?: never});
export type CommunicationExpected<K extends CommunicationKind> =
    K extends 'office.connected' | 'channel.hello' | 'channel.ready' | 'channel.transit' | 'gate.transit' | 'office.transit' ? Readonly<Record<string, never>> :
    K extends 'office.attach' | 'office.attached' | 'office.registry.query' | 'office.registry' | 'office.signout' | 'office.signedout' ? Readonly<{request: Digest}> :
    K extends 'channel.identity.query' | 'channel.identity' | 'channel.key' ? Readonly<{query: Digest}> :
    K extends 'gate.prepare' ? FrozenPreparation :
    K extends 'gate.prepare.cancel' ? Readonly<{invocation: UUID}> :
    K extends 'office.prepared' ? FrozenPreparation :
    K extends 'gate.prepared' ? FrozenPreparation & Readonly<{post: 'office.prepared'; status: 'ready'; session: Digest}> :
    K extends 'office.not-forwarded' ? Readonly<{invocation: UUID; route: Route; requestHash: Digest}> :
    K extends 'office.observation' ? Readonly<{invocation: UUID}> :
    K extends 'communication.unsupported' ? Readonly<{layer: 'communication' | 'logical'}> :
    K extends 'admin.request' | 'admin.evidence' ? Readonly<{action: Digest; authorization: Digest}> & (
        Readonly<{operation: 'remove-gate' | 'remove-desk'}> |
        Readonly<{operation: 'reassociate'; targetOffice: UUID}> |
        Readonly<{operation: 'set-grants'; grants: readonly Code[]}>) : never;
type CommunicationHandler<K extends CommunicationKind> = Readonly<{expectedKind: K; expected: CommunicationExpected<K>}>;
/** A connection label is live host state, not a bearer credential. */
export type HttpCommunicationContext = CommunicationAssociation & (
    (Readonly<{mode: 'http'; path: 'sse'; source: 'gate'; endpoint: 'office'; connection: null}> & CommunicationHandler<'office.connected'>) |
    (Readonly<{mode: 'http'; path: 'sse'; source: 'gate'; endpoint: 'office'; connection: Digest}> & (
        CommunicationHandler<'gate.transit'> | CommunicationHandler<'gate.prepare'> | CommunicationHandler<'gate.prepare.cancel'> | CommunicationHandler<'communication.unsupported'>)) |
    (Readonly<{mode: 'http'; path: 'post'; source: 'office'; endpoint: 'gate'; connection: Digest}> & (
        {[K in 'office.attach' | 'office.registry.query' | 'office.signout' | 'office.transit' | 'office.prepared' | 'office.not-forwarded' | 'office.observation' | 'admin.request' | 'communication.unsupported']: CommunicationHandler<K>}[ 'office.attach' | 'office.registry.query' | 'office.signout' | 'office.transit' | 'office.prepared' | 'office.not-forwarded' | 'office.observation' | 'admin.request' | 'communication.unsupported'])) |
    (Readonly<{mode: 'http'; path: 'response'; source: 'gate'; endpoint: 'office'; connection: Digest}> & (
        {[K in 'office.attached' | 'office.registry' | 'office.signedout' | 'gate.prepared' | 'admin.evidence' | 'communication.unsupported']: CommunicationHandler<K>}['office.attached' | 'office.registry' | 'office.signedout' | 'gate.prepared' | 'admin.evidence' | 'communication.unsupported']))
);
interface FrameFacts extends CommunicationAssociation {
    readonly mode: 'frame'; readonly path: 'message'; readonly origin: Origin; readonly expectedOrigin: Origin;
    readonly source: object; readonly expectedSource: object; readonly channel: Digest;
}
export type FrameCommunicationContext = FrameFacts & (
    (Readonly<{endpoint: 'desk'; peer: 'office'; phase: 'opening'}> & CommunicationHandler<'channel.hello'>) |
    (Readonly<{endpoint: 'office'; peer: 'desk'; phase: 'opening'}> & CommunicationHandler<'channel.ready'>) |
    (Readonly<{endpoint: 'desk'; peer: 'office'; phase: 'ready' | 'identified'}> & CommunicationHandler<'channel.identity.query'>) |
    (Readonly<{endpoint: 'office'; peer: 'desk'; phase: 'ready' | 'identified'}> & CommunicationHandler<'channel.identity'>) |
    (Readonly<{endpoint: 'office'; peer: 'desk'; phase: 'identified'}> & CommunicationHandler<'channel.key'>) |
    ((Readonly<{endpoint: 'desk'; peer: 'office'}> | Readonly<{endpoint: 'office'; peer: 'desk'}>) & Readonly<{phase: 'identified'}> & CommunicationHandler<'channel.transit'>) |
    (Readonly<{endpoint: 'desk'; peer: 'office'; phase: 'identified'}> & CommunicationHandler<'admin.request'>) |
    (Readonly<{endpoint: 'office'; peer: 'desk'; phase: 'identified'}> & CommunicationHandler<'admin.evidence'>) |
    ((Readonly<{endpoint: 'desk'; peer: 'office'}> | Readonly<{endpoint: 'office'; peer: 'desk'}>) & Readonly<{phase: 'opening' | 'ready' | 'identified'}> & CommunicationHandler<'communication.unsupported'>)
);
export type CommunicationContext = HttpCommunicationContext | FrameCommunicationContext;
export interface CheckCommunicationContextInput {readonly message: SupportedCommunicationMessage; readonly context: CommunicationContext}
export type CheckCommunicationContext = (input: CheckCommunicationContextInput) => undefined;
/** Original dispatch identity and request binding retained by Gate, independent of current Mount. */
export interface OriginalDispatchAttempt {
    readonly gate: Digest; readonly account: UUID; readonly desk: UUID; readonly authorization: Digest;
    readonly session: Digest; readonly sessionMode: SessionMode; readonly deskKey: Digest;
    readonly invocation: UUID; readonly route: Route; readonly requestHash: Digest; readonly connection: Digest;
}
/** Host-authenticated current delivery and host-proven continuity, never a payload assertion.
 * Reattachment is only to the same original Office/account; does not permit dispatch. */
export interface AuthenticatedResultDelivery extends CommunicationAssociation {
    readonly connection: Digest;
    readonly association: Readonly<{kind: 'original'}> | Readonly<{kind: 'reattached'; originalConnection: Digest}>;
}
export type DeskResultInput = Readonly<{kind: 'desk'; record: VerifiedLogical}>;
export type OfficeResultInput = Readonly<{kind: 'office'; message: OfficeNotForwarded; connection: Digest; office: UUID}>;
export type ResultEvidence = Readonly<{message: InvocationResult; signer: 'desk'; domain: 'protocol'}> |
    Readonly<{message: OfficeNotForwarded; signer: null; domain: null}>;
export interface CheckResultInput {
    readonly result: DeskResultInput | OfficeResultInput; readonly attempt: OriginalDispatchAttempt;
    readonly delivery: AuthenticatedResultDelivery;
}
export type CheckResult = (input: CheckResultInput) => ResultEvidence;
declare global {
    type Pde_Wire_CheckCommunicationContextInput = CheckCommunicationContextInput;
    type Pde_Wire_CheckCommunicationContext = CheckCommunicationContext;
    type Pde_Wire_Rules__checkCommunicationContext = CheckCommunicationContext;
    type Pde_Wire_CommunicationContext = CommunicationContext;
    type Pde_Wire_OriginalDispatchAttempt = OriginalDispatchAttempt;
    type Pde_Wire_AuthenticatedResultDelivery = AuthenticatedResultDelivery;
    type Pde_Wire_CheckResultInput = CheckResultInput;
    type Pde_Wire_CheckResult = CheckResult;
    type Pde_Wire_Rules__checkResult = CheckResult;
    type Pde_Wire_ResultEvidence = ResultEvidence;
}

/** Trusted accepted state within the same host-selected Authorization as incoming. */
export interface AcceptedSnapshot {
    readonly revision: Counter; readonly contentHash: Digest;
    readonly snapshot: Snapshot; readonly canonicalBytes: Uint8Array;
}
/** Fully qualified, authenticated publication with Security.snapshotDigest correspondence. */
export interface IncomingSnapshotPublication extends AcceptedSnapshot {readonly kind: 'publication'}
/** Authenticated Desk current view bound by the host to a live revision check. */
export interface IncomingSnapshotCurrentReport {
    readonly kind: 'current-report'; readonly revision: Counter; readonly contentHash: Digest;
}
export interface CompareSnapshotInput {
    readonly accepted: AcceptedSnapshot | null;
    readonly incoming: IncomingSnapshotPublication | IncomingSnapshotCurrentReport;
}
/** Frozen proposal only; no Snapshot application or Permission mutation. */
export interface SnapshotComparison {
    readonly action: 'apply' | 'duplicate' | 'ignore-older' | 'request-publication' | 'equal';
    readonly removedCodes: readonly string[];
}
export type CompareSnapshot = (input: CompareSnapshotInput) => SnapshotComparison;
declare global {
    type Pde_Wire_CompareSnapshotInput = CompareSnapshotInput;
    type Pde_Wire_SnapshotComparison = SnapshotComparison;
    type Pde_Wire_Rules__compareSnapshot = CompareSnapshot;
}


/** Host-qualified continuous local epoch; not a wire field or clock proof. */
export interface QualifiedTimeSample {readonly epoch: string; readonly ms: number; readonly continuous: boolean}
export interface RationalRate {readonly numerator: bigint; readonly denominator: bigint}
export interface DeskTimeReadings {
    readonly g1Ms: number; readonly d2Ms: number; readonly d3Ms: number; readonly g4Ms: number; readonly deskEpoch: string;
}
export interface DeskTimeBounds {readonly rate: RationalRate; readonly epsilonMs: number; readonly epsilonNowMs: number}
export interface OfficeTimePreparedEvidence {
    readonly kind: 'prepared'; readonly epoch: string; readonly oReadyMs: number; readonly gateMs: number;
}
export interface OfficeTimeConfirmEvidence {
    readonly kind: 'confirm'; readonly epoch: string; readonly o3Ms: number; readonly g4Ms: number;
}
export type OfficeTimeEvidence = OfficeTimePreparedEvidence | OfficeTimeConfirmEvidence;
export interface OfficeTimeBounds {readonly rate: RationalRate; readonly epsilonMs: number}
export interface DeskTimeInput {
    readonly readings: DeskTimeReadings; readonly bounds: DeskTimeBounds; readonly sample: QualifiedTimeSample;
    readonly startMs: number; readonly timeoutMs: number;
}
export interface OfficeTimeInput {
    readonly evidence: OfficeTimeEvidence; readonly bounds: OfficeTimeBounds; readonly sample: QualifiedTimeSample;
    readonly startMs: number; readonly timeoutMs: number;
}
/** Frozen numerical proposal only: neither Admission nor forwarding permission. */
export interface TimeDecision {readonly withinBudget: boolean; readonly gateUpperMs: number; readonly gateLimitMs: number}
export type DeskTime = (input: DeskTimeInput) => TimeDecision;
export type OfficeTime = (input: OfficeTimeInput) => TimeDecision;
declare global {
    type Pde_Wire_QualifiedTimeSample = QualifiedTimeSample;
    type Pde_Wire_RationalRate = RationalRate;
    type Pde_Wire_DeskTimeReadings = DeskTimeReadings;
    type Pde_Wire_DeskTimeBounds = DeskTimeBounds;
    type Pde_Wire_OfficeTimePreparedEvidence = OfficeTimePreparedEvidence;
    type Pde_Wire_OfficeTimeConfirmEvidence = OfficeTimeConfirmEvidence;
    type Pde_Wire_OfficeTimeEvidence = OfficeTimeEvidence;
    type Pde_Wire_OfficeTimeBounds = OfficeTimeBounds;
    type Pde_Wire_DeskTimeInput = DeskTimeInput;
    type Pde_Wire_OfficeTimeInput = OfficeTimeInput;
    type Pde_Wire_TimeDecision = TimeDecision;
    type Pde_Wire_Rules__deskTime = DeskTime;
    type Pde_Wire_Rules__officeTime = OfficeTime;
}
