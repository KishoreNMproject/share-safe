# ShareSafe

**Inspect. Sanitize. Share with confidence.**

ShareSafe is a local-first Windows application that helps you inspect text files for likely sensitive information, review the findings, redact only the values you select, and download a separate copy. Its first usable browser workflow is implemented; this is still an early MVP and detection cannot guarantee a file is safe to share.

## Current features

- Select a non-empty `.txt` file up to 5 MiB and explicitly start a local scan.
- Detect likely email addresses, phone-like values, common credential assignments, selected API-token formats, and PEM private-key blocks with deterministic rules.
- Review each finding's category, short context, line and column; select individually or select/deselect all.
- Replace selected spans with `[REDACTED]` and download a separate `.sanitized.txt` file. Duplicate and overlapping spans merge deterministically; line breaks in selected spans are retained.
- Keep the original untouched. Scanning uses the localhost API; redaction and output creation happen in browser memory.

The API is `POST /api/scans`. It accepts raw UTF-8 `.txt` bytes, with one optional leading UTF-8 BOM. The server returns opaque IDs, finding types, UTF-16 spans, line/column, and limited context. The browser renders context as text and does not submit until you select **Scan file**.

## Technology and prerequisites

- Java 21 JDK and Apache Maven for running, testing, and packaging. The repository has no Maven Wrapper.
- Spring Boot 3.5.7, Maven, HTML, CSS, and vanilla JavaScript.
- `spring-boot-starter-web` at runtime; `spring-boot-starter-test` provides JUnit 5 and Spring test support.
- Node.js 18 or newer to run the dependency-free browser workflow tests with Node's built-in test runner. Node and npm are not needed to run ShareSafe; no npm packages are used.
- A modern browser for the interface. No database or external service is required.

This repository was last verified with Java 21.0.4, Maven 3.9.11, and Node 22.17.1. In this Windows environment Java reports `user.home` as `C:\`; Maven commands below use the existing user cache path.

## Run ShareSafe on Windows

Open PowerShell and move to the project root:

```powershell
Set-Location 'E:\GFG1monthChallenge'
```

Verify Java and Maven:

```powershell
java -version
mvn -version
```

Start the development server:

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run
```

Open `http://127.0.0.1:8080/` in a browser. Confirm the service status from another PowerShell window:

```powershell
Invoke-RestMethod 'http://127.0.0.1:8080/api/status'
```

Stop the development server with **Ctrl+C** in the Maven window.

Build and package the executable JAR:

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package
```

Run the packaged JAR:

```powershell
java -jar .\target\sharesafe-0.1.0-SNAPSHOT.jar
```

Open the same local URL and stop the JAR with **Ctrl+C**. ShareSafe binds to `127.0.0.1:8080` only.

## Use the browser workflow

1. Open `http://127.0.0.1:8080/` and select a `.txt` file. The page shows the filename and size and rejects empty or over-5-MiB input.
2. Select **Scan file** to send the bytes to the same-origin localhost API. A progress message appears while scanning; errors are shown as safe, actionable messages.
3. Review each finding's category, context, line, and column. Findings start unchecked. Select only the findings you want redacted, or use **Select all** / **Deselect all**.
4. Select **Create sanitized copy**, then **Download sanitized file**. The output has a `.sanitized.txt` name. Clear resets the page workflow.

The browser creates the output from the original text held in page memory, using API UTF-16 offsets. Overlapping/duplicate selected spans become one `[REDACTED]` marker. Original line-break sequences are preserved, including inside a selected multiline span. The original is never modified. Review the downloaded copy before sharing; the rules can miss sensitive values or flag ordinary text, so a sanitized result is not a guarantee.

For a repeatable synthetic walkthrough with an original-file hash check, see [the local demo procedure](docs/evidence-pack/release-demo.md). It has not yet been performed in a graphical browser in this environment.

## Scan API

The browser uses `POST /api/scans` with:

- `Content-Type: application/octet-stream`
- `X-File-Name: <basename>.txt`
- Raw file bytes, no multipart encoding; maximum 5 MiB inclusive
- Same-origin browser request to the local app

When a source filename contains non-ASCII characters, the browser uses an ASCII-safe `.txt` basename in the request header for Fetch compatibility; the original name remains in the page and is used to form the sanitized download name.

Success returns `scanId` and `findings[]`. Each finding contains `id`, `type`, `span.start`, `span.end`, `line`, `column`, and `context`. Spans are zero-based, end-exclusive UTF-16 code-unit offsets after BOM removal. Line and column are one-based; columns count Unicode code points. Detection is limited to 1,000 findings.

Validation errors are JSON `{ "code": "...", "message": "..." }`: empty, malformed UTF-8, NUL, or invalid filename return 400; unsupported extension/media type return 415; oversized input or too many findings return 413. Error messages do not echo file content or the filename.

Synthetic PowerShell API example (the browser workflow normally handles this request):

```powershell
$body = [System.Text.Encoding]::UTF8.GetBytes('Contact dev@example.test')
Invoke-RestMethod `
  -Uri 'http://127.0.0.1:8080/api/scans' `
  -Method Post `
  -ContentType 'application/octet-stream' `
  -Headers @{ Origin = 'http://127.0.0.1:8080'; 'X-File-Name' = 'synthetic.txt' } `
  -Body $body | ConvertTo-Json -Depth 6
```

## Tests and verification

Run all Java/API tests:

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test
```

Run the scan API contract tests only:

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" -Dtest=TxtScanContractTest test
```

Run the browser workflow tests (Node built-in runner; no install required):

```powershell
node --test src/test/js/workflow.test.cjs src/test/js/app.test.cjs
```

Package the application (runs the Maven tests as part of the build):

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package
```

## Privacy and security

- The server binds only to `127.0.0.1`; file bytes go to the local API only after explicit scan action.
- The server does not upload or persist original or sanitized content. Request bytes/text are discarded after scanning.
- The selected file, decoded content, findings, selections, and generated Blob remain in browser memory for the workflow. Reset/page close clears references; this is not secure memory erasure.
- The browser creates a separate download and never modifies the source file.
- No external APIs, AI processing, analytics, telemetry, remote assets, or third-party scripts are used.
- Detection is rule-based, incomplete, and may produce false positives. Always inspect findings and the downloaded file.

## Project structure

```text
src/main/java/com/sharesafe/web/        HTTP routes, local checks, safe errors
src/main/java/com/sharesafe/scan/       Input validation, decoding, scan response
src/main/java/com/sharesafe/detection/  Deterministic local detection rules
src/main/java/com/sharesafe/redaction/  Reserved Java package; redaction runs in browser
src/main/java/com/sharesafe/storage/    Reserved package; no server-side scan store
src/main/resources/static/              Browser UI, styles, and workflow logic
src/test/java/                          JUnit shell and scan API tests
src/test/js/                            Node built-in browser workflow tests
docs/                                   Requirements, architecture, API, privacy
docs/evidence-pack/                     Lifecycle and checkpoint evidence
```

See [architecture](docs/architecture.md), [TXT scanning API](docs/txt-scanning.md), [security and privacy](docs/security-and-privacy.md), and the [Evidence Pack](docs/evidence-pack/README.md). No PR has been opened; CP5 Pull Request remains separate from the project lifecycle stages.
