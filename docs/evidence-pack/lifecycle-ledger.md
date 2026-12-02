# Lifecycle Progress and Evidence Ledger

The owner-confirmed lifecycle names and order are from the GFG x OpenAI workshop recap, `Day One on a Legacy Codebase.pdf`. The PDF itself is not present in this repository; names below were supplied by the owner. A lifecycle stage is not marked complete solely because a related document exists.

| # | Lifecycle stage | Evidence and observed progress | Status |
| --- | --- | --- | --- |
| 1 | Understand | `docs/requirements.md` records MVP scope and owner decisions; no formal stage rubric is available here. | Evidence recorded; completion not asserted. |
| 2 | Plan | `docs/architecture.md`, `docs/security-and-privacy.md`, `docs/architecture.svg`, and `txt-scan-explain.md` document planned design. | Evidence recorded; completion not asserted. |
| 3 | Set up | `pom.xml`, Java shell, localhost configuration, and four passing shell tests; bootstrap commit `f1d9d89`. | Shell setup evidenced; whole stage not asserted complete. |
| 4 | Build | Application shell exists. The `.txt` scan feature is not implemented. | In progress. |
| 5 | Test | Existing shell suite: 4 passed. CP3 adds 9 scan contract tests; all fail at the absent route (404). | In progress; CP3 test-first artifact recorded. |
| 6 | Debug | Environment/test harness issues during CP3 were corrected; feature behavior has not been debugged because it is not implemented. | Partial evidence only. |
| 7 | Review | No implementation review or release review for the scanning slice has occurred. | Not started. |
| 8 | Ship | No scan release, sanitized-file demo, or final runnable feature evidence exists. | Not started. |

## Workshop checkpoints (separate from lifecycle stages)

| Checkpoint | Progress | Evidence |
| --- | --- | --- |
| CP1 Explain | Complete as an explanation artifact | `txt-scan-explain.md`; no scan behavior implemented there. |
| CP2 Diagram | Complete as a diagram artifact | `docs/architecture.svg`, aligned to `docs/architecture.md`. |
| CP3 Test | Current checkpoint | `src/test/java/com/sharesafe/scan/TxtScanContractTest.java`; 9 intended contract tests currently fail because `/api/scans` is absent. |
| CP4 Fix | Recommended next | Implement only the agreed contract needed by the tests, test-first; no redaction. |
| CP5 Pull Request | Not started | No PR or remote repository action. |

## Project evidence

Product definition, diagram, and shell are in commit `f1d9d89`. CP3 tests and evidence are in commit `69218f7`. The Evidence Pack remains incomplete: no scanning implementation, redaction flow, release, or live feature demo is evidenced.
