# Repository Filesystem

- Path: `ctx/docs/filesystem.md`
- Template Version: `20260707`
- Changed: `20261105`

`src/Wire.mjs` owns the portable service. `delivery/browser-assets.mjs` is a separate Node-only public asset interface. `types.d.ts` publishes contracts. `test/unit/` checks the single service; `test/integration/` checks asset delivery. `ctx/` describes this package; it is in the same Git history. No generated protocol schemas or legacy fixture distribution remains.

## Boundary

This document is for root-level repository navigation. Follow the applicable local `AGENTS.md` files for deeper directory structure and instructions.
