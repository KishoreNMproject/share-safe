# ShareSafe MVP Requirements

**Product:** ShareSafe — “Inspect. Sanitize. Share with confidence.”  
**Purpose:** A local-first Windows web application for finding likely sensitive text, letting the user review and select findings, and downloading a sanitized copy. This MVP is an assistive scanner, not a guarantee that a file is safe to publish.

These are the approved MVP target requirements. The current implementation is narrower: it provides a localhost `.txt` scanning API with structured findings, but no browser scan/review UI, scan-state retention, redaction, or sanitized download.

## Scope and Assumptions

- Run the application on the user's Windows computer, bound only to IPv4 loopback (`127.0.0.1`). The interface and file data must not be reachable from other computers or sent to external services.
- Initial input is UTF-8 text (optional UTF-8 BOM) from an explicit extension allowlist: `.txt`, `.md`, `.csv`, `.json`, `.xml`, `.yaml`, `.yml`, `.properties`, `.log`, `.html`, `.css`, `.js`, `.java`, `.py`, `.sh`, and `.sql`. This list is a product boundary, not a claim that every file with these extensions is valid text.
- Reject files over 5 MiB, malformed UTF-8, and inputs containing NUL bytes. Do not support archives, PDFs, office documents, images, OCR, or arbitrary binary data in this version.
- Use deterministic local rules for email addresses, phone-like values, credential assignments, likely API tokens, and recognized PEM private-key blocks. Detection is heuristic and may miss secrets or return false positives.

## User Stories and Acceptance Criteria

1. **Select and scan a file.** The user chooses one supported file and requests a scan. The server enforces the size, extension, UTF-8, and binary checks before scanning. Invalid or unsupported input is rejected with a clear, actionable message; processing does not crash or persist the upload.
2. **Review findings.** The user sees each finding's category, location, and enough safely escaped context to identify it. Findings are selectable individually. No content is executed as markup or script.
3. **Choose redactions.** The user can select any subset of findings. An empty selection cannot produce a falsely presented sanitized result; the UI explains that nothing will be redacted.
4. **Download a sanitized copy.** ShareSafe replaces only selected detected spans and returns a distinctly named copy such as `notes.sanitized.txt`. The original path and bytes remain untouched. Newlines within multi-line matches are preserved so the surrounding file layout remains understandable.
5. **Keep work local.** The web server listens on `127.0.0.1` only, does not use external processing services, and retains uploaded text only in bounded process memory for the active scan. Scan state expires after a short idle period (initial target: 10 minutes) and is discarded on application exit.
6. **Reject unsafe inputs.** Binary, malformed, oversized, and unsupported files produce an error response and human-readable UI message. Error messages do not echo file contents or detected values.
7. **Use the interface accessibly.** Core select, scan, review, selection, and download flows work by keyboard, use labeled controls and visible focus, announce status/errors to assistive technology, and reflow to a narrow viewport without horizontal page scrolling.

## Non-Goals

No cloud service, accounts, database, file history, collaboration, upload telemetry, OCR, non-text parsing, automatic redaction without review, or claim of complete detection. The application does not modify files in place.
