# Verification and Artifact Log

## Evidence provenance for the documentation update (2026-12-04)

The results in the implementation-session section below remain historical summaries; their raw stdout/stderr was not retained. A separate fresh run was performed later on 2026-12-04 and its actual captured output is recorded in [Fresh verification run](#fresh-verification-run-2026-12-04). The earlier documentation-only correction did not run tests; this fresh evidence-collection task did.

## Fresh verification run (2026-12-04)

This run used the commands already listed in `AGENTS.md` and `README.md`; `package.json` is absent, so no npm command applies. PowerShell captured stdout and stderr separately under `verification-runs/2026-12-04_1442/`. See [run metadata](verification-runs/2026-12-04_1442/run-metadata.txt) for local timestamps, command lines, exit codes, environment, initial Git state, and process checks. No application source, tests, fixtures, or configuration were changed for this run.

Environment recorded: Windows 11 x64, PowerShell 7, Node v22.17.1, Maven 3.9.11, BellSoft OpenJDK 21.0.4; timezone India Standard Time (UTC+05:30). `HEAD` was `7d45728` on `main`; the working tree already had four modified Evidence Pack files and untracked `multi-format-demo.md` before execution. No port 8080 listener was present before the packaged-JAR smoke check.

| Exact command / check | Fresh result | Captured output |
| --- | --- | --- |
| `node --test src/test/js/workflow.test.cjs src/test/js/batch-workflow.test.cjs src/test/js/app.test.cjs` | Exit 0; 39 passed, 0 failed, cancelled, or skipped. | [stdout](verification-runs/2026-12-04_1442/node-tests.stdout.txt), [stderr](verification-runs/2026-12-04_1442/node-tests.stderr.txt) |
| `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` | Exit 0; 31 JUnit tests passed, 0 failures/errors/skips. Mockito/Byte Buddy dynamic-agent warnings were emitted on stderr. | [sanitized stdout copy](verification-runs/2026-12-04_1442/maven-test.stdout.sanitized.txt), [sanitized stderr copy](verification-runs/2026-12-04_1442/maven-test.stderr.sanitized.txt) |
| `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` | Exit 0; 31 JUnit tests passed and Maven reported `BUILD SUCCESS`; executable JAR packaged. Mockito/Byte Buddy and JVM agent warnings were emitted on stderr. | [sanitized stdout copy](verification-runs/2026-12-04_1442/maven-package.stdout.sanitized.txt), [sanitized stderr copy](verification-runs/2026-12-04_1442/maven-package.stderr.sanitized.txt) |
| `java -jar .\target\sharesafe-0.1.0-SNAPSHOT.jar` | Started as PID 7680. It was stopped after the smoke checks; as a long-running process it has no natural completion exit code recorded. | [sanitized application stdout copy](verification-runs/2026-12-04_1442/packaged-app.stdout.sanitized.txt), [application stderr](verification-runs/2026-12-04_1442/packaged-app.stderr.txt) |
| Status request to `http://127.0.0.1:8080/api/status` | Check exit 0; response status was `UP`. This row summarizes the request; exact capture command and formatting are recorded in `run-metadata.txt`. | [captured stdout](verification-runs/2026-12-04_1442/smoke-status.stdout.txt), [stderr](verification-runs/2026-12-04_1442/smoke-status.stderr.txt) |
| Home-page request to `http://127.0.0.1:8080/` | Check exit 0; HTTP 200, response content length 4,270 bytes. The README documents opening this URL; it does not give a PowerShell command for the root-page check. This row summarizes the request; the actual request and captured fields are in `run-metadata.txt`. | [captured result](verification-runs/2026-12-04_1442/smoke-home.stdout.txt), [stderr](verification-runs/2026-12-04_1442/smoke-home.stderr.txt) |
| Synthetic scan request to `/api/scans` using the README example | Check exit 0; response format `txt`, one `EMAIL` finding, span 8..25. Synthetic `.test` data only. This row summarizes the request; exact capture command and formatting are in `run-metadata.txt`. | [response stdout](verification-runs/2026-12-04_1442/smoke-scan.stdout.txt), [stderr](verification-runs/2026-12-04_1442/smoke-scan.stderr.txt) |
| `Stop-Process -Id 7680`; post-stop listening-state check | Stop command exit 0 and process no longer present. `netstat` found no `LISTENING` socket on port 8080 (check exit 0). A broader `:8080` match also captured client `TIME_WAIT` rows, not a server listener. | [port text matches](verification-runs/2026-12-04_1442/listener-after-stop.stdout.txt), [listening-state result](verification-runs/2026-12-04_1442/listener-state-after-stop.stdout.txt) |

No graphical browser walkthrough or symlink-exclusion verification was performed.

The raw Maven test/package stdout and packaged-app stdout captures contained a local Windows account identifier. They have been removed from the current tree; their `.sanitized.txt` copies, with only that identifier replaced by `[REDACTED]`, are retained as the corresponding evidence. Raw Maven test/package stderr captures containing local account paths are excluded from the shared Evidence Pack; their sanitized copies are retained. The removed stdout originals remain in public Git history from commit `b68a60e`; this correction does not rewrite history. Use sanitized copies when sharing logs. The historical Bootstrap Evidence command summaries below redact local Windows profile components as `[REDACTED]`; those older raw outputs were not retained.

## CP4 folder-safety UI follow-up (2026-12-04)

The folder picker now displays a warning that browser folder selection cannot reliably identify or exclude symlinks, asks users to avoid folders containing symlinks, and states ShareSafe does not detect or block them. A focused UI-source test verifies the warning is present in the visible folder control. This does not establish symlink exclusion or replace a graphical browser walkthrough.

| Command / check | Result | Captured evidence |
| --- | --- | --- |
| `node --test src/test/js/app.test.cjs` before the UI warning | Expected red test-first result: exit 1; the new warning assertion failed because the warning was absent. | [stdout](verification-runs/2026-12-04_cp4-folder-safety/node-app-test-red.stdout.txt), [stderr](verification-runs/2026-12-04_cp4-folder-safety/node-app-test-red.stderr.txt) |
| `node --test src/test/js/app.test.cjs` after the UI warning | Exit 0; 5 tests passed, 0 failed. | [stdout](verification-runs/2026-12-04_cp4-folder-safety/node-app-test-green.stdout.txt), [stderr](verification-runs/2026-12-04_cp4-folder-safety/node-app-test-green.stderr.txt) |
| `node --test src/test/js/workflow.test.cjs src/test/js/batch-workflow.test.cjs src/test/js/app.test.cjs` | Exit 0; 40 tests passed, 0 failed/cancelled/skipped. | [stdout](verification-runs/2026-12-04_cp4-folder-safety/node-full.stdout.txt), [stderr](verification-runs/2026-12-04_cp4-folder-safety/node-full.stderr.txt) |
| `node --check src/main/resources/static/app.js`; `node --check src/main/resources/static/batch-workflow.js` | Both exit 0. | [app stdout](verification-runs/2026-12-04_cp4-folder-safety/node-check-app.stdout.txt), [batch stdout](verification-runs/2026-12-04_cp4-folder-safety/node-check-batch.stdout.txt) |
| `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` | Exit 0; 31 JUnit tests passed, 0 failures/errors/skips. | [sanitized combined output](verification-runs/2026-12-04_cp4-folder-safety/maven-test.sanitized.log) |
| `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` | Exit 0; 31 JUnit tests passed; Maven reported `BUILD SUCCESS`. | [sanitized combined output](verification-runs/2026-12-04_cp4-folder-safety/maven-package.sanitized.log) |

Exact timestamps and exit codes are in [run metadata](verification-runs/2026-12-04_cp4-folder-safety/run-metadata.txt). Maven output streams were combined and saved with the local account identifier redacted. No graphical walkthrough or symlink-exclusion verification was performed.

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
| `mvn -o test` | Failed before project scanning: Java `user.home` was `C:\`; Maven could not create `C:\.m2\repository`. | Corrected by passing `-Dmaven.repo.local=C:\Users\[REDACTED]\.m2\repository`. |
| `mvn -o -Dmaven.repo.local=C:\Users\[REDACTED]\.m2\repository test` | PowerShell split the unquoted `-D` argument; Maven interpreted `.repo.local=C` as a plugin prefix and failed. | Corrected by quoting the complete `-D` argument. |
| `mvn -o "-Dmaven.repo.local=C:\Users\[REDACTED]\.m2\repository" test` | Failed because cached `surefire-junit-platform:3.5.4` was missing. | Maven Central access was requested and granted. |
| `mvn "-Dmaven.repo.local=C:\Users\[REDACTED]\.m2\repository" test` | Passed: 4 tests, 0 failures/errors/skips. | Surefire report at `target/surefire-reports/com.sharesafe.ApplicationShellTest.txt`; generated `target/` is ignored and not committed. |
| `mvn -o "-Dmaven.repo.local=C:\Users\[REDACTED]\.m2\repository" package` | First package attempt failed because Spring Boot repackage plugin artifacts were missing. | Maven Central access was requested and granted. |
| `mvn "-Dmaven.repo.local=C:\Users\[REDACTED]\.m2\repository" package` | Passed, including 4 tests; executable JAR was packaged. | `target/sharesafe-0.1.0-SNAPSHOT.jar` was present when inspected; ignored and not committed. |
| Final `mvn -o "-Dmaven.repo.local=C:\Users\[REDACTED]\.m2\repository" test` | One retry failed in test compilation with a transient Byte Buddy agent JAR error. | Retried as `mvn -o "-Dmaven.repo.local=C:\Users\[REDACTED]\.m2\repository" -e test`; it passed with 4 tests, 0 failures/errors/skips. |
| Final `mvn -o "-Dmaven.repo.local=C:\Users\[REDACTED]\.m2\repository" package` | Passed with 4 tests and successful Spring Boot repackage. | Final bootstrap verification. Mockito emitted dynamic-agent warnings; they did not fail tests/build. |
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

## Prior Release / Demo note (as of 2026-12-02)

**Not complete.** The CP4 packaged JAR passed a localhost status and scan API smoke check. There is no browser scan/review UI, sanitized-file flow, final release receipt, or retained demo recording.

## Multi-format and Folder Expansion (2026-12-03)

All file data used below is synthetic. Maven ran offline against the existing local cache; no package/dependency was installed and no remote service was contacted.

| Command / check | Observed result |
| --- | --- |
| Read `AGENTS.md`, the four applicable ShareSafe skills, existing code/tests/docs/Evidence Pack, and Git history/status | Completed; branch was `main`, working tree was clean before this task. Previous `.txt` contract and browser workflow were treated as baseline. |
| `node --test src/test/js/batch-workflow.test.cjs` before adding `batch-workflow.js` | Failed at module loading as expected for the new CP3 contract. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" "-Dtest=TxtScanContractTest,ScanConcurrencyTest" test` during initial implementation | First sandboxed attempt could not read a cached Spring JAR. Escalated offline retry exposed a test constructor mismatch; after that correction, initial expanded contract ran red against unimplemented formats/metadata. |
| `node --test src/test/js/workflow.test.cjs src/test/js/batch-workflow.test.cjs src/test/js/app.test.cjs` | Final run passed: 39 tests, 0 failures/errors/skips. Includes batch limits, empty/nested folders, partial failures, malformed identity, Unicode names, duplicate IDs across files, selected-only redaction, collisions, cancellation/reset, and fake-DOM UI flow. This is not graphical browser evidence. |
| `node --check src/main/resources/static/workflow.js`; `node --check src/main/resources/static/batch-workflow.js`; `node --check src/main/resources/static/app.js` | All passed. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" "-Dtest=TxtScanContractTest#returnsOriginalUnicodeFilenameFromAsciiSafeEncodedHeader+rejectsMalformedEncodedFilenameWithoutEchoingIt" test` | Test-first regression: it failed before controller decoding, then passed after the optional encoded filename header was implemented (2 tests, 0 failures/errors/skips). |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" "-Dtest=TxtScanContractTest,ScanConcurrencyTest,ApplicationShellTest" test` | Focused run passed before the two Unicode-header tests: 29 tests, 0 failures/errors/skips (5 shell, 23 scan contract, 1 concurrency). One earlier run failed a stale shell UI-ID assertion; the assertion was updated and passed. |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` | Final full run passed: 31 total JUnit tests, 0 failures/errors/skips (5 shell, 25 scan contract, 1 concurrency). |
| `mvn -o "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" clean package` | Final run passed offline from a clean `target`: 31 JUnit tests passed and `target/sharesafe-0.1.0-SNAPSHOT.jar` was repackaged. No dependency change/download. |
| `java -jar .\target\sharesafe-0.1.0-SNAPSHOT.jar`; GET `/api/status`, `/`; synthetic Unicode-named JSON POST; `netstat -ano -p tcp` | Status `UP`, home HTTP 200, scan response returned original `résumé 😀.json`, normalized format `json`, and one finding. Listener observed on `127.0.0.1:8080`; process was stopped after smoke checks and a later listener check was empty. Earlier smoke checks also returned one finding for JSON and Markdown. |
| `cua.getState()` graphical browser inventory | No browsers/apps available; native computer-use pipe unavailable. No graphical upload/review/download walkthrough or screenshot is claimed. See `multi-format-demo.md` for the owner-run procedure. |
| Current symlink review | Browser folder File objects do not expose portable symlink identity. Traversal-shaped relative paths are rejected and no paths go to the server, but link-target exclusion is not independently verified. This remains an explicit limitation; demo fixture has no intentional links. |
| Model/reasoning effort | Not exposed by the active tool/session; no model identifier or reasoning effort is claimed. |

| Final review check | Observed result |
| --- | --- |
| `git diff --check` | Passed with no whitespace errors. Git emitted only Windows LF-to-CRLF advisory warnings for edited tracked files. |
| `python -c "import xml.etree.ElementTree as ET; ET.parse('docs/architecture.svg'); print('valid')"` | Passed; architecture SVG parses as XML. |
| `rg -n "https?://|innerHTML|localStorage|sessionStorage|console\." src/main/resources/static` | No matches. `rg` exited 1 for expected no-match result; no external URL, unsafe HTML API, browser storage, or console logging was found in UI source. |
| `git diff -- pom.xml data/db.json`; `Test-Path data/db.json` | No dependency changes; `data/db.json` does not exist and was not modified. |
| Fixture inspection | Synthetic `.test` email and placeholder credential values only; `.pdf` fixture explicitly contains text placeholder bytes, not a PDF document. No real personal data or production secrets. |
| CUA/browser inventory | No browser/apps available; native pipe unavailable. No graphical browser or mobile viewport walkthrough is claimed. |
| Port check after packaged runtime | No `127.0.0.1:8080` listener remained after the smoke run. |

Lifecycle Review is complete for the implemented scope, with graphical-browser and symlink-enforcement limitations recorded. Lifecycle Ship and CP5 Pull Request are not claimed; the task prohibits those actions.

## CP5 Readiness Verification (2026-12-10)

This is Codex-run verification on branch `cp5/release-readiness-records`, based on `b0e0b15`. It does not incorporate the owner's manual product-validation results; those are recorded separately under `docs/product-validation/`. No application runtime code or dependencies changed.

| Command / check | Observed result |
| --- | --- |
| `node --test src/test/js/workflow.test.cjs src/test/js/batch-workflow.test.cjs src/test/js/app.test.cjs` | Exit 0; 40 passed, 0 failed/cancelled/skipped. |
| `node --check src/main/resources/static/app.js`; `node --check src/main/resources/static/workflow.js`; `node --check src/main/resources/static/batch-workflow.js`; `node --check scripts/verify-original-preservation.cjs`; `node --check scripts/check-doc-links.cjs` | All five syntax checks passed. |
| `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` | Initial sandboxed run stalled after Surefire reported a Java attach-pipe error and was interrupted; it is not counted as a pass. The same command rerun with sandbox escalation exited 0: 31 tests, 0 failures/errors/skips. Mockito/Byte Buddy dynamic-agent warnings remained. |
| `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` | Exit 0; 31 tests passed and Maven reported `BUILD SUCCESS`; executable JAR repackaged. |
| `node scripts/check-doc-links.cjs` | Exit 0; local Markdown file links valid across 21 Markdown files. Fragment anchors are not checked. |
| `git diff --check` | Exit 0; only Windows LF-to-CRLF advisory messages. |
| Packaged runtime check and `node scripts/verify-original-preservation.cjs` | Service status was `UP` on `127.0.0.1:8080`. Synthetic fixture was 173 bytes; scan returned 2 findings, email selected; in-memory redaction created `synthetic-demo.sanitized.txt` while leaving the unselected synthetic credential text. SHA-256 before and after matched: `6b0d7bedf99392819322205ce2c57b89d691d130dcec448c69338ff6151ce5f7`. The original remained byte-identical. This verifies the real localhost HTTP API plus `workflow.js` logic in Node; it is not graphical-browser/download-dialog evidence. |
| Model / reasoning effort | Exact model identifier and reasoning effort were not exposed; neither is claimed. |

The API/workflow hash check is reproducible while ShareSafe is running: `node scripts/verify-original-preservation.cjs`. It reads the checked-in synthetic fixture, posts only to localhost, and writes no sanitized output or source file. No real personal data or credentials were used. No graphical browser walkthrough, browser identity/viewport, download dialog, or symlink behavior was verified by Codex.

### CP5 delivery

| Action | Observed result |
| --- | --- |
| `git switch -c cp5/release-readiness-records b0e0b15` | Created branch from `b0e0b15`. |
| `git commit -m "Prepare ShareSafe CP5 release records"` | Created commit `a7ccd791d7297ef857635aca0584bbd79b31275e`. |
| `git push --set-upstream origin cp5/release-readiness-records` | Exit 0; branch pushed and tracking `origin/cp5/release-readiness-records` set. |
| GitHub PR creation and follow-up metadata read | PR [#1](https://github.com/KishoreNMproject/share-safe/pull/1), “Record ShareSafe walkthrough and release readiness,” targets `main`; open, unmerged, non-draft. GitHub reported it mergeable. |

CP5 Pull Request is complete because the requested PR was created. No merge or release occurred. The lifecycle stage Ship remains not started. This verification record concerns Codex's PR workflow and does not include the owner's product-validation results.

## CP5 Review, Merge, and Main Synchronization (2026-12-10)

This review inspected the complete 13-file PR diff and the two PR commits (`a7ccd791d7297ef857635aca0584bbd79b31275e` and `6a2ae176ef9f8de9e21c2da7ac2dee574feebab5`). The PR contained docs, ignore rules, and dependency-free verification scripts; no application runtime source, tests, dependency manifest, or raw verification logs changed. The two ignored raw stderr files were not opened, staged, or included. A changed-file pattern scan found no private-key block, common token pattern, or unredacted Windows account path. `data/db.json` was absent. The owner-reported product walkthrough remains separate from Codex verification.

| Command / action | Observed result |
| --- | --- |
| `git fetch origin`; inspect current refs and PR diff | Fetch succeeded. PR head remained `6a2ae176ef9f8de9e21c2da7ac2dee574feebab5`; base remained `b0e0b15a32b44752d469712b987af55f9b61c492`; working tree was clean. |
| `node --test src/test/js/workflow.test.cjs src/test/js/batch-workflow.test.cjs src/test/js/app.test.cjs` | Exit 0; 40 passed, 0 failures/cancelled/skipped. |
| `node --check` for `app.js`, `workflow.js`, `batch-workflow.js`, and both scripts; `node scripts/check-doc-links.cjs` | All five syntax checks passed; 21 Markdown files had valid local file links (anchors are not checked). |
| `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` | Exit 0; 31 tests, 0 failures/errors/skips. |
| `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` | Exit 0; 31 tests passed; Maven reported `BUILD SUCCESS` and repackaged the executable JAR. |
| Packaged runtime plus `node scripts/verify-original-preservation.cjs` | `/api/status` returned `UP` on `127.0.0.1:8080`; API/Node workflow verification passed with the synthetic fixture. SHA-256 before and after was `6b0d7bedf99392819322205ce2c57b89d691d130dcec448c69338ff6151ce5f7`; original remained byte-identical. Service was stopped and no port-8080 listener remained. This was not graphical-browser or download-dialog verification. |
| Changed-file scan; `git diff --check origin/main...origin/cp5/release-readiness-records` | No secret/account-path pattern matches; no raw logs or dependency manifest in the PR diff; whitespace check passed. |
| GitHub commit status and Actions run lookup for PR head | No status contexts and no pull-request workflow runs were reported. These are absent checks, not passing CI. |
| GitHub PR review state and merge | PR #1 was open and mergeable immediately before merge; GitHub reported it merged at 2026-12-10 09:09:42 UTC using merge commit `b5ece1a8c498f7a9a02e96fa6e11556063dfd61d`. |
| `git switch main`; `git pull --ff-only origin main` | Local `main` fast-forwarded from `b0e0b15` to merge commit `b5ece1a8c498f7a9a02e96fa6e11556063dfd61d`. The merge commit has parents `b0e0b15a32b44752d469712b987af55f9b61c492` and `6a2ae176ef9f8de9e21c2da7ac2dee574feebab5`. |

The earlier sandboxed Maven attempt recorded above was a transient Surefire attach-pipe issue; the approved escalated retry passed, and both Maven commands passed again in this review. It is not an unresolved test failure. CP5 Pull Request is complete and merged. No release was published; lifecycle Ship remains not started. Model identifier and reasoning effort were not exposed.

## Ship Preparation Verification (2026-12-10)

This is release-candidate preparation on `main`, after merge commit `b5ece1a` and Evidence Pack commit `276bbb6`. It does not change scan behavior, add application dependencies, create a tag, or publish a GitHub Release. Product-owner browser validation remains in `docs/product-validation/`; it is not Codex evidence.

| Command / check | Observed result |
| --- | --- |
| `git status --short --branch`; `git rev-parse HEAD` before changes | Started clean on `main` at the owner-specified baseline `276bbb61a64bcc1c2c47da2649ad0711be978211`. |
| `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" dependency:tree -Dscope=runtime` | Exit 0. Resolved Spring Boot 3.5.7 runtime graph inspected. Packaged executable archive contained 30 nested runtime JARs, including plugin-added `spring-boot-jarmode-tools:3.5.7`; the packaging script requires each embedded artifact/version to appear in the notices. |
| Initial `mvn ... -q dependency:tree -Dscope=runtime` in sandbox | Exit 1 due access denied to the existing Maven cache `resolver-status.properties`. The same quiet command with approved cache access passed; the non-quiet tree command also passed. No project dependency was added. |
| `pwsh -NoProfile -Command '[System.Management.Automation.Language.Parser]::ParseFile(...)'` | PowerShell parser reported no syntax errors in `scripts/package-release.ps1`. |
| Final ad-hoc syntax check | `node --check scripts/package-release.ps1` was an invalid check because Node does not recognize `.ps1`; the PowerShell parser check above is the applicable successful syntax check. |
| `node scripts/check-doc-links.cjs` | Exit 0; 22 Markdown files had valid local file links. Fragment anchors are not checked. |
| First `./scripts/package-release.ps1` attempt | Node tests and link check passed; Maven reached Surefire and stopped producing output. It was interrupted after the attach-pipe stall and is not counted as a pass. |
| `pwsh -NoProfile -ExecutionPolicy Bypass -File .\scripts\package-release.ps1` | Exit 0. Node suite: 40 passed, 0 failures/cancelled/skipped. Java suite via `mvn clean verify`: 31 passed, 0 failures/errors/skips; Maven `BUILD SUCCESS`; executable `target/sharesafe-1.0.0.jar` created. Release checks and ZIP assembly completed. |
| ZIP content inspection | `target/release-candidate/ShareSafe-1.0.0-windows.zip` contains the runnable JAR, CMD launcher, install/limitations/license/third-party notices, and copied nested-JAR LICENSE/NOTICE resources. It is under ignored `target/`, not tracked. No fixture, source tree, or raw logs are packaged. |
| ZIP SHA-256 checks | Script emitted sidecar `target/release-candidate/ShareSafe-1.0.0-windows.zip.sha256`. Independent `Get-FileHash` and `certutil -hashfile ... SHA256` matched the final sidecar: `554321e472d352b4955fd64fe13635e9f551257390c453816f969e3bdef58471`. |
| Extracted ZIP smoke test via `run-sharesafe.cmd` | Final extracted distribution launched with installed Java 21; `/api/status` returned `UP`, `/` returned HTTP 200, and `node scripts/verify-original-preservation.cjs` passed against the synthetic fixture. Fixture SHA-256 matched before/after: `6b0d7bedf99392819322205ce2c57b89d691d130dcec448c69338ff6151ce5f7`. App was stopped and no `127.0.0.1:8080` listener remained. This is a local extracted-package smoke test, not clean-environment or graphical-browser evidence. The archive contained 54 copied legal-resource files plus required top-level files. |
| GitHub Actions refs and trigger readiness | Official repository tag refs were resolved and full commit SHAs pinned: checkout v6 `d23441a48e516b6c34aea4fa41551a30e30af803`; setup-java v6 `d1374f8ac74474200d16ef8ecee22c7ae7a51880`; setup-node v6 `249970729cb0ef3589644e2896645e5dc5ba9c38`; upload-artifact v6 `b7c566a772e6b6bfb58ed0dc250532a479d7789f`. The workflow has read-only `contents` permission and uploads a 14-day candidate artifact only; it does not publish a release. `gh auth status` reported that the configured `KishoreNMproject` token is invalid, so push and manual dispatch could not yet be performed. |
| License review | MIT project license uses verified repository owner identity `KishoreNMproject`. The 30 nested runtime JARs' LICENSE/NOTICE resources were copied when present; Apache, Jakarta EPL 2.0, and SLF4J MIT files are included. Logback 1.5.20's parent POM declares EPL 1.0/LGPL 2.1, but its JAR contains no complete license text; the candidate contains the release notice and links, not full terms. Legal selection/full-text compliance remains unresolved and blocks public publication. |
| Environment and product evidence | No clean Windows environment or graphical browser walkthrough was used. The owner-reported browser walkthrough remains separately recorded; no digital signature is applied by approval. |

The installed model identifier and reasoning effort were not exposed. The preparation changes were committed as `a317fa2` (`Prepare ShareSafe 1.0.0 release candidate`) and pushed to `origin/main`. `gh auth status` then reported the configured account token as invalid; the GitHub connector confirmed no `workflow_dispatch` run for this commit, and no browser was available to dispatch it. The workflow run and artifact are therefore still unverified. No release tag or GitHub Release was created. Lifecycle Ship remains in progress and incomplete pending a successful workflow run, owner/legal review, final manual publication approval, and final release/demo evidence.

## Logback License and Source Follow-up (2026-12-10)

This follow-up addresses the missing Logback legal texts and source materials identified above. It preserves the prior record as historical evidence and does not claim Ship completion. The license is not a legal opinion.

| Command / check | Observed result |
| --- | --- |
| Read Logback v_1.5.20 `LICENSE.txt`, Maven Central `logback-parent:1.5.20` POM, Eclipse Foundation EPL 1.0 text/FAQ, GNU LGPL 2.1 full text, and the upstream source tag | The exact version offers EPL 1.0 or LGPL 2.1 at the recipient's choice. EPL 1.0 section 3 requires source availability instructions for object-code distribution under the distributor's terms. LGPL 2.1 contains corresponding-source and combined-work requirements. Both full license texts and source are included in the candidate; legal review of the combined executable's precise obligations remains open. Later Logback releases have different license metadata, so this conclusion is specific to 1.5.20. |
| `Invoke-WebRequest` of official Eclipse EPL 1.0 and GNU FTP LGPL 2.1 license texts | Sandbox request failed DNS resolution; the same retrieval with approved network access succeeded. The saved materials are `docs/release/licenses/EPL-1.0.html` and `docs/release/licenses/LGPL-2.1.txt`. |
| `Invoke-WebRequest` of `https://github.com/qos-ch/logback/archive/refs/tags/v_1.5.20.zip`; `Get-FileHash -Algorithm SHA256` | Downloaded the upstream tagged source archive to ignored `target/release-sources/`. SHA-256: `6da5c81ffc740e4c20116e18404d7ea1fcc345113205c563652099a2999d88ee`. It contains the project POM and both `logback-classic` and `logback-core` source trees. The release packager pins and checks this hash before inclusion. |
| Enumerate `BOOT-INF/lib/*.jar` and nested `META-INF/(LICENSE|NOTICE)` resources in `target/sharesafe-1.0.0.jar` | 30 runtime JARs were checked. All 30 have coordinates in `THIRD-PARTY-NOTICES.txt`. 28 contain embedded license/notice resources that the packager copies; Logback's two JARs do not, and their external notice/full texts/source are now added. SnakeYAML 2.4 has no embedded META-INF license/notice; it is covered by the included common Apache 2.0 text, and its no-resource finding is recorded in the notice. No other missing notice or license text was found in this resource inventory. |
| First sandboxed final rerun of `pwsh -NoProfile -ExecutionPolicy Bypass -File .\scripts\package-release.ps1` | Node checks passed; Maven reached Spring Boot test startup and then stalled without producing test completion. It was interrupted and is not counted as a pass. |
| Same package command rerun with approved cache/network access | Exit 0. Node suite: 40 passed. Maven `clean verify`: 31 JUnit tests passed, 0 failures/errors/skips; `BUILD SUCCESS`. Runtime coordinate inventory check passed for 30 libraries. Candidate ZIP built with required top-level files, 56 third-party license resource files, full Logback license texts, and the pinned source archive. Packaged notice text includes the SnakeYAML no-embedded-resource note. |
| `certutil -hashfile target\release-candidate\ShareSafe-1.0.0-windows.zip SHA256`; compare to sidecar | Exit 0; independently computed SHA-256 matched the final sidecar: `950c1a37c2865202616142838dd51ac2a9b92c733b4f6edf4aa0abc429b12718`. ZIP contained 63 files, including all ten explicitly checked release/license/source entries. The included Logback source ZIP independently matched its pinned SHA-256. |
| Extract final ZIP to `target/release-final-smoke-4a41eae62a59439ea42666e441be7cdc`; run `java -jar ShareSafe-1.0.0.jar`; GET `/api/status` and `/`; `node scripts/verify-original-preservation.cjs` | Status `UP`, home HTTP 200. Synthetic localhost API/workflow SHA check passed: original fixture hash remained `6b0d7bedf99392819322205ce2c57b89d691d130dcec448c69338ff6151ce5f7` before and after. The app process was stopped. No graphical-browser or clean-environment claim is made. |
| First interactive console smoke attempt; `Get-NetTCPConnection` follow-up | The shell-run process was no longer reachable by the later request and the listener inspection returned an access error. The packaged JAR was restarted as a managed hidden process; the complete final-archive API/hash smoke check above then passed. |
| `gh auth login --hostname github.com --git-protocol https --web`; `gh auth status` | Official GitHub CLI device flow completed with owner interaction. `gh auth status` exited 0 and reported the configured `KishoreNMproject` account logged in using the OS keyring and HTTPS Git. The CLI masked its token; no token or one-time code is recorded in the repository or Evidence Pack. |
| Model / reasoning effort | Not exposed in this execution session. |

### GitHub Actions execution and artifact

| Command / action | Observed result |
| --- | --- |
| `git commit -m "Complete ShareSafe third-party license materials"`; `git push origin main` | Commit `8d2b16c776c1a30864a4593267bff572c30d2e69` created and pushed successfully to `origin/main`. |
| `gh workflow run release-candidate.yml --ref main` | Manual dispatch succeeded. Run [48529872620](https://github.com/KishoreNMproject/share-safe/actions/runs/48529872620) targeted the pushed commit. |
| `gh run watch 48529872620 --interval 10 --exit-status`; `gh run view 48529872620 --json url,status,conclusion,headSha,event,workflowName,createdAt,updatedAt,jobs` | Exit 0; workflow conclusion `success`, event `workflow_dispatch`, head `8d2b16c776c1a30864a4593267bff572c30d2e69`. Checkout, Java 21, Node.js 22, test/package, and upload steps all succeeded. |
| `gh run view 48529872620 --log | Select-String -Pattern 'Tests run:|# tests|# pass|# fail|Release candidate:|SHA-256:|Runtime libraries inventoried:|BUILD SUCCESS|error|warning'` | Log summary showed Node 40 passed, 0 failed; JUnit 31 passed, 0 failures/errors/skips; Maven `BUILD SUCCESS`; runtime inventory 30; candidate ZIP and checksum emitted. Mockito/Byte Buddy dynamic-agent warnings were non-fatal. Raw workflow logs were not saved. |
| `gh run download 48529872620 --dir target\workflow-artifact` | Downloaded the workflow artifact locally under ignored `target/`; it was not staged or committed. |
| Workflow artifact ZIP and sidecar verification | `ShareSafe-1.0.0-windows.zip` in the workflow artifact has SHA-256 `22c26254bf76bdd896cebdbbff2c7dc42af64e859bbb31c027b3e883bce883a9`; its sidecar matched. The workflow ZIP contains 63 files, including all required distribution items, both Logback license texts, the updated SnakeYAML note, and the Logback source archive with the pinned source SHA-256. |
| Local versus workflow artifact checksum comparison | The local candidate hash is `950c1a37c2865202616142838dd51ac2a9b92c733b4f6edf4aa0abc429b12718`, distinct from the workflow artifact's hash. Comparing ZIP entries showed seven differing UTF-8 text resources inside the executable JAR; representative files (`app.js`, `styles.css`, `application.properties`) were LF locally and CRLF in the Windows Actions checkout. Compiled classes and other JAR entries matched. Each checksum is valid for its own exact artifact; the workflow sidecar is the one associated with the workflow upload. The release ZIP is not byte-for-byte reproducible across these checkout line-ending settings. |
| Extract workflow artifact; start `ShareSafe-1.0.0.jar`; GET `/api/status` and `/`; `node scripts/verify-original-preservation.cjs` | Workflow-produced JAR started locally; status `UP`, home HTTP 200, synthetic fixture hash remained `6b0d7bedf99392819322205ce2c57b89d691d130dcec448c69338ff6151ce5f7` before and after localhost API/workflow verification. The process stopped cleanly. No graphical browser or clean-environment verification is claimed. |

The source and license materials are included, but the exact legal terms for distributing the MIT-licensed ShareSafe application alongside a Logback binary under either recipient-selected EPL 1.0 or LGPL 2.1 remain subject to qualified review. GitHub Actions has produced and uploaded a successful release-candidate artifact; no tag or public release was created. Lifecycle Ship remains in progress and incomplete. Owner-reported product validation remains separate from Codex verification; symlink exclusion is not enforced and historical privacy exposure remains disclosed.

The only package-material exceptions found in embedded JAR resources were Logback and SnakeYAML; the candidate now adds the missing Logback materials and the common Apache text used by SnakeYAML. The v1.0.0 candidate artifact is generated but remains under ignored `target/`. The historical account-path disclosure, no-symlink-enforcement limitation, and separation of owner product validation from Codex verification remain unchanged. The public release gate is not exercised; Ship remains in progress and incomplete.

## Final v1.0.0 Release Hardening (2026-12-10)

This work updates license notices/materials and build repeatability only; no application features or dependencies changed. Owner-reported product validation remains solely in `docs/product-validation/`. Symlink exclusion remains unenforced and the historical local account-path exposure remains disclosed; history was not rewritten.

| Command / action | Observed result |
| --- | --- |
| `node --test src/test/js/workflow.test.cjs src/test/js/batch-workflow.test.cjs src/test/js/app.test.cjs` | Exit 0; 40 passed, 0 failed. |
| `node --check` for `app.js`, `workflow.js`, `batch-workflow.js`, `check-doc-links.cjs`, and `verify-original-preservation.cjs` | Exit 0 for all five files. |
| `node scripts/check-doc-links.cjs` | Exit 0; local Markdown links valid across 22 files; anchor fragments are not checked. |
| PowerShell AST parse of `scripts/package-release.ps1`; `git diff --check` | Both passed. |
| `scripts/package-release.ps1` (two independent clean builds) | Both completed successfully. Each run reported Node 40/40; Maven `clean verify` with JUnit 31/31, no failures/errors/skips; Maven `BUILD SUCCESS`; 30 runtime libraries inventoried; 67 ZIP entries; no release published. |
| Local candidate comparison | Both builds produced SHA-256 `225a48359a37f70c6b0fa61eaea1ff68b56e4b32585472a9b2544b4b9135a3a5`. Candidate sidecar and `certutil -hashfile ... SHA256` agreed. All 67 ZIP entries used the normalized timestamp `2026-01-01T00:00:00`. This verifies repeatability on this machine. |
| Source material checks | Jakarta Annotations 2.1.1 source JAR hash matched the pinned `4b8abc5d33e33ad0cc53588532dafece90135cc83629429534af1c0900747094`; source metadata reported version 2.1.1 and included source, LICENSE, and NOTICE entries. GPL 2.0 and Classpath Exception texts were fetched from GNU official locations. |
| Extracted candidate launcher smoke; `node scripts/verify-original-preservation.cjs` | The packaged `run-sharesafe.cmd` launched the JAR and `/api/status` returned `UP` on `127.0.0.1:8080`; synthetic API/workflow check passed. Fixture SHA-256 was `6b0d7bedf99392819322205ce2c57b89d691d130dcec448c69338ff6151ce5f7` before and after. A CIM process query was denied during cleanup, but follow-up process/listener inspection found no Java process or listener on port 8080. This was localhost/API plus Node workflow verification, not a graphical browser or clean-environment test. |

The baseline CI run `48529872620` predates these changes and is not evidence for this candidate. After the change set is committed and pushed, dispatch a new workflow run and compare its artifact with the local candidate. A successful local repeat-build is not a substitute for that comparison. The exact legal effect of ShareSafe's combined executable notices and recipient license options still requires qualified review; no legal compliance certification is claimed. Model identifier and reasoning effort were not exposed.

### Pushed candidate CI and cross-build comparison

| Command / action | Observed result |
| --- | --- |
| `git commit -m "Harden ShareSafe release packaging"`; `git push origin main` | Commit `24543a1424ddf0f3a48e56e0c8a909ff521cf1c1` was pushed to `origin/main`. |
| `gh workflow run release-candidate.yml --ref main`; `gh run watch 48539816179 --interval 10 --exit-status`; `gh run view 48539816179 --json ...` | Run [48539816179](https://github.com/KishoreNMproject/share-safe/actions/runs/48539816179) completed successfully on exact head SHA `24543a1424ddf0f3a48e56e0c8a909ff521cf1c1`; Node 40/40, JUnit 31/31, Maven `BUILD SUCCESS`, runtime inventory 30, and artifact upload succeeded. Only non-fatal Mockito/Byte Buddy dynamic-agent warnings appeared. |
| `gh run download 48539816179 --dir target/workflow-artifact-hardening`; independently hash and inspect ZIP | CI ZIP has 67 entries and all checked release/license/source entries. Its sidecar matched SHA-256 `6ecbdd84f37818af1569595f591444c20129904ceca103cb607985ca5527bc68`. Jakarta source hash matched the pin. The download remains ignored under `target/`. |
| Local versus CI ZIP comparison | **Byte-for-byte reproducibility was not achieved.** Local ZIP SHA-256 is `225a48359a37f70c6b0fa61eaea1ff68b56e4b32585472a9b2544b4b9135a3a5`; CI ZIP SHA-256 is `6ecbdd84f37818af1569595f591444c20129904ceca103cb607985ca5527bc68`. Both have 67 entries and differ in one entry only, `ShareSafe-1.0.0.jar`; each JAR is 21,074,393 bytes. Its byte SHA-256 differs (local `9427aa74b73aa421a849628e0e09975f13680b2e5039ef114fead94626654b40`, CI `2ea2785efdaa296211d58919917c519c89e8ae2b069eed1e0b4f56915b2ea505`), while all 200 expanded JAR entries matched by name, expanded content, size, timestamp, and sequence. The remaining difference is at JAR archive-byte level; its precise serialization/compression cause was not conclusively isolated. |
| Extract CI ZIP; launch `run-sharesafe.cmd`; check `/api/status`; run `node scripts/verify-original-preservation.cjs` | Status `UP`; synthetic check passed with source SHA-256 `6b0d7bedf99392819322205ce2c57b89d691d130dcec448c69338ff6151ce5f7` unchanged. Follow-up inspection found no process or listener left on port 8080. This remains localhost/API plus Node workflow verification, not clean-environment or graphical-browser verification. |

No tag or GitHub Release was created. The CI artifact is the authoritative candidate produced from the pushed implementation commit; publish only that exact ZIP and matching sidecar after qualified legal review and the owner publication gate. Local/CI byte equality remains a documented limitation, not a passed check.

### Execution notes

- Initial `gh auth status` reported the stored credential invalid. The official `gh auth login --hostname github.com --git-protocol https --web` device flow completed with owner authorization; a subsequent `gh auth status` confirmed the account through the OS keyring. No access token or one-time code was recorded in files.
- The first sandboxed `git add` for the post-CI evidence update was denied while creating `.git/index.lock`; inspection found no lock file and no active Git process. The same three Evidence Pack files were staged successfully with the required elevated Git operation. The staged privacy scan found zero credential/private-key/local-account-path patterns, zero raw logs, and no `data/db.json`.

### Owner-selected license route verification (2026-12-10)

| Command / check | Observed result |
| --- | --- |
| Inspect `AGENTS.md`, the four ShareSafe repository skills, release notice/templates, packaging script, current Git state, and version-specific upstream Logback/Jakarta license materials | Baseline `main` was clean at `ca80f248ca6942bf60d4c130ce6bf095c79fcdea`. Found contradictory wording in `docs/release/THIRD-PARTY-NOTICES.txt`: it said no Logback route was selected while also saying Jakarta EPL 2.0 was selected. Owner-directed correction states Logback EPL 1.0 and Jakarta EPL 2.0 as the distribution routes and retains each upstream alternative notice and license text. |
| `node scripts/check-doc-links.cjs`; wording assertions; `git diff --check` | Documentation links valid across 22 files; selected-route wording assertions passed; diff whitespace check passed. |
| `./scripts/package-release.ps1` | Initial sandboxed attempt completed Node tests (40/40) and entered Maven, then stalled fetching pinned upstream source archives; it was interrupted (exit 1). The same command was rerun after network permission: 40 Node tests passed, 31 JUnit tests passed (0 failures/errors/skips), Maven `BUILD SUCCESS`, 30 runtime libraries inventoried, package script returned exit 0. Non-fatal Mockito/Byte Buddy dynamic-agent warnings occurred. |
| Inspect generated `target/release-candidate/ShareSafe-1.0.0-windows.zip` with .NET `ZipArchive`; compare packaged `THIRD-PARTY-NOTICES.txt` with repository source; verify expected license/source entries and Jakarta upstream alternatives | ZIP has 67 entries. Required Logback EPL/LGPL notices and texts, Jakarta `LICENSE.md`/`NOTICE.md`, GPL/ClassPath texts, and both versioned source archives are present. Packaged notice exactly matches repository source; Jakarta notice contains EPL 2.0 and its conditional GPL/ClassPath option. A first exact-phrase assertion did not account for upstream line wrapping; after whitespace normalization the content check passed. |
| `Get-FileHash -Algorithm SHA256` and compare ZIP sidecar | Independent SHA-256 `c18e68733a8b80034152bffbdc6cf903ef17ef8ef9037c32c5a7facaa87890d0` matched the generated sidecar. Artifact is ignored under `target/`, not committed. |

This verifies the selected-route wording and release package materials; it is not a legal opinion or compliance certification. No application behavior or dependency changed. No tag or release was created. Qualified legal review remains outstanding. The active model identifier and reasoning effort were not exposed.

### Owner-approved v1.0.0 tag candidate (2026-12-10)

| Command / action | Observed result |
| --- | --- |
| `git status --short --branch`; `git rev-parse HEAD`; `git ls-remote origin refs/heads/main refs/tags/v1.0.0 'refs/tags/v1.0.0^{}'` | Clean `main`; local `HEAD` and `origin/main` were `845db1eebbd26541526ffd945c101264833c9d81`. No remote `v1.0.0` ref existed before creation. `pom.xml` version was 1.0.0 and release files/workflow were present. |
| `git tag -a v1.0.0 845db1eebbd26541526ffd945c101264833c9d81 -m "ShareSafe v1.0.0"`; `git rev-parse 'v1.0.0^{commit}'`; `git push origin refs/tags/v1.0.0` | Owner approved the exact tag and commit. The annotated tag resolved to the approved SHA and push succeeded. The first PowerShell tag-dereference attempt parsed incorrectly and failed; the quoted revision command then passed. |
| `gh run list --workflow release-candidate.yml --limit 10 --json ...`; `gh run watch 48554269550 --interval 10 --exit-status`; `gh run view 48554269550 --json ...` and filtered log | [Run 48554269550](https://github.com/KishoreNMproject/share-safe/actions/runs/48554269550) completed successfully, event `push`, ref `v1.0.0`, head SHA exactly `845db1eebbd26541526ffd945c101264833c9d81`. Node tests 40/40; JUnit 31/31 (0 failures/errors/skips); Maven `BUILD SUCCESS`; 30 runtime libraries inventoried; artifact upload succeeded. |
| `gh run download 48554269550 --dir target/tagged-v1.0.0` | Downloaded the ZIP and sidecar to ignored `target/tagged-v1.0.0/ShareSafe-v1.0.0-release-candidate/`. |
| PowerShell `Get-FileHash`; inspect with .NET `ZipArchive`; compare packaged notice with tagged checkout | CI ZIP SHA-256 `a5afd1a693a89ec811688e51078fc15558188ce2d1185f0de8912bfccd0a1186` matched the downloaded sidecar and CI log. 67 entries; runnable JAR/launcher/instructions, license texts and notices, both source archives, and the conditional upstream license alternatives were present. Packaged third-party notice matched the tagged source. |

Artifact path (ignored local download): `target/tagged-v1.0.0/ShareSafe-v1.0.0-release-candidate/ShareSafe-1.0.0-windows.zip`; sidecar is the same path plus `.sha256`. CI artifact is authoritative; no cross-environment byte-equality claim is made. The Java 21 clean-environment browser workflow in `release-demo.md` is pending owner execution. It is separate from the owner's earlier reported walkthrough in `docs/product-validation/`. No GitHub Release was published. Qualified licensing review remains outstanding; historical privacy exposure and unenforced symlink limitation remain disclosed. Ship is not complete. Model identifier and reasoning effort were not exposed.

## Pre-publication release preparation check (2026-12-28)

Purpose: recover the current tagged release state, verify the retained authoritative artifact, and prepare publication documentation without publishing or rebuilding.

| Check | Actual result |
| --- | --- |
| `git status --short --branch` and `git rev-parse HEAD` | Clean local `main`; HEAD `5780c5f9396d2fa5346a5fc249df034db51d6b68`. |
| `git rev-parse 'v1.0.0^{commit}'` | Tag resolves locally to `845db1eebbd26541526ffd945c101264833c9d81`. |
| Initial `git ls-remote origin refs/heads/main` | Could not resolve `github.com` on the first attempt. A later push and remote query succeeded, as recorded below. |
| `Get-FileHash target/tagged-v1.0.0/ShareSafe-v1.0.0-release-candidate/ShareSafe-1.0.0-windows.zip -Algorithm SHA256` | PASS. Local ZIP is 20,640,593 bytes and SHA-256 is `a5afd1a693a89ec811688e51078fc15558188ce2d1185f0de8912bfccd0a1186`, matching its `.sha256` sidecar. |
| `tar -tf ...ShareSafe-1.0.0-windows.zip` | PASS. Archive listing returned 67 entries; sampled entries include `ShareSafe-1.0.0.jar`, `INSTALL.txt`, `LIMITATIONS.txt`, and third-party license materials. Full content verification remains the previously recorded CI-artifact check, not a new clean extraction test. |

At this pre-publication checkpoint, no application tests, package build, runtime launch, or browser workflow were repeated. Existing successful CI and prior owner product validation remain recorded separately. The initial remote lookup failed at DNS; a later read-only GitHub Release lookup returned not found. Model identifier and reasoning effort were not exposed. The release description was `docs/release/GITHUB_RELEASE_v1.0.0.md`. At this pre-publication checkpoint the Evidence Pack and lifecycle Ship were incomplete; the actual publication outcome is recorded below.

Follow-up remote checks: the normal `git push origin main` succeeded (`5780c5f..533014a`). `git ls-remote origin refs/heads/main` returned `533014a25c63755c6f373d6a50f7d682410ebc4c`, matching local HEAD. `git ls-remote origin refs/tags/v1.0.0` returned the existing annotated tag object. The read-only GitHub Release lookup returned “release not found” (exit 1). Later GitHub API queries for repository visibility and run `48554269550` failed to connect, so those were not freshly verified. Earlier recorded successful CI evidence and this session's artifact checksum are unchanged.

## Public v1.0.0 release verification (2026-12-28)

Owner decision: qualified legal review has not been performed. The owner authorized publication based on the existing technical package review, provided no concrete unmet redistribution obligation was identified, while acknowledging that this is not legal advice or certification. The focused package check found the documented EPL 1.0 Logback notice and license texts, Logback source archive, Jakarta Annotations EPL 2.0 license/notice and source JAR, plus the listed third-party license materials in the ZIP. No concrete missing redistribution file was identified. Legal interpretation of the combined executable and third-party terms remains disclosed as unresolved.

| Check | Actual result |
| --- | --- |
| `$zip`/`$sum` set to the retained ZIP and sidecar; `gh release create v1.0.0 $zip $sum --repo KishoreNMproject/share-safe --verify-tag --title 'ShareSafe v1.0.0' --notes-file docs/release/GITHUB_RELEASE_v1.0.0.md` | Succeeded. Public release URL: https://github.com/KishoreNMproject/share-safe/releases/tag/v1.0.0. Tag remains the existing `v1.0.0` at `845db1eebbd26541526ffd945c101264833c9d81`. |
| `gh release view v1.0.0 --repo KishoreNMproject/share-safe --json url,tagName,isDraft,isPrerelease,assets` | Succeeded. `isDraft=false`, `isPrerelease=false`; ZIP and sidecar uploaded. GitHub reported ZIP size 20,640,593 bytes and digest `sha256:a5afd1a693a89ec811688e51078fc15558188ce2d1185f0de8912bfccd0a1186`. |
| `gh release download v1.0.0 --repo KishoreNMproject/share-safe --pattern 'ShareSafe-1.0.0-windows.zip' --pattern 'ShareSafe-1.0.0-windows.zip.sha256' --dir $dir`; `Get-FileHash` on the downloaded ZIP; sidecar comparison | PASS. Public ZIP was downloaded; size 20,640,593 bytes; hash exactly `a5afd1a693a89ec811688e51078fc15558188ce2d1185f0de8912bfccd0a1186`, matching both sidecar and tagged CI artifact. Temporary path was not added to repository evidence. |

No application tests or build were rerun because application code and dependencies did not change. Existing successful tag-triggered CI remains the build/test evidence. Product validation remains separate. The public distribution step is complete; owner Clear/reset and clean-environment checks remain unverified, the development PC was not represented as clean, symbolic-link exclusion is not enforced, and cross-environment byte equality remains unresolved. Model identifier and reasoning effort were not exposed.

## Official GFG submission-material cross-check (2026-12-28)

Read the official [Build with Codex page](https://www.geeksforgeeks.org/build-with-codex) and [Activation Guide PDF](https://media.geeksforgeeks.org/auth-dashboard-uploads/main.pdf). The page describes a five-checkpoint live workshop and says to submit the build. The activation guide's form illustration shows Name, Email, and a final activation-summary screenshot upload; its screenshot contents are OS/shell, tools and versions, test outcomes, and limitations/errors. This is evidence about the activation form only. The reviewed public materials do not expose a separate one-month project-submission form schema. The project handoff links are listed in this Evidence Pack's GFG submission handoff section. The actual GFG submission was not made by Codex; no confirmation is claimed.

## Project-scoped Codex history recovery (2026-12-28)

The supported `mcp__codex_app__list_projects` call surfaced a ShareSafe-labeled local workspace that did not match the requested E-drive checkout. A `mcp__codex_app__list_threads` query using that local project ID with `source=codex` returned that `projectId` is only supported for active ChatGPT history. A project-scoped `source=chatgpt` query for the same local project ID returned no records. No unfiltered history query was made to avoid retrieving unrelated chats. A repository-scoped `rg --files` search for transcript/session/conversation/JSONL files under `docs/evidence-pack` and `.agents` found none. Exact transcripts, thread IDs, per-message times, and usage metadata remain unavailable.

Official public-source review: the GFG [Build with Codex page](https://www.geeksforgeeks.org/build-with-codex) describes a five-checkpoint workshop and says to submit the build. The [Activation Guide PDF](https://media.geeksforgeeks.org/auth-dashboard-uploads/main.pdf) illustrates Name, Email, and a final summary screenshot upload; screenshot contents are OS/shell, tools/versions, test outcomes, and limitations/errors. This does not establish the schema of a separate one-month project form.


GitHub release API record: 1.0.0 was published at 2026-12-28T05:28:10Z (10:58:10 IST). This is the release publication timestamp, not a Codex session timestamp.

Final public link check: GitHub's public repository API reported `private=false` and `main` at commit `c2aade3e422e751cbe877014afdf4f7115886fab`. Public fetches of `AGENTS.md`, `FINAL-SUBMISSION-PACK.md`, and `session-index.md` succeeded. The v1.0.0 release API reported non-draft/non-prerelease status and both assets; the authoritative ZIP digest matched the verified release download. Local Git status after push was clean.
