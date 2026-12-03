# Explain Checkpoint: Local `.txt` Scanning and Structured Findings

**Checkpoint result:** CP1 Explain artifact. No scanning/redaction code or tests were implemented in that checkpoint. CP3 defined the contract; CP4 implemented the local scan API. This note preserves the CP1/CP3/CP4 planning history. Its earlier proposals for server-side retained scan state and a future UI are superseded by the browser workflow documented in `docs/architecture.md`.

## Current Status (2026-12-03)

The browser workflow is now implemented: `workflow.js` owns in-memory validation, the same-origin scan request, finding selection, selected-range redaction, and sanitized naming; `app.js` renders the interface using text nodes and triggers a separate Blob download. `index.html` and `styles.css` provide the responsive accessible UI. No Java `storage` service or server-side redaction was added. The app returns scan findings synchronously and drops server-side request content after the response; browser state is cleared by reset/page close. See architecture/security docs for the current flow. Node's built-in test runner covers workflow behavior without a package dependency.

The current architecture diagram was updated to show browser-only redaction and a download path that does not round-trip through the application.

## Module Structure at CP1 Explain (historical)

- `com.sharesafe.web`: serves the static home page, `/api/status`, `POST /api/scans`, local Host/Origin checks, and security headers; scan validation errors use structured JSON.
- `com.sharesafe.scan`: contains bounded request validation, strict UTF-8/BOM decoding, orchestration, typed result projection, and no retained scan content.
- `com.sharesafe.detection`: contains deterministic email, phone-like, credential assignment, likely API token, and PEM private-key rules.
- `com.sharesafe.storage`: only `package-info.java`; no in-memory scan store exists.
- `com.sharesafe.redaction`: only `package-info.java`; redaction is outside the first scanning slice.
- `src/main/resources/static`: at CP1, `index.html`, `styles.css`, and `app.js` showed app identity/status only.
- `src/test/java/com/sharesafe/ApplicationShellTest.java`: four shell integration tests for home page, status, loopback configuration/connectivity, and headers.
- `src/test/java/com/sharesafe/scan/TxtScanContractTest.java`: CP3 acceptance tests plus CP4 unicode, category, path, and result-bound coverage.

## Smallest Suitable `.txt` Scan Boundary (historical proposal)

Use the existing `web` → `scan` → `detection` → `storage` boundaries, plus the static UI to select a `.txt` file and render the returned findings. The scan service should accept validated decoded text, call deterministic detectors, assign opaque IDs, and retain only the state needed for UI review under the architecture's four-scan / ten-minute in-memory bounds. `detection` should produce typed spans and metadata; `storage` should retain spans/text server-side. `web` validates the raw request and maps safe structured findings to JSON. The UI renders values and previews only through text nodes. Do not involve `redaction` or write any file in this first slice.

At the time of this Explain checkpoint, no upload endpoint path or public JSON schema existed. CP3 established `/api/scans` and CP4 implemented it; the current contract is documented in `docs/txt-scanning.md`.

## CP4 Data Flow (historical snapshot)

1. A same-origin client submits raw bytes to `POST /api/scans` with `application/octet-stream` and a plain `.txt` basename in `X-File-Name`. The static UI does not yet submit scans.
2. `web` applies the existing Host/Origin filter. `scan` checks content type and filename, rejects a declared oversized body early, and reads at most 5 MiB plus one byte for unknown/chunked lengths.
3. `scan` rejects empty content, strips one leading UTF-8 BOM, decodes strictly, and rejects malformed UTF-8 or NUL. It does not create a temp file or open a local path.
4. `detection` runs the email, phone-like, credential assignment, API token, and PEM private-key rules. `scan` sorts results, creates opaque UUIDs and spans/locations, minimizes context, then serializes JSON. It retains no request text or scan state after the response.
5. Errors contain a fixed code/message and do not echo bytes or filename. The endpoint is local only; the original filesystem object is never opened or changed.
6. A browser findings UI, retained scan state for review, `storage`, redaction, and sanitized export remain planned. If later work retains scan content for those flows, enforce the architecture's expiry/capacity bounds and update this data flow before implementation.

## Existing Tests and Test-First Needs (historical checkpoint notes)

There are no existing scan/detection interfaces or behavior tests to characterize. Keep `ApplicationShellTest` as the shell baseline. Before implementation, design focused tests for: `.txt` acceptance and non-`.txt` rejection; 5 MiB boundaries; UTF-8 and optional BOM; malformed UTF-8 and NUL rejection; empty/large text; deterministic positive and negative examples for documented categories; line/column and preview behavior; multiple and overlapping spans; safe JSON/error output; no file staging or external calls; scan ID/expiry/capacity; Host/Origin enforcement; and original-file non-modification. Use synthetic fixture data only.

The detector's current planned categories come from `docs/requirements.md`: email, phone-like values, credential assignments, likely API tokens, and recognized PEM private-key blocks. Detector-specific pattern definitions and false-positive behavior still need specification. Also decide internal offset units: Java regex indices are UTF-16 code-unit offsets, while user-visible columns may be code points or grapheme positions. Keep internal offsets server-side and document the display convention before later redaction relies on them.

## Security, Privacy, and Error Handling (CP4 baseline)

- Bind only to `127.0.0.1`; preserve Host/Origin checks and CORS-disabled behavior.
- Enforce the byte limit before fully buffering; reject unsupported extension, NUL, invalid UTF-8, and oversized bodies with safe actionable errors.
- Do not persist text, write to original paths, log findings, use telemetry, or send file data to external/AI services.
- The CP4 scan API retains no scan content after its response. If a later review/redaction flow adds retained state, keep it in bounded process memory with the planned 10-minute idle expiry and four-scan target. Consider concurrent request/body memory, not just retained scan count.
- Minimize and safely text-render preview snippets. A scan report is sensitive too.
- Tests should verify rejected requests do not create scan state and that error messages never contain fixture values.

## Architecture Diagram Impact (at CP4)

The first slice uses existing `web`, `scan`, `detection`, and `storage` modules and the browser-to-loopback-to-local-file flow already shown in `docs/architecture.svg`. No diagram change is required if those boundaries and local-memory flow remain unchanged. Update the diagram before implementation if a new module/service, disk staging, database, upload intermediary, external processing, or materially different data flow is proposed. `redaction` remains part of the broader MVP diagram but is not part of this slice.

## Recommended Next Checkpoint (historical recommendation)

CP4 is complete once focused and full tests, package verification, source review, and the local commit are evidenced. The next lifecycle stage is **Review** for the overall project; do not claim **CP5 Pull Request** is complete. The scan UI, in-memory review lifecycle, redaction, and sanitized export remain future work. Any future scan UI must render returned text via `textContent` and preserve the localhost-only boundary.
