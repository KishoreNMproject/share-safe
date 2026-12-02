# ShareSafe Codex Evidence Pack

**Status: incomplete.** This pack records observed project work for the GFG x OpenAI workshop. ShareSafe now has a localhost `.txt` scan API and deterministic findings; the browser scan/review UI, redaction, final release, and demo have not been completed.

## Contents

- [Lifecycle ledger](lifecycle-ledger.md) — the eight owner-confirmed lifecycle stages and a separate five-checkpoint ledger.
- [Prompt and decision log](prompt-and-decisions.md) — prompt summaries, observable model information, approvals, and choices.
- [Verification log](verification.md) — commands, results, failures, corrections, and artifact provenance.
- [`.txt` scanning Explain checkpoint](txt-scan-explain.md) — current module map, proposed slice boundary, risks, and next checkpoint recommendation.
- [Local TXT scanning API](../txt-scanning.md) — implemented request/response contract and current limitations.
- [Project README](../../README.md) — setup, local run, API, and current status for new developers.

## Current State

- Branch: `main`; the working tree was clean before this CP3 task. CP3 artifacts are recorded in this pack and the local Git history.
- Latest implementation commit: `405ee92` (CP4); CP3 test commit `69218f7`; bootstrap commit `f1d9d89`. Review fixes/README and their evidence are pending this task's local commit.
- Application: Java 21 / Spring Boot 3.5.7 / Maven, local web UI/status route, and `POST /api/scans` with deterministic findings. The UI does not yet submit scans; redaction is not implemented.
- Lifecycle stages: **Understand, Plan, Set up, Build, Test, Debug, Review, Ship**, in that order. The owner supplied these from the workshop recap for `Day One on a Legacy Codebase.pdf`; the PDF itself was not found in the repository. These are distinct from checkpoints CP1 Explain, CP2 Diagram, CP3 Test, CP4 Fix, CP5 Pull Request.
- CP3 Test: completed and locally committed; its nine new contract tests were initially red because the endpoint did not exist.
- CP4 Fix: endpoint and documented detection rules implemented; focused/full tests (16/16 and 20/20), offline package build, and localhost smoke check passed. No scan UI, retention, redaction, release, or final demo is included.
- Review lifecycle stage: README and security documentation reviewed; wildcard content-type and stale home-page capability text were fixed, with regression coverage. Final verification is recorded after the task commits.
- Final runnable release/live demo evidence: **not available**. CP4 has a local API smoke check; it is not a browser scan/review or sanitized-download demo.

Update this pack at each checkpoint. Keep planned work, observed work, and completed evidence distinct.
