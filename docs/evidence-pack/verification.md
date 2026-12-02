# Verification and Artifact Log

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

**Not evidenced.** The local shell has a prior reported smoke run, but no `.txt` scanning release, sanitized-file demo, release artifact receipt, or retained recording exists. Do not mark this complete until generated and inspected.
