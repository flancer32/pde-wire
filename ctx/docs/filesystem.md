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
| `src/` | Codec.mjs and Internal/Communication.mjs implement twenty-two communication kinds, including nested MountView/Route, opaque JWS, Millis and conditional preparation validation, over Internal/Raw.mjs. Internal/Definition.mjs and Internal/Schema.mjs qualify complete Definitions. |
| `test/` | One Composition Root, mirrored Raw/Codec/validator unit tests, real DI integration, self-contained examples/provenance and packed consumer. |
| `resources/wire-v1/` | Exact normative schemas, source manifest and license for authoring/test traceability; not runtime-required or packaged. |
| `resources/json-schema-2020-12/` | Packaged provenance/license inventory for the fixed meta-schema resources installed by the pinned Ajv dependency. |
| `codec.d.mts` | Public codec NodeNext declarations referencing canonical root types. |
| `LICENSE` | Official Apache License 2.0 text for owned package contents. |
| `package.json` | Package identity, scripts, engine, runtime validators and development dependencies. |
| `jsconfig.json` | Strict production JavaScript checking: NodeNext, ES2024, explicit source/type scope. |
| `README.md` | Public package overview, Codec integration, limitations and development commands. |
| `types.d.ts` | Canonical root vocabulary, exact supported message union, callable/producer types and internal aliases. |

Sibling `../pde-skill/` contains the canonical PDE specification. It is an authoring-time source, not a declared runtime dependency or a directory owned by this package.
