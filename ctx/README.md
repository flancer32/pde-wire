# Cognitive Context

- Path: `ctx/README.md`
- Template Version: `20261024`
- Changed: `20261105`

## Purpose

This directory contains the project cognitive context.

The cognitive context is the project knowledge space used by humans and agents when maintaining the project.

Detailed ADSM validation and methodology rules are intentionally kept out of this installed template baseline.

## Entry Points

- Read `AGENTS.md` for cognitive-context structure and governance rules.
- Use skill `adsm-ctx` when you need ADSM validation, evolution, or methodology guidance.
- Read `docs/filesystem.md` for the top-level repository map.
- Read `docs/` for declarative project documentation.
- Read `agent/` only when working with repository-local agent operations or workflow assets.

## Boundary

This directory defines project knowledge and agent-operational context.

It does not replace product source code, runtime configuration, deployment secrets, or generated build artifacts.

## Project Orientation

Start with [agent orientation](docs/ai-intro.md) and the [repository map](docs/filesystem.md).
Read product → architecture → environment → code. [Verification](docs/verification/overview.md) defines evidence requirements across those levels.

The current package exposes a portable Wire service for bounded strict JSON, message encoding, signing, verification and correlation. Runtime components own trust, authorization and replay decisions; assembled Gate/Office/Desk conformance is not established by library checks. Historical S6.2 evidence describes retired Raw, Codec and Rules interfaces and does not describe the current public surface. The upstream PDE skill owns network semantics; package scope is recorded in [product overview](docs/product/overview.md).

`ctx/` currently belongs to this working tree; no separate context repository has been initialized. There are no semantic skins or project-specific agent profiles.
