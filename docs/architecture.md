# ShareSafe MVP Architecture

## Selected Stack and Dependencies

Use a single Java 21 Spring Boot 3.5.7 application built with Maven. This release is the initial project version and is pinned by the Maven parent. Serve a same-origin static interface made with HTML, CSS, and vanilla JavaScript from Spring Boot's static resources. Use JUnit 5 through Spring Boot's test starter.

Foundational dependencies:

| Coordinate | Scope | Purpose |
| --- | --- | --- |
| `org.springframework.boot:spring-boot-starter-web` | Runtime | Embedded HTTP server, Spring MVC upload/download endpoints, and static resource serving. Its standard logging support is transitive; do not log scanned values or add another logging dependency. |
| `org.springframework.boot:spring-boot-starter-test` | Test | JUnit Jupiter and Spring test support for unit and HTTP integration tests. |

Use the Spring Boot Maven parent/BOM to manage compatible versions and `spring-boot-maven-plugin` to run/package the application; the plugin is build tooling, not an application dependency. Use Java standard libraries for regex, UTF-8 decoding, and file-name handling. Do not add a database, security framework, JavaScript library, OCR/parser package, or logging dependency for the MVP. Any additional dependency after the initial approved bootstrap requires owner approval.

## Deployment and Module Responsibilities

This is one local process, not a distributed service. The application binds to `127.0.0.1:8080`; startup fails if that binding cannot be established. The `web` request filter rejects unrecognized Host values, rejects cross-origin requests, and adds the documented security headers. Do not enable remote management endpoints, CORS, or external telemetry. Serve the UI from the same origin.

Current package/resource map:

- `com.sharesafe`: Spring Boot application entry point.
- `com.sharesafe.web`: serves the home page and `/api/status`, enforces local Host/Origin checks and security headers, exposes `POST /api/scans`, and maps safe scan errors to JSON.
- `com.sharesafe.scan`: bounds and validates raw `.txt` request bytes, strictly decodes UTF-8 (stripping one leading BOM), orchestrates detection, and returns the scan/finding response. The current endpoint retains no scan or raw content after responding.
- `com.sharesafe.detection`: modular deterministic rules for email, phone-like values, credential assignments, likely API tokens, and recognized PEM private-key blocks. Finding spans use zero-based, end-exclusive UTF-16 offsets; line and column are one-based with code-point columns.
- `com.sharesafe.redaction`: package placeholder for selected-finding validation and output creation; no redaction behavior yet.
- `com.sharesafe.storage`: package placeholder for bounded process-local scan state; no store behavior yet.
- `src/main/resources/static`: accessible HTML, CSS, and vanilla JavaScript home/status UI. Future findings and snippets must use DOM `textContent`; never inject scanned text as HTML. The UI does not yet submit scans or render findings.
- `src/test/java/com/sharesafe`: JUnit shell integration tests and `.txt` scan contract/acceptance tests.

Keep these as package boundaries in one application until measured needs justify a separately approved design.

## File Processing and Redaction Flow

1. The current API accepts `POST /api/scans` with raw `application/octet-stream` bytes and a plain basename in `X-File-Name`. It accepts `.txt` only for this first slice. Multipart upload is not used.
2. The web/scan path rejects content types other than `application/octet-stream`, invalid/path-like filenames, empty files, files over 5 MiB, malformed UTF-8, and NUL bytes. The byte length is checked before reading when available; otherwise the stream is read only through 5 MiB plus one byte. A single leading UTF-8 BOM is removed before decoding and offsets are calculated.
3. Deterministic detection rules run locally. The API returns an opaque scan ID, opaque finding IDs, one category per finding, zero-based/end-exclusive UTF-16 spans, one-based line and code-point column, and short context. Private-key context is replaced with a fixed label. Long finding values do not appear in context; finding count is bounded. Errors are fixed safe JSON and never echo input.
4. Current scanning is synchronous: request bytes/text are used in bounded process memory and are not stored after the response. No file path is opened and the original cannot be modified by this API. The storage package remains a future boundary for an approved review/redaction lifecycle.
5. Browser scan submission and finding rendering, retained scan state, redaction, and sanitized downloads are not implemented. The diagram describes the broader approved MVP target; these later flows remain planned.

## Commands and Verification

In this Windows environment, Java reports `user.home` as `C:\`, so pass `-Dmaven.repo.local=$env:USERPROFILE\.m2\repository` to use the existing user Maven cache. Run `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` for JUnit tests, `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` to test and package the executable JAR, and `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run` to start local development at `http://127.0.0.1:8080/`. The status endpoint is `http://127.0.0.1:8080/api/status`; scanning is available through `POST http://127.0.0.1:8080/api/scans`.

## Initial Test Strategy

The shell suite verifies home/status, loopback binding, and security headers. Scan contract tests use synthetic data for input validation, bounds, structured findings, detector categories, offsets, and unchanged source fixtures. Future review/redaction work should add tests for retained scan expiry/capacity, overlapping spans, selected-only redaction, newline preservation, and keyboard-accessible findings UI. Never use real secrets or personal data in fixtures. No coverage threshold is set.
