# Repository Map

- Path: `ctx/docs/filesystem.md`
- Changed: `20261019`

| Root entry | Project role |
| --- | --- |
| `.agents/` | Local project-conventions skill. |
| `.env`, `.env.example` | Private configuration placeholder and safe examples; no runtime loader yet. |
| `.gitignore` | Shared repository ignore template; excludes `.env`. |
| `AGENTS.md` | Root work rules and protected-file boundary. |
| `CHANGELOG.md` | Initial changelog template, not release evidence. |
| `ctx/` | Package cognitive context; navigation starts at its `AGENTS.md`. |
| `src/` | Internal/Raw.mjs implements the strict raw JSON boundary. |
| `test/` | One Composition Root, mirrored Raw unit tests, DI integration, provenance fixtures and packed consumer. |
| `LICENSE` | Official Apache License 2.0 text for owned package contents. |
| `package.json` | Package identity, scripts, engine and development dependencies. |
| `jsconfig.json` | Strict production JavaScript checking: NodeNext, ES2024, explicit source/type scope. |
| `README.md` | Current scaffold introduction and development commands. |
| `types.d.ts` | Canonical internal aliases and the standalone structural JsonValue export. |

Sibling `../pde-skill/` contains the canonical PDE specification. It is an authoring-time source, not a declared runtime dependency or a directory owned by this package.
