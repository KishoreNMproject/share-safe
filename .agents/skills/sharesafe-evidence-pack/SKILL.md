---
name: sharesafe-evidence-pack
description: Maintain ShareSafe's challenge Evidence Pack during lifecycle checkpoints, implementation, verification, and release. Use whenever project work produces decisions, artifacts, commands, tests, or demo evidence.
---

# ShareSafe Evidence Pack

Maintain the index, lifecycle ledger, prompt/decision log, verification log, and Explain notes in `docs/evidence-pack/`. Read the index before editing.

## Recording Rules

- Keep the pack explicitly incomplete until a runnable release/live demo and all required challenge evidence exist.
- Use the owner-confirmed eight lifecycle stage names verbatim: Understand, Plan, Set up, Build, Test, Debug, Review, Ship. Record the named source (`Day One on a Legacy Codebase.pdf`) and whether the file itself is available; do not imply it was inspected if it was not.
- Keep the lifecycle stages distinct from the five checkpoints: CP1 Explain, CP2 Diagram, CP3 Test, CP4 Fix, CP5 Pull Request.
- For each prompt, record its date when known, a concise prompt summary (say when it is a summary rather than a verbatim transcript), and its purpose.
- Record model and reasoning effort only when exposed in the session. Write “not exposed” when unavailable; never infer values from task content or output quality.
- Separate owner decisions/approvals from agent choices, assumptions, and proposals. Cite relevant paths and commit hashes.
- Log commands as actually run, with actual outcomes, counts, failures, retries, and limitations. Do not convert a plan into evidence or claim completion based on a report that was not inspected.
- Note whether artifacts are committed, ignored/generated, or only present in conversation history. Do not copy scanned content, secrets, credentials, or real personal information into evidence.

Update evidence in the same work session as the checkpoint or verification it describes. Do not commit when the active task prohibits commits.
