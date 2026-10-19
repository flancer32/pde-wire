# Shared Wire Protocol Conformance Specification

- Path: `ctx/docs/verification/product/wire-conformance.md`
- Changed: `20261019`

## Target and Authority

Primary target: the shared Wire v1 responsibilities and invariants declared in [product overview](../../product/overview.md). Secondary targets are [package boundaries](../../architecture/overview.md) and [runtime prerequisites](../../environment/overview.md).

The upstream normative schemas/prose and conformance matrix linked in [source authority](../../architecture/sources.md) define expected values and required scenarios. This specification selects verification scope; it does not duplicate or weaken that matrix.

## Expected Corridor and Acquisition

| Concern | Required observations |
| --- | --- |
| Encoding and schema | Portable schema/examples plus adversarial raw UTF-8/JSON/base64url, duplicate/escaped names, unsafe numeric tokens, ranges, versions and unknown fields reject before side effects. |
| Cryptographic bytes | Exact deterministic JWS, thumbprints, transcript/session/fingerprint and Snapshot canonical bytes/hashes agree with upstream fixtures; altered segments, keys, directions and context reject. |
| Semantic transitions | Package-owned checks pass applicable T/R/S/I/O cases, with explicit fake live context and atomicity barriers; invalid input never advances replay state. |
| Timing | Signed-reading, boundary, overflow, drift and continuity fixtures agree with conservative expected decisions; no conversion through wall-clock time. |
| Communication and preparation | Shapes/correlations pass applicable B/V/P cases without claiming actual authenticated HTTP/frame delivery. |
| Definition preservation | Applicable Definition vectors preserve full documents/array order and fail unsupported semantics explicitly; no remote schema fetching or argument-execution authority. |

Read all upstream W/C/T/R/S/I/O/P/B/V cases and assign each to package checks, host integration or both once the API exists. No selected subset is a claim of complete Wire v1 acceptance. Pin fixture provenance; use deterministic test keys only for fixtures and generated fresh keys for additional exchange tests.

## Applicability and Required Evidence

Package observations require actual implemented public components, fixed provider/runtime versions and an executable harness. Positive, negative, concurrent and invalidation tests must observe returned results and relevant state/effect counts; missing logs do not prove absence of effects.

An interoperability claim additionally requires the upstream independent-endpoint exchange gate, including two independent implementations and fresh chains. Full host acceptance requires real authenticated SSE/POST/postMessage behavior, per-account/origin isolation, one-sided deletion, state consistency, single handoff counts, key custody and qualified physical clock behavior across supported runtimes. Mocks and schema/crypto fixture passes cannot establish those properties.

## Interpretation and Follow-Up

Passing a bounded package check supports only that declared check in the recorded environment. Failures may indicate implementation error, integration error, stale fixture or conflicting specification; do not infer cause from a deviation alone. Block affected conformance claims, preserve safe secret-filtered evidence, localize against the responsible declaration and re-run the original failing expectation after correction.

The package developer can run local checks and propose fixes. Upstream contract changes and acceptance/independence policy require human direction. Record actual evidence outside `ctx/docs/`; raw Payload/private keys must not enter diagnostic artifacts. Evidence retention and formal release approval remain open decisions.
