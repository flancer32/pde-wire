# PDE Wire Cognitive Context

- Path: `ctx/README.md`
- Changed: `20261031`

Start with [agent orientation](docs/ai-intro.md) and the [repository map](docs/filesystem.md).
Read product → architecture → environment → code. [Verification](docs/verification/overview.md) defines evidence requirements across those levels.

The current package exposes a portable Wire service for bounded strict JSON, message encoding, signing, verification and correlation. Runtime components own trust, authorization and replay decisions; assembled Gate/Office/Desk conformance is not established by library checks. Historical S6.2 evidence describes retired Raw, Codec and Rules interfaces and does not describe the current public surface. The upstream PDE skill owns network semantics; package scope is recorded in [product overview](docs/product/overview.md).

`ctx/` currently belongs to this working tree; no separate context repository has been initialized. There are no semantic skins or project-specific agent profiles.
