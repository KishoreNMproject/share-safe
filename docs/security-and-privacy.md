# ShareSafe Security and Privacy

## Current behavior

The application binds to `127.0.0.1:8080`. The browser page, static assets, status route, and `POST /api/scans` are same-origin. The server rejects unrecognized Host values and cross-origin state-changing requests, sets a restrictive Content Security Policy and `Cache-Control: no-store`, and configures no CORS, telemetry, analytics, or remote API clients.

The browser validates `.txt` extension, non-empty input, and the inclusive 5 MiB limit before enabling an explicit Scan action. The server independently accepts only raw `application/octet-stream` `.txt` bytes, enforces the same size limit, rejects malformed UTF-8, NUL bytes, and empty input, and strips one leading UTF-8 BOM before computing spans. Only the server's local scan endpoint receives file bytes. It uses bounded in-memory processing and discards request text when the response completes.

After a successful response, the browser keeps the selected `File`, decoded text, findings, and selection state in page memory. Finding context is inserted only with DOM text nodes/`textContent`. Nothing is sent to an external service. Redaction runs in browser memory using API UTF-16 offsets and creates a separate downloadable Blob; the server never receives or persists the sanitized output. Reset clears the page's workflow references. The source file is never opened for writing, changed, moved, or deleted.

## Threat model and limits

Controls address accidental network exposure, hostile webpages attempting cross-origin requests, malformed and oversized input, unsafe filenames, script injection through finding context, and disclosure through server logs or response caching. Assume a single trusted local user. ShareSafe does not defend against malware, a compromised browser or OS, another local process, administrators, physical access, deliberate memory inspection, or a user choosing to share an unsafe result.

Content exists temporarily in browser and JVM memory. Browser memory is released when the workflow is reset or the page closes, but garbage collection is not secure erasure. OS paging, crash dumps, screen capture, browser extensions, and downloaded files can expose it. The original remains the user's file; the sanitized output is a separate download with a `.sanitized.txt` name.

## Redaction behavior

Only findings explicitly selected in the browser are redacted. Their zero-based, end-exclusive UTF-16 ranges are applied from right to left. Duplicate and overlapping ranges are merged deterministically into one `[REDACTED]` marker, with line-break sequences from the selected region retained after that marker. Unselected text and outside line endings are preserved. This transformation does not guarantee a safe file: rules may miss sensitive values, context is heuristic, and redaction may affect document meaning. Users must inspect the output themselves.

## Residual risks

- Deterministic detection rules have false negatives and false positives; no guarantee of complete discovery is made.
- Loopback binding is not authentication. A local process can connect and forge request headers; origin checks mainly mitigate browser-based cross-site access.
- A text file can still consume CPU in deterministic matching despite byte and finding-count bounds. Continue reviewing rule complexity.
- The browser download is user controlled and may be backed up, synchronized, or shared by the operating system independently of ShareSafe.
- There is no server-side scan history or recovery. Refreshing/closing the page clears review state.

Tests use synthetic data only. The Node workflow tests cover file checks, request behavior, safe error handling, selection, Unicode/UTF-16 offsets, line endings, overlapping spans, output naming/content, BOM, and reset. Maven tests retain coverage for server-side validation and findings. No real personal data or secrets should be added to fixtures.
