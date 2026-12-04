# Synthetic Multi-format and Folder Walkthrough

This is a manual procedure, not evidence that a graphical walkthrough has already occurred. Use only the checked-in synthetic fixture tree `src/test/resources/fixtures/folder/`; it contains reserved `.test` email values and a text placeholder named `.pdf`, not a real PDF. The fixture tree contains no intentional symlinks, but the browser folder picker’s symlink behavior is not verified.

1. In PowerShell, open the repository and record hashes before testing:

   ```powershell
   Set-Location 'E:\GFG1monthChallenge'
   Get-ChildItem '.\src\test\resources\fixtures\folder' -Recurse -File | Get-FileHash -Algorithm SHA256
   ```

2. Start ShareSafe:

   ```powershell
   mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" spring-boot:run
   ```

3. In another PowerShell window verify `Invoke-RestMethod 'http://127.0.0.1:8080/api/status'` reports `UP`. Open `http://127.0.0.1:8080/` in a browser.
4. Choose **Select folder** and select `src\test\resources\fixtures\folder`. Confirm nested `.md`, `.json`, and `.txt` entries appear; the placeholder `.pdf` is labeled unsupported.
5. Select **Scan selected files**. Confirm progress advances and scan results are grouped under relative file paths. Do not select any folder containing symlinks until that browser/platform behavior is separately verified.
6. Under `team/private.md` or `team/config.json`, select the synthetic email finding, create a sanitized copy, then download it. Confirm output name is a separate flattened name such as `folder__team__private.sanitized.md` (the selected folder root label can vary by browser).
7. Re-run the hash command from step 1 and compare every original hash with the first output. The original fixture files must remain byte-for-byte unchanged. Inspect the downloaded copy and confirm the selected email was replaced; do not infer that other sensitive-looking text is absent.
8. Choose **Clear**, confirm the file/result list is empty, then stop the application with Ctrl+C in the Maven window.

Record the browser name/version, actual actions, observed output names, hash comparison, and any issue in `verification.md` only after performing this walkthrough. Do not attach real user files or synthetic file contents to external services.
