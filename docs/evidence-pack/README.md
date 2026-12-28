# ShareSafe Codex Evidence Pack

**Status: incomplete.** Ship preparation is documented, but no GitHub Release has been published and final Ship evidence is not complete. The multi-format and folder implementation is committed as `7d45728` (`Expand scanning to text formats and folders`). The prior session recorded 39 Node tests, 31 JUnit tests, Maven package verification, and synthetic localhost smoke checks as passed; those remain historical summaries. A fresh run on 2026-12-04 is recorded in the [verification log](verification.md#fresh-verification-run-2026-12-04). Raw output from the earlier session was not retained. Sanitized verification outputs are committed; two raw Maven stderr captures remain local-only, untracked, and explicitly ignored. Codex has not performed a graphical browser walkthrough; the owner's product-validation report is kept separately in `docs/product-validation/`. Symlink exclusion is not enforced or verified. [CP5 Pull Request #1](https://github.com/KishoreNMproject/share-safe/pull/1) was merged into `main` as `b5ece1a`; lifecycle Ship and retained live-demo evidence remain incomplete.

## Contents

- [Lifecycle ledger](lifecycle-ledger.md) — the eight owner-confirmed lifecycle stages and a separate five-checkpoint ledger.
- [Prompt and decision log](prompt-and-decisions.md) — prompt summaries, observable model information, approvals, and choices.
- [Verification log](verification.md) — commands, results, failures, corrections, and artifact provenance.
- [Synthetic local demo](release-demo.md) — repeatable manual walkthrough and original-file hash check.
- [Multi-format folder demo](multi-format-demo.md) — synthetic nested-folder walkthrough and original hash comparison.
- [Synthetic fixture](synthetic-demo.txt) — fake email and credential values for local review only.
- [`.txt` scanning Explain checkpoint](txt-scan-explain.md) — current module map, proposed slice boundary, risks, and next checkpoint recommendation.
- [Multi-format/folder Explain checkpoint](multi-format-folder-explain.md) — format strategy, batch boundaries, limits, and symlink limitation.
- [Local TXT scanning API](../txt-scanning.md) — implemented request/response contract and current limitations.
- [Project README](../../README.md) — setup, browser workflow, API, and current status for new developers.
- [Release notes and package materials](../release/RELEASE_NOTES_v1.0.0.md) — versioned candidate notes, installation, limitations, and third-party notices.

## Current State

- Implementation commit `7d45728` adds an explicit 18-extension registry, JSON/XML validation, response filename/format identity, sequential nested-folder batching, browser-side 100-file/25-MiB/1,000-finding limits, per-file review/redaction, separate downloads, and cancellation/reset. No app dependencies were added.
- The browser receives relative paths from the native folder picker. It rejects traversal-shaped paths and never sends paths to the server, but File objects lack portable symlink metadata. Symlink exclusion is not independently guaranteed and folder-picker behavior remains unverified; see `multi-format-demo.md`.
- The CP4 folder-safety follow-up, committed as `b68a60e`, displays this limitation beside folder selection and adds a focused UI test. The warning does not detect or block symlinks; Codex has not verified folder-picker link behavior graphically.
- New synthetic format fixtures are under `src/test/resources/fixtures/formats/`; a nested mixed-format tree is under `src/test/resources/fixtures/folder/`.
- Branch: `main`; the expansion commit's parent was `416e9e6`. The implementation is committed locally; no push, deployment, or pull request is recorded for this expansion.
- Latest pre-expansion review commit: `8100dd4` (release-readiness fixes, tests, synthetic demo procedure, and Evidence Pack updates). Earlier browser workflow commits: `7d0415d` (implementation), `8b5f48c` (evidence), and `2f0ecce` (final evidence references). Earlier scan/review commits are recorded below and in the lifecycle ledger.
- Application: Java 21 / Spring Boot 3.5.7 / Maven; browser supports explicit multi-format file/folder selection, per-file review, selected redaction, and separate downloads; `POST /api/scans` remains the only content-processing API.
- Lifecycle stages: **Understand, Plan, Set up, Build, Test, Debug, Review, Ship**, in that order. The owner supplied these from the workshop recap for `Day One on a Legacy Codebase.pdf`; the PDF itself was not found in the repository. These are distinct from checkpoints CP1 Explain, CP2 Diagram, CP3 Test, CP4 Fix, CP5 Pull Request.
- CP3 Test: completed and locally committed; its nine new contract tests were initially red because the endpoint did not exist.
- CP4 Fix: endpoint and documented detection rules implemented; focused/full tests (16/16 and 20/20), offline package build, and localhost smoke check passed.
- The fresh 2026-12-04 automated and localhost verification is recorded in [verification.md](verification.md#fresh-verification-run-2026-12-04). Codex graphical-browser verification and independent symlink exclusion remain outstanding.
- Final public release evidence: **not available yet**. The tagged CI artifact is retained locally and verified by checksum; publication remains owner-gated. A versioned candidate ZIP has been generated and locally smoke-tested; the public release gate and final demo evidence remain outstanding.
- Implementation and its verification are recorded; release activities remain incomplete. Product-owner validation is maintained separately from this Codex Evidence Pack. Lifecycle stage Ship is not complete.
- The 2026-12-10 Ship preparation is in progress. The package, action workflow, license inventory, and final test evidence are recorded in `verification.md`; public release and Ship completion remain owner-gated.
- Final release hardening is recorded in `verification.md`: license scope/notices and versioned source materials were added; local repeat builds match, but local and CI ZIP bytes differ in the executable JAR container. CI run `48539816179` succeeded on `24543a1`. At that checkpoint, no tag or public release had been created; qualified legal review remained outstanding.
- The 2026-12-10 owner-selected license routes are recorded in `prompt-and-decisions.md` and `verification.md`: ShareSafe-authored work remains MIT, Logback distribution uses EPL 1.0, and Jakarta Annotations distribution uses EPL 2.0; upstream alternatives remain included. The regenerated local candidate's 67-entry package and checksum were verified. At that checkpoint, no tag or public release had been created; qualified legal review remained outstanding.
- Recorded Ship status (2026-12-10): owner-approved annotated tag `v1.0.0` points to `845db1eebbd26541526ffd945c101264833c9d81`. Tag-triggered CI run [48554269550](https://github.com/KishoreNMproject/share-safe/actions/runs/48554269550) succeeded; its 67-entry ZIP and sidecar were downloaded and checked. See `verification.md`. Owner Java 21 clean-environment validation and release publication remain pending; qualified licensing questions, historical privacy disclosure, and the symlink limitation remain open.

Codex did not perform a graphical browser walkthrough in this environment. The available browser/app inventory was empty, and Node browser automation packages were not installed. The owner-reported product walkthrough is documented separately and is not used as Codex verification; see the manual demo procedure for repeatable checks.

Update this pack at each checkpoint. Keep planned work, observed work, and completed evidence distinct.


## Release preparation update (2026-12-28)

A release description draft is in [GITHUB_RELEASE_v1.0.0.md](../release/GITHUB_RELEASE_v1.0.0.md). This session verified the local tag resolution and retained ZIP checksum, the initial GitHub lookup failed at DNS, then the documentation commit was pushed successfully and remote `main` was confirmed at `533014a25c63755c6f373d6a50f7d682410ebc4c`. A read-only release lookup returned not found; later GitHub API requests for repository visibility and the old run failed to connect. The successful tag-triggered CI run and prior artifact-content verification remain recorded evidence, not fresh CI observations. Owner-reported graphical validation remains in docs/product-validation/; Clear/reset was reported unverified, and the machine was not established as a clean environment. Historical privacy exposure and unenforced symlink exclusion remain disclosed. Qualified legal review is still unresolved. Ship remains in progress, not complete.
