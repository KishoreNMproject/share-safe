# Local TXT Scanning API

ShareSafe exposes a synchronous scan API at `POST /api/scans`. The application binds to `127.0.0.1:8080`; the route also passes the existing Host and same-origin checks.

## Request

- `Content-Type: application/octet-stream`
- `X-File-Name: notes.txt` (plain basename only; path separators and control characters are rejected)
- Raw file bytes, no multipart encoding

Only `.txt` is accepted by this first slice. The maximum input is 5 MiB inclusive. The body is read only to that limit plus one byte. Input must be non-empty strict UTF-8; one leading UTF-8 BOM is stripped, and NUL bytes are rejected. No server path is opened and no scan content is retained after the response.

## Successful response

```json
{
  "scanId": "opaque UUID",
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

Span offsets are zero-based UTF-16 code-unit offsets, with an exclusive end. Line numbers are one-based; columns are one-based Unicode code-point positions within the line. The response includes a small context around ordinary findings; private-key content is represented by a fixed label, and unusually long values are not copied into context. Finding IDs are opaque output identifiers. The browser retains the response only in page memory for user review; there is no server-side scan store or follow-up API endpoint.

## Detection categories

- `EMAIL`: bounded local parser for basic address forms
- `PHONE`: phone-like digit sequences containing 10–15 digits
- `CREDENTIAL`: values assigned to common password, secret, key, or token labels
- `API_TOKEN`: selected recognizable key prefixes and formats
- `PRIVATE_KEY`: recognized PEM private-key blocks

Rules are deterministic heuristics. They can produce false positives and miss sensitive values. At most 1,000 findings are returned per request; higher counts produce `413 TOO_MANY_FINDINGS`.

## Errors

Errors use JSON `{ "code": "...", "message": "..." }`. Current codes include `MISSING_FILE_NAME`, `INVALID_FILE_NAME`, `UNSUPPORTED_FILE_TYPE`, `UNSUPPORTED_MEDIA_TYPE`, `FILE_TOO_LARGE`, `EMPTY_FILE`, `INVALID_UTF8`, `NUL_BYTE`, and `TOO_MANY_FINDINGS`. Messages do not include file content or the submitted filename.

The browser UI selects a local file and sends it only to this same-origin localhost endpoint after the user selects **Scan file**. It displays findings as text, lets the user select findings, and redacts selected UTF-16 spans locally in browser memory. A separate `.sanitized.txt` Blob is offered for download; the server does not receive or store the sanitized content. The API itself does not store scan text, make external calls, or open/alter the original file. Detection is heuristic and cannot guarantee that every sensitive value was found.
