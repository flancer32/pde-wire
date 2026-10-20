# D7 — Documentation Cleanup after C1

Date: 2026-10-20. Documentation only.

Starting SHA: `b4d58ab5d9f779ece803e655a0e5abc7f6521bf9`; local HEAD,
origin/main and server main matched, with a clean worktree.

- README.md:133–144 now lists all five direct runtime dependencies and exact pins
  from package.json, separately from development dependencies and host DI integration.
  Transitive @noble/hashes is not listed as a direct dependency.
- ctx/docs/code/contracts.md:141–154 now consistently describes
  `WebCrypto({webCrypto, jose, ed25519})`, TeqFW DI, the Noble public-point object,
  JOSE/WebCrypto signing/verification and alternative provider implementations.

Checks: `git diff --check` passed; `adsm-ctx validate` passed with 0 errors and
27 existing anchor-validation warnings, identical to the pre-edit output.
`npm pack --dry-run --json` passed using a writable temporary npm cache:
21 entries, README.md included. The initial default-cache run failed with EROFS;
the temporary-cache rerun succeeded. Assertions matched the README table exactly
to package.json and checked constructor consistency and required explanations.

Only README.md, ctx/docs/code/contracts.md and this report change. A path-scoped
Git comparison verifies unchanged production, tests, declarations, manifests,
resources, root AGENTS.md and .gitignore. Full tests were not rerun for these prose
changes. No npm publication or changes to other repositories were made.

Final SHA is the single D7 commit containing this report, resolved without a
self-referential embedded hash by:

```bash
git log -1 --format=%H -- ctx/agent/2026-10-20-d7-documentation-cleanup.md
```

The exact SHA is also supplied in the delivery response.
