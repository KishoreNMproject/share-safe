# ShareSafe Architecture

## Stack and dependencies

ShareSafe is one Java 21 / Spring Boot 3.5.7 application built with Maven. Spring Boot serves the same-origin HTML, CSS, and vanilla JavaScript UI and the localhost API. JUnit 5 and Spring test support come from `spring-boot-starter-test`. The browser workflow uses Node's built-in test runner and adds no npm dependency. JSON validation uses Jackson already included by the web starter; XML validation uses hardened JDK APIs. No new dependency, database, JavaScript framework, or external service is used.

## Runtime boundary and module map

The application binds only to `127.0.0.1:8080`. The local request filter checks Host and same-origin requests, sets a restrictive CSP and no-store headers, and blocks cross-origin state-changing requests. All browser requests use the same origin.

- `com.sharesafe`: Spring Boot entry point.
- `com.sharesafe.web`: home/status routes, local request checks, security headers, per-file scan endpoint, and safe error mapping.
- `com.sharesafe.scan`: explicit extension registry, byte and concurrency limits, strict UTF-8 decoding, JSON/XML syntax checks, scan orchestration, response metadata, and finding spans.
- `com.sharesafe.detection`: deterministic email, phone-like, credential-assignment, likely API-token, and PEM private-key rules.
- `src/main/resources/static/index.html`: individual/multiple-file and folder pickers, progress, per-file findings, selection controls, redaction, and download actions.
- `src/main/resources/static/app.js`: DOM interaction, accessible text rendering, summaries, and per-file download controls.
- `src/main/resources/static/workflow.js`: one file's in-memory validation, API request, finding selection, UTF-16 redaction, and output content.
- `src/main/resources/static/batch-workflow.js`: selection/path validation, folder limits, sequential per-file orchestration, summary, cancellation, and output naming.
- `src/main/resources/static/styles.css`: responsive UI styling and visible focus treatments.
- `com.sharesafe.redaction` and `com.sharesafe.storage`: reserved Java packages; redaction is browser-local and no server-side store exists.
- `src/test/java`, `src/test/js`, and `src/test/resources/fixtures`: API, browser workflow, and synthetic multi-format/folder fixtures.

## Supported formats

Each request carries one raw file body as `application/octet-stream` and a plain `X-File-Name` basename. Browser requests add a percent-encoded `X-File-Name-Encoded` basename to preserve Unicode; the server validates the decoded value. The extension registry is case-insensitive and permits:

`.txt`, `.md`, `.csv`, `.log`, `.ini`, `.conf`, `.properties`, `.env`, `.java`, `.js`, `.ts`, `.py`, `.html`, `.css`, `.sql`, `.sh`, `.json`, and `.xml`.

All formats require strict UTF-8; one leading UTF-8 BOM is accepted and excluded from finding offsets. NUL and non-text control bytes are rejected. JSON and XML syntax are validated before the original decoded text is scanned; XML disables DTD, external entities, XInclude, and external schema/DTD access. Other listed formats are treated as UTF-8 text because detection and redaction operate on source text without extracting or rewriting syntax. YAML/YML is unsupported because no YAML parser is present. PDF, DOCX, XLSX, images, archives, and other binary/complex formats are unsupported and are never decoded as text.

## Resource limits

| Limit | Value | Enforcement |
| --- | ---: | --- |
| Individual file bytes | 5 MiB inclusive | Browser precheck and backend bounded read |
| Selected folder entries | 100 | Browser before any request; an over-limit selection is rejected as a whole |
| Aggregate selected bytes | 25 MiB | Browser before any request; an over-limit selection is rejected as a whole |
| Findings per file | 1,000 | Backend scan response |
| Findings per folder run | 1,000 | Browser coordinator; later files are marked skipped and the run is incomplete if the next full result would exceed the limit |
| Active scan request | 1 | Browser sequential queue and backend non-waiting semaphore; a competing request receives HTTP 429 `SCAN_BUSY` |

Unsupported extensions and individually oversized files are reported as unsupported or skipped. Other file failures do not erase successful results from other files. File-count, aggregate-byte, cancellation, and total-finding limits produce an explicit incomplete status; files are never silently truncated. The server sees only one file per request, so folder-wide limits are enforced by the browser coordinator while per-file bytes, per-request findings, and concurrent requests are independently enforced by the server.

## File and data flow

1. The user selects files or a folder. The browser uses the file picker's `File` objects and, for folders, `webkitRelativePath`; it does not upload an archive or send a filesystem path to the server. Relative paths are normalized and rejected if absolute, malformed, or containing `.`/`..` traversal segments.
2. The browser validates the complete selection against count and aggregate-size limits before scanning. It classifies supported, unsupported, oversized, and invalid-path entries and shows their status.
3. Supported files are sent one at a time to same-origin `POST /api/scans`, using raw bytes, `application/octet-stream`, a safe ASCII `X-File-Name` basename, and percent-encoded `X-File-Name-Encoded` for original Unicode identity. No folder path or directory manifest is sent. Reset/cancel aborts the current Fetch and invalidates late results.
4. The backend validates the decoded basename and extension registry, bounds the body, strictly decodes UTF-8, rejects binary indicators, validates JSON/XML where applicable, and scans in bounded local JVM memory. It returns the validated original basename as `filename`, normalized `format`, opaque `scanId`, and structured findings. It opens no user path and retains no contents.
5. A finding has an opaque ID, type, minimal context, and zero-based/end-exclusive UTF-16 code-unit span after BOM removal. Line and column are one-based; columns count Unicode code points. Browser state associates each response with a unique per-file key and relative path, so duplicate basenames or finding IDs in different files remain distinct.
6. Findings start unselected and are rendered with DOM text nodes. The user reviews results by file, then selects findings. Each file's independent workflow replaces only selected spans with `[REDACTED]`; overlaps merge deterministically and line breaks within selected spans are retained.
7. Each sanitized file is downloaded separately. For a folder item, the relative directory path is encoded into a safe flat filename prefix (for example, `team__config.sanitized.json`) because browsers ignore path segments in download names. The original file is never modified or overwritten. No ZIP is built and the server never receives sanitized output.

Folder scanning is operationally limited to directories the user knows contain no symbolic links. Folder selection relies on the browser's native directory picker to return selected File entries. ShareSafe does not resolve or traverse paths on the server; the browser API does not expose portable symbolic-link metadata, so the application cannot detect or enforce symlink exclusion. The server has no filesystem path access.

## Verification

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test
node --test src/test/js/workflow.test.cjs src/test/js/batch-workflow.test.cjs src/test/js/app.test.cjs
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package
```

The Maven parent manages Spring dependency versions. `spring-boot-maven-plugin` is build tooling, not an application dependency. New dependencies require owner approval.

## Privacy and limitations

Content remains in browser/JVM memory only while a file is processed and reviewed. No external service receives bytes, findings, relative paths, or sanitized output. Browser garbage collection is not secure erasure. Local malware, other processes, browser extensions, OS paging, crashes, screen capture, and downloaded-file handling are outside ShareSafe's protection.

Detection is deterministic and heuristic; it may miss sensitive values or flag ordinary text. A successful scan or sanitized filename does not guarantee safety. The current browser directory interface depends on `webkitdirectory` support and has not yet been verified in a graphical browser. YAML/YML, archives, PDF/office documents, images, and other complex/binary formats remain unsupported.
