# S1.2 JOSE Upgrade and Corrections

- Date: 2026-10-20
- Repository: flancer32/pde-wire, main
- Starting local and remote HEAD: 8e7cf3c8318809996d2712baec3ffb9ee07f088e
- Starting worktree: clean
- Read-only normative baseline: 5f7dc8d51309eee92310883ad39f1bf4b96e566d
- Scope: corrective iteration only; S1.2 requires separate acceptance.

## Dependency evidence

`npm view jose@6.2.13 version dist.integrity --json` confirmed the published
registry release. package.json and package-lock.json now pin exactly 6.2.13;
the only dependency graph change is JOSE 6.2.12 -> 6.2.13. Registry integrity:

`sha512-7TIg10ZE1x82YediN+lcrPNvGMKge9yFHQD+Qho/b8y2adfugU3AsvvHfxV0fzyFllT6l9xCjf4RWY9g/Z9PJQ==`

`npm ls jose --json` confirms installed 6.2.13 without override. Both npm ci
runs installed twelve packages, audited thirteen and reported zero vulnerabilities.
No GitHub dependency, fork, additional dependency or npm publication is involved.

Upstream evidence:

- https://github.com/panva/jose/issues/908 is closed as completed.
- https://github.com/panva/jose/pull/909 is merged, commit 810639588636181e79491fad98f0e7c875daa56f.
- https://github.com/panva/jose/releases/tag/v6.2.13 exists.

Installed `dist/webapi/lib/jws_verify.js` catches exceptions directly around
crypto.subtle.verify and throws JWSSignatureVerificationFailed with `{cause}`;
a completed false result throws the same error without options. This source
contract, independently fault-tested, supplies the classification evidence.

## Runtime behavior

| Operation / condition | Public code |
| --- | --- |
| verifyCompact: negative cryptographic result, no own cause | SIGNATURE_INVALID |
| verifyCompact: wrong valid public JWK | SIGNATURE_INVALID |
| subtle.verify exception, own cause present | PROVIDER_UNAVAILABLE |
| signCompact post-sign verification completes false | INVALID_INPUT |
| signCompact post-sign verification throws | PROVIDER_UNAVAILABLE |
| SHA-256, CSPRNG, signing provider failure | PROVIDER_UNAVAILABLE |
| Established unsupported algorithm/runtime/profile | UNSUPPORTED |

Own property presence, rather than truthiness, distinguishes exceptions including
`throw undefined`, null and zero. OperationError, NotSupportedError and ordinary
Error are also injected into the actual native verification boundary. A nested
NotSupportedError alone does not prove an unsupported operation; this iteration
conservatively reports PROVIDER_UNAVAILABLE for all wrapped verification exceptions.
No native cause or provider diagnostic appears in the public error: fixed
`Wire crypto: <code>` messages only. Post-sign processing converts only the
sanitized SIGNATURE_INVALID result, preserving provider error codes.

VERIFICATION_FAILED remains in the unchanged public WireFailureCode and the
alternative-provider propagation tests. S1.1 remains the historically justified
classification for JOSE 6.2.12; the first-party 6.2.13 adapter now has precise evidence.
No fallback, automatic retry or diagnostic extra verification was added.

## Tests and installed consumer

- Native corrupted signature and wrong valid public key reject SIGNATURE_INVALID.
- Inconsistent signing/private and public key rejects INVALID_INPUT.
- Real JOSE fault injection proves presence/absence and exact identity of cause.
- Verification and post-sign provider exceptions expose no cause or native message.
- Existing SHA-256, malformed digest output, CSPRNG and signing fault checks pass.
- Security integration independently verifies native provider failures propagate
  through both verifySignature and signLogical with sanitized provider errors.
- All fourteen positive and eight negative JWS vectors remain exercised through
  Crypto, Security and the independent installed consumer with updated expectations.
- S2/S3 derivation and S4 replay/allocation regression suites pass unchanged in scope.
- The temporary independent consumer installs the packed npm artifact; its lockfile
  and actual installed JOSE package metadata both assert 6.2.13. It additionally
  checks wrong keys, post-sign mismatch and native verification provider faults.
- Strict NodeNext consumer declarations compile with and without
  exactOptionalPropertyTypes. Package inventory remains twenty-one files;
  tests, fixture seeds and this report are excluded from the artifact.

## Verification results

Actual runtimes:

- Current: /home/ag/.nvm/versions/node/v24.19.0/bin/node, v24.19.0.
- Minimum: /tmp/pde-s1-min/node_modules/node-linux-x64/bin/node, v24.0.0.

The following commands were run with PATH selecting each runtime:

| Command | Node 24.19.0 | Node 24.0.0 |
| --- | --- | --- |
| npm ci | PASS | PASS |
| npm test | PASS: 280 unit + 411 integration + 1 package | PASS: 280 unit + 411 integration + 1 package |
| npm run typecheck | PASS | PASS |
| npm pack --dry-run --json | PASS: 21 files | PASS: 21 files |
| teqfw-platform . | valid: true; zero violations | valid: true; zero violations |
| teqfw-esm-validator src --profile type-regular | valid: true; zero violations | valid: true; zero violations |
| adsm-ctx validate | zero errors; 26 warnings | zero errors; 26 warnings |
| git diff --check | PASS | PASS (same worktree) |

The current full run also sets PDE_WIRE_MIN_NODE to execute the installed consumer
on the actual minimum runtime. Final tests have zero failures, cancellations,
skips or TODOs on both runtimes. ADSM warnings are the existing unvalidated local
link anchors; they do not constitute a warning-free result.

Run logs are temporary /tmp/pde-s12-{ci,test}-{current,min}.log,
/tmp/pde-s12-{platform,esm,adsm}-{current,min}.log and
/tmp/pde-s12-pack-{current,min}.json; these are not committed artifacts.
Initial development checks caught a JSDoc narrowing error and an incorrect fs
reference in the new consumer check; both were corrected. One interrupted test
run overlapped dependency reinstall and is excluded as evidence. Final full runs
were executed after npm ci completed, with no concurrent dependency mutation.

## Documentation, boundaries and delivery

Directly related architecture decisions, code contracts, DI/overview/testing,
dependency assessment and conformance allocation now describe S1.2. The obsolete
unresolved upstream blocker is removed. S1.1's 6.2.12 decision is preserved as
history. The user's instruction records S4 accepted after independent audit;
S5 and the host atomicity/lifecycle obligations remain unimplemented/deferred.

Diff inspection confirms unchanged Codec, Rules, Security algorithms, Internal
modules, public signatures/types, DI metadata, protected README.md/AGENTS.md/
.gitignore and normative pde-skill. Only WebCrypto production implementation is
modified. Existing alternative-provider indeterminate-error coverage is retained.

No implementation blocker remains. Browser/provider interoperability beyond the
existing qualified Node environments, host lifecycle conformance and S1.2 acceptance
are not claimed. Commit and ordinary push to main are explicitly authorized;
the final delivered SHA is reported to the user after remote verification.
