# Runtime Environments and Qualification

- Path: `ctx/docs/environment/overview.md`
- Changed: `20261020`

## Current Facts

The manifest declares Node `>=24.0.0`, native ESM, TypeScript `^5.9.3`, `@types/node:^24.19.2` and Apache-2.0. Runtime pins are ajv 8.20.0, ajv-formats 3.0.1, jose 6.2.13, canonicalize 5.1.0 and @noble/curves 2.4.0 (with @noble/hashes 2.4.0); @teqfw/di 2.11.0 is development-only. The exports map exposes a type-only root and codec, security, rules and crypto/webcrypto ESM/declaration subpaths; private Raw/validator sources are namespace-addressed. A lockfile and strict Raw implementation/tests now exist; browser bundle, CI and deployment remain unqualified. `.env` is a placeholder, not a selected loader. `jsconfig.json` uses strict checkJs/NodeNext/noEmit/ES2024; compiler settings do not establish runtime support.

## Accepted Runtime Policy

**ACCEPTED:** Node.js 24 or newer. The [Node 24.0.0 Web Crypto documentation](https://nodejs.org/download/release/v24.0.0/docs/api/webcrypto.html) already marks Ed25519 stable; selected candidate manifests require no later 24.x patch. Therefore the minimum stays `>=24.0.0`, without silently requiring 25/26. Qualify Node 24 and any newer major claimed in a release; the engine range alone is not qualification. No Node 20/22 compatibility lane, polyfill, transpilation pipeline or fallback is required.
Use standard `Uint8Array`, TextEncoder, fatal TextDecoder, BigInt, URL and Web Crypto. Require `String.prototype.isWellFormed` for the selected canonicalize 5.1.0 dependency. Keep Node globals, Buffer, filesystem and Node registry discovery out of the portable graph. Do not introduce CommonJS production source or a mandatory source transpiler.

Browser target is current Chromium, Firefox and WebKit families under secure contexts with native Ed25519 Web Crypto; exact tested versions become release evidence, not a rolling unverified compatibility promise. Feature-test import/sign/verify, SHA-256, entropy and all required language APIs. A missing primitive rejects the profile; no silent algorithm fallback or dependency download. This design does not qualify every historical browser release, embedded webview or Node-compatible runtime.

Browser crypto support is qualified independently from the Node engine range. Availability alone proves neither provider edge-case behavior nor key custody. No custom Ed25519 primitive is proposed.

## Clock, Entropy and State Prerequisites

A host clock supplies `{epoch, ms, continuous}` readings and qualified rational relative-rate/capture bounds. Epoch is a host-local opaque continuity identifier, never wire data or wall-clock conversion. `performance.now()` or `process.hrtime.bigint()` can supply readings, but neither API name proves physical elapsed-time/rate/suspension bounds.
Hosts must justify sampling-to-commit uncertainty and detect or conservatively exclude unbounded suspension/restart/rate changes, including unreported freeze risk. Unknown continuity invalidates time-dependent session use; no timer callback or visibility flag restores it. Fixture ppm/error values are test constants only. Unqualified environments must refuse time-dependent work even if signature verification succeeds.
Use qualified `crypto.getRandomValues` for fresh 32-byte nonces. Private keys remain host-managed nonextractable handles where supported; nonextractability cannot protect against hostile code with signing access. Qualified session owners serialize workers/tabs; isolated in-memory windows in each worker are insufficient.

## Distribution

Implementation direction: use explicit portable ESM subpaths for implemented capabilities, exact locally retained normative schemas for traceability and runtime-required resources only in npm. Current fixed Codec checks need no runtime schema file; Definition uses installed fixed Ajv meta-schema resources and runtime fixed-schema compilation; future precompiled validators retain the same no-network boundary. The implemented crypto/webcrypto subpath retains separate browser/provider qualification gates. Browser hosts bundle/version dependencies or serve pinned local ESM through reviewed import mappings; consumers need no live CDN or sibling checkout. Inspect the actual transitive import graph and packed tarball, and qualify CSP separately: current Definition initialization uses Ajv code generation and is not qualified without `unsafe-eval`. Avoid Node registry exports in browser bundles.
Human Session, CSRF, SSE, postMessage, iframe lifetime and storage partitioning remain Gate/Office/Desk runtime infrastructure. ESM distribution supplies none of their guarantees. Separate-origin or opaque-frame deployments outside the initial profile require explicit review.

## Development Types

Use `@types/node:^24.19.2`, matching the accepted Node 24 major, with TypeScript `^5.9.3`. Declarations can describe APIs newer than 24.0.0 within that major: implementation must verify each selected API against the floor and exercise that minimum runtime. Do not raise the engine silently to satisfy a declaration. A committed npm lockfile reproduces development tooling. The packed consumer checks root JSON declarations under strict NodeNext with allowJs/checkJs false and no ambient types; browser qualification remains future work.
ESNext checking is not runtime polyfill/support evidence. Follow the root canonical type-map and consumer include rules in [code overview](../code/overview.md).

Node 26 may be checked opportunistically, but never raises the Node 24 minimum. Temporal does not establish monotonic continuity, relative-rate bounds or suspension qualification. Follow the GitHub-main/committed-lock policy in [dependency assessment](dependencies.md); no sibling package references or runtime source downloads.
