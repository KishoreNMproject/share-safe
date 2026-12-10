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
