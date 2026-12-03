# ShareSafe MVP Architecture

## Stack and dependencies

ShareSafe is one Java 21 / Spring Boot 3.5.7 application built with Maven. Spring Boot serves the same-origin HTML, CSS, and vanilla JavaScript UI and the localhost API. JUnit 5 and Spring test support come from `spring-boot-starter-test`. The browser workflow uses Node's built-in test runner for tests; it adds no runtime or npm dependency. No database, JavaScript framework, or external service is used.

## Runtime boundary and module map

The application binds only to `127.0.0.1:8080`. The local request filter checks Host and same-origin requests, sets a restrictive CSP and no-store headers, and blocks cross-origin state-changing requests. Static assets and API requests share the same origin.

- `com.sharesafe`: Spring Boot entry point.
- `com.sharesafe.web`: home/status routes, local request checks, security headers, scan endpoint, and safe error mapping.
- `com.sharesafe.scan`: raw `.txt` byte limits, filename/type validation, strict UTF-8 decoding, scan orchestration, response models, and finding spans.
- `com.sharesafe.detection`: deterministic email, phone-like, credential-assignment, likely API-token, and PEM private-key rules.
- `com.sharesafe.redaction`: reserved Java package; server-side redaction is not implemented or needed by the current browser workflow.
- `com.sharesafe.storage`: reserved Java package; no server-side scan store exists.
- `src/main/resources/static/index.html`: accessible file selection, scan, findings review, redaction, download, and reset interface.
- `src/main/resources/static/app.js`: DOM interaction, accessible rendering using `textContent`, status and download actions.
- `src/main/resources/static/workflow.js`: browser-memory workflow state, validation, API call, finding selection, UTF-16 redaction, overlap handling, and output naming.
- `src/main/resources/static/styles.css`: responsive UI styling and visible focus treatments.
- `src/test/java`: JUnit shell and scan API contract tests.
- `src/test/js/workflow.test.cjs`: dependency-free Node tests for browser workflow logic.

## File and data flow

1. The user selects one `.txt` file. The UI checks the extension, non-empty size, and 5 MiB inclusive limit; it sends nothing until the user chooses **Scan file**.
2. The browser posts the original `File` bytes to same-origin `POST /api/scans` as `application/octet-stream`, with `X-File-Name`. Non-ASCII source names use a safe ASCII request basename for browser header compatibility; the local UI retains the original name for display and the download. The server repeats validation and scans strictly decoded UTF-8 locally.
3. The server returns an opaque scan ID and structured findings. Spans are zero-based, end-exclusive UTF-16 code-unit offsets into decoded text after an optional leading BOM; line/column are one-based and columns count Unicode code points.
4. The browser decodes the selected file with fatal UTF-8 handling and holds its decoded text, findings, and selections in page memory only. Findings start unselected and are rendered as text, never markup.
5. On explicit user action, the browser replaces selected ranges with `[REDACTED]`. Ranges are applied from right to left; overlapping or duplicate spans are merged into one replacement. Original line-break sequences inside selected spans are retained after the marker; all unselected text and line breaks remain unchanged.
6. The browser creates a separately named `.sanitized.txt` Blob and starts a user-initiated download. Neither original nor sanitized content is written by the server. The original `File` is never opened for writing or changed. Reset clears workflow references and UI state.

Content exists temporarily in browser memory and, during the request, in bounded local JVM memory. The scan service does not persist content after its response. No external service receives file content, findings, or sanitized data.

## Build and verification

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test
node --test src/test/js/workflow.test.cjs src/test/js/app.test.cjs
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package
```

The Maven parent manages Spring dependency versions. `spring-boot-maven-plugin` is build tooling, not an application dependency. New dependencies require owner approval.

## Limitations

Detection is deterministic and heuristic; it can miss sensitive data or flag ordinary text. A successful scan or sanitized filename does not guarantee safety. Findings are not persisted server-side, so leaving/reloading the page clears the review state. Browser memory, downloads, OS paging, crash dumps, or a compromised computer remain outside ShareSafe's protection. No automated browser-driving dependency is included; workflow logic is exercised with Node's built-in test runner.
