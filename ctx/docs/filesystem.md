# Repository Filesystem

- Path: `ctx/docs/filesystem.md`
- Changed: `20261030`

`src/Wire.mjs` owns the portable service. `delivery/browser-assets.mjs` is a separate Node-only public asset interface. `types.d.ts` publishes contracts. `test/unit/` checks the single service; `test/integration/` checks asset delivery. `ctx/` describes this package; it is in the same Git history. No generated protocol schemas or legacy fixture distribution remains.
