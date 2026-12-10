# ShareSafe Security and Privacy

## Current boundaries

The Spring Boot application binds only to `127.0.0.1:8080`. UI, static assets, status, and `POST /api/scans` use one origin. `LocalRequestFilter` validates Host/Origin, applies restrictive CSP and no-store headers, and does not enable CORS. The application has no external API client, analytics, telemetry, remote scripts, or cloud integration.

The browser requires an explicit scan action. It sends each selected file's raw bytes to the localhost endpoint individually; it never uploads an archive or sends a folder path. Server processing is bounded to 5 MiB per request, strict UTF-8, and one active scan; the backend enforces supported extensions, content type, binary indicators, JSON/XML syntax, and a 1,000 finding cap. Folder selection caps 100 entries, 25 MiB aggregate, and 1,000 total findings in browser code. The application does not open user-supplied paths or persist original/sanitized file contents. The server returns limited findings and discards request text after completion.

The browser temporarily holds File references, decoded text, findings, selections, and sanitized output in memory. Reset clears workflow references and aborts pending requests; closing the page clears the workflow. This is not secure memory erasure. Finding context is inserted with `textContent` and DOM node APIs. Selected spans are redacted locally into per-file separate downloads with MIME type `text/plain;charset=utf-8`; originals are never written, moved, or deleted. Object URLs are revoked after download activation.

## Folder and path boundary

Folder input relies on the browser's native directory picker and its returned `FileList`/relative paths. ShareSafe normalizes separators and rejects absolute paths, drive-prefixed paths, empty path components, `.`/`..`, and control characters. Relative paths are only used for display and safe flat output naming; they are not sent to the server or used as server filesystem paths. Unsupported and failed files never count as successfully scanned.

Folder scanning is operationally limited to directories the user knows contain no symbolic links. Standard browser `File` records do not provide a portable symlink flag. ShareSafe itself does not walk the filesystem, but cannot detect or enforce that the browser's folder enumeration excludes every symlink target. Do not claim the symlink exclusion guarantee; users must avoid folders containing symlinks. This remains an unresolved technical limitation.

## Threat model and limits

Controls address accidental network exposure, hostile cross-origin browser requests, malformed/oversized input, response validation, traversal strings, unsafe filename use, DOM injection, and server-side content persistence/logging. Assume one trusted local user. Loopback is not authentication; a local process can connect and forge headers. ShareSafe does not defend against malware, compromised OS/browser, local processes, browser extensions, administrators, deliberate memory inspection, paging/crash dumps, screenshots, or sharing a result without review.

Detection rules are deterministic heuristics. They can miss values, flag ordinary text, and produce imperfect context. Finding/redaction success is not a guarantee that all sensitive data has been removed. JSON/XML syntax validation does not mean arbitrary values are safe. YAML, PDF, office files, images, archives, and other binary/complex formats are rejected.

## Redaction behavior

Only findings selected in the corresponding file are redacted. Each file has independent source text, selected IDs, findings, and UTF-16 offsets, preventing one file's offsets from affecting another. Duplicate/overlapping selected spans merge deterministically; unselected content remains. CRLF/LF sequences inside a selected span are retained after `[REDACTED]`. Outputs are separate files; folder paths are flattened into names and collisions receive suffixes. Review the downloaded output before sharing.

## Verification and synthetic data

Tests use synthetic fixtures only, including reserved `.test` email addresses and fake credential strings. Java tests cover extension, content, parsing, privacy-safe errors, and scan limits. Node tests cover batches, malformed responses, cancellation/reset, selection isolation, redaction, and output identity. Automated tests do not substitute for a graphical browser walkthrough; the directory picker and symlink boundary have not been visually verified in this environment.
