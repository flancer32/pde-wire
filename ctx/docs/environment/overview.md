# Runtime Environment

- Path: `ctx/docs/environment/overview.md`
- Template Version: `20260605`
- Changed: `20261105`

The Node verification floor remains >=24. Browser execution requires native ESM and WebCrypto Ed25519; no polyfill or speculative mobile scaffold is supplied. A future runtime must implement the same injected capability contract and independently qualify key custody and transport binding. Wire has no Invocation clock. Node-only delivery uses filesystem reading through its separate export. No package publication or production deployment is claimed.
