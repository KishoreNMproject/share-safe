# Synthetic Local Demo Procedure

This procedure is a repeatable manual walkthrough. Codex did not perform a graphical walkthrough; product-owner validation is maintained separately from this Evidence Pack. Use only the committed synthetic fixture at `docs/evidence-pack/synthetic-demo.txt`.

For a repeatable API/workflow original-preservation check while the service is running, use `node scripts/verify-original-preservation.cjs` in a second terminal. It posts the fixture to the localhost API, exercises selected redaction through `workflow.js` in Node memory, and compares the original SHA-256 before/after. It does not exercise a graphical browser or trigger an actual download dialog.

1. Open PowerShell at the repository root and start ShareSafe:

   ```powershell
   Set-Location 'E:\GFG1monthChallenge'
   mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run
   ```

2. In a second PowerShell window, confirm the local service and record the fixture's original hash:

   ```powershell
   Invoke-RestMethod 'http://127.0.0.1:8080/api/status'
   Get-FileHash '.\docs\evidence-pack\synthetic-demo.txt' -Algorithm SHA256
   ```

3. Open `http://127.0.0.1:8080/`. Select `docs/evidence-pack/synthetic-demo.txt`. Confirm the page shows its name and size, then choose **Scan file**.
4. Confirm the email and credential findings appear unchecked. Select only the email finding and verify the selected count is one.
5. Choose **Create sanitized copy**, then **Download sanitized file**. The downloaded copy should be named `synthetic-demo.sanitized.txt`; inspect it and confirm the selected email is replaced while the unselected credential example remains. Detection is heuristic; do not infer the output is safe to share.
6. Run `Get-FileHash '.\docs\evidence-pack\synthetic-demo.txt' -Algorithm SHA256` again. Its hash must match the value from step 2. The source fixture should remain unchanged.
7. Choose **Clear** and confirm the page returns to its empty state. Stop the application with **Ctrl+C** in the Maven window.

The project owner must perform this walkthrough in a graphical browser if visual, keyboard, download, or responsive behavior needs manual confirmation. Record the date, browser/version, viewport, observations, and any issues in `docs/evidence-pack/verification.md`; do not substitute Node fake-DOM or HTTP checks for this evidence.

## Owner Java 21 Runtime Validation for the Tagged Distribution

**Pending owner execution.** This is product validation, not Codex test evidence. It requires a clean Windows environment with Java 21 and a browser; Maven and Node.js are not required. Use the ZIP and matching `.sha256` sidecar from [tag CI run 48554269550](https://github.com/KishoreNMproject/share-safe/actions/runs/48554269550), not a locally rebuilt package.

1. In PowerShell, verify the downloaded artifact before extraction:

   ```powershell
   $zip = '.\ShareSafe-1.0.0-windows.zip'
   $expected = (Get-Content "$zip.sha256" -Raw).Trim().Split(' ')[0]
   $actual = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLowerInvariant()
   if ($actual -ne $expected) { throw 'Checksum mismatch' }
   Expand-Archive $zip '.\ShareSafe-1.0.0'
   ```

2. Create a new synthetic validation folder and record the original hash:

   ```powershell
   $root = Join-Path $PWD 'sharesafe-validation'
   $nested = Join-Path $root 'nested'
   New-Item -ItemType Directory $nested -Force | Out-Null
   $file = Join-Path $nested 'sample.txt'
   [System.IO.File]::WriteAllText($file, 'Contact: alex@example.test', [System.Text.UTF8Encoding]::new($false))
   $before = (Get-FileHash $file -Algorithm SHA256).Hash
   ```

   Optionally add an unsupported extension to confirm it is reported. This newly created folder contains no symlinks; do not use another folder unless you know it contains none.
3. Start `run-sharesafe.cmd` from the extracted distribution. Confirm `http://127.0.0.1:8080/api/status` reports `UP`, then open `http://127.0.0.1:8080/`.
4. Select the validation folder, scan, review the finding, select it, create and download a sanitized copy. Confirm the synthetic email is replaced in the copy and an unsupported entry (if used) is not reported as scanned.
5. Compare the original hash and stop the launcher:

   ```powershell
   $after = (Get-FileHash $file -Algorithm SHA256).Hash
   if ($after -ne $before) { throw 'Original file changed' }
   ```

   Clear the workflow and stop the launcher with Ctrl+C. Record Windows/Java/browser versions, results, and any issue in the separate owner product-validation record; do not describe this as Codex verification.
