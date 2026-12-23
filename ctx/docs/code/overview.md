# Source and Public API

- Path: `ctx/docs/code/overview.md`
- Template Version: `20260605`
- Changed: `20261223`

`src/Wire.mjs` is the single DI-addressed service component. `types.d.ts` describes the v4 message names, envelope, Identity and Wire service. `createIdentity()` creates a nonextractable signing key and RFC7638 public-key thumbprint. `message` and `validate` detach and validate v4 objects, including UUID identity fields, Desk routes, required `deskId` bindings, Consumer deletion, Discovery and Invocation; the current source still accepts obsolete enrollment and Consent inventory pending coordinated removal. `sign` covers the complete message; `verify` checks trusted key/signature and parses the signed bytes; `inspect` establishes no provenance. `correlate` compares result type, full context, `replyTo` and relevant administrative/Invocation identifiers.

Input limits: 100 MiB (104857600 bytes) UTF-8 JSON and 104857600 ASCII characters for the compact message, depth 64, 100000 parsing/copy tokens, 1024 collection entries, bounded identifiers/reasons/labels. Compact encoding adds overhead, so its limit may be reached before the JSON limit. Enforce limits on both sending and receiving; never truncate a Discovery response. Large messages can require several copies and substantially more memory than their encoded size; retain bounded validation and report rejection safely. JSON rejects unsafe integers, malformed Unicode, duplicate names, accessors and non-JSON local values. The target excludes Consent inventory, Consumer enrollment, Policy snapshot and Consumer roster messages. No legacy session or preparation API is exported.

Use owning DI namespaces and export-scoped dependencies for runtime collaboration; public npm runtime component imports are not the integration contract. Ordinary business decisions remain in their component. Small protocol helpers remain private in this service.

## Test Boundary

See [testing](testing.md) for the implementation checks, their scope, and limitations.

## Diagnostic applicability

Wire owns validation and safe existing correlation semantics, not diagnostic transport or collection. Do not add diagnostic messages or identifiers. Consumers treat bounded wire identifiers and exchange fields as untrusted and only record safely classified, sanitized values.

Follow the [first-party diagnostic strategy](https://github.com/flancer32/pde-skill/blob/main/ctx/docs/code/teqfw.md#diagnostic-logging) and [diagnostic acceptance](https://github.com/flancer32/pde-skill/blob/main/ctx/docs/code/verification-and-compatibility.md#distributed-diagnostic-acceptance); these define accepted targets, not proof of implementation.
