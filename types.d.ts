export interface Message {
    version: 4;
    type: 'consent.inventory.request' | 'consent.inventory.result' | 'consumer.enroll' | 'consumer.enrolled' | 'consumer.deleted' | 'consumer.inventory.request' | 'consumer.inventory.result' | 'policy.snapshot' | 'policy.refresh.request' | 'policy.refresh.result' | 'discovery.request' | 'discovery.result' | 'invocation.request' | 'invocation.result';
    id: string;
    replyTo?: string;
    context: Record<string, string>;
    body: Record<string, any>;
}
export interface Identity {
    id: string;
    publicJwk: JsonWebKey;
    privateKey: CryptoKey;
}
export interface Wire {
    createIdentity(): Promise<Identity>;
    thumbprint(publicJwk: JsonWebKey): Promise<string>;
    message(type: string, context: Record<string,string>, body: Record<string,any>, replyTo?: string): Message;
    validate(value: unknown): Message;
    sign(message: Message, identity: Identity): Promise<string>;
    verify(compact: string, publicJwk: JsonWebKey): Promise<Message>;
    inspect(compact: string): Message;
    correlate(result: Message, request: Message): Message;
}
export function createWire(options: {crypto: Crypto}): Wire;
export default function Wire(options: {crypto: Crypto}): Wire;

declare global {
    type Pde_Wire_Message = Message;
    type Pde_Wire_Identity = Identity;
    type Pde_Wire_Service = Wire;
    type Pde_Wire_Crypto = Crypto;
    type Pde_Wire_Bytes = Uint8Array<ArrayBuffer>;
    type Pde_Wire_KeyPair = CryptoKeyPair;
    type Pde_Wire_PublicJwk = JsonWebKey;
    type Pde_Wire_Context = Record<string, string>;
    type Pde_Wire_Body = Record<string, any>;
    type Pde_Wire_Frame = {header: Record<string, any>; payload: string; signature: Uint8Array<ArrayBuffer>; signingInput: Uint8Array<ArrayBuffer>};
}
