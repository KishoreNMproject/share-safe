# ShareSafe

**Inspect. Sanitize. Share with confidence.**

ShareSafe is a local-first Windows application for inspecting supported text files, reviewing likely sensitive values, and downloading separate copies with only selected findings redacted. The public [ShareSafe v1.0.0 Windows release](https://github.com/KishoreNMproject/share-safe/releases/tag/v1.0.0) is available. Detection is heuristic and cannot certify a file as safe to share.

## Current features

- Select individual files or a folder (including nested files) and explicitly start a sequential local scan.
- Supported UTF-8 formats: `.txt`, `.md`, `.csv`, `.log`, `.ini`, `.conf`, `.properties`, `.env`, `.java`, `.js`, `.ts`, `.py`, `.html`, `.css`, `.sql`, `.sh`, `.json`, and `.xml`. `.json` and `.xml` are syntax-validated; XML DTDs/entities are disabled. All formats accept one leading UTF-8 BOM.
- Review per-file findings for likely emails, phone-like values, credential assignments, selected API tokens, and PEM private-key blocks. Findings begin unselected; controls select individual or all findings.
- Redact selected spans per file in browser memory and download separate `.sanitized.<ext>` files. Folder relative paths are flattened into safe names (for example `team__settings.sanitized.json`); collisions receive a numeric suffix. No ZIP is created.
- Unsupported formats are listed and not submitted. Partial scans report skipped/failed files and remain marked incomplete.

PDF, DOCX, XLSX, images, archives, YAML, and unknown formats are unsupported. Files use strict UTF-8; non-UTF-8 text and binary control data are rejected. See [the scan API contract](docs/txt-scanning.md) for details.

## Technology and prerequisites

- Java 21 JDK and Apache Maven to build; packaged distribution users need a Java 21 runtime. This repository does not include Maven Wrapper.
- Spring Boot 3.5.7, Java 21, HTML/CSS, vanilla JavaScript, JUnit 5.
- Original ShareSafe-authored code and documentation are licensed under MIT; bundled third-party libraries retain their own licenses and notices in the distribution.
- Node.js 18+ is needed only for the dependency-free JavaScript tests. Node/npm are not required to run ShareSafe.
- A modern browser with folder upload support (`webkitdirectory`) for recursive folder selection. File selection works without folder upload support.
- No database, external service, npm package, or frontend framework is required.

## Run ShareSafe on Windows

In PowerShell:

```powershell
Set-Location 'E:\GFG1monthChallenge'
java -version
mvn -version
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run
```

Open `http://127.0.0.1:8080/`. In another PowerShell window, check status:

```powershell
Invoke-RestMethod 'http://127.0.0.1:8080/api/status'
```

Stop with **Ctrl+C** in the Maven window. Build and run the executable JAR:

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package
java -jar .\target\sharesafe-1.0.0.jar
```

## Build a release candidate

From PowerShell at the repository root, run:

```powershell
.\scripts\package-release.ps1
```

The script runs dependency-free Node tests and documentation/syntax checks, runs `mvn clean verify`, checks the resolved runtime JAR inventory against the third-party notice, downloads SHA-pinned Logback and Jakarta Annotations source materials, and creates `target\release-candidate\ShareSafe-1.0.0-windows.zip` with a `.sha256` sidecar. Maven and ZIP entry timestamps are fixed and text checkout line endings are normalized to improve reproducibility. It downloads no scanned user files or new application dependencies. The directory is ignored by Git. This is a candidate artifact, not a published release. See the [public release](https://github.com/KishoreNMproject/share-safe/releases/tag/v1.0.0), [release notes](docs/release/RELEASE_NOTES_v1.0.0.md), [installation instructions](docs/release/INSTALL.txt), [limitations](docs/release/LIMITATIONS.txt), and [third-party notices](docs/release/THIRD-PARTY-NOTICES.txt).

## Use the browser workflow

1. Select files or a folder. The page shows the selection count/size, supported and unsupported entries, and per-file limits. Folder selection uses the browser's supplied `FileList` and relative paths; ShareSafe does not open arbitrary server filesystem paths or upload an archive.
2. Choose **Scan selected files**. Files are sent one at a time to same-origin `POST /api/scans`. Cancellation stops the active request and marks remaining files skipped.
3. Review findings under each file. They start unchecked. Select only the values to redact, or use the batch Select all/Deselect all controls.
4. Choose **Create sanitized copy** for each file with selected findings, then download its separate output. Inspect every downloaded copy before sharing. Clear resets the workflow.

Folder processing limits: 100 entries, 5 MiB per file, 25 MiB total selected size, 1,000 findings across a batch, and one active API request. A selected file over 5 MiB is skipped; reaching the finding cap marks the remaining batch incomplete. No truncation is reported as a complete scan.

The API also supports direct requests. Example with synthetic content:

```powershell
$body = [System.Text.Encoding]::UTF8.GetBytes('Contact alex@example.test')
Invoke-RestMethod -Uri 'http://127.0.0.1:8080/api/scans' -Method Post `
  -ContentType 'application/octet-stream' `
  -Headers @{ Origin = 'http://127.0.0.1:8080'; 'X-File-Name' = 'sample.txt' } -Body $body
```

`POST /api/scans` requires raw `application/octet-stream` bytes and a plain basename in `X-File-Name`. Browser requests add percent-encoded ASCII `X-File-Name-Encoded` to preserve Unicode names; the server validates the decoded basename. It returns `scanId`, validated `filename`, normalized lowercase `format`, and `findings[]`. Each finding has an opaque ID, type, safe context, UTF-16 `[start,end)` offsets, and 1-based line/code-point column. Empty/malformed/binary content returns 400, unsupported formats 415, oversized files/finding counts 413, and a concurrent request 429. Each file request remains bounded to 5 MiB and 1,000 findings.

## Tests and verification

```powershell
node --test src/test/js/workflow.test.cjs src/test/js/batch-workflow.test.cjs src/test/js/app.test.cjs
node --check src/main/resources/static/app.js
node --check src/main/resources/static/workflow.js
node --check src/main/resources/static/batch-workflow.js
node scripts/check-doc-links.cjs
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" clean verify
```

For a source-preservation check, first start ShareSafe and then run `node scripts/verify-original-preservation.cjs` in another terminal. It scans the synthetic fixture through the localhost API, applies one selected redaction with the existing Node workflow module, and compares the source SHA-256 before and after. This is API/workflow verification, not a graphical browser test or download-dialog check.

## Privacy, security, and limitations

The app binds only to `127.0.0.1:8080`. File contents go only to the local app after the user starts scanning; files are sent individually, with no external API, cloud upload, telemetry, analytics, or third-party script. The server does not persist source content or outputs. The browser keeps `File` references, decoded text, findings, and sanitized text in page memory until reset/page close; that is not secure memory erasure. Original files are never modified. Downloads are separate `text/plain;charset=utf-8` files.

Folder scanning is in scope only for directories the user knows contain no symbolic links. The browser's directory input supplies file entries and relative paths, but standard browser `File` entries do not expose a portable symlink flag. ShareSafe rejects unsafe relative paths and does not traverse paths on the server; it cannot detect or enforce symlink exclusion. Do not select folders containing symlinks. The app does not extract archives or handle server-side paths.

## Project structure

```text
src/main/java/com/sharesafe/web/        localhost routes, request protections, safe errors
src/main/java/com/sharesafe/scan/       explicit format registry, validation, decoding, response
src/main/java/com/sharesafe/detection/  deterministic local detection rules
src/main/resources/static/              UI, per-file workflow, batch workflow, styles
src/test/java/                          JUnit and API contract tests
src/test/js/                            Node workflow tests
src/test/resources/fixtures/            synthetic format and nested-folder fixtures
docs/                                   requirements, architecture, API, privacy
docs/evidence-pack/                     lifecycle, prompt, decisions, and verification evidence
docs/release/                           v1.0.0 release notes, install instructions, limits, and notices
scripts/                                dependency-free packaging and verification scripts
.github/workflows/                      SHA-pinned candidate build workflow; no auto-publish
```

The owner-assisted Edge workflow is recorded separately in [product validation](docs/product-validation/assisted-release-validation-2026-12-10.md), outside the Codex Evidence Pack. Original-file hash comparisons and the downloaded sanitized output were verified in that record. Clear/reset and clean-environment qualification remain unverified. Codex does not claim an independent graphical browser walkthrough. [CP5 Pull Request #1](https://github.com/KishoreNMproject/share-safe/pull/1) was merged into `main` with merge commit `b5ece1a`. A previously exposed local Windows account path remains in repository history and was intentionally preserved; see the Evidence Pack. The public [ShareSafe v1.0.0 release](https://github.com/KishoreNMproject/share-safe/releases/tag/v1.0.0) is available; Ship is complete for distribution with the disclosed limitations.
