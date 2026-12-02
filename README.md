# ShareSafe

**Inspect. Sanitize. Share with confidence.**

ShareSafe is a local-first application for finding likely sensitive information in text files before sharing them. It aims to help people inspect a file and decide what needs attention. The current project has a localhost `.txt` scanning API; the browser scan/review workflow and redaction are still planned. This is an assistive scanner, not a guarantee that a file is safe to publish.

**Status:** The CP4 scan API and the Review lifecycle stage are complete. The product remains API-only; CP5 Pull Request has not started.

## Current features

- `POST /api/scans` accepts raw UTF-8 `.txt` bytes on the local application.
- Deterministic rules report email addresses, phone-like values, common credential assignments, selected API-token formats, and recognized PEM private-key blocks.
- The API returns JSON findings with opaque IDs, a type, a text span, line/column, and limited context.
- Input validation handles a leading UTF-8 BOM, malformed UTF-8, empty files, NUL bytes, unsupported file names/types, and the 5 MiB size limit.
- The application binds to `127.0.0.1` and exposes `/api/status`.

The current HTML page displays ShareSafe identity and status. It does not submit files or render findings. Scan-state retention, finding review, redaction, and sanitized-file export are not implemented.

## Technology stack

- Java 21 (the project was verified with Java 21.0.4)
- Spring Boot 3.5.7
- Apache Maven (verified with Maven 3.9.11; no Maven Wrapper is included)
- HTML, CSS, and vanilla JavaScript for the current status page
- JUnit 5 and Spring test support through `spring-boot-starter-test`

The runtime dependency is `spring-boot-starter-web`; tests use `spring-boot-starter-test`. The Spring Boot Maven plugin packages and runs the application.

## Prerequisites

- A Java 21 JDK. The packaged JAR also requires Java 21 to run.
- Apache Maven installed and available as `mvn` for development, tests, and packaging. This repository does not include `mvnw` or `mvnw.cmd`.
- PowerShell on Windows for the commands below. No database, external service, or JavaScript package installation is required.

## Run ShareSafe on Windows

Open PowerShell and change to the project root:

```powershell
Set-Location 'E:\GFG1monthChallenge'
```

Check Java and Maven:

```powershell
java -version
mvn -version
```

Start the development server:

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run
```

In a second PowerShell window, confirm it is up:

```powershell
Invoke-RestMethod 'http://127.0.0.1:8080/api/status'
```

Open `http://127.0.0.1:8080/` for the current status page. Stop the server with **Ctrl+C** in the window running Maven.

In this Windows environment Java reports `user.home` as `C:\`, so the commands use the Maven cache under `$env:USERPROFILE`. On a machine where Maven's default local cache is configured correctly, the `-Dmaven.repo.local=...` argument may be omitted.

Build the tests and executable JAR:

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package
```

Run the packaged JAR:

```powershell
java -jar .\target\sharesafe-0.1.0-SNAPSHOT.jar
```

The server listens on `127.0.0.1:8080`. Stop it with **Ctrl+C**.

## Use the current scan API

Send raw request bytes to `POST http://127.0.0.1:8080/api/scans` with:

- `Content-Type: application/octet-stream`
- `X-File-Name: <basename>.txt` (path components are rejected)
- A non-empty UTF-8 `.txt` body up to and including 5 MiB; one leading UTF-8 BOM is accepted and removed
- A same-origin `Origin` header when calling the state-changing endpoint from a client

Example for Windows PowerShell using synthetic data:

```powershell
$body = [System.Text.Encoding]::UTF8.GetBytes('Contact dev@example.test')
$result = Invoke-RestMethod `
  -Uri 'http://127.0.0.1:8080/api/scans' `
  -Method Post `
  -ContentType 'application/octet-stream' `
  -Headers @{ Origin = 'http://127.0.0.1:8080'; 'X-File-Name' = 'synthetic.txt' } `
  -Body $body
$result | ConvertTo-Json -Depth 6
```

An equivalent `curl.exe` example is:

```powershell
curl.exe --fail-with-body -X POST 'http://127.0.0.1:8080/api/scans' `
  -H 'Content-Type: application/octet-stream' `
  -H 'Origin: http://127.0.0.1:8080' `
  -H 'X-File-Name: synthetic.txt' `
  --data-binary 'Contact dev@example.test'
```

The successful JSON response contains an opaque `scanId` and a `findings` array. Each finding includes an opaque `id`, `type`, `span.start`/`span.end`, one-based `line` and `column`, and `context`. Spans are zero-based UTF-16 code-unit offsets with an exclusive end; columns count Unicode code points from one. The API returns at most 1,000 findings.

Validation failures return JSON `{ "code": "...", "message": "..." }`. Empty, malformed UTF-8, NUL-containing, missing/invalid-name requests return HTTP 400; unsupported extensions or content types return 415; files over 5 MiB and requests with too many findings return 413. Messages do not echo file contents or the submitted name. See [the full API contract](docs/txt-scanning.md) for error codes and limitations.

## Testing and verification

Run the full suite:

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test
```

Run the scanner tests only:

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" -Dtest=TxtScanContractTest test
```

Build and package (this also runs tests):

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package
```

## Privacy and security

- The application binds to `127.0.0.1`; the current API is intended for local use.
- Scan bytes are processed in the local JVM. The API does not upload file content to external services.
- The API receives bytes rather than a filesystem path, opens no source file, and cannot modify the original.
- Request bytes and decoded text are not retained by the application after the response. Finding context is returned to the local caller; private-key context is replaced by a fixed label.
- The current API has no browser file picker, finding-review interface, redaction endpoint, or sanitized export. The status page does not send scan requests.
- Detection rules are heuristic and may miss sensitive values or flag ordinary text. Review findings carefully when a UI is available.

## Project structure

```text
src/main/java/com/sharesafe/web/        HTTP routes, local request filter, error mapping
src/main/java/com/sharesafe/scan/       Input validation, decoding, scan orchestration, response model
src/main/java/com/sharesafe/detection/  Deterministic finding rules and span model
src/main/java/com/sharesafe/storage/    Reserved package; no scan store yet
src/main/java/com/sharesafe/redaction/  Reserved package; no redaction yet
src/main/resources/static/              Current HTML, CSS, and JavaScript status page
src/test/java/                          Shell and scanner tests
docs/                                   Requirements, architecture, security, and API documentation
docs/evidence-pack/                     Workshop lifecycle and checkpoint evidence
```

See [architecture](docs/architecture.md), [security and privacy](docs/security-and-privacy.md), and the [Evidence Pack](docs/evidence-pack/README.md) for more detail.

## Roadmap and limitations

Planned work includes a browser file picker and scan submission, an accessible findings review UI, bounded scan state for review, selected-finding redaction, and a separate sanitized download. The current project has not reached the Ship lifecycle stage. CP5 Pull Request has not started; no pull request is open.
