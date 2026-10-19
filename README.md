# PDE Wire

Initial scaffold for the `@flancer32/pde-wire` package, based on the Alarisa repository conventions.

## Structure

- `.agents/skills/project-conventions/` — project-specific working conventions.
- `ctx/` — project cognitive context.
- `src/` — Node.js ESM implementation modules (`.mjs`).
- `test/` — automated tests (`*.test.mjs`).
- `types.d.ts` — package type declarations.

## Development

Requires Node.js 24 or later (matching `package.json`).

```bash
npm install
npm test
npm run typecheck
```

Use `.env.example` as the reference for local `.env` configuration. No runtime settings or environment loader are defined yet.

The scaffold contains no implementation modules or tests yet. Empty directories are not tracked by Git.
