# Lifecycle Progress and Evidence Ledger

The owner-confirmed lifecycle names and order are from the GFG x OpenAI workshop recap, `Day One on a Legacy Codebase.pdf`. The PDF itself is not present in this repository; names below were supplied by the owner. A lifecycle stage is not marked complete solely because a related document exists.

| # | Lifecycle stage | Evidence and observed progress | Status |
| --- | --- | --- | --- |
| 1 | Understand | `docs/requirements.md` records MVP scope and owner decisions; no formal stage rubric is available here. | Evidence recorded; completion not asserted. |
| 2 | Plan | `docs/architecture.md`, `docs/security-and-privacy.md`, `docs/architecture.svg`, and `txt-scan-explain.md` document planned design. | Evidence recorded; completion not asserted. |
| 3 | Set up | `pom.xml`, Java shell, localhost configuration, and four passing shell tests; bootstrap commit `f1d9d89`. | Shell setup evidenced; whole stage not asserted complete. |
| 4 | Build | CP4 implements bounded synchronous `.txt` scanning and five deterministic finding categories. | API slice built; overall stage not asserted complete. |
| 5 | Test | CP3's 9 tests and 7 CP4 tests cover the scan contract. Focused scan tests: 16 passed; full suite: 20 passed; package build passed. | CP4 API tests verified; overall stage not asserted complete. |
| 6 | Debug | The 5 MiB test exposed excessive backtracking in the first email pattern; replaced with an `@`-anchored bounded parser. Additional result-count and context bounds were added. | Corrected and retested. |
| 7 | Review | Review checked decoding, BOM, Unicode offsets/columns, bounded reads, safe errors/context, local binding, original preservation, and unchanged dependencies. | CP4 source/docs review completed; project-wide review remains open. |
| 8 | Ship | No scan release, browser scan UI, sanitized-file demo, or final runnable feature evidence exists. | Not started. |

## Workshop checkpoints (separate from lifecycle stages)

| Checkpoint | Progress | Evidence |
| --- | --- | --- |
| CP1 Explain | Complete as an explanation artifact | `txt-scan-explain.md`; no scan behavior implemented there. |
| CP2 Diagram | Complete as a diagram artifact | `docs/architecture.svg`, aligned to `docs/architecture.md`. |
| CP3 Test | Complete | `TxtScanContractTest.java`; 9 tests were added before implementation and failed on the absent route. |
| CP4 Fix | Complete | Endpoint, validation, five detection rules, 7 additional tests, docs, offline test/package verification, and localhost smoke check; no redaction. |
| CP5 Pull Request | Not started | No PR or remote repository action. |

## Project evidence

Product definition, diagram, and shell are in commit `f1d9d89`. CP3 tests and evidence are in commit `69218f7`; the CP3 commit-reference update is `a0c2604`. CP4 implementation is in `405ee92`; this CP4 commit-reference update is recorded separately. The Evidence Pack remains incomplete: no browser scan/review UI, redaction flow, release, or final demo is evidenced.
