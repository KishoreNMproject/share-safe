---
name: sharesafe-secure-file-processing
description: Design or implement ShareSafe file intake, scanning, findings, and sanitized output with local-only privacy and original-file preservation. Use whenever file bytes or sensitive findings are handled.
---

# Secure File Processing

Read `docs/requirements.md`, `docs/architecture.md`, and `docs/security-and-privacy.md` before changing a file-processing path. The first feature supports `.txt` only.

## Intake and Processing

- Treat browser-supplied filename, media type, size, and bytes as untrusted. Enforce policy on the server; a browser `accept` attribute is only a convenience.
- Follow the documented 5 MiB limit. Bound reads before buffering the whole request. Use the architecture's raw request body path; do not introduce multipart temp-file staging.
- Decode UTF-8 strictly, allowing only the documented optional UTF-8 BOM. Reject malformed encoding and NUL bytes with clear errors that do not echo contents. Keep newline and location semantics explicit.
- Process bytes and derived text in the localhost JVM only. Do not log contents or findings, persist uploads, call remote services, or pass content to AI. Keep scan state within the documented memory, expiry, and capacity limits.
- Model findings as structured data with opaque IDs, categories, locations, and minimal escaped context. Keep detector offsets server-side unless an approved contract requires otherwise; define offset units before relying on them for later redaction.

## Original and Output Safety

- Never open an original for writing, move, rename, truncate, or delete it. The browser-selected file is input only.
- Do not write scanned input or results to a server path. Return only separately named outputs when the approved feature requires them, with safe response headers and no-store behavior.
- Render names, context, and errors as text (`textContent` in the UI), never as HTML. Avoid returning full file content or secret values in errors.
- Prefer deterministic, bounded rules. Review regexes for pathological backtracking and test resource limits, invalid input, and errors with synthetic fixtures.

Do not add dependencies or broaden file types without explicit owner approval. If implementation would depart from the architecture or diagram, stop and request/update the design checkpoint before coding.
