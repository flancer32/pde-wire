# Portable Protocol Architecture

- Path: `ctx/docs/architecture/overview.md`
- Changed: `20261030`

`createWire({crypto})` receives an explicit WebCrypto-compatible provider. The service uses native ESM, TextEncoder/TextDecoder and base64 browser primitives; it imports no component or server implementation and requires no runtime npm dependency. The application controls key persistence/custody, approved trust, current authenticated communication and replay state.

Logical JSON objects and compact JWS strings are distinct. Strict parsing rejects duplicate member names before use. Verification authenticates the received bytes and trusted Ed25519 key before accepting the logical message. No canonical JSON transformation occurs. `inspect` offers untrusted route inspection only. Endpoint callers own signer-role/source checks and current context. Office account-link objects are authenticated by the transport, not by this library.

Default TeqFW factory and named `createWire` declare `Pde_Wire_Api_Crypto$`. Hosts register that provider before resolution. The Node-only asset module exposes a fixed portable-source inventory; it is not reachable from browser service imports.
