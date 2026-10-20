# D5 — Post-S5 Documentation Corrections

- Date: 2026-10-20
- Starting SHA: `1f123de172a96540121578f126f381532f38bc7b`.
- Documentation implementation SHA: `eed4707d630c66b2010d95709c43cb9c8f9320ba`.
- Read-only normative baseline: pde-skill `5f7dc8d51309eee92310883ad39f1bf4b96e566d`.
- Delivery: main, without force push or npm publication.

## Scope and Authority

The D5 instruction records architect acceptance of Raw Parser, Structural Codec,
S1/S1.1, S1.2, S2, S3, S4, S5.1 and S5.2. Documentation now reflects that authority.
S5.2 acceptance covers only its agreed pde-wire surface. D5 does not accept itself.
S6.1 Snapshot Comparison is next, followed by S6.2 Time Rules; neither was started.

Initial local/remote main matched the requested starting SHA after fetching origin.
Both pde-wire and pde-skill had clean working trees. No sibling repository was edited.

## Corrections and Files

| File under ctx/docs | Concrete change |
| --- | --- |
| architecture/decisions.md | Authoritative acceptance table; explicit S6.1/S6.2 order; remove obsolete S1.2/S2/S3/S5 review status; distinguish historical increment scope and current accepted surface. |
| code/overview.md | Correct S5 statuses, historical signed/session descriptions, six-export inventory, Result return semantics and caller-guaranteed VerifiedLogical provenance. |
| code/contracts.md | Correct S1.2 and S5 acceptance, remove absent-context assertion, explain implemented Acceptance sequence-zero check; retain JOSE 6.2.12 limitation and 6.2.13 correction. |
| code/context/communication-result.md | Replace independent-review-only status with bounded architect acceptance; retain transport/source/replay/Outcome limitations. |
| verification/product/wire-conformance.md | Correct acceptance and historical S2/Codec allocation; separate implemented context checks from unproven actual ingress/authority; retain all host conformance gates. |
| code/testing.md | Align next iterations; mark old Codec security/replay exclusions as historical. |
| code/di.md | Align accepted package surface and next planned iterations; preserve exact six Direct identifiers. |
| code/state-time.md | Align acceptance and planned Snapshot/time order; retain pure arithmetic versus atomic host effects. |
| architecture/integration.md | Align accepted package versus unproven host integration and next iterations. |
| code/codec.md | Remove stale future replay/session Rules statement; preserve transport and effect ownership. |
| code/logical.md | Correct future authenticated sequencing/correlation statements and explicitly scope unsigned exclusions to Codec. |
| ai-intro.md | Remove unimplemented Definition/Logical/Security/Rules/Crypto assertion; scope dependency-free statement to Raw; align accepted scope and plan. |

Three existing broken anchors in touched documents were corrected: two links to
historical-first-codec-increment and one to s2s3-security-product.
Historical ctx/agent reports remain byte-identical to baseline.

## Limited Additional Audit

Compared src/Rules.mjs, rules.d.mts, types.d.ts, package.json, mirrored Rules unit tests,
real integration/rules.test.mjs and installed consumer/artifact tests against the docs.

- Exactly six synchronous named Rules exports; no default or S6 functions.
- Each TeqFW Direct token is Pde_Wire_Rules__ plus the exact export name, without `$`.
- checkCommunicationContext returns undefined; checkResult returns a frozen wrapper
  with the original message and Desk/protocol or null/null attribution.
- Supplied context comparison establishes no current authorization or authority effect.
- Original Office UUID remains distinct from a transient connection Digest; legal
  reattachment requires caller-proven same-Office continuity and retained original facts.
- VerifiedLogical is structurally typed; the host guarantees actual Security provenance.
- Rules does not determine a Tool Outcome. Source policy, actual dispatch, deadlines,
  contradiction handling and terminal forwarding guards remain host responsibilities.
- Actual Codec/Security integration and test-host ordering/counters do not authenticate
  production HTTP/SSE/postMessage or prove atomic replay reservation.

Additional documentation violations were found in S2/S3 status, ai-intro, Codec,
Logical, testing and existing anchors, and corrected as listed above. No new concrete
runtime defect was established by this bounded audit; no production fix or reproducer
was required. This is not a comprehensive runtime/security audit.

## Verification

- git diff --check: PASS, including final documentation/report diff.
- adsm-ctx validate: PASS, 0 errors, 26 warnings before and after. All warnings remain
  the existing anchor-not-validated category. Three target strings changed to repaired
  anchors; no new warning location/category was introduced.
- Separate local Markdown file/heading check: PASS, 111 links in changed durable docs,
  no missing target files or anchors. This directly checks anchors ADSM leaves unvalidated.
- npm run typecheck on Node 24.19.0: PASS.
- npm test on Node 24.19.0: PASS, 338 unit + 459 integration + 1 package = 798 tests;
  zero failures. Package test installs the packed artifact and checks real Direct DI
  and strict NodeNext declarations, both optional-property modes.
- PDE_WIRE_MIN_NODE=/tmp/pde-s1-min/node_modules/node-linux-x64/bin/node enabled actual
  installed-consumer execution on Node 24.0.0 within that package test: PASS.
- The initial npm test/typecheck invocation used shell-default Node 22.12.0 and passed;
  this was not used as supported-runtime qualification. The required checks were
  repeated with /home/ag/.nvm/versions/node/v24.19.0/bin first in PATH.
- Runtime, types, declarations, tests, package manifests/lock, README.md, AGENTS.md,
  .gitignore and historical agent reports: unchanged against starting SHA.
- Read-only pde-skill HEAD and clean status: rechecked unchanged before delivery.

Run logs: /tmp/pde-d5-test-node24.log, /tmp/pde-d5-typecheck-node24.log,
/tmp/pde-d5-adsm-before.log and /tmp/pde-d5-adsm-after.log.

## Remaining Limits and Final Identity

Installed-artifact compatibility, implementation and independent acceptance are
separate from Gate/Desk/Office integration and full normative/operational conformance.
Host atomicity, operational safety and integration qualification remain unfinished.
S6.1 compareSnapshot and S6.2 deskTime/officeTime remain absent. No dependencies,
DTOs, public functions or production code were changed; no npm package was published.

The final delivery SHA is the report-only commit whose parent is the implementation
SHA above, obtained with:

```bash
git log -1 --format=%H -- ctx/agent/2026-10-20-d5-post-s5-corrections.md
```

Its literal SHA is reported with delivery after push and remote verification. A commit
cannot embed its own final content-addressed hash in its tracked report.
