# ShareSafe Security and Privacy

## Current Implementation Boundary (CP4)

The current `POST /api/scans` endpoint processes one `.txt` request synchronously, reads no more than 5 MiB plus one byte, and discards the request bytes and decoded text after responding. It does not write to disk, retain a scan record, call an external service, or implement redaction. The bounded in-memory scan store described below is a future requirement for a later review/redaction flow, not current behavior.

## Product Security Goals

The product goal is to scan files on the user's Windows computer, show findings for review, and eventually return a separate sanitized download. Current CP4 behavior is narrower: the local scan API returns findings synchronously. It does not provide the review UI, scan-state retention, or sanitized download. No external service call is made; the API never opens or modifies an original file.

## Threat Model

Protect against accidental network exposure, hostile webpages attempting to make requests to the local app, malformed or oversized input, path/header injection, script injection through scanned text, stale or tampered finding selections, and accidental disclosure through logs or caching. Assume a single trusted local user. This MVP does not defend against malware, a compromised browser or OS, another process running as the same user, administrators, physical access, or deliberate inspection of process memory.

## Current and Future Controls

- **Network boundary:** Bind only to `127.0.0.1`; never use `0.0.0.0`, a LAN address, or an automatic fallback to a broader interface. Validate Host and require the exact same-origin Origin on state-changing browser requests. Do not enable CORS. Fail closed on origin/host mismatch. Do not expose actuator or management endpoints.
- **Network boundary (implemented):** The server binds to `127.0.0.1`. The request filter accepts local Host values, rejects cross-origin state-changing requests, and sets CSP/security headers. No CORS, actuator, or telemetry is configured.
- **Browser boundary (partly implemented):** The same-origin static page currently displays status and does not render scan findings. The CSP disallows remote assets. A future findings UI must render data as text, never HTML. Responses use `Cache-Control: no-store` from the filter.
- **Input boundary (implemented for `.txt`):** The API accepts only `application/octet-stream` and a plain `.txt` basename, reads at most 5 MiB plus one byte, strictly decodes UTF-8 with one optional leading BOM, and rejects empty, malformed, NUL-containing, unsupported, or oversized input. It avoids multipart parsing and server paths.
- **Scan integrity (current behavior):** The synchronous request bytes/text are not retained after the response. Findings are returned in that response; no in-memory scan store, history, or follow-up redaction request exists yet. Do not include values in logs or errors.
- **Future scan integrity:** If a review/redaction flow adds scan state, keep it bounded in memory with unpredictable IDs, planned 10-minute idle expiry and four-scan capacity, and no durable storage.
- **Redaction safety (future):** Any later redaction must preserve immutable input, produce a separate download, never write to user paths, and use fixed category placeholders.
- **Local-only processing (implemented):** Detection runs deterministically in the local JVM. No analytics, telemetry, remote APIs, AI calls, or network dependency receives scan content.

## Privacy Handling

Finding context is sensitive. The current API returns a small context for ordinary findings, a fixed marker for private-key blocks, and a generic marker for unusually long values. Errors do not echo bytes or filenames. Future UI must render context as text. A sanitized-result warning applies when that future feature exists.

## Residual Risks and Limits

- Regex and heuristic rules cannot guarantee discovery of all credentials or personal information; false positives and false negatives are expected. Users must review the result and should inspect the downloaded copy.
- Loopback binding prevents LAN access but does not authenticate local processes. Same-origin checks reduce browser-based cross-site attacks; they do not stop a local program that can connect and forge headers. No user authentication is planned for this single-user MVP.
- Sensitive content necessarily exists temporarily in browser and JVM memory. Windows paging, crash dumps, backups of downloaded output, screen capture, or a compromised host can expose it. Expiry drops references but is not secure memory erasure.
- A hostile or unusual text file may consume CPU during regex matching. Use bounded input, review regexes for catastrophic backtracking, and add time/capacity protections if profiling shows a need.
- The `.sanitized` name and successful response do not prove the result is safe; rules may miss values or redaction may alter file semantics.

## Verification Coverage

Current tests cover loopback configuration/connectivity, security headers, bounded `.txt` input validation, filename safety, structured findings, and that a synthetic source fixture remains unchanged. Future scan UI and redaction work must add safe text rendering, scan expiry/capacity, selected-only redaction, and download verification. Use synthetic fixtures only. Manual checks should confirm original bytes and timestamps remain unchanged when browser file handling and downloads are implemented.
