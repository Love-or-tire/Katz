# Cerberus Katz

Deterministic, auditable tools for AI assistants: outlines, citations, descriptive statistics, Markdown tables, schedules with dependencies, acceptance checklists, glossary extraction, document reading, reading procedures for technical results, and a library of 23 official Vietnamese public sources. Vietnamese-first content; English tool descriptions.

This is the marketplace edition of [Love-or-tire/cerberus](https://github.com/Love-or-tire/cerberus). It contains only the tools listed below. The full project (style tooling, redteam utilities, multi-model council, local learning journal) lives on the `main` branch and is not part of this package.

## What it does

| Area | Tools |
| --- | --- |
| Writing | `katz_outline`, `katz_cite`, `katz_brief`, `katz_glossary`, `katz_claims`, `katz_plagiarism` |
| Numbers | `katz_stats`, `katz_table` |
| Planning | `katz_timeline`, `katz_checklist`, `katz_canvas`, `katz_toolkit`, `katz_apply` |
| Reading | `katz_read`, `katz_readout`, `katz_software`, `katz_competence` |
| Lookup | `katz_source`, `katz_docs`, `katz_youtube`, `katz_howto`, `katz_reason` |
| Utility | `katz_prompt_lint`, `katz_status` |

Every tool declares `readOnlyHint`, `destructiveHint` and `openWorldHint`. All tools are read-only except `katz_source` (it can refresh a local cache of public pages).

## What it runs and what it connects to

- Local (Claude, Antigravity): `node mcp.js` over stdio. Pure Node.js built-ins, no dependencies, no install step, no package launcher.
- Hosted (ChatGPT): the same server over HTTPS (`mcp-http.js`), stateless apart from the public-page cache.
- **Network:** only `katz_source` with `action: "refresh"` makes outbound HTTPS GET requests, and only to the public portals listed in `knowledge/official-sources.json` (also declared under `network.hosts` in `plugin.json`). Your text is never sent to them.
- **Disk:** the optional cache of public pages is written under `KATZ_DATA_DIR` (the plugin data directory). Nothing else is written.
- **No credentials:** the plugin asks for no API key, token or password.
- **No telemetry, no analytics, no cloud sync.**

## Data handling

See [PRIVACY.md](./PRIVACY.md), [TERMS.md](./TERMS.md) and [SUPPORT.md](./SUPPORT.md).

## Limits

Educational and informational. The reading procedures are checklists, not diagnoses; nothing here is legal, medical or financial advice. Do not paste identifiable personal, health or payment data.

## License

MIT. See [LICENSE](./LICENSE).
