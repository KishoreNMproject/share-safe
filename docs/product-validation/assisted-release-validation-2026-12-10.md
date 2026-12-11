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

## Pending as of the initial 2026-12-10 status

- Original-input before/after SHA-256 comparison: **unverified**. Baseline hashes were recorded earlier, but the temporary fixture directory was not found when the check resumed, so the after-hashes could not be collected. Do not infer preservation from the sanitized output check.
- Browser workflow reset: pending.
- Packaged application shutdown and confirmation that its localhost listener ended: pending.
- Clean-environment qualification and any additional manual checks: not established.

At that time, the pending browser and process checks were deferred because another Windows user was using the physical PC. No desktop or other-user session was accessed. The application was left untouched. Resume these checks when the owner has access. Do not claim Ship or release publication from this partial validation.

## Initial resumed picker attempt — 2026-12-11 (later superseded)

- Rechecked the local tagged CI ZIP: SHA-256 matched `a5afd1a693a89ec811688e51078fc15558188ce2d1185f0de8912bfccd0a1186`. No rebuild occurred. Java 21.0.4 was available.
- Created a fresh synthetic fixture at `%LOCALAPPDATA%\Temp\ShareSafe-Validation-20261211\fixtures\synthetic.txt` with baseline SHA-256 `78339d7e9f620018fa84d75e3674849609b6bce875fa9d96bad9b73eec8568b`.
- Started the tagged launcher. `/api/status` returned `UP`; Java PID 1432, owned by the current user and running `ShareSafe-1.0.0.jar`, listened on `127.0.0.1:8080`.
- Edge rendered the ShareSafe home page. The native file picker opened in the previous validation directory. The computer-use bridge could not target the picker’s controls; it remained there and ShareSafe showed no selected files. No scan request, redaction, download, or reset action occurred.
- Stopped only the verified ShareSafe PID 1432. It exited, and a read-only port check found no listener on 8080. This was process termination rather than a verified Ctrl+C shutdown.
- Original-file after-hash comparison remains unverified because the fixture was not selected or scanned. The fresh fixture remains available for a later manual run. This attempt does not establish clean-environment qualification or complete the product walkthrough.

## Subsequent assisted validation — 2026-12-11

This update supersedes the earlier pending hash and scan status above; it does not alter the historical result for the 2026-12-10 session.

- In Microsoft Edge, the owner selected the synthetic `inputs` folder. ShareSafe reported **2 scanned, 1 unsupported, 0 failed, 1 finding**. The unsupported PDF was not submitted. The single EMAIL finding in `inputs/nested/sample.txt` was unselected by default; it was selected explicitly before redaction.
- ShareSafe created and Edge downloaded `inputs__nested__sample.sanitized (1).txt`. The downloaded file exists, contains `[REDACTED]`, does not contain `alex@example.test`, and has SHA-256 `2cb756a6bc861988f68328613b1895b049d8c5d73436495827b68347565237b0`.
- Original-file SHA-256 checks all **PASS** against recorded baselines:
  - `nested/sample.txt`: before/after `a3b1eccd149f682a4b9cb5e1ee96a06754bd3cd7c39f27f6336c9961b347d08a`
  - `notes.md`: before/after `aab46882b4ade43d24a0f2f11ff8f61dda55edb0b705ac79359e73be697c50b4`
  - `unsupported.pdf`: before/after `8f269f8ef385a6fcaa035c053b0d03cdf078f9822f3c64148c4256fdcc4316cb`
- Clear/reset is **UNVERIFIED**. The Edge Downloads flyout remained open; Computer Use input failed with Windows access denied. A fresh observation still showed 1 selected finding and the generated copy ready. No successful Clear action was observed.
- Shutdown **PASS** for process termination and listener closure: PID 18824 was verified as the current user's `java.exe` running `ShareSafe-1.0.0.jar`; it was stopped, then process absence and no listener on port 8080 were confirmed. This was not a Ctrl+C shutdown.
- This was a real graphical Edge workflow on the development PC, not a clean-environment test. Symlink handling remains unenforced; the selected folder was the existing synthetic validation folder. Detection remains heuristic and does not guarantee discovery of all sensitive information.
