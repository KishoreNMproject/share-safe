# ShareSafe MVP Requirements

**Product:** ShareSafe — “Inspect. Sanitize. Share with confidence.”  
**Purpose:** A local-first Windows application that helps people find likely sensitive information in text files, review findings, redact selected values, and download a separate copy. It is an assistive tool, not a guarantee that a file is safe to share.

## Current implementation

The application currently provides a responsive same-origin browser workflow for selecting one `.txt` file, explicitly scanning it through the localhost API, reviewing structured findings, selecting findings, redacting selected spans in browser memory, and downloading a separate `.sanitized.txt` file. No server-side scan store or sanitized-output endpoint is used. The application binds only to `127.0.0.1:8080`.

## User stories and acceptance criteria

1. **Select a file.** The user selects a `.txt` file. The UI shows its name and size, rejects empty or over-5-MiB input before scanning, and never submits automatically. The server independently enforces the contract.
2. **Scan locally.** The user initiates scanning. The browser sends raw bytes to same-origin `POST /api/scans`; loading, validation, server, and network failures are communicated without claiming success. The server accepts strict UTF-8 with an optional leading BOM and rejects NUL, malformed, empty, unsupported, and oversized input.
3. **Review findings.** The UI displays detection type, minimal context, line, column, and selection control for each finding. It supports individual selection, select all, and deselect all, shows detected/selected counts, and explains an empty result. Context is rendered as text, not HTML.
4. **Create a sanitized copy.** Findings begin unselected. Only explicitly selected findings are replaced with `[REDACTED]`, using zero-based, end-exclusive UTF-16 offsets. Processing is from right to left. Duplicate or overlapping selected ranges merge into one replacement; line-break sequences inside selected spans are retained after the replacement. Unselected content and other line endings remain unchanged. An empty selection cannot create a download.
5. **Download without modifying the source.** The browser creates a separate Blob named from the source, for example `notes.sanitized.txt`. It never opens the original for writing; the server never stores the source or sanitized output. A leading BOM is retained in the downloaded copy.
6. **Keep work private.** File bytes go only to the localhost application after explicit scan action. Original file, decoded text, findings, and output live temporarily in browser memory; request text lives in bounded JVM memory only while processing. No external service receives content.
7. **Use an accessible interface.** Controls are labeled and keyboard-operable, focus is visible, status and errors are announced, findings are safely rendered, and the layout reflows for mobile widths.

## Detection and scope limits

Deterministic rules recognize basic email forms, phone-like values, common credential assignments, selected API-token formats, and PEM private-key blocks. They can miss values or flag ordinary text. ShareSafe does not claim comprehensive detection or a guaranteed-safe output. The first supported file format is `.txt`; archives, PDFs, office documents, image OCR, and other extensions are out of scope.

## Non-goals

No cloud processing, external AI, accounts, database, file history, collaboration, analytics, telemetry, in-place modification, or automatic redaction without user selection. Refreshing or closing the page clears the browser review state; no server-side scan history is retained.
