# Lifecycle Progress and Evidence Ledger

The owner-confirmed lifecycle names and order are from the GFG x OpenAI workshop recap, `Day One on a Legacy Codebase.pdf`. The PDF itself is not present in this repository; names below were supplied by the owner. A lifecycle stage is not marked complete solely because a related document exists.

| # | Lifecycle stage | Evidence and observed progress | Status |
| --- | --- | --- | --- |
| 1 | Understand | `docs/requirements.md` records MVP scope and owner decisions; no formal stage rubric is available here. | Evidence recorded; completion not asserted. |
| 2 | Plan | `docs/architecture.md`, `docs/security-and-privacy.md`, `docs/architecture.svg`, and `txt-scan-explain.md` document planned design. | Evidence recorded; completion not asserted. |
| 3 | Set up | `pom.xml`, Java shell, localhost configuration, and four passing shell tests; bootstrap commit `f1d9d89`. | Shell setup evidenced; whole stage not asserted complete. |
| 4 | Build | CP4 implements bounded synchronous `.txt` scanning and five deterministic finding categories. The browser workflow adds file selection, explicit scan, findings review/selection, local redaction, separate download, and reset. | Complete for the current browser workflow. |
| 5 | Test | CP3's 9 tests, CP4 API tests, and scan regressions cover the API. Node tests exercise the workflow and app.js event flow. Current review results: 25 Node tests, 22 JUnit tests; clean offline package passed after granting local cache access. | Complete for current implementation; exact commands and a failed sandbox attempt are in `verification.md`. |
| 6 | Debug | Historical CP4 email-rule backtracking issue was fixed. Browser workflow review corrected loading-state timing and preserved line breaks inside selected multiline spans. Release review fixed duplicate finding ID acceptance, stale scan results after reset/file replacement, same-file reselection, and reset being disabled during scans. | Focused and full test suites pass. |
| 7 | Review | Rechecked browser state, finding validation, UTF-16 redaction, overlap handling, DOM text rendering, privacy boundaries, localhost runtime, documentation, and accessibility/responsive source. Added a reproducible synthetic manual demo procedure. | Complete for the current tree. A real graphical walkthrough was not available; no visual browser evidence is claimed. |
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

Product definition, diagram, and shell are in commit `f1d9d89`. CP3 tests and evidence are in commit `69218f7`; the CP3 commit-reference update is `a0c2604`. CP4 implementation is in `405ee92`, followed by the CP4 evidence update `b266b54`. Review, README, and evidence updates are in `862b9ac`, with its evidence reference in `dcf6b47`. The browser workflow is in `7d0415d`, and its Evidence Pack reference was recorded in follow-up commit `8b5f48c`. The Evidence Pack remains incomplete until release/demo evidence is available.

Release-readiness fixes, regression tests, the synthetic walkthrough procedure, and review evidence were committed locally in `8100dd4748f81eaef4fc9831930174d88f4ada73`. No remote action was taken.
