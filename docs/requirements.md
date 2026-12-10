# ShareSafe Requirements

**Product:** ShareSafe — “Inspect. Sanitize. Share with confidence.”

ShareSafe is a local-first Windows application that detects likely sensitive values in supported text files, lets users review/select findings, and creates separate sanitized downloads. Detection is heuristic and cannot establish that a file is safe to share.

## Implemented scope

1. **Select files.** The browser accepts individual files or a recursive folder selection via its directory file input. It shows file count and aggregate size, classifies unsupported formats, unsafe paths, and per-file oversize entries, and does not scan until the user starts.
2. **Supported formats.** UTF-8 `.txt`, `.md`, `.csv`, `.log`, `.ini`, `.conf`, `.properties`, `.env`, `.java`, `.js`, `.ts`, `.py`, `.html`, `.css`, `.sql`, `.sh`, `.json`, `.xml`. Extensions are case-insensitive. `.json` and `.xml` are parsed for syntax; XML DTD/external entity access is disabled. One leading UTF-8 BOM is accepted. NUL and other disallowed controls, malformed UTF-8, empty content, malformed JSON/XML, unknown formats, and binary/complex formats are rejected.
3. **Bounded local scan.** Each file is submitted independently as raw octet-stream bytes to same-origin `POST /api/scans`. The browser sends a plain ASCII-safe filename header plus an optional percent-encoded basename to preserve Unicode identity. The backend validates the decoded filename, extension, and content and returns `scanId`, validated `filename`, normalized `format`, and structured findings. Detection is deterministic: basic email, phone-like, credential assignment, selected token forms, and PEM private-key blocks. Private-key context is replaced with a fixed label.
4. **Review.** Findings identify type, safe context, line/column, and UTF-16 span. They start unselected. The user can select individual or all findings; duplicate IDs in different files are isolated by per-file keys. Unsupported files cannot appear as successfully scanned.
5. **Selected-only redaction.** Each file is processed independently in browser memory. Selected zero-based, end-exclusive UTF-16 ranges are replaced with `[REDACTED]`; overlapping/duplicate ranges merge deterministically, unselected text remains unchanged, and line breaks within selected spans are retained.
6. **Separate downloads.** Each output downloads as `*.sanitized.<ext>` with a flat relative-path prefix for folder items. Colliding output names receive deterministic numeric suffixes. The source is never modified. No archive or server-side output is created.
7. **Partial/cancel states.** Failures do not erase successful files. Users see scanned, unsupported, failed, skipped, finding, and selected counts. Cancel aborts the active request and marks pending files skipped; incomplete work is not described as complete.

## Resource limits

| Limit | Current value | Behavior |
|---|---:|---|
| Files in one selection | 100 | Larger selections rejected before requests |
| Individual file | 5 MiB inclusive | Backend bounded read; larger browser entries skipped |
| Aggregate selected size | 25 MiB | Larger selections rejected before requests |
| Findings in one request | 1,000 | Backend returns `TOO_MANY_FINDINGS` above limit |
| Findings in one folder run | 1,000 | Browser stops adding findings and reports skipped remainder |
| Request concurrency | 1 | Browser sends sequentially; server returns `429 SCAN_BUSY` to a competing request |

Folder count and aggregate byte limits are client-enforced because the server receives only one file per request. The browser uses its native folder selection API; ShareSafe does not read a user-supplied filesystem path or upload an archive.

## Unsupported scope and limitations

YAML/YML, PDF, DOCX, XLSX, images, archives, and all unlisted formats are unsupported. Non-UTF-8 text is rejected. There is no server-side file persistence, scan history, external API, cloud processing, telemetry, account system, or in-place modification.

Folder scanning is operationally limited to directories the user knows contain no symbolic links. The browser's `File` objects do not expose a portable symlink indicator. ShareSafe rejects traversal paths and does not resolve or traverse selected-folder paths on the server, but cannot detect or enforce symlink exclusion. Avoid selecting folders that contain symlinks; ShareSafe does not claim that it can detect or block them.

## Non-goals

No guaranteed secret discovery, automatic redaction, original-file overwrite, ZIP export, cloud/AI analysis, or support for binary/document extraction is provided. The owner-reported manual walkthrough is documented separately from Codex Evidence Pack records. CP5 Pull Request and lifecycle Ship are tracked separately; neither should be inferred from the other.
