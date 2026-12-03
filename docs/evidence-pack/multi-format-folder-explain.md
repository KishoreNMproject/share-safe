# Multi-Format and Folder Scanning — CP1 Explain

This is a snapshot of the repository at the CP1 Explain stage, before implementation. For the current module map and implemented details, see `docs/architecture.md` and `docs/txt-scanning.md`.

## Current structure

- `com.sharesafe.web.ScanController` accepts one raw `application/octet-stream` request at `POST /api/scans` and delegates to `TxtScanService`.
- `com.sharesafe.scan.TxtScanService` validates a plain `.txt` filename, bounded bytes, UTF-8/BOM, empty input, and NUL, then invokes deterministic rules from `com.sharesafe.detection`.
- `ScanResponse` currently contains a scan ID and findings; each finding carries an opaque ID, detection type, UTF-16 span, line/column, and limited context.
- `src/main/resources/static/workflow.js` manages one file, request cancellation, selection, redaction, and output creation. `app.js` renders the accessible page. Existing Node tests use the built-in runner; JUnit tests exercise the localhost API contract.
- Java `redaction` and `storage` packages remain placeholders. The original is never sent as a path and the server retains no scan content.

## Smallest implementation boundary

Keep the existing per-file endpoint and add an explicit extension registry plus format validation inside the scan module. The selected initial set is `.txt`, `.md`, `.csv`, `.log`, `.ini`, `.conf`, `.properties`, `.env`, `.java`, `.js`, `.ts`, `.py`, `.html`, `.css`, `.sql`, `.sh`, `.json`, and `.xml`. All use strict UTF-8 with optional leading BOM; JSON and XML receive syntax validation before the existing rules scan the original decoded text. JSON uses the already-present Jackson library; XML uses a hardened JDK parser with DTD and external entity access disabled. No dependency is needed. YAML is deferred because no safe YAML parser is already present. PDF, office documents, images, archives, and all other extensions remain unsupported.

Add the validated input basename and normalized format to the response. Keep raw text, finding offsets, and redaction behavior unchanged. The file path stays in the browser; the server receives only a basename and bytes for one file.

Add a browser batch coordinator around independent existing per-file workflows. It validates each `webkitRelativePath`, represents each file with a unique selection key, scans sequentially, and aggregates scanned/skipped/unsupported/failed counts and progress. It never uploads a folder or archive and never resolves a path on the server. Browser folder selection exposes file objects and relative names, not link metadata; the app will not traverse paths or handle symbolic links itself, and that browser boundary must be described as a platform limitation rather than a server-side guarantee.

Use conservative limits: 100 selected entries, 5 MiB per file, 25 MiB aggregate selected bytes, 1,000 findings per file (existing), 1,000 findings across one folder run, and one active request. Reject an over-count or over-aggregate selection before any request. Skip oversized individual files and unsupported extensions with explicit reasons. Stop and label the run incomplete if failure or the total-finding limit prevents complete results; never silently truncate. The backend continues to enforce per-file bytes and per-request findings and will reject a concurrent scan while one is active.

## Data flow and redaction

The browser receives files from an individual/multiple-file picker or folder picker and keeps File objects and relative names in memory. It sends supported, valid files one at a time to the unchanged endpoint, associates the response with its local file key, and renders groups by relative path. Each child workflow retains its own decoded text, findings, and selection set. Selected spans are redacted only within that file. Separate downloads keep the basename and encode parent directories as a safe filename prefix (for example `team__config.sanitized.json`); output never targets the selected source path.

Reset aborts the active request, clears all child workflows and references, and invalidates late responses. Cancel keeps completed per-file review results while marking the active and remaining work incomplete. No ZIP/archive code or server-side storage is introduced.

## Checkpoint decision

This explains the CP1 boundary for the approved local format/folder expansion. CP2 updates the architecture diagram and written architecture before behavior tests. CP3 then adds failing format, API, batch, selection, cancellation, and per-file redaction tests. CP4 implements only the tested slice. No owner decision or dependency addition is required for this bounded direction. CP5 and lifecycle Ship are outside this task.
