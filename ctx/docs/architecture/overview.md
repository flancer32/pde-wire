# Portable Protocol Architecture

- Path: `ctx/docs/architecture/overview.md`
- Template Version: `20260702`
- Changed: `20261125`

Apply the canonical [owner-controlled threat governance](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/threat-governance.md).

`createWire({crypto})` receives an explicit WebCrypto-compatible provider. The service uses native ESM, TextEncoder/TextDecoder and base64 browser primitives; it imports no component or server implementation and requires no runtime npm dependency. The application controls key persistence/custody, approved trust and current authenticated communication.

Logical JSON objects and compact JWS strings are distinct. Strict parsing rejects duplicate member names before use. Verification authenticates the received bytes and trusted Ed25519 key before accepting the logical message. No canonical JSON transformation occurs. `inspect` offers untrusted route inspection only. Endpoint callers own signer-role/source checks and current context. Office account-link objects are authenticated by the transport, not by this library.

Wire validates and preserves the complete Desk-owned Operation identifier, including dots, in Discovery and Invocation under [canonical addressing](https://github.com/flancer32/pde-skill/blob/main/skills/pde-skill/references/topology.md#canonical-mcp-tool-names). Earlier v4 implementations may reject these identifiers, so participating components must be compatible end to end; a shared version label does not prove compatibility.

Default TeqFW factory and named `createWire` declare `Pde_Wire_Api_Crypto$`. Hosts register that provider before resolution. The Node-only asset module exposes a fixed portable-source inventory; it is not reachable from browser service imports.

## Architecture Boundary and Navigation

Architecture realizes [product scope](../product/overview.md) without redefining canonical PDE meaning. The portable service accepts an injected cryptographic capability; applications retain state, trust and delivery responsibilities. [Environment](../environment/overview.md), [code](../code/overview.md) and [verification](../verification/AGENTS.md) describe runtime assumptions, implementation and bounded checks. Human direction and agent refinement follow the context instructions; surface product gaps or drift rather than inventing meaning.
