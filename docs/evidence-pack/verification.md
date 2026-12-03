# Verification and Artifact Log

## Release Readiness Review (2026-12-03)

| Command / check | Observed result |
| --- | --- |
| `git status --short --branch`; `git log -5 --oneline`; `rg --files` | Started on clean `main` at `2f0ecce`; latest browser workflow history includes `7d0415d`, `8b5f48c`, and `2f0ecce`. Source, tests, docs, and Evidence Pack were inspected. |
| Baseline `node --test src/test/js/workflow.test.cjs src/test/js/app.test.cjs` | Passed before changes: 16 tests. |
| Added duplicate-ID and reset-during-scan regression cases; `node --test src/test/js/workflow.test.cjs` before fix | Failed as expected: 2 failures. Duplicate finding IDs were accepted and a stale response repopulated cleared state. |
| Same-file reselection regression in `app.test.cjs` before fix | Failed: the file picker retained its path, preventing a second selection of the same file from dispatching a changed value. The change handler now clears the native input after capturing the `File`; workflow state retains the reference. |
| Reset-during-scan UI regression in `app.test.cjs` before fix | Failed: Reset was disabled while scanning. Reset is now available during a request; it aborts the browser fetch, clears state, and ignores any late completion. |
| `node --test src/test/js/workflow.test.cjs src/test/js/app.test.cjs` (final) | Passed: 25 tests, 0 failures. Includes UTF-8/NUL and malformed API handling, malformed/duplicate finding data, stale scan completion after reset/replacement, request abort on reset, repeated scan guard, same-file reselection, hostile filename text rendering, selection, redaction ranges/Unicode/line endings, original-byte preservation, output name/content/MIME, URL revocation, and reset. |
| `node --check src/main/resources/static/app.js`; `node --check src/main/resources/static/workflow.js`; `node --version` | Both syntax checks passed; Node v22.17.1. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" -Dtest=TxtScanContractTest test` | Passed: 17 tests, 0 failures/errors/skips. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` | Passed: 22 tests, 0 failures/errors/skips (5 shell and 17 scan tests). Mockito emitted a dynamic Java-agent warning; tests passed. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` | Passed: 22 tests; executable JAR packaged. |
| Packaged runtime smoke (`java -jar .\target\sharesafe-0.1.0-SNAPSHOT.jar`; localhost status/home/API requests) | Passed: `/api/status` was `UP`, home returned HTTP 200, synthetic scan returned `EMAIL` and `CREDENTIAL`; `netstat` showed `127.0.0.1:8080` listening. After stopping the logged ShareSafe PID, localhost refused connections. An earlier `Get-NetTCPConnection` check was denied by Windows; the separate `netstat` check succeeded. |
| Browser capability inspection (`Get-Command` for Edge/Chrome/Firefox/Chromium and drivers; Node `require.resolve` for Playwright/Puppeteer/Selenium/jsdom; `cua.getState()`) | No installed browser executable/driver or Node browser automation package was found; CUA reported no browser/app surfaces and native pipe unavailable. No graphical walkthrough or screenshot is claimed. |
| Static privacy/security searches in static JS and Java scan/web packages | No unsafe HTML insertion, browser persistence, remote URL, client logging, Java logging, or outbound HTTP client found. The only frontend network calls are same-origin `/api/status` and `/api/scans`. |
| `python -c "import xml.etree.ElementTree as ET; ET.parse('docs/architecture.svg'); print('SVG XML valid')"` | Passed: SVG parsed as well-formed XML. |
| Accessibility/responsive source review | Native labels/buttons, checkbox labels, live status, visible focus style, text wrapping, and a narrow-screen media query are present. No visual, screen-reader, keyboard, or viewport browser test was possible. |
| `docs/evidence-pack/release-demo.md` and `synthetic-demo.txt` | Added a manual procedure using synthetic values and a SHA-256 check of the original fixture. The procedure is guidance, not executed graphical-demo evidence. |
| `git diff --check`; `git diff --cached --check`; `git status --short --branch`; final diff review | Passed before commit; only the listed ShareSafe UI workflow, its tests, README, and Evidence Pack were staged. `data/db.json` is absent. Smoke logs are under ignored `target/`. |
| Commit `8100dd4748f81eaef4fc9831930174d88f4ada73` | Created locally as `Review ShareSafe release readiness`. No push, deployment, or PR. A follow-up commit records this hash in the Evidence Pack. |
| Model / reasoning effort | Not exposed; no specific model identifier or effort is claimed. |

The Review lifecycle stage is supported by the above inspection and verification. Ship is not complete; the Evidence Pack remains incomplete and CP5 Pull Request remains not started. Review fixes validate the API response model, abort and invalidate stale asynchronous scans after reset or file replacement, allow reset during scanning, and clear the file picker to permit selecting the same file again. No dependencies or backend behavior changed.

## Browser Workflow Build, Test, Debug, and Review (2026-12-03)

| Command / check | Observed result |
| --- | --- |
| `node --test src/test/js/workflow.test.cjs src/test/js/app.test.cjs` | Passed: 16 tests, 0 failures. Covers client validation, explicit-only scan submission, API/network errors, no findings and empty-results UI, loading, finding selection, selected-only redaction, UTF-16/emoji, LF/CRLF, multiline spans, overlaps, output name/content, BOM, DOM text rendering, UI download action, and reset. |
| `node --check src/main/resources/static/app.js`; `node --check src/main/resources/static/workflow.js` | Both JavaScript files passed syntax checks. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" -Dtest=TxtScanContractTest test` | Passed: 17 scanner contract tests, 0 failures/errors/skips. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` | Passed: 22 JUnit tests, 0 failures/errors/skips (5 shell/static-resource tests and 17 scan tests). |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" clean package` | Failed before tests: cached `maven-clean-plugin:3.4.1` lacked `org/codehaus/plexus/util/Os`. No download was attempted. |
| Verify `target` resolves to the project root's ignored `target/`; remove generated output; run `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` | Passed from an empty `target`: recompiled 24 Java sources and 2 Java test sources; all 22 JUnit tests passed; executable JAR repackaged. No application dependency was added. |
| Live development runtime: `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run` | Started on port 8080. Home page and `/workflow.js` and `/app.js` returned HTTP 200; synthetic POST returned one `EMAIL` finding with UTF-16 span 8..24. `netstat` showed `127.0.0.1:8080`; process was stopped. |
| Packaged runtime: `java -jar .\target\sharesafe-0.1.0-SNAPSHOT.jar` | Started; home, workflow asset, `/api/status` (`UP`), and synthetic scan request succeeded. Listener was `127.0.0.1:8080`; Ctrl+C stopped the app. |
| Final port/process check | A brief `netstat` snapshot showed Java PID 4256 on `127.0.0.1:8080`; a subsequent request was refused and a fresh process/listener check showed it had exited. `Stop-Process` reported access denied during the race; no ShareSafe listener remained at final check. |
| `python -c "import xml.etree.ElementTree as ET; ET.parse('docs/architecture.svg')..."` | Passed; diagram is well-formed XML. |
| `rg -n "innerHTML|localStorage|sessionStorage|https?://|console\." src/main/resources/static` | No matches in browser source: no unsafe HTML insertion, browser storage, external URL, or client console logging. `rg` returned its normal no-match status. |
| GUI click-through attempt via installed computer-use bridge | Could not run: native pipe unavailable, including after one retry/reset. No screenshot or visual-browser result is claimed. A dependency-free fake-DOM integration test exercises the actual `app.js` selection→scan→review→redact→download→reset event flow; HTTP/static assets were separately exercised against both runtimes. |
| `data/db.json`, `pom.xml`, synthetic fixture, and external traffic | No `data/db.json` existed or was changed; `pom.xml` is unchanged; temporary synthetic file under ignored `target` was removed. No external endpoint was contacted. No real personal data or secret was used. |
| `git diff --check`, `git diff --cached --check` | Passed before the implementation commit; no whitespace errors. |
| `7d0415db8e8f7f6591db41f998d25e00a0f5d026` | Local commit `Add browser scan and redaction workflow`; no push or PR. The initial post-commit `git status --short --branch` was clean. |
| Model and reasoning effort | Not exposed in this session; no identifier or effort is claimed. |

Browser workflow code and docs are implemented and the current focused/full suites pass. Remaining limitations: no graphical browser QA due unavailable native bridge, no formal release/live demo, no guarantee of complete detection, and Maven's local clean plugin cache remains incomplete. The Evidence Pack remains incomplete overall.

## Review Lifecycle Stage (2026-12-02)

| Command / check | Observed result |
| --- | --- |
| `java -version` | OpenJDK 21.0.4 LTS (BellSoft Liberica). |
| `mvn -version` | Apache Maven 3.9.11; Java runtime 21.0.4; Windows 11 x64. |
| `Test-Path mvnw`, `Test-Path mvnw.cmd`, `Test-Path README.md` before edits | All returned `False`: no wrapper and no root README existed. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" -Dtest=TxtScanContractTest#wildcardContentTypeIsRejected test` before the fix | Failed as expected: wildcard `application/*` was accepted with HTTP 200 rather than rejected with 415. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" -Dtest=ApplicationShellTest#homePageIdentifiesShareSafe test` before the copy fix | Failed because the page did not state that API scanning works while browser scanning/redaction are unavailable. |
| README focused scanner command: `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" -Dtest=TxtScanContractTest test` | Passed: 17 scanner tests, 0 failures/errors/skips. The offline equivalent also passed. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" -Dtest=ApplicationShellTest#homePageIdentifiesShareSafe test` after copy fix | Passed: 1 focused shell test. |
| README full suite command: `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` | Passed: 21 tests, 0 failures/errors/skips (4 shell and 17 scanner). |
| README package command: `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` | Passed: 21 tests and executable `target/sharesafe-0.1.0-SNAPSHOT.jar` packaged. |
| README development command: `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run` | Started successfully and listened on port 8080; stopped with Ctrl+C. No listener remained. |
| README PowerShell status and scan examples | Passed against localhost: status was `UP`; synthetic `.txt` request returned one `EMAIL` finding with span 8..24. |
| README `curl.exe` example | Passed against localhost and returned one `EMAIL` finding. |
| README packaged-JAR command `java -jar .\target\sharesafe-0.1.0-SNAPSHOT.jar` | Started successfully; status/API checks passed; `netstat` showed `127.0.0.1:8080`; Ctrl+C stopped it and cleared the listener. |
| Runtime logs / examples | Only framework startup/servlet initialization appeared. Synthetic request data was not printed in evidence. No external endpoint was contacted. |
| `git diff --check` / `git diff --cached --check` | Passed for the review changes; no whitespace errors. |
| `data/db.json` and sensitive values | No `data/db.json` change. README uses only the reserved `.test` domain; detector fixtures use synthetic placeholder values, not real secrets or personal data. |

Review corrected exact media-type validation and outdated home-page text. Documentation now distinguishes the CP4 scan API from planned browser scan/review, storage, redaction, and sanitized export. Model identifier and reasoning effort were not exposed in this session and are not claimed.

| `862b9ac170f6e9fa64795aac7253da1fadf2f669` | Local review, README, and Evidence Pack commit. No push or pull request was created. |

## CP4 Fix Checkpoint (2026-12-02)

| Command / check | Observed result |
| --- | --- |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" -Dtest=TxtScanContractTest test` before implementation | Failed as expected: the 9 CP3 tests received 404 because `POST /api/scans` was absent. |
| First focused test run after implementation | The 5 MiB repeated-letter case took too long under the initial backtracking email regex. The test process was stopped. Email detection was replaced with a bounded `@`-anchored parser; the unchanged size-boundary test then completed quickly. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" -Dtest=TxtScanContractTest test` | Passed: 16 tests, 0 failures/errors/skips. Includes the 9 CP3 tests and 7 CP4 cases. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` | Passed: 20 total tests, 0 failures/errors/skips (4 shell and 16 scan tests). |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` | Passed offline: 20 tests and executable `target/sharesafe-0.1.0-SNAPSHOT.jar` packaged/repackaged. No dependencies downloaded. |
| Run packaged JAR and GET `http://127.0.0.1:8080/api/status` | HTTP 200, `UP`. |
| POST synthetic octet-stream text to `http://127.0.0.1:8080/api/scans` | HTTP 200; response contained one `EMAIL` finding. Output was inspected for status/count/type only; the fixture value was not recorded. |
| `netstat -ano -p tcp` while packaged JAR ran | Listener showed `127.0.0.1:8080` in `LISTENING`; after Ctrl+C, no listener or application process remained. |
| Runtime/application log review | Only framework startup and servlet initialization appeared; no submitted text, finding value, or filename was logged. |
| First hidden-process smoke orchestration | The process started, but the combined script did not return its assertion output. Repeated as separate foreground launch and localhost request commands; those completed with the results above. |
| `git diff --cached --check` | Passed: no whitespace errors in staged changes. |
| `405ee92dc64a09716044f2bad9923393b1f360c1` | Local commit `Implement local TXT scanning` contains the CP4 implementation, tests, and documentation. No push was performed. |
| Parse `docs/architecture.svg` as XML | Passed. |
| `rg -n "log\.|Logger|RestTemplate|WebClient|https?://" src/main/java/com/sharesafe/detection src/main/java/com/sharesafe/scan src/main/java/com/sharesafe/web` | No matches: scan/detection/web implementation contains no logger or outbound HTTP client/URL. |
| Final `git status --short --branch` before commit | Only intended CP4 code, tests, and documentation were staged; no `data/db.json` change. |

An initial sandboxed Maven attempt could not access the cached Byte Buddy agent JAR. Offline retries with approved access to the local Maven cache succeeded; no network or remote repository was used. Mockito/JDK dynamic-agent warnings appeared during tests but did not affect results. The private-key context test confirms the synthetic PEM body is not returned in finding context. No `data/db.json` file was modified.

## Bootstrap Evidence (2026-11-30, prior Codex session)

The following is retained from the project conversation and locally inspectable build artifacts; it was not rerun during the current preparation checkpoint.

| Command / check | Observed result | Evidence / limitation |
| --- | --- | --- |
| `mvn -o test` | Failed before project scanning: Java `user.home` was `C:\`; Maven could not create `C:\.m2\repository`. | Corrected by passing `-Dmaven.repo.local=C:\Users\Kishore\.m2\repository`. |
| `mvn -o -Dmaven.repo.local=C:\Users\Kishore\.m2\repository test` | PowerShell split the unquoted `-D` argument; Maven interpreted `.repo.local=C` as a plugin prefix and failed. | Corrected by quoting the complete `-D` argument. |
| `mvn -o "-Dmaven.repo.local=C:\Users\Kishore\.m2\repository" test` | Failed because cached `surefire-junit-platform:3.5.4` was missing. | Maven Central access was requested and granted. |
| `mvn "-Dmaven.repo.local=C:\Users\Kishore\.m2\repository" test` | Passed: 4 tests, 0 failures/errors/skips. | Surefire report at `target/surefire-reports/com.sharesafe.ApplicationShellTest.txt`; generated `target/` is ignored and not committed. |
| `mvn -o "-Dmaven.repo.local=C:\Users\Kishore\.m2\repository" package` | First package attempt failed because Spring Boot repackage plugin artifacts were missing. | Maven Central access was requested and granted. |
| `mvn "-Dmaven.repo.local=C:\Users\Kishore\.m2\repository" package` | Passed, including 4 tests; executable JAR was packaged. | `target/sharesafe-0.1.0-SNAPSHOT.jar` was present when inspected; ignored and not committed. |
| Final `mvn -o "-Dmaven.repo.local=C:\Users\Kishore\.m2\repository" test` | One retry failed in test compilation with a transient Byte Buddy agent JAR error. | Retried as `mvn -o "-Dmaven.repo.local=C:\Users\Kishore\.m2\repository" -e test`; it passed with 4 tests, 0 failures/errors/skips. |
| Final `mvn -o "-Dmaven.repo.local=C:\Users\Kishore\.m2\repository" package` | Passed with 4 tests and successful Spring Boot repackage. | Final bootstrap verification. Mockito emitted dynamic-agent warnings; they did not fail tests/build. |
| Run `java -jar target\sharesafe-0.1.0-SNAPSHOT.jar`; request `/` and `/api/status` at `127.0.0.1:8080` | Both returned HTTP 200; status body was `{"application":"ShareSafe","status":"UP"}`. | `Get-NetTCPConnection` returned Access Denied; `netstat -ano -p tcp` showed `127.0.0.1:8080` LISTENING. A PowerShell `$home` variable collision interrupted one first home-page check; retry using `$homeResponse` returned HTTP 200. Ctrl+C stopped the process; the shell reported exit 1 for the interrupt, then process/listener checks showed no remaining listener. This was shell smoke verification, not a feature demo. |
| Maven dependency resolution | Required Maven Central for the missing Surefire and Spring Boot repackage artifacts. | Access was requested and granted during bootstrap. No GitHub/source repository was accessed. |

## CP3 Test Checkpoint (2026-12-02)

| Command / check | Observed result |
| --- | --- |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` (final offline run) | Test compilation succeeded. Existing `ApplicationShellTest`: 4 passed. New `TxtScanContractTest`: 9 failed, 0 errors; each fails because `POST /api/scans` returns 404. This is the intended red test-first result because no scanner endpoint or production implementation exists. Surefire reports are under ignored `target/surefire-reports/`. |
| Earlier sandboxed Maven test attempt | Failed before tests because the sandbox denied access to cached Byte Buddy agent jar. Retried offline with elevated filesystem access; no network was requested or used. |
| Earlier real HTTP large-body attempt | The absent route did not consume request data and caused client/body cleanup errors for 5 MiB cases. Tests were moved to Spring MockMvc for deterministic contract-level status assertions; request printing was disabled to prevent synthetic bulk fixture output. |
| `git diff -- src/main pom.xml` | Empty; no runtime code or dependencies changed. |
| `git status --short` | At inspection, CP3 test plus documentation/skill changes were pending local commit; no `data/db.json` changes. |

The nine tests cover supported typed finding and span, BOM offset handling, empty input, malformed UTF-8, NUL, unsupported extension, exact size limit, oversized input, and unchanged synthetic source fixture. They are contract tests, not characterization tests. Test suite is intentionally not green until CP4 Fix.

| Git evidence | Observed result |
| --- | --- |
| `69218f7a31e57e2d05faa62bed47f7de9bcd53cf` | Local commit `Add CP3 text scan contract tests` contains the CP3 tests, skills, and Evidence Pack updates. No push was performed. |

## Prior Preparation Checkpoint (2026-12-02)

| Command / check | Observed result |
| --- | --- |
| `git branch --show-current` | `main`. |
| `git status --short --branch` | Clean before these preparation changes. |
| `git log --format=... --stat -1` | Root commit `f1d9d89dd99c7df1e8ba10307e9f945ef0641423`, bootstrap message, author/date recorded in README. |
| Read `AGENTS.md`, all `docs/*`, `pom.xml`, and `src/**/*` | Completed; current packages/tests summarized in `txt-scan-explain.md`. |
| `rg -n -i "GFG|OpenAI|workshop|checkpoint|lifecycle|evidence pack|eight stages|stage 1|Explain" . -g '!target/**' -g '!.git/**'` | No official challenge stage list found; matches were only project docs/code terms. |
| Inspect `.agents/skills/` | Directory absent; no repository-local skills to duplicate. |
| Skill Creator `quick_validate.py` on all four new skills | Could not run: Python `yaml` module is absent. No package was installed. A lightweight PowerShell check confirmed each `SKILL.md` has opening/closing frontmatter, matching folder/name, and a nonempty description; this does not replace full YAML validation. |
| Tests/build/runtime in that preparation task | Not run. No runtime code or tests were changed. |
| `git diff -- src pom.xml` | Empty at that checkpoint. | No runtime code or tests changed then. |

## Final Release / Demo

**Not complete.** The CP4 packaged JAR passed a localhost status and scan API smoke check. There is no browser scan/review UI, sanitized-file flow, final release receipt, or retained demo recording.
