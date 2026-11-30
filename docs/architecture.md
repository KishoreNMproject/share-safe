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
- `com.sharesafe.web`: implemented home page serving, `/api/status`, local Host/Origin checks, and response security headers. File upload and download routes are not implemented.
- `com.sharesafe.scan`: package placeholder for scan orchestration and in-memory lifecycle; no scan behavior yet.
- `com.sharesafe.detection`: package placeholder for deterministic typed-span rules; no detection behavior yet.
- `com.sharesafe.redaction`: package placeholder for selected-finding validation and output creation; no redaction behavior yet.
- `com.sharesafe.storage`: package placeholder for bounded process-local scan state; no store behavior yet.
- `src/main/resources/static`: accessible HTML, CSS, and vanilla JavaScript home/status UI. Future findings and snippets must use DOM `textContent`; never inject scanned text as HTML.
- `src/test/java/com/sharesafe`: JUnit shell integration tests for the home page, status response, loopback configuration/connectivity, and security headers.

Keep these as package boundaries in one application until measured needs justify a separately approved design.

## File Processing and Redaction Flow

1. The browser sends the selected file's raw bytes as a bounded `application/octet-stream` request body to the same-origin scan endpoint, with its basename in a safely encoded header. Avoid multipart parsing so the server does not create upload temp files. Reject unexpected Host/Origin values, unsupported extensions, files larger than 5 MiB, NUL bytes, and malformed UTF-8 before detection. Do not trust browser-supplied content type or filename paths.
2. Read acceptable input into bounded memory only. Assign a cryptographically random scan ID; retain text and findings for at most 10 minutes idle, with a small global cap (initial target: four active 5 MiB scans). On capacity exhaustion, return a clear retry message. Clear expired state and all state at process exit.
3. Run deterministic rules locally. Return opaque finding IDs, categories, line/column, and short escaped context. Coalesce overlapping detector spans into one selectable finding carrying all applicable categories. Do not echo full file contents in errors or logs.
4. The browser submits selected finding IDs, not offsets or replacement text. Validate every ID against the live scan and reject an empty selection with a clear response. Redact only selected spans, from end to start; replace content with a category placeholder while preserving line terminators. Never execute, evaluate, or parse the uploaded content as application code.
5. Return the result as a no-store attachment with a distinct `.sanitized` basename. Do not write either input or output to a server path. The user chooses where the downloaded copy is saved; the server never opens or modifies the original file.

## Commands and Verification

In this Windows environment, Java reports `user.home` as `C:\`, so pass `-Dmaven.repo.local=$env:USERPROFILE\.m2\repository` to use the existing user Maven cache. Run `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test` for JUnit tests, `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package` to test and package the executable JAR, and `mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run` to start local development at `http://127.0.0.1:8080/`. The status endpoint is `http://127.0.0.1:8080/api/status`. Bootstrap tests verify the shell and loopback setting; manual verification confirmed the listener is `127.0.0.1:8080` and that the home/status routes respond. As file processing is implemented, also exercise valid/rejected uploads, selected redactions, original-byte preservation, and keyboard flows.

## Initial Test Strategy

Write characterization tests first when changing existing behavior. The bootstrap suite verifies the home page and status JSON, confirms the configured loopback binding and successful loopback connection, and checks security headers. Add tests for each detector's positive/negative synthetic examples; UTF-8/BOM/NUL/malformed input, extension and size boundaries; overlapping spans and selected-only redaction; newline preservation; and filename/header safety. HTTP integration tests should cover errors, scan expiry/capacity, same-origin controls, no-store responses, and localhost binding. UI checks should cover keyboard operation, labels/focus/status announcements, and narrow layouts. Never use real secrets or personal data in fixtures. No coverage threshold is set yet.
