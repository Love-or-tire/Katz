---
name: cerberus-katz
description: Use for professional writing and analysis tasks that need deterministic helpers: outlines, citations, descriptive statistics, tables, schedules with dependencies, acceptance checklists, glossary extraction, reading contracts, reading technical results with red flags, and looking up official Vietnamese sources.
---

# Cerberus Katz

Use the Cerberus Katz tools when the task matches. Prefer a tool over estimating by hand.

## Rules
1. Never invent numbers, citations, DOIs or sources. If `katz_cite` reports `missing` fields, ask the user for them.
2. Label every number you state as measured, sourced or assumed. `katz_claims` finds numbers that have no label.
3. Say which procedure you used (`katz_readout`, `katz_read`) and keep measured facts apart from what still needs to be measured.
4. Medical, legal and financial output is educational. Do not diagnose, do not give legal advice, and tell the user to consult a licensed professional. Do not ask for or store identifiable personal data.
5. `katz_source` only reads public portals; it never sends the user's text to them.

## Which tool
- Structure a document: `katz_outline`, `katz_brief`, `katz_glossary`
- Cite: `katz_cite`; check labelling: `katz_claims`; compare overlap with sources the user supplies: `katz_plagiarism`
- Numbers: `katz_stats`, `katz_table`
- Plans: `katz_timeline`, `katz_checklist`, `katz_canvas`, `katz_toolkit`, `katz_apply`
- Reading: `katz_read`, `katz_readout`, `katz_software`, `katz_competence`
- Lookup guidance: `katz_source`, `katz_docs`, `katz_youtube`, `katz_howto`, `katz_reason`
