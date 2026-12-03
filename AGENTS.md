# ShareSafe Contributor Guide

ShareSafe — “Inspect. Sanitize. Share with confidence.” — is a local-first application that detects sensitive information in files and lets people review and redact it before sharing sanitized copies. Keep work within this scope; do not send scanned files or their contents to external services.

## Approved Stack and Project Map

The stack is Java 21, Spring Boot 3.5.7, Maven, HTML, CSS, vanilla JavaScript, and JUnit 5. The app binds to `127.0.0.1:8080` and processes files locally. `com.sharesafe.web` contains home/status routes, local request checks, security headers, and `POST /api/scans`. `com.sharesafe.scan` validates and strictly decodes bounded `.txt` input and returns structured findings. `com.sharesafe.detection` contains deterministic email, phone-like, credential-assignment, API-token, and PEM private-key rules. `src/main/resources/static/workflow.js` manages browser-memory validation, scanning, finding selection, and selected-span redaction; `app.js` renders the accessible UI and download controls. `com.sharesafe.storage` and Java `redaction` remain placeholders; the server retains no scan content and does not redact. Browser workflow tests are under `src/test/js` and use Node's built-in test runner without npm dependencies; Java tests are under `src/test/java`.

## Build, Run, and Verification

In this Windows environment, Java reports `user.home` as `C:\`, so use `-Dmaven.repo.local=$env:USERPROFILE\.m2\repository` to use the existing user Maven cache. Run `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` for Java tests, `node --test src/test/js/workflow.test.cjs src/test/js/app.test.cjs` for browser workflow/UI tests (Node 18+, no packages), `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` to test and package the executable JAR, and `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run` for local development. Open `http://127.0.0.1:8080/`; check `http://127.0.0.1:8080/api/status` for application status.

## Codex Skills and Checkpoints

Repository skills live in `.agents/skills/`:

- `sharesafe-sdlc-checkpoints`: mandatory before feature work; follow verified workshop order and stop at the requested checkpoint.
- `sharesafe-java-tdd`: mandatory for Java behavior or test changes.
- `sharesafe-secure-file-processing`: mandatory for handling files, findings, or sanitized output.
- `sharesafe-evidence-pack`: mandatory at each checkpoint and for test, build, runtime, and release evidence.

Do not implement a feature before its required workshop checkpoints and owner approvals. The owner-confirmed lifecycle stages are Understand, Plan, Set up, Build, Test, Debug, Review, and Ship, sourced from the workshop recap for `Day One on a Legacy Codebase.pdf`. These are distinct from checkpoints CP1 Explain, CP2 Diagram, CP3 Test, CP4 Fix, and CP5 Pull Request. Start new behavior with tests before implementation, and work one module at a time.

## Engineering Discipline

- Start with characterization tests when changing existing behavior and suitable behavior is not already captured by tests.
- Work on one module at a time; keep each change focused and verify it before moving on.
- Never modify `data/db.json`, if that path is introduced.
- The project owner has approved only the foundational dependencies documented in `docs/architecture.md` for initial bootstrap. Do not add any other dependency without explicit owner approval. After bootstrap, approval is required for every new dependency.
- Never overwrite, alter, or delete a user's original file. Write sanitized results as separate copies and make the output destination clear.
- Keep all scanned bytes and findings local; never send them to external services, including AI services.
- The project remote is `https://github.com/KishoreNMproject/share-safe.git`. After verifying and locally committing each completed change set, push it to this remote unless the active task says not to. Never force-push, and do not push scanned files, secrets, or unrelated content.

## Agent and Privacy Rules

Codex must perform development tasks, and GPT models only may be used. Process files locally. Do not upload, transmit, or expose scanned files, extracted content, or sensitive findings to external services, including for AI processing. Keep logs and test fixtures free of real sensitive data.

Maintain `docs/evidence-pack/` as work progresses. Record prompt purpose, decisions/approvals, commands and actual results, tests, artifacts, commits, failures, and remaining work. Record the active model or reasoning effort only when directly observable; never infer them or claim unverified test or completion evidence.
