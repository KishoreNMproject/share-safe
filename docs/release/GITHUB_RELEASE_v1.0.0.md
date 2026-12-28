# ShareSafe v1.0.0

ShareSafe is a local-first Windows application for inspecting supported text files, reviewing likely sensitive findings, and downloading separate copies with selected findings redacted.

## Highlights

- Scan 18 supported UTF-8 text formats, including JSON and XML syntax validation.
- Select individual files or folders, review findings by file, redact only selected findings, and download separate outputs.
- Process files on the local computer. The application binds to `127.0.0.1:8080` and sends no file content to external services.

## Install and run

Install a Java 21 runtime. Extract `ShareSafe-1.0.0-windows.zip`, run `run-sharesafe.cmd`, then open <http://127.0.0.1:8080/>. Maven and Node.js are not required. See `INSTALL.txt` in the archive.

## Download assets

Attach both files from the successful tag-triggered CI run [48554269550](https://github.com/KishoreNMproject/share-safe/actions/runs/48554269550):

- `ShareSafe-1.0.0-windows.zip`
- `ShareSafe-1.0.0-windows.zip.sha256`

The locally retained ZIP was checked against this SHA-256: `a5afd1a693a89ec811688e51078fc15558188ce2d1185f0de8912bfccd0a1186`. The tagged CI artifact is authoritative. Cross-environment byte-for-byte reproducibility is unresolved.

## Important limitations

Detection is heuristic and can miss sensitive values or flag ordinary text. Review findings and inspect every sanitized output. Folder selection cannot detect or enforce symbolic-link exclusion; select folders known not to contain symbolic links. See `LIMITATIONS.txt` and `THIRD-PARTY-NOTICES.txt` in the ZIP.

ShareSafe-authored code is MIT-licensed. Bundled third-party components retain their respective licenses and notices. The package includes the selected Logback EPL 1.0 and Jakarta Annotations EPL 2.0 materials and source availability information. Questions about the combined executable and license obligations remain for qualified legal review. No legal certification is claimed.

## Licensing disclosure

The owner authorized publication based on the documented technical package review, which found the stated license texts, notices, and source materials included and no concrete missing redistribution material. Qualified legal review has not been performed. Legal interpretation of the combined executable and applicable third-party terms remains unresolved. This release is not legal advice or a compliance certification.
