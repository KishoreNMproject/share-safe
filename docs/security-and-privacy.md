# ShareSafe Security and Privacy

## Current Implementation Boundary (CP4)

The current `POST /api/scans` endpoint processes one `.txt` request synchronously, reads no more than 5 MiB plus one byte, and discards the request bytes and decoded text after responding. It does not write to disk, retain a scan record, call an external service, or implement redaction. The bounded in-memory scan store described below is a future requirement for a later review/redaction flow, not current behavior.

## Security Goals

ShareSafe scans files on the user's Windows computer, shows findings for user review, and returns a separate sanitized download. File content, findings, and sanitized content stay within the local process and the user's browser. The application makes no external service calls. It never modifies the selected original.

## Threat Model

Protect against accidental network exposure, hostile webpages attempting to make requests to the local app, malformed or oversized input, path/header injection, script injection through scanned text, stale or tampered finding selections, and accidental disclosure through logs or caching. Assume a single trusted local user. This MVP does not defend against malware, a compromised browser or OS, another process running as the same user, administrators, physical access, or deliberate inspection of process memory.

## Required Controls

- **Network boundary:** Bind only to `127.0.0.1`; never use `0.0.0.0`, a LAN address, or an automatic fallback to a broader interface. Validate Host and require the exact same-origin Origin on state-changing browser requests. Do not enable CORS. Fail closed on origin/host mismatch. Do not expose actuator or management endpoints.
- **Browser boundary:** Serve UI and API from the same origin. Set a restrictive Content Security Policy that permits scripts/styles/connects only from self, plus `object-src 'none'`, `base-uri 'none'`, and `frame-ancestors 'none'`. Do not load remote assets. Render all names, snippets, and messages as text, never HTML. Use an attachment response, `X-Content-Type-Options: nosniff`, and `Cache-Control: no-store` for scan and download responses.
- **Input boundary:** Accept only the documented extension allowlist and UTF-8 text up to 5 MiB; reject malformed UTF-8 and NUL bytes. Enforce the byte limit before reading the complete body and use a raw bounded request body rather than multipart upload handling, to avoid servlet temp-file staging. Treat filenames, content type, and every request field as untrusted. Normalize to a basename and safely encode response headers.
- **Scan integrity:** Keep scan text and findings in a bounded in-memory store only, indexed by unpredictable IDs with a 10-minute idle expiry and four-scan capacity target. Do not persist scans, add history, or include values in logs, exceptions, metrics, or URLs. Redaction requests may name only server-issued finding IDs for the matching live scan; reject stale, duplicate, or unknown IDs. Clear references at expiry and shutdown (best effort; Java cannot guarantee zeroization of immutable strings).
- **Redaction safety:** Keep original text immutable in the scan record; generate output in a separate buffer and return it as a distinct sanitized download. No endpoint may write to a user-provided path. Use fixed category placeholders, never user-provided replacement strings.
- **Local-only processing:** Detection and redaction use deterministic rules in-process. No analytics, telemetry, remote APIs, AI calls, or network dependency is allowed for scanned content.

## Privacy Handling

Finding context is sensitive even when values are masked. Show only the minimum context needed for review, escape it as text, and keep it in memory only for the scan lifetime. Errors should identify the problem (for example, “This file is larger than the 5 MiB limit”) without echoing bytes or values. The UI should clearly indicate that a sanitized result is a new download and tell users to inspect it before sharing.

## Residual Risks and Limits

- Regex and heuristic rules cannot guarantee discovery of all credentials or personal information; false positives and false negatives are expected. Users must review the result and should inspect the downloaded copy.
- Loopback binding prevents LAN access but does not authenticate local processes. Same-origin checks reduce browser-based cross-site attacks; they do not stop a local program that can connect and forge headers. No user authentication is planned for this single-user MVP.
- Sensitive content necessarily exists temporarily in browser and JVM memory. Windows paging, crash dumps, backups of downloaded output, screen capture, or a compromised host can expose it. Expiry drops references but is not secure memory erasure.
- A hostile or unusual text file may consume CPU during regex matching. Use bounded input, review regexes for catastrophic backtracking, and add time/capacity protections if profiling shows a need.
- The `.sanitized` name and successful response do not prove the result is safe; rules may miss values or redaction may alter file semantics.

## Security Verification

Tests should verify loopback-only binding and rejection of wrong Host/Origin, no external resource references or outbound calls, safe text rendering, bounded input rejection, filename/header safety, no-store attachment responses, no disk staging, scan expiry/capacity, and selected-only redaction. Use synthetic fixtures only. Manual checks should confirm the original file's bytes and timestamp are unchanged after scanning and downloading.
