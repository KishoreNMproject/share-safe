# ShareSafe Contributor Guide

ShareSafe — “Inspect. Sanitize. Share with confidence.” — is a local-first application that detects sensitive information in files and lets people review and redact it before sharing sanitized copies. Keep work within this scope; do not send scanned files or their contents to external services.

## Approved Stack and Project Map

The stack is Java 21, Spring Boot 3.5.7, Maven, HTML, CSS, vanilla JavaScript, and JUnit 5. The app binds to `127.0.0.1:8080` and processes files locally. `com.sharesafe.web` contains the home/status routes, local request checks, and security headers. `com.sharesafe.scan`, `detection`, `redaction`, and `storage` are package placeholders; do not treat their planned behavior as implemented. The UI is in `src/main/resources/static`; shell tests are under `src/test/java`. Update this map as modules are implemented.

## Build, Run, and Verification

In this Windows environment, Java reports `user.home` as `C:\`, so use `-Dmaven.repo.local=$env:USERPROFILE\.m2\repository` to use the existing user Maven cache. Run `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` for automated tests, `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` to test and package the executable JAR, and `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run` for local development. Open `http://127.0.0.1:8080/`; check `http://127.0.0.1:8080/api/status` for application status.

## Engineering Discipline

- Start with characterization tests when changing existing behavior and suitable behavior is not already captured by tests.
- Work on one module at a time; keep each change focused and verify it before moving on.
- Never modify `data/db.json`, if that path is introduced.
- The project owner has approved only the foundational dependencies documented in `docs/architecture.md` for initial bootstrap. Do not add any other dependency without explicit owner approval. After bootstrap, approval is required for every new dependency.
- Never overwrite, alter, or delete a user's original file. Write sanitized results as separate copies and make the output destination clear.

## Agent and Privacy Rules

Codex must perform development tasks, and GPT models only may be used. Process files locally. Do not upload, transmit, or expose scanned files, extracted content, or sensitive findings to external services, including for AI processing. Keep logs and test fixtures free of real sensitive data.
