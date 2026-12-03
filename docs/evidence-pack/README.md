# ShareSafe Codex Evidence Pack

**Status: incomplete.** This pack records observed project work for the GFG x OpenAI workshop. ShareSafe now has a localhost `.txt` scan API and a browser workflow for findings review, selected redaction, and separate sanitized downloads. A final release and retained live-demo evidence have not been completed.

## Contents

- [Lifecycle ledger](lifecycle-ledger.md) — the eight owner-confirmed lifecycle stages and a separate five-checkpoint ledger.
- [Prompt and decision log](prompt-and-decisions.md) — prompt summaries, observable model information, approvals, and choices.
- [Verification log](verification.md) — commands, results, failures, corrections, and artifact provenance.
- [Synthetic local demo](release-demo.md) — repeatable manual walkthrough and original-file hash check.
- [Synthetic fixture](synthetic-demo.txt) — fake email and credential values for local review only.
- [`.txt` scanning Explain checkpoint](txt-scan-explain.md) — current module map, proposed slice boundary, risks, and next checkpoint recommendation.
- [Local TXT scanning API](../txt-scanning.md) — implemented request/response contract and current limitations.
- [Project README](../../README.md) — setup, browser workflow, API, and current status for new developers.

## Current State

- Branch: `main`; the working tree was clean at the start of this release-readiness review. The review changes are committed locally.
- Latest implementation/review commit: `8100dd4` (release-readiness fixes, tests, synthetic demo procedure, and Evidence Pack updates). Earlier browser workflow commits: `7d0415d` (implementation), `8b5f48c` (evidence), and `2f0ecce` (final evidence references). Earlier scan/review commits are recorded below and in the lifecycle ledger.
- Application: Java 21 / Spring Boot 3.5.7 / Maven; browser file selection and scan, findings review, explicit selection, browser-memory redaction, and separate sanitized download; `POST /api/scans` remains the only content-processing API.
- Lifecycle stages: **Understand, Plan, Set up, Build, Test, Debug, Review, Ship**, in that order. The owner supplied these from the workshop recap for `Day One on a Legacy Codebase.pdf`; the PDF itself was not found in the repository. These are distinct from checkpoints CP1 Explain, CP2 Diagram, CP3 Test, CP4 Fix, CP5 Pull Request.
- CP3 Test: completed and locally committed; its nine new contract tests were initially red because the endpoint did not exist.
- CP4 Fix: endpoint and documented detection rules implemented; focused/full tests (16/16 and 20/20), offline package build, and localhost smoke check passed.
- Build, Test, Debug, and Review lifecycle work is complete for the current tree; 25 Node tests and 22 JUnit tests pass, and clean package/runtime checks are recorded in `verification.md`.
- Final runnable release/live demo evidence: **not available yet**. The feature is intended for a local runnable app; final release/demo evidence remains outstanding.
- Release readiness: **Ready with limitations** for the current MVP; graphical browser verification and owner-run manual demo remain outstanding. Lifecycle stage Ship is not complete.

Graphical browser verification was not performed in this environment. The available browser/app inventory was empty, and Node browser automation packages were not installed; see the manual demo procedure.

Update this pack at each checkpoint. Keep planned work, observed work, and completed evidence distinct.
