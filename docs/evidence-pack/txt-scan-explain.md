# Explain Checkpoint: Local `.txt` Scanning and Structured Findings

**Checkpoint result:** CP1 Explain artifact. No scanning/redaction code or tests were implemented in that checkpoint. CP3 Test has since defined the first contract and added acceptance tests.

## Current Module Structure

- `com.sharesafe.web`: implemented `StatusController`, `ApplicationStatus`, and `LocalRequestFilter`. It serves the static home page, `/api/status`, local Host/Origin checks, and security headers. It has no upload route.
- `com.sharesafe.scan`: only `package-info.java`; orchestration and lifecycle are planned, with no class/interface yet.
- `com.sharesafe.detection`: only `package-info.java`; no detector or finding type exists.
- `com.sharesafe.storage`: only `package-info.java`; no in-memory scan store exists.
- `com.sharesafe.redaction`: only `package-info.java`; redaction is outside the first scanning slice.
- `src/main/resources/static`: current `index.html`, `styles.css`, and `app.js` show app identity/status only.
- `src/test/java/com/sharesafe/ApplicationShellTest.java`: four shell integration tests for home page, status, loopback configuration/connectivity, and headers. No upload, decoder, detector, finding, or scan-state tests exist.

## Smallest Suitable `.txt` Scan Boundary

Use the existing `web` → `scan` → `detection` → `storage` boundaries, plus the static UI to select a `.txt` file and render the returned findings. The scan service should accept validated decoded text, call deterministic detectors, assign opaque IDs, and retain only the state needed for UI review under the architecture's four-scan / ten-minute in-memory bounds. `detection` should produce typed spans and metadata; `storage` should retain spans/text server-side. `web` validates the raw request and maps safe structured findings to JSON. The UI renders values and previews only through text nodes. Do not involve `redaction` or write any file in this first slice.

At the time of this Explain checkpoint, no upload endpoint path or public JSON schema existed. CP3 Test has since proposed `/api/scans` and a JSON contract in `prompt-and-decisions.md`; it remains unimplemented and is not yet an architecture fact.

## Proposed Data Flow

1. User selects a `.txt` file with the browser file picker. The browser may give convenience feedback, but server checks are authoritative.
2. Browser sends the raw bytes to the same-origin loopback app using the architecture's bounded raw-body approach and a safely encoded basename.
3. `web` checks Host/Origin, extension, size (5 MiB maximum), NUL bytes, and strict UTF-8 decoding. Accept the documented optional UTF-8 BOM. Return clear errors without echoing contents. No multipart temp files or server-side file paths.
4. `scan` creates a random scan ID and coordinates the in-memory store and detectors. `detection` applies deterministic rules and returns typed spans. `storage` retains original text plus server-side span/offset data and the displayable finding records only until expiry/eviction.
5. Return JSON findings such as opaque ID, category, line/column, and minimal context. Do not expose content beyond what review needs or put sensitive text in URLs/logs. The browser creates the visible list with `textContent`.
6. The first slice ends at reviewable structured findings. It does not redact or save a copy; the user's original remains untouched and no content leaves the local process/browser.

## Existing Tests and Test-First Needs

There are no existing scan/detection interfaces or behavior tests to characterize. Keep `ApplicationShellTest` as the shell baseline. Before implementation, design focused tests for: `.txt` acceptance and non-`.txt` rejection; 5 MiB boundaries; UTF-8 and optional BOM; malformed UTF-8 and NUL rejection; empty/large text; deterministic positive and negative examples for documented categories; line/column and preview behavior; multiple and overlapping spans; safe JSON/error output; no file staging or external calls; scan ID/expiry/capacity; Host/Origin enforcement; and original-file non-modification. Use synthetic fixture data only.

The detector's current planned categories come from `docs/requirements.md`: email, phone-like values, credential assignments, likely API tokens, and recognized PEM private-key blocks. Detector-specific pattern definitions and false-positive behavior still need specification. Also decide internal offset units: Java regex indices are UTF-16 code-unit offsets, while user-visible columns may be code points or grapheme positions. Keep internal offsets server-side and document the display convention before later redaction relies on them.

## Security, Privacy, and Error Handling

- Bind only to `127.0.0.1`; preserve Host/Origin checks and CORS-disabled behavior.
- Enforce the byte limit before fully buffering; reject unsupported extension, NUL, invalid UTF-8, and oversized bodies with safe actionable errors.
- Do not persist text, write to original paths, log findings, use telemetry, or send file data to external/AI services.
- Keep scan data in bounded process memory with 10-minute idle expiry and a four-scan target. Consider concurrent request/body memory, not just retained scan count.
- Minimize and safely text-render preview snippets. A scan report is sensitive too.
- Tests should verify rejected requests do not create scan state and that error messages never contain fixture values.

## Architecture Diagram Impact

The first slice uses existing `web`, `scan`, `detection`, and `storage` modules and the browser-to-loopback-to-local-file flow already shown in `docs/architecture.svg`. No diagram change is required if those boundaries and local-memory flow remain unchanged. Update the diagram before implementation if a new module/service, disk staging, database, upload intermediary, external processing, or materially different data flow is proposed. `redaction` remains part of the broader MVP diagram but is not part of this slice.

## Recommended Next Checkpoint

Proceed to **CP4 Fix**. Implement the smallest localhost `POST /api/scans` path needed to satisfy the CP3 contract: `.txt`/size/UTF-8/BOM/NUL validation, deterministic synthetic email finding with the documented span/line/column/context response, and safe JSON errors. Keep processing in memory and local; preserve originals; do not add redaction, disk staging, external calls, dependencies, or new UI behavior. Use the existing tests as acceptance tests, add focused unit tests only as needed, and review the architecture diagram if the implementation changes the documented module or data flow. The lifecycle stages (Understand through Ship) remain separate from CP1–CP5 checkpoints.
