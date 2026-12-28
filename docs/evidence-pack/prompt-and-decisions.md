# Prompt and Decision Log

Prompt descriptions below summarize requests as recorded in prior project history; they are not verbatim transcripts. The original session transcript is not retained in this repository, so historical wording, sequence, approvals, and dates are not independently verified by this documentation update. Dates are local project dates where recorded; no missing prompt details are inferred here.

## Prompts

| Date | Prompt / purpose | Resulting evidence |
| --- | --- | --- |
| 2026-11-30 | Read-only initialization request: inspect the empty workspace, tools, versions, and instructions without modifying files. | Inspection result informed initial repository setup; no artifact. |
| 2026-11-30 | Create a concise contributor guide for the new repository. | Initial `AGENTS.md`, later updated for the approved stack/bootstrap and current workflow. |
| 2026-11-30 | Define the MVP product requirements, dependencies, architecture, data flow, threat model, tests, and risks. | `docs/requirements.md`, `docs/architecture.md`, `docs/security-and-privacy.md`. |
| 2026-11-30 | Create the ShareSafe architecture diagram from the approved architecture. | `docs/architecture.svg`. |
| 2026-11-30 | Bootstrap a Java 21 / Spring Boot local application shell with status endpoint, tests, localhost binding, and contributor instructions. | Application shell and docs, commit `f1d9d89`. |
| 2026-12-02 | Inspect current state; establish repository skills and Evidence Pack; perform CP1 Explain; do not implement or commit. | `.agents/skills/` and Evidence Pack; the earlier request explicitly left code/tests unchanged. |
| 2026-12-02 | CP3 Test: establish the `.txt` scan contract with focused tests, correct lifecycle stage names, record evidence, and do not implement. | `TxtScanContractTest.java` and updated Evidence Pack; nine contract tests are expected red at the absent endpoint. |
| 2026-12-02 | CP4 Fix: implement the agreed localhost `.txt` scan API, run detector/contract tests, review security and performance, update docs/evidence, and locally commit. | Scan endpoint, validation, five deterministic finding types, tests, and documentation completed; focused/full tests, package build, localhost smoke check passed; implementation commit `405ee92`. |
| 2026-12-02 | Review lifecycle task: inspect the full project, complete the root README, verify instructions, fix review defects, update evidence, and commit locally without starting CP5. | Review found/fixed wildcard content-type acceptance and stale home-page copy; README and security/privacy accuracy updates completed; tests, commands, API examples, and local runtime verified. Commit references follow after commit. |
| 2026-12-03 | First usable browser workflow request: implement local file selection, scan, finding review, explicit selected redaction, separate download, responsive accessible UI, tests, accurate docs, and local commits. | Current task adds a dependency-free browser workflow around the existing API; no backend API change or dependency was needed. Verification and commits will be recorded after completion. |
| 2026-12-03 | Release Readiness Review: independently audit the current workflow, security/privacy, accessibility, docs, and release evidence; fix reproducible defects, verify actual runtime, prepare a synthetic demo, and do not claim Ship or CP5. | Review fixed malformed finding acceptance, stale in-flight results, reset availability, and same-file reselection. Regression tests, local runtime checks, and a manual demo procedure are recorded. No graphical browser was available. Local commit `8100dd4`; no push. |

## Model and Reasoning Observability

- Agent: Codex, as required by the project owner.
- The exact active model identifier is not exposed in this task context. Do not record a specific GPT model as active.
- Reasoning effort is not exposed. No effort level is claimed.
- Project policy: use GPT models only. This is an instruction, not evidence of a particular runtime model selection.

## Owner Decisions and Approvals

- Owner-approved product direction: localhost development/completion is acceptable; first feature is `.txt` only; preserve originals; do not transmit scanned content; return structured findings for UI display; Codex is primary and GPT models only; follow the workshop checkpoint workflow.
- Previously approved stack: Java 21, Spring Boot, Maven, HTML, CSS, vanilla JavaScript, and JUnit. Spring Boot 3.5.7 was selected for the bootstrap and recorded in `docs/architecture.md`; the earlier architecture text did not itself pin a release.
- Bootstrap dependency set: only the two starter dependencies in `docs/architecture.md`; Maven Central artifact access was approved for missing test/package tooling during bootstrap.
- The earlier preparation task explicitly prohibited committing; its changes remained pending. The current CP3 request follows the standing `AGENTS.md` policy to commit project changes locally; no push is authorized or planned.

## Agent Proposals / Open Decisions

- Owner-confirmed lifecycle stages are Understand, Plan, Set up, Build, Test, Debug, Review, Ship, sourced by the owner from `Day One on a Legacy Codebase.pdf`. The PDF is not present in the repository. The separate checkpoints are CP1 Explain, CP2 Diagram, CP3 Test, CP4 Fix, CP5 Pull Request.

## CP3 Test Contract and Decisions

- Request: `POST /api/scans`, raw `application/octet-stream` body, filename in `X-File-Name`; only a `.txt` basename is accepted. This is a proposed contract tested at the application boundary, not an existing endpoint.
- Successful response: JSON with opaque `scanId` and `findings`; each finding has opaque `id`, `type`, zero-based/end-exclusive UTF-16 `span.start`/`span.end`, one-based line and column, and a minimal context string. Synthetic email detection establishes a focused typed-finding example.
- Input contract: maximum 5 MiB inclusive; non-empty strict UTF-8; accept and remove a leading UTF-8 BOM before offsets; reject malformed UTF-8 and NUL. Expected errors use JSON `code` and nonblank safe `message` with HTTP 400/413/415 as appropriate.
- Tests assert the test fixture's bytes remain unchanged. The eventual endpoint receives bytes, not a filesystem path; this verifies no fixture mutation in the test and does not claim end-to-end browser file preservation.
- These are new feature contract/acceptance tests, not legacy characterization tests. No scan behavior existed to characterize. No production classes, dependencies, or UI were added.
- No owner approval is required for these routine decisions because they implement the already-approved local-only `.txt` scope and 5 MiB limit. Any shift to external processing, disk staging, supported formats, or original-file mutation remains outside this contract and needs owner direction.

## CP4 Fix Implementation Decisions

- The scan API is synchronous. The endpoint reads at most 5 MiB plus one byte, strictly decodes UTF-8, removes a single leading BOM, and discards request bytes/text when the response completes. It does not retain server scan state because this checkpoint has no follow-up review/redaction route. No file path is opened.
- `web` owns the HTTP route and JSON error mapping; `scan` owns filename/content validation, decoding, orchestration, response projection, span locations, and bounded context; `detection` owns five independent deterministic rules. `storage` and `redaction` remain unimplemented.
- Line columns count Unicode code points; spans remain UTF-16 code units to match Java string indices. CR, LF, and CRLF line endings are handled.
- Private-key context is a fixed label; values longer than 96 UTF-16 units are summarized instead of copied into context. At most 1,000 findings are returned; excessive counts produce a safe 413 error.
- The first email regex stalled on the repeated-letter 5 MiB fixture. It was replaced with an `@`-anchored parser with bounded local/domain lengths; the exact-boundary test then completed quickly.
- Detector patterns are heuristic, not an exhaustive secret scanner. No owner approval or dependency addition was needed. The CP4 UI remains the existing home/status page; scan submission and finding rendering are outside this API implementation.

## Review Decisions and Findings

- `MediaType.isCompatibleWith` accepted wildcard `application/*`; the new regression test reproduced an erroneous HTTP 200. Content-type validation now rejects wildcard types and requires exact `application/octet-stream`; the regression test passes with 415.
- The home page still said scanning was unavailable. A focused shell assertion reproduced the stale copy; the text now says the scan API is available locally while browser scanning and redaction are not.
- Added a root `README.md` with verified Windows setup/run/build instructions, API examples, current implementation boundaries, structure, and roadmap. No dependencies or feature scope were changed.
- Security documentation now separates implemented CP4 behavior from future retention, UI, and redaction controls. Product requirements are labeled as the broader approved target.
- No owner decision was needed. The Review lifecycle stage is complete for the current repository; the next lifecycle stage is Ship. CP5 Pull Request remains not started.

## Browser Workflow Decisions (2026-12-03)

- Keep `POST /api/scans` unchanged. The browser posts the selected `File` bytes only after an explicit Scan action and holds the selected `File`, decoded text, findings, selected IDs, and output in page memory. No server-side scan store or sanitized-output endpoint is introduced.
- Findings begin unselected. Users must explicitly select each item or select all before redaction. An empty selection cannot produce a sanitized download.
- Redaction uses the API's zero-based, end-exclusive UTF-16 offsets and processes ranges from right to left. Duplicate and overlapping selected spans merge to their union and become one `[REDACTED]` marker. Original line-break sequences within the union are preserved after the marker; unaffected text and line breaks remain in place.
- A leading BOM is excluded from API span coordinates but retained in the sanitized download. A non-ASCII source filename remains visible to the user and is used for the local download name; the request header gets an ASCII-safe `.txt` basename for Fetch compatibility.
- Use Node's built-in `node:test` runner for workflow logic and existing JUnit/Spring tests for API/shell behavior. No JS framework, browser driver, npm package, or Maven dependency was added. The installed computer-use bridge failed to connect to its native pipe, so a graphical click-through could not be completed; API/runtime and unit coverage are recorded separately.
- All examples and fixtures remain synthetic; the running app and all HTTP smoke checks target localhost only. No owner decision beyond the explicit feature request was needed.

## Release Readiness Review Decisions (2026-12-03)

- Reject malformed API responses before rendering or selection: require unique, non-empty IDs; a known detection type; positive integer line/column; text context; and valid non-empty spans within decoded UTF-16 text. This avoids ambiguous ID-keyed selection and untrusted malformed metadata.
- Give each scan a generation token. Reset or selecting another file invalidates in-flight work; late success or failure must not restore old findings or errors. A repeated scan call while one is pending returns the current loading state and does not issue a second request.
- Keep Clear available during scanning. It aborts the pending Fetch request and invalidates its generation so late async completion cannot repopulate cleared state.
- Clear the native file input after capturing the selected `File`, so selecting the same path again emits a change event while the workflow retains the file in memory.
- Keep app, API, request format, dependencies, and detector rules unchanged. These are client-side robustness corrections within the approved workflow.
- Add a committed synthetic fixture and manual demo procedure with pre/post SHA-256 checks. The procedure has not been performed graphically; no screenshot/demo completion is claimed.
- No browser executable, driver, automation package, or CUA surface was available. Automated Node tests and local HTTP/runtime checks are recorded separately from manual browser verification.
- No owner approval was needed. Review is the active lifecycle stage and is complete after the final evidence update; Ship remains not started, and CP5 Pull Request remains not started.

## Multi-format and Folder Expansion Decisions (2026-12-03)

- Recorded prompt summary: expand the working `.txt` workflow to an explicit text-format allowlist and local nested-folder selection, retain current API semantics additively, preserve per-file original files, test, document, maintain Evidence Pack, and commit locally. The prior record says push, deployment, PR, and external services were prohibited for that task; the original prompt is unavailable here for independent verification.
- Use the existing `spring-boot-starter-web` Jackson mapper for JSON syntax validation and JDK XML APIs for secure XML parsing. No dependency or optional parser was added.
- Supported extensions selected: `.txt`, `.md`, `.csv`, `.log`, `.ini`, `.conf`, `.properties`, `.env`, `.java`, `.js`, `.ts`, `.py`, `.html`, `.css`, `.sql`, `.sh`, `.json`, `.xml`. All require strict UTF-8, optional single leading BOM. YAML/YML and binary/complex formats remain unsupported.
- JSON and XML syntax are validated before detections. XML rejects DOCTYPE and prevents external DTD/schema/entity access. Other supported source formats are scanned as text; no syntax transformation or extraction occurs.
- Response metadata adds `filename` and lowercase `format` while preserving `scanId` and finding schema. Requests remain one file per raw octet-stream call; relative folder paths stay in browser memory and are never sent to server.
- Resource policy: 100 selected entries, 5 MiB per file, 25 MiB selected aggregate, 1,000 findings per file and batch, sequential browser requests, one active server scan. Over-file-count/aggregate selections are rejected before submission; unsupported, oversized, failed, cancelled, and finding-cap remainder entries are identified. Batch scans are not silently truncated.
- Folder output uses a flattened safe relative-path prefix, separate per-file downloads, and collision suffixes; no ZIP implementation or dependency. Redaction state and offsets remain keyed per file and per-file original bytes are never changed.
- Browser folder inputs expose relative names but not a portable symlink flag. ShareSafe does not itself traverse or resolve paths, rejects traversal-shaped names, and sends no paths to the server; it cannot independently prove that browser/platform enumeration excludes every link target. This is an unresolved release limitation and is explicitly documented. No project-owner scope/privacy decision was silently changed.
- Test-first API review found that the ASCII-safe legacy filename header could not identify an original Unicode basename. Added optional percent-encoded `X-File-Name-Encoded`, decode/validate it server-side, keep the existing header as compatibility fallback, return the decoded basename, and reject malformed encodings safely. The focused contract test failed before the controller change and passes afterward.
- Model/reasoning effort was not exposed, and is not claimed.

## CP4 Folder Safety Follow-up (2026-12-04)

- Prompt summary: add a clear warning next to folder selection that browser folder selection cannot reliably identify/exclude symlinks, users should avoid such folders, and ShareSafe does not detect or block symlinks; add a focused UI test; align the root README Node test command with `AGENTS.md`; verify and update relevant Evidence Pack records. The task prohibited unrelated features, dependency changes, remote actions, and commits.
- The UI warning communicates the existing documented limitation; it does not claim enforcement or verification of browser/platform symlink behavior. No new scope, dependency, or owner decision was introduced.
- The focused test was first run red and then passed; current full Node and Maven test/package outcomes are recorded in `verification.md` with sanitized command output. A graphical browser walkthrough was not performed.

## CP5 Release-Readiness Preparation (2026-12-10)

- Prompt summary: prepare CP5 on `cp5/release-readiness-records` from `b0e0b15`; reconcile owner-reported manual product validation separately from Codex evidence; perform a synthetic before/after SHA-256 check; constrain folder use to directories known to contain no symlinks; run tests/package/docs/Git checks; then commit, push, and open a PR without merging or claiming Ship. Purpose: complete the Pull Request checkpoint and leave release limitations explicit.
- Owner-provided product-validation results are recorded only in `docs/product-validation/owner-walkthrough-2026-12-04.md`; they are not represented as Codex-observed tests.
- Keep the two raw untracked Maven stderr captures excluded. Historical log exposure is acknowledged and this work does not rewrite history.
- Canonical lifecycle vocabulary remains the owner-confirmed eight stages ending in Ship. “Automate” does not appear in the repository's confirmed list, and the workshop PDF is unavailable here; no missing requirements are guessed.
- Model identifier and reasoning effort were not exposed in the active session; no specific values are asserted.

## CP5 Review and Merge (2026-12-10)

- Prompt purpose: review PR #1 and its full change set, independently rerun the recorded checks, assess privacy/evidence consistency, and merge to `main` with a merge commit only if no blocker remained. No application behavior was in scope.
- Decision: the PR contained documentation, Evidence Pack records, `.gitignore` entries, and two dependency-free verification scripts only. No runtime code, tests, dependency manifest, or raw logs changed. No merge-blocking defect was found; GitHub reported the PR mergeable and no status checks or Actions runs were configured for its head.
- The owner-reported walkthrough remains in `docs/product-validation/`; Codex API/Node verification is recorded separately. Symlink exclusion remains unenforced, historical log exposure remains acknowledged, and graphical-browser verification remains outstanding.
- GitHub merged PR #1 into `main` with merge commit `b5ece1a8c498f7a9a02e96fa6e11556063dfd61d`. The active model identifier and reasoning effort were not exposed; neither is claimed.
- Lifecycle Ship remains incomplete.

## Ship Preparation (2026-12-10)

- Prompt purpose: prepare a minimal v1.0.0 Windows distribution, checksums, reproducible tests/build packaging, and a manually gated GitHub Actions release-candidate workflow without publishing or completing Ship.
- Owner approvals: MIT license; SHA-pinned GitHub Actions; public GitHub Release with manual publication; SHA-256 without digital signing; preserve Git history and retain the historical privacy disclosure.
- Verified project copyright identity: `KishoreNMproject`, matching the GitHub repository owner and recent commit author. The private commit email is intentionally not copied to project artifacts.
- Agent choices: keep Java 21 and existing Maven/application dependencies; package the Spring Boot executable JAR plus built-in Windows launcher/instructions/notices in a ZIP; use Windows PowerShell/.NET built-ins for archive and digest generation; leave the GitHub workflow artifact-only with read-only repository permissions and no release-publish token.
- GitHub action refs were resolved through each official repository's tag-ref API and pinned to full commits: checkout v6 `d23441a48e516b6c34aea4fa41551a30e30af803`; setup-java v6 `d1374f8ac74474200d16ef8ecee22c7ae7a51880`; setup-node v6 `249970729cb0ef3589644e2896645e5dc5ba9c38`; upload-artifact v6 `b7c566a772e6b6bfb58ed0dc250532a479d7789f`.
- The Maven runtime graph includes Logback 1.5.20, dual-licensed per its exact parent POM under EPL 1.0/LGPL 2.1; this is a legal-review item. No digital signature is planned. No model identifier or reasoning effort is asserted unless surfaced in the execution session.

## Logback Distribution Follow-up (2026-12-10)

- Prompt purpose: verify Logback 1.5.20 distribution terms and source availability, add authoritative license materials to the candidate, audit the remaining runtime license resources, restore GitHub CLI authentication, rerun release verification, and dispatch the candidate workflow.
- Primary evidence inspected: Logback v_1.5.20 `LICENSE.txt`, the 1.5.20 Maven Central parent POM, the upstream v_1.5.20 source tag, the Eclipse Foundation EPL 1.0 text/FAQ, and the GNU LGPL 2.1 text. The 1.5.20 artifacts offer EPL 1.0 or LGPL 2.1 at the licensee's choice; later Logback releases have changed the EPL version, so this record is version-specific.
- Agent choice: include both complete license texts and the upstream complete v_1.5.20 source tree archive, downloaded by URL and SHA-256 pinned in the dependency-free packaging script. Preserve both license options rather than make a legal election for the owner or recipients.
- Remaining legal question: whether the combined executable's terms and notices satisfy the selected option in the specific manner ShareSafe distributes it. The source and license materials reduce missing-material risk but are not legal clearance. This is not a project-owner instruction to change ShareSafe's MIT license.
- The official upstream source archive downloaded for this work has SHA-256 `6da5c81ffc740e4c20116e18404d7ea1fcc345113205c5636520999d88ee`. No scanned content or credentials were accessed. Model identifier and reasoning effort were not exposed.

## Final v1.0.0 Release Hardening (2026-12-10)

- Prompt purpose: clarify ShareSafe MIT scope, strengthen Logback EPL 1.0 notices, verify version-specific Jakarta Annotations 2.1.1 source and license materials, improve reproducibility, rerun verification, push to `main`, and dispatch CI without tagging or publishing.
- Decision: explicitly scope MIT to ShareSafe-authored code/documentation; keep third-party licenses separate. Add a Logback notice describing EPL 1.0 section 3 requirements (contributor warranty/liability treatment, attribution of differing terms, and source availability) without asserting legal clearance. Preserve both Logback license options and include the versioned source archive.
- Decision: use the exact Jakarta 2.1.1 version tag and Maven Central source JAR, pinned at SHA-256 `4b8abc5d33e33ad0cc53588532dafece90135cc83629429534af1c0900747094`. Include the upstream EPL 2.0, NOTICE, GPL 2.0, and GNU Classpath Exception texts; do not claim the conditional secondary-license terms are automatically satisfied.
- Decision: add `.gitattributes` text normalization, Maven `project.build.outputTimestamp`, ordinal ZIP entry ordering, and a fixed local-wall-clock ZIP entry timestamp to remove checkout/build-time variance. Cross-runner identity will be reported only after comparing actual local and CI artifacts.
- Preserve existing product-validation, privacy, and symlink records. No dependency or application behavior changes are intended. Model identifier and reasoning effort were not exposed.

## Owner-Selected Third-Party License Routes (2026-12-10)

- Prompt purpose: verify the existing release materials against the owner's decision to keep ShareSafe MIT-licensed, distribute Logback 1.5.20 using its EPL 1.0 option, and distribute Jakarta Annotations 2.1.1 using EPL 2.0, while preserving upstream alternative-license notices. The owner also specified free and open-source distribution; this does not change third-party terms.
- Decision: clarify the distribution routes in `docs/release/THIRD-PARTY-NOTICES.txt`. Retain Logback's upstream dual-license notice and LGPL 2.1 text, and Jakarta's upstream conditional GPL/ClassPath alternative notice and texts. Do not describe ShareSafe MIT as applying to third-party components or claim legal certification.
- Sources checked: exact Logback v_1.5.20 upstream `LICENSE.txt`; Jakarta Annotations 2.1.1 `LICENSE.md` and `NOTICE.md`; Eclipse EPL 1.0 and EPL 2.0 texts. The version-specific upstream notice identifies Jakarta's EPL 2.0 route and conditional GPL-2.0-with-Classpath-exception option. Qualified legal review remains outstanding.
- Model identifier and reasoning effort were not exposed in this session.

## Owner Approval to Tag v1.0.0 (2026-12-10)

- Prompt purpose: after confirming a clean `main` at `845db1eebbd26541526ffd945c101264833c9d81`, Maven version 1.0.0, release materials, and no existing local/remote tag, request explicit owner authorization to create and push the annotated release tag.
- Owner approved the exact tag/commit. The tag-triggered CI candidate workflow was then monitored and its artifact downloaded for integrity and contents verification. No GitHub Release was published; publication remains a separate owner approval gate. The selected-license disclosure, historical privacy exposure, and symlink limitation remain documented.
- Model identifier and reasoning effort were not exposed in this session.

## Release preparation and Evidence Pack reconciliation (2026-12-28)

- Prompt purpose: recover ShareSafe from the last confirmed commit, verify the retained tagged artifact, prepare public release notes and installation direction, reconcile actual evidence, and identify publication blockers. Scope expressly prohibited feature work, tag movement, and publication without a separate owner approval.
- Owner direction: the public downloadable Windows release is the GFG runnable-deliverable route. Preserve the local-first design, existing tag, historical privacy disclosure, and symlink limitation. Owner previously selected MIT for ShareSafe-authored code, Logback EPL 1.0, and Jakarta Annotations EPL 2.0; third-party components retain their respective terms.
- Agent actions: verified local HEAD, clean status, tag target, local artifact checksum and archive listing; drafted `docs/release/GITHUB_RELEASE_v1.0.0.md`; updated current-status records. The first GitHub lookup failed at DNS; a later normal push succeeded and remote `main` matched the new commit. A release lookup returned not found; subsequent GitHub API read calls failed to connect. No build occurred and no release was published.
- Decision still needed: qualified legal review must address the documented combined-executable and third-party license questions before the owner authorizes publication. This record is not legal advice or a compliance certification.
- Model identifier and reasoning effort were not exposed.

## Conditional v1.0.0 publication authorization and outcome (2026-12-28)

- Owner stated that qualified legal review had not been performed and that the project remains MIT with third-party components under their respective open-source licenses. The owner authorized publication if the documented technical review identified no concrete unmet redistribution obligation, while explicitly disclaiming legal advice or certification.
- Scoped technical check: the retained package includes the recorded Logback EPL 1.0 notice and license text, Logback source archive, Jakarta Annotations 2.1.1 EPL 2.0 license and NOTICE, version-specific source JAR, and listed license texts/notices. No concrete missing redistribution material was identified. The combined executable's legal interpretation remains unresolved and disclosed.
- Publication completed at https://github.com/KishoreNMproject/share-safe/releases/tag/v1.0.0. The existing tag was not moved. The public ZIP and matching sidecar were downloaded and verified against the authoritative CI SHA-256. No application code or dependencies changed.
- Product validation remains separately documented. Clear/reset and clean-environment qualification remain unverified; symlink exclusion is unenforced. Model identifier and reasoning effort were not exposed.

## GFG submission-readiness review (2026-12-28)

- Prompt purpose: compare final repository evidence with public GFG Build with Codex materials, fix only evidence gaps, and prepare a truthful submission handoff.
- Source check: official landing page and activation guide were read. The public activation guide visibly specifies Name, Email, and an activation-summary screenshot, whose contents are OS/shell, tools/versions, test outcomes, and limitations/errors. A distinct project submission form schema was not exposed, so no additional exact fields were inferred.
- Evidence check: lifecycle names remain the owner-confirmed eight-stage sequence; the workshop recap PDF was not available in the repository. The five workshop checkpoints remain separate. Model identifiers and reasoning effort remain recorded as not exposed where that was the actual observation.
- Outcome: release/repository/evidence links are grouped in `docs/evidence-pack/README.md`. The GFG form was not submitted by Codex.

## Comprehensive evidence-pack request (2026-12-28)

- Prompt purpose: recover project-scoped chats and metadata, supplement the Evidence Pack with a session index, transcripts, model/reasoning and token ledgers, capability map, completeness report, and consolidated submission document.
- Actual recovery boundary: project-scoped Codex history was not exposed for the requested checkout; unfiltered histories were not accessed. Existing repository prompt entries remain summaries. Exact responses, session IDs, per-message timestamps, and token counts are unavailable.
- Outcome: new ledgers explicitly mark gaps, preserve existing evidence, and avoid local account paths, credentials, unrelated conversations, or private instructions.
- Model identifier and reasoning effort: not exposed in durable session metadata for this task.
