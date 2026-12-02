---
name: sharesafe-sdlc-checkpoints
description: Enforce ShareSafe's GFG workshop lifecycle gates before feature work. Use when planning a feature, entering a named checkpoint, or deciding whether implementation may begin.
---

# ShareSafe SDLC Checkpoints

Read the repository `AGENTS.md` and `docs/evidence-pack/README.md` before checkpoint work.

## Workflow

- Use the owner-confirmed eight lifecycle stages, in order: Understand, Plan, Set up, Build, Test, Debug, Review, Ship. The owner identifies the source as `Day One on a Legacy Codebase.pdf`; the PDF is not present in the repository, so record that provenance accurately.
- Keep lifecycle stages distinct from the workshop checkpoints: CP1 Explain, CP2 Diagram, CP3 Test, CP4 Fix, CP5 Pull Request. Do not treat them as interchangeable sequences.
- Establish the requested checkpoint and its deliverable. Complete only work allowed at that checkpoint. In particular, an Explain checkpoint produces an explanation and recommendation; it does not authorize implementation.
- Before implementation, verify the preceding checkpoint deliverables and any required owner decisions. If the sequence or gate is unknown, stop before code and state exactly what needs confirmation.
- Keep a feature's scope small and its checkpoint evidence traceable to prompts, decisions, changed artifacts, commands, results, and commits. Distinguish observed work from planned work.
- Update the lifecycle ledger based on observed artifacts and outcomes; a related document alone does not make a lifecycle stage complete.

## ShareSafe Boundaries

Follow `.txt`-only scope for the first scanning slice, localhost-only processing, no external transmission, and preservation of originals. Do not bypass test-first or owner approval gates to reach a demo faster. The active user request may expressly stop before a commit; otherwise follow the current repository commit instruction.
