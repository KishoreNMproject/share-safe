# Assisted v1.0.0 Product Validation — 2026-12-10

## Scope and provenance

This is a product-validation record, separate from the Codex Evidence Pack. It records observations from the assisted owner session using the authoritative v1.0.0 CI artifact from run [48554269550](https://github.com/KishoreNMproject/share-safe/actions/runs/48554269550). The artifact ZIP was reported/verified in the prior session at SHA-256 `a5afd1a693a89ec811688e51078fc15558188ce2d1185f0de8912bfccd0a1186`. This computer was not established as a clean Windows environment.

Synthetic inputs only: `alex@example.test`, ordinary placeholder text, and an unsupported-format placeholder. No real user documents or secrets were used.

## Observed and checked in the assisted session

- The tagged distribution ZIP checksum was verified and its contents extracted into a temporary validation directory.
- The packaged launcher ran with Java 21. The local health endpoint reported `UP` and the service was bound to `127.0.0.1:8080`.
- The browser folder workflow showed `notes.md` scanned with no findings, `unsupported.pdf` as unsupported, and `nested/sample.txt` scanned with one EMAIL finding. A transient local-service failure occurred before the launcher was restarted; a subsequent scan succeeded.
- The finding was selected and the UI showed the sanitized copy ready. The owner confirmed the sanitized download had been downloaded.
- Codex checked the downloaded file (19 bytes): it contained `[REDACTED]` and did not contain `alex@example.test`. Its SHA-256 was `2cb756a6bc861988f68328613b1895b049d8c5d73436495827b68347565237b0`.

## Recorded original-file baselines

These SHA-256 values were captured when yesterday’s synthetic fixtures were created. The fixture directory is no longer available in this resumed session, so no after-values were collected and preservation is not verified:

- `nested/sample.txt`: `a3b1eccd149f682a4b9cb5e1ee96a06754bd3cd7c39f27f6336c9961b347d08a`
- `notes.md`: `aab46882b4ade43d24a0f2f11ff8f61dda55edb0b705ac79359e73be697c50b4`
- `unsupported.pdf`: `8f269f8ef385a6fcaa035c053b0d03cdf078f9822f3c64148c4256fdcc4316cb`

## Pending; not passed

- Original-input before/after SHA-256 comparison: **unverified**. Baseline hashes were recorded earlier, but the temporary fixture directory was not found when the check resumed, so the after-hashes could not be collected. Do not infer preservation from the sanitized output check.
- Browser workflow reset: pending.
- Packaged application shutdown and confirmation that its localhost listener ended: pending.
- Clean-environment qualification and any additional manual checks: not established.

The pending browser and process checks were deferred because another Windows user was using the physical PC. No desktop or other-user session was accessed. The application was left untouched. Resume these checks when the owner has access. Do not claim Ship or release publication from this partial validation.
