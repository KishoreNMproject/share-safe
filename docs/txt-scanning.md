# Local Text Scanning API

ShareSafe exposes one synchronous, localhost-only per-file endpoint at `POST /api/scans`. The app listens on `127.0.0.1:8080` and applies the existing Host/Origin and security-header checks.

## Request

- `Content-Type: application/octet-stream`
- `X-File-Name: notes.txt` (basename only; paths/control characters are rejected)
- Browser requests also include percent-encoded ASCII `X-File-Name-Encoded` so non-ASCII names survive Fetch header restrictions; if present, it is decoded, then subjected to the same basename/extension validation.
- Raw bytes; no multipart body and no server filesystem path
- 5 MiB maximum per file, inclusive

Supported extensions are case-insensitive: `.txt`, `.md`, `.csv`, `.log`, `.ini`, `.conf`, `.properties`, `.env` (including the exact dotfile name), `.java`, `.js`, `.ts`, `.py`, `.html`, `.css`, `.sql`, `.sh`, `.json`, and `.xml`. All input must be non-empty strict UTF-8; one leading UTF-8 BOM is removed before validation and span calculation. NUL, other disallowed control bytes, malformed UTF-8, and unsupported extensions are rejected. JSON and XML syntax are validated; XML DTDs, external entities, XInclude, and external schema/DTD access are disabled. Other supported formats are treated as source text. YAML/YML, PDF, DOCX, XLSX, images, archives, and unknown formats are not supported.

The browser sends each file independently and sequentially. It uses a safe ASCII basename in the header, while preserving the original display path in the browser. It never submits a folder archive or relative path.

## Success response

```json
{
  "scanId": "opaque UUID",
  "filename": "notes.txt",
  "format": "txt",
  "findings": [
    {
      "id": "opaque UUID",
      "type": "EMAIL",
      "span": { "start": 8, "end": 26 },
      "line": 1,
      "column": 9,
      "context": "Contact alice@example.test and call later."
    }
  ]
}
```

`filename` is the validated decoded basename (including Unicode when the encoded header is supplied); `scanId` and each finding `id` are opaque. `format` is the normalized lowercase extension. A span is zero-based, end-exclusive UTF-16 code units after BOM removal. Line/column are 1-based; columns count Unicode code points. Ordinary finding context is bounded; private-key content uses a fixed label, and long values are not copied into context. Each response has at most 1,000 findings. A server semaphore allows one active scan; competing requests receive `429 SCAN_BUSY`.

## Detection categories

- `EMAIL`: bounded local recognition of basic address forms
- `PHONE`: phone-like values with 10–15 digits
- `CREDENTIAL`: values assigned to common password, secret, key, or token labels
- `API_TOKEN`: selected recognizable token prefixes/formats
- `PRIVATE_KEY`: recognized PEM private-key blocks, with body omitted from context

These deterministic rules can miss values and flag ordinary text. Structured-text parsing validates syntax; it does not establish that a document is safe.

## Errors

Errors use `{ "code": "...", "message": "..." }`. Codes include `MISSING_FILE_NAME`, `INVALID_FILE_NAME`, `UNSUPPORTED_FILE_TYPE`, `UNSUPPORTED_MEDIA_TYPE`, `FILE_TOO_LARGE`, `EMPTY_FILE`, `INVALID_UTF8`, `NUL_BYTE`, `BINARY_CONTENT`, `MALFORMED_STRUCTURED_TEXT`, `TOO_MANY_FINDINGS`, and `SCAN_BUSY`. Responses do not echo file bytes, findings, or filename. Statuses are generally 400 for invalid input, 413 for size/finding bounds, 415 for unsupported type/media, and 429 for a busy scanner.

The API keeps content in bounded JVM memory only for the request. It opens no user path, writes no source/output file, makes no external calls, and does not persist scan content. The browser retains results only for the review workflow and redacts selected spans locally.
