# ShareSafe Contributor Guide

ShareSafe — “Inspect. Sanitize. Share with confidence.” — is a local-first Windows application for inspecting supported text files, reviewing likely sensitive findings, and downloading separate sanitized copies. Never send file contents or findings to external services.

## Stack and Module Map

Use Java 21, Spring Boot 3.5.7, Maven, HTML/CSS, vanilla JavaScript, JUnit 5, and dependency-free Node tests. The service binds to `127.0.0.1:8080`.

- `com.sharesafe.web`: localhost routes, Host/Origin checks, security headers, errors, `POST /api/scans`.
- `com.sharesafe.scan`: extension registry, bounded input/UTF-8 validation, JSON/XML syntax validation, response metadata and limits.
- `com.sharesafe.detection`: deterministic local email, phone-like, credential, API-token, and PEM rules.
- `src/main/resources/static`: `app.js` UI, `workflow.js` per-file scan/redaction, `batch-workflow.js` folder queue/limits, HTML and styles.
- `src/test/java`, `src/test/js`, `src/test/resources/fixtures`: Java/API tests, browser workflow tests, synthetic fixtures.
- `docs/evidence-pack`: lifecycle and checkpoint evidence. Java `storage` and `redaction` packages remain unused placeholders.
- `scripts`: dependency-free release-candidate packaging and verification; `.github/workflows`: SHA-pinned candidate build workflow.

Supported extensions and current limits are documented in `docs/txt-scanning.md`: 18 UTF-8 text formats, 5 MiB/file, 100 selected entries, 25 MiB aggregate, 1,000 findings/batch, one request at a time. Browser folder selection does not expose portable symlink metadata; do not claim symlink exclusion is verified.

## Build and Verify

There is no Maven Wrapper. On this Windows machine use the existing Maven cache:

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test
node --test src/test/js/workflow.test.cjs src/test/js/batch-workflow.test.cjs src/test/js/app.test.cjs
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run
./scripts/package-release.ps1
```

Open `http://127.0.0.1:8080/`; check `/api/status`. JavaScript tests need Node 18+ only; no npm install is used.
The release script runs Node checks and `mvn clean verify`, then creates a Windows candidate ZIP under ignored `target/release-candidate/`. It never publishes a GitHub Release.

## Engineering and Privacy Rules

- Follow the eight lifecycle stages in order: Understand, Plan, Set up, Build, Test, Debug, Review, Ship. Keep them separate from CP1 Explain, CP2 Diagram, CP3 Test, CP4 Fix, CP5 Pull Request. Use `.agents/skills/sharesafe-sdlc-checkpoints` before feature work; use Java TDD, secure file processing, and Evidence Pack skills when relevant.
- Add focused behavior tests before implementation where practical; characterize existing behavior before changing it. Work on one module at a time and verify it.
- Never modify `data/db.json`. Do not add dependencies without explicit owner approval.
- Never overwrite, alter, or delete originals. Keep content bounded and in memory; do not log raw file data or sensitive findings.
- Keep tests synthetic. Maintain the Evidence Pack with actual commands/results and only directly observable model/reasoning details; never invent evidence.
- Codex performs development; use GPT models only. Commit each completed change set locally. Push only when the active task permits it; do not push for tasks that prohibit remote actions.
