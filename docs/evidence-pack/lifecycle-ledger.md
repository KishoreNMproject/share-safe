# Lifecycle Progress and Evidence Ledger

The owner-confirmed lifecycle names and order are from the GFG x OpenAI workshop recap, `Day One on a Legacy Codebase.pdf`. The PDF itself is not present in this repository; names below were supplied by the owner. A lifecycle stage is not marked complete solely because a related document exists.

| # | Lifecycle stage | Evidence and observed progress | Status |
| --- | --- | --- | --- |
| 1 | Understand | `docs/requirements.md` records MVP scope and owner decisions; no formal stage rubric is available here. | Evidence recorded; completion not asserted. |
| 2 | Plan | `docs/architecture.md`, `docs/security-and-privacy.md`, `docs/architecture.svg`, and `txt-scan-explain.md` document planned design. | Evidence recorded; completion not asserted. |
| 3 | Set up | `pom.xml`, Java shell, localhost configuration, and four passing shell tests; bootstrap commit `f1d9d89`. | Shell setup evidenced; whole stage not asserted complete. |
| 4 | Build | CP4 implements bounded synchronous `.txt` scanning and five deterministic finding categories. The browser workflow adds file selection, explicit scan, findings review/selection, local redaction, separate download, and reset. | Complete for the current browser workflow. |
| 5 | Test | CP3's 9 tests, 7 CP4 tests, and later scan regression cover the API. Node tests cover workflow logic and actual app.js event flow. Current results: 16 Node tests, 22 JUnit tests; clean-output offline package passed. | Complete for current implementation; detailed commands are in `verification.md`. |
| 6 | Debug | Historical CP4 email-rule backtracking issue was fixed. Browser review corrected loading-state timing and preserved line breaks inside selected multiline spans. | Current focused and full tests pass. |
| 7 | Review | Reviewed the browser state flow, UTF-16 redaction, overlap handling, DOM text rendering, local-only boundary, localhost runtime, documentation, and updated diagram. | Complete for current browser workflow. Native graphical QA could not run because the computer-use bridge was unavailable; fake-DOM and HTTP tests were used instead. |
| 8 | Ship | No formal release or retained live-demo evidence exists. | Not started. |

## Workshop checkpoints (separate from lifecycle stages)

| Checkpoint | Progress | Evidence |
| --- | --- | --- |
| CP1 Explain | Complete as an explanation artifact | `txt-scan-explain.md`; no scan behavior implemented there. |
| CP2 Diagram | Complete as a diagram artifact | `docs/architecture.svg`, aligned to `docs/architecture.md`. |
| CP3 Test | Complete | `TxtScanContractTest.java`; 9 tests were added before implementation and failed on the absent route. |
| CP4 Fix | Complete | Endpoint, validation, five detection rules, 7 additional tests, docs, offline test/package verification, and localhost smoke check; no redaction. |
| CP5 Pull Request | Not started | No PR or remote repository action. |

The lifecycle stage **Review** is distinct from CP5. Review is complete for the current browser workflow; CP5 remains not started.

## Project evidence

Product definition, diagram, and shell are in commit `f1d9d89`. CP3 tests and evidence are in commit `69218f7`; the CP3 commit-reference update is `a0c2604`. CP4 implementation is in `405ee92`, followed by the CP4 evidence update `b266b54`. Review, README, and evidence updates are in `862b9ac`, with its evidence reference in `dcf6b47`. The browser workflow is in `7d0415d`; its final evidence reference will be recorded in a small follow-up documentation commit. The Evidence Pack remains incomplete until release/demo evidence is available.
