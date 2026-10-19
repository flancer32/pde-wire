# Runtime Environments and Qualification

- Path: `ctx/docs/environment/overview.md`
- Changed: `20261019`

## Current Facts

The unchanged manifest declares Node `>=20`, ESM, TypeScript `^5.9.3`, `@types/node:^26.1.1`, no production dependencies and no exports map. This checkout has no installed development dependencies or lockfile. `jsconfig.json` uses checkJs/NodeNext/noEmit/ESNext; its finite vendor-scope includes are scaffold settings, not portable dependency discovery. `.env` is a placeholder, not a selected loader.
No implementation, browser bundle, CI qualification or deployment exists. Documentation design does not change these facts.

## Proposed Runtime Policy

**PROPOSED — awaiting human architectural approval.** Recommend Node 22.13.0 minimum for the first production-intent implementation; qualify maintained Node 22 and 24 lines. The existing Node 20 declaration remains unchanged until approval. Node 20 reached EOL in April 2026 under the [official release schedule](https://nodejs.org/en/about/previous-releases); a manifest range alone cannot justify production support. Keeping 20 would require a separate compatibility lane and a different supported JCS dependency choice, without restoring upstream security maintenance.
Use standard `Uint8Array`, TextEncoder, fatal TextDecoder, BigInt, URL and Web Crypto. Require `String.prototype.isWellFormed` for the proposed JCS dependency. Keep Node globals, Buffer, filesystem and Node registry discovery out of the portable graph. Do not introduce CommonJS production source or a mandatory source transpiler.

Browser target is current Chromium, Firefox and WebKit families under secure contexts with native Ed25519 Web Crypto; exact tested versions become release evidence, not a rolling unverified compatibility promise. Feature-test import/sign/verify, SHA-256, entropy and all required language APIs. A missing primitive rejects the profile; no silent algorithm fallback or dependency download. This design does not qualify every historical browser release, embedded webview or Node-compatible runtime.

[Node Web Crypto documentation](https://nodejs.org/api/webcrypto.html) records Ed25519 availability from Node 16.17/18.4 and later stabilization in 20.19.3/22.13. Availability is separate from support status, provider edge-case behavior and key custody. Browser implementations must pass the same negative point/signature corpus before claiming compatibility. No custom Ed25519 primitive is proposed.

## Clock, Entropy and State Prerequisites

A host clock supplies `{epoch, ms, continuous}` readings and qualified rational relative-rate/capture bounds. Epoch is a host-local opaque continuity identifier, never wire data or wall-clock conversion. `performance.now()` or `process.hrtime.bigint()` can supply readings, but neither API name proves physical elapsed-time/rate/suspension bounds.
Hosts must justify sampling-to-commit uncertainty and detect or conservatively exclude unbounded suspension/restart/rate changes, including unreported freeze risk. Unknown continuity invalidates time-dependent session use; no timer callback or visibility flag restores it. Fixture ppm/error values are test constants only. Unqualified environments must refuse time-dependent work even if signature verification succeeds.
Use qualified `crypto.getRandomValues` for fresh 32-byte nonces. Private keys remain host-managed nonextractable handles where supported; nonextractability cannot protect against hostile code with signing access. Qualified session owners serialize workers/tabs; isolated in-memory windows in each worker are insufficient.

## Distribution

**PROPOSED — awaiting human architectural approval.** Publish portable explicit ESM subpaths, a Crypto provider subpath, pinned schemas and precompiled validators. Browser hosts bundle/version dependencies or serve pinned local ESM through reviewed import mappings; consumers need no live CDN or sibling checkout. Inspect the actual transitive import graph and packed tarball, and test under CSP without `unsafe-eval`. Avoid Node registry exports in browser bundles.
Human Session, CSRF, SSE, postMessage, iframe lifetime and storage partitioning remain Gate/Office/Desk runtime infrastructure. ESM distribution supplies none of their guarantees. Separate-origin or opaque-frame deployments outside the initial profile require explicit review.

## Development Types

Recommend align `@types/node` with the oldest approved Node major (22 if the floor is accepted), pin a reproducible development lockfile, retain TypeScript 5.9.x until a deliberate compiler migration is needed, and add a browser consumer type-check lane without ambient Node globals. Latest registry TypeScript is not an instruction to upgrade.
Node 26 declaration APIs must not accidentally enter a Node 20/22 runtime implementation. ESNext checking is not runtime polyfill/support evidence. Follow the root canonical type-map and consumer include rules in [code overview](../code/overview.md).
