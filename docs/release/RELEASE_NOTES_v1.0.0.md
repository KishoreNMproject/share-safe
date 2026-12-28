# ShareSafe v1.0.0 release notes

ShareSafe is a local-first Windows application for inspecting supported text
files, reviewing likely sensitive findings, and downloading separate copies
with selected findings redacted.

## Included

- Explicit scanning for 18 supported UTF-8 text formats, including syntax
  validation for JSON and XML.
- Individual-file and nested-folder selection, per-file findings review,
  selected-only redaction, and separate downloads.
- Local processing with no cloud upload, telemetry, or server-side file
  persistence. The service binds to `127.0.0.1:8080`.
- Java 21, Spring Boot 3.5.7, Maven, HTML/CSS, and vanilla JavaScript.

## Limitations

Detection is deterministic and heuristic; it cannot guarantee discovery or
removal of all sensitive values. Symlink exclusion is not enforced. See
[`LIMITATIONS.txt`](LIMITATIONS.txt) and the repository's security/privacy
documentation. The Git history retains the previously disclosed local account
path exposure; history was preserved and not rewritten.

The public v1.0.0 release is available at [GitHub Releases](https://github.com/KishoreNMproject/share-safe/releases/tag/v1.0.0). The authoritative tagged CI ZIP and matching SHA-256 sidecar are attached there.

The ZIP
includes Logback 1.5.20's upstream license notice, complete EPL 1.0 and LGPL
2.1 texts, an EPL 1.0 redistribution notice, and a SHA-pinned archive of its
source tree. It also includes Jakarta Annotations API 2.1.1's EPL 2.0 and
upstream notice, version-specific source JAR, and GPL 2.0/Classpath Exception
texts referenced by its secondary-license notice. The ShareSafe MIT license
applies only to original ShareSafe-authored code and documentation. Qualified
legal review of the combined executable and license options remains required;
no legal compliance certification is claimed.
