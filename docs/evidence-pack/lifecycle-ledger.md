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
| 8 | Ship | The owner-approved `v1.0.0` tag triggered successful CI. On 2026-12-28 the public release and both assets were published; the public ZIP was downloaded and its SHA-256 verified against the authoritative CI digest. | Complete for public distribution. Clean-environment validation and Clear/reset remain disclosed as unverified. |

## Workshop checkpoints (separate from lifecycle stages)

| Checkpoint | Progress | Evidence |
| --- | --- | --- |
| CP1 Explain | Complete as an explanation artifact | `txt-scan-explain.md`; no scan behavior implemented there. |
| CP2 Diagram | Complete as a diagram artifact | `docs/architecture.svg`, aligned to `docs/architecture.md`. |
| CP3 Test | Complete | `TxtScanContractTest.java`; 9 tests were added before implementation and failed on the absent route. |
| CP4 Fix | Complete | Endpoint, validation, five detection rules, 7 additional tests, docs, offline test/package verification, and localhost smoke check; no redaction. |
| CP5 Pull Request | Complete | PR #1 was merged into `main`; see the CP5 review/merge evidence below. |

The lifecycle stage **Review** is distinct from CP5. Review is complete for the current browser workflow; CP5 Pull Request #1 is complete and merged. Ship completed the public distribution step on 2026-12-28; recorded validation limitations remain.

## Project evidence

Product definition, diagram, and shell are in commit `f1d9d89`. CP3 tests and evidence are in commit `69218f7`; the CP3 commit-reference update is `a0c2604`. CP4 implementation is in `405ee92`, followed by the CP4 evidence update `b266b54`. Review, README, and evidence updates are in `862b9ac`, with its evidence reference in `dcf6b47`. The browser workflow is in `7d0415d`, and its Evidence Pack reference was recorded in follow-up commit `8b5f48c`. The Evidence Pack remains incomplete until release/demo evidence is available.

Release-readiness fixes, regression tests, the synthetic walkthrough procedure, and review evidence were committed locally in `8100dd4748f81eaef4fc9831930174d88f4ada73`. No remote action was taken.

## Multi-format and Folder Expansion (2026-12-03)

This entry records the expansion separately from the historical `.txt`/Review milestone above. Its prompt and stage chronology are recorded project history; the original session transcript and raw verification outputs are not retained in this repository. The recorded history says CP1 Explain, CP2 Diagram, and CP3 Test artifacts preceded implementation, which then proceeded as CP4 Fix. The implementation is present in commit `7d45728`. Stage statuses below reflect that project record and artifact inspection, not an independent replay of historical commands. No stage is marked complete merely because documentation exists.

The prior-session test counts below remain historical records. Fresh automated tests, packaging, and localhost smoke checks were run on 2026-12-04 and are documented in [verification.md](verification.md#fresh-verification-run-2026-12-04), with captured outputs under `docs/evidence-pack/verification-runs/2026-12-04_1442/`. This verification update does not change the recorded lifecycle status: graphical browser walkthrough and symlink exclusion remain unverified, Ship is not started, and CP5 remains not started.

The 2026-12-04 CP4 folder-safety follow-up, committed as `b68a60e`, adds an explicit UI warning and a focused test; its red/green test-first run and full checks are recorded in [verification.md](verification.md#cp4-folder-safety-ui-follow-up-2026-12-04). This does not establish symlink detection/exclusion, complete graphical review, or advance lifecycle Ship/CP5.

| Lifecycle stage | Evidence for this expansion | Status |
| --- | --- | --- |
| Understand | Existing source, contracts, limitations, and prior Evidence Pack inspected; scope covers explicit formats, folder selection, independent findings/redaction, and local-only processing. | Complete for this task scope. |
| Plan | `multi-format-folder-explain.md`, updated `architecture.md` and `architecture.svg`; format, response, limits, path handling, and symlink limitation recorded. | Complete. |
| Set up | Existing Java/Maven/Jackson/JDK XML and Node built-in test runner retained; no dependencies added; synthetic fixtures created. | Complete. |
| Build | Registry, JSON/XML validation, Unicode filename identity, metadata, sequential batch controller, UI, limits, per-file redaction/download, cancellation/reset implemented. | Implemented; browser-managed symlink exclusion remains a known gap. |
| Test | New API, concurrency, batch, and UI contract/regression coverage; the prior session records 39 Node tests and 31 JUnit tests passing. | Recorded automated verification; graphical browser and symlink behavior unverified. |
| Debug | Initial failing contract runs exposed test fixture span mistakes, stale shell assertions, UI test timing assumptions, and lossy Unicode API filename identity; corrected and rerun. | Complete for reproduced issues. |
| Review | The prior session records review of source/docs/security path boundary, diagram XML validation, synthetic loopback runtime/API, package, and diff/whitespace checks. Symlink limitation is documented; no graphical browser was available. | Recorded complete for this review scope, with symlink enforcement and graphical verification outstanding. |
| Ship | No public release, deployment, PR, or live demo is performed in this task. | Not started. |

### Checkpoints (not lifecycle stages)

| Checkpoint | Status | Evidence |
| --- | --- | --- |
| CP1 Explain | Complete | `multi-format-folder-explain.md` |
| CP2 Diagram | Complete | `architecture.svg` updated to match `architecture.md` |
| CP3 Test | Complete | Java format/API/concurrency tests and Node batch/UI tests added before feature implementation; baseline failures recorded in verification. |
| CP4 Fix | Complete after full verification and commit | Backend allowlist/validation, Unicode filename metadata, and browser batch workflow. |
| CP5 Pull Request | Not started | No PR opened. |

Lifecycle Review and Ship are not being claimed complete for this expansion. CP5 remains separate and not started.

## CP5 Pull Request Preparation (2026-12-10)

This preparation follows the repository's CP5 Pull Request checkpoint. The accepted lifecycle names remain Understand, Plan, Set up, Build, Test, Debug, Review, Ship. The workshop PDF is not in the repository; no additional lifecycle stage or requirement named “Automate” is inferred. Ship remains distinct from opening a PR and is not complete.

The approved branch `cp5/release-readiness-records` starts from `b0e0b15`. A repeatable API/Node-workflow original-preservation check and separate owner product-validation note were added; the owner report itself is not Codex Evidence Pack evidence. Folder scanning is documented only for user-selected directories known to contain no symlinks; this is an operational scope constraint, not enforced exclusion. The two raw stderr captures remain excluded.

At preparation time, PR [#1](https://github.com/KishoreNMproject/share-safe/pull/1) was open and mergeable. After review, CP5 status is **complete as a Pull Request checkpoint**: PR #1 was merged into `main` using a merge commit, `b5ece1a8c498f7a9a02e96fa6e11556063dfd61d`. At that point lifecycle Ship had not started.

## Ship Preparation (2026-12-10)

The owner approved MIT for ShareSafe, SHA-pinned GitHub Actions tooling, a public GitHub Release with a manual publication gate, SHA-256 checksums without digital signing, and preservation of Git history with the prior privacy exposure disclosed. This task prepares a versioned `1.0.0` Windows candidate and validation automation; it does not create a tag or publish a release. Product-owner browser validation remains separate from Codex verification. Symlink exclusion remains unenforced, and the historical local-account-path exposure remains disclosed without rewriting history.

Ship remains **in progress and incomplete** until the owner/legal review resolves third-party obligations, the release candidate passes the recorded checks, and the owner authorizes and performs the public release gate with actual artifact/demo evidence.

### Final release hardening follow-up (2026-12-10)

This follow-up improves the release materials and build repeatability. CI produced a successful candidate for implementation commit `24543a1`; local and CI ZIP bytes are not identical because the executable JAR archive bytes differ despite matching expanded entries. It does not complete Ship: qualified legal review and the owner-approved public release gate remain pending. No v1.0.0 tag or GitHub Release is created in this work.

## Ship preparation update (2026-12-28)

The owner requested a public downloadable Windows release as the runnable-deliverable route. The tagged artifact is already retained locally. This session observed that local `main` is clean at `5780c5f9396d2fa5346a5fc249df034db51d6b68`, tag `v1.0.0` resolves to `845db1eebbd26541526ffd945c101264833c9d81`, and the local ZIP hash matches the recorded CI checksum. The initial GitHub lookup failed at DNS; later, the documentation push and remote `main` check succeeded, and a read-only release lookup returned not found. The release draft and owner gate are documented separately. Ship remains in progress; no release or final Ship completion is claimed.

The owner-reported product validation remains separate in `docs/product-validation/assisted-release-validation-2026-12-10.md`. It records original-file hash comparisons and sanitized output verification as passing, while Clear/reset remains unverified. The development PC was not established as a clean Windows environment. Symlink exclusion is not enforced. The workshop PDF `Day One on a Legacy Codebase.pdf` was not found locally; lifecycle names remain owner-confirmed, not independently verified against that PDF.

Follow-up observation for this preparation session: after an initial DNS lookup failure, normal `git push origin main` succeeded and `git ls-remote origin refs/heads/main` confirmed `533014a25c63755c6f373d6a50f7d682410ebc4c`. A read-only `gh release view v1.0.0` returned “release not found.” Later GitHub API queries for repository visibility and the historical run could not connect. No GitHub Release is published based on the available check.

### Public v1.0.0 release (2026-12-28)

The owner conditionally authorized publication after the scoped technical review found no concrete missing license text, notice, or source material in the verified package. Qualified legal review was not performed; no legal advice or certification is claimed. The public [v1.0.0 release](https://github.com/KishoreNMproject/share-safe/releases/tag/v1.0.0) was created from the existing annotated tag. GitHub reported both assets uploaded. The ZIP was downloaded from the release and independently hashed to `a5afd1a693a89ec811688e51078fc15558188ce2d1185f0de8912bfccd0a1186`, matching the sidecar and authoritative CI artifact. Owner-reported product validation stays in `docs/product-validation/`; Clear/reset and clean-environment qualification remain unverified. Symlink exclusion is unenforced. The workshop recap PDF is not present, so the exact stage names remain owner-confirmed.
