# Source Authority and Provenance

- Path: `ctx/docs/architecture/sources.md`
- Changed: `20261019`

## Authority and Baseline

The canonical specification is the self-contained PDE skill in sibling `../pde-skill/skills/pde-skill/`. Its Skeleton → Contracts → Components → Implementation → Experience hierarchy owns network meaning. This package context refines that authority without creating another protocol specification.

Inspected on 2026-10-19 at upstream commit `a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc`; upstream worktree was clean. [Pinned upstream tree](https://github.com/flancer32/pde-skill/tree/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill). Pinned source links identify the baseline without requiring a sibling checkout; the sibling remains the inspected authoring-time source.

| Concern | Pinned source |
| --- | --- |
| Entry and reading map | [SKILL.md](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/SKILL.md) |
| Accepted implementation strategy | [teqfw.md](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/implementation/teqfw.md) |
| Shared protocol architecture | [architecture.md](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/architecture.md) |
| Encoding, Snapshot and Admission | [wire-v1.md](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/wire-v1.md) |
| Identity, JWS, trust and replay | [wire-v1-security.md](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/wire-v1-security.md) |
| Browser bindings and preparation | [wire-v1-browser.md](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/wire-v1-browser.md) |
| Implementation conformance gates | [wire-v1-conformance.md](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/wire-v1-conformance.md) |
| Open upstream mechanisms | [open-design.md](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/open-design.md) |

## Artifact Baseline

Schemas own exact shapes; prose owns byte/direction/context/state rules. Fixtures and examples are non-normative. SHA-256 values below identify inspected inputs, not cryptographic approval or runtime conformance.

| Artifact | SHA-256 |
| --- | --- |
| [definition-vectors.json](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/wire-v1/definition-vectors.json) | `e8a0deb413945b06f8e4f46ea95cab96cfc3356738d64478d44cb972ed045ca4` |
| [examples.json](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/wire-v1/examples.json) | `ccaf62975e65106ce7780cbe9d8f02b4c395d18f33852aad58bf1739418a67ed` |
| [preparation-vectors.json](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/wire-v1/preparation-vectors.json) | `605e09daed5085241a11a53d099320b7b4706e7bf7bd17c1dafd9366c7ab4ee5` |
| [schemas.json](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/wire-v1/schemas.json) | `5bc4eb55221cdd3360dcf253328fd8c47f8e0e019647a2b6bb6c4251ced78b43` |
| [semantic-vectors.json](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/wire-v1/semantic-vectors.json) | `4b4919c4a4ac97d2d5567f3127942c41d97c2e6d93a368f57171df9215c3572e` |
| [time-vectors.json](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/wire-v1/time-vectors.json) | `ae2170a835ca225f8164a0fc7197132d7c07b95bc2f4bf59e58654b3a57fc772` |
| [vectors.json](https://github.com/flancer32/pde-skill/blob/a6e9dc8c4efe2fb85fa28f1f1623019a9917b9bc/skills/pde-skill/references/protocols/wire-v1/vectors.json) | `c2ca10dcfb22737abd0d83ad2b6a07aa3463d8ac7963e037df26714f511a3cda` |

## Local and Platform Sources

Root `README.md`, `package.json`, `jsconfig.json`, `types.d.ts` and root/local instructions establish current scaffold facts. The human's 2026-10-19 scope confirmation establishes shared Wire implementation intent beyond that README.

The installed `adsm-ctx` and `teqfw-platform` skills supplied context structure and platform conventions. Exact provider APIs, versions and compatibility must be checked in selected packages before implementation; no API is claimed from an illustrative application. The upstream strategy's example application and historical PDE versions are not package-boundary authorities.
