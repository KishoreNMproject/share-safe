---
name: sharesafe-java-tdd
description: Implement ShareSafe Java 21 and Spring Boot behavior test-first with JUnit 5 and the repository's Maven setup. Use for Java behavior changes, new endpoints, or automated tests.
---

# ShareSafe Java TDD

Read `AGENTS.md` and the relevant module description in `docs/architecture.md`. Use Java 21, Spring Boot 3.5.7, and the already approved dependencies only.

## Test-First Work

- For new behavior, write focused failing JUnit 5 tests before production code. For existing behavior, add characterization tests first where it is not already covered.
- Work on one package/module at a time. Keep detection logic separate from HTTP mapping, and keep redaction separate from scanning.
- Use synthetic inputs only. Cover expected results, negative cases, boundaries, malformed input, and actionable error responses relevant to the change.
- Do not add libraries, plugins, or dependencies without explicit owner approval. Prefer the existing Spring Boot test starter and Java standard library.
- Run the repository's Maven test command and package command when requested by the task. Report actual command, exit result, test counts, and any transient failures; do not claim a test passed from source inspection alone.

## Current PowerShell Commands

The current environment needs the explicit cache path documented in `AGENTS.md`:

```powershell
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" test
mvn "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" package
```

Do not use tests to justify implementing beyond the current workshop checkpoint. A requested Explain or planning checkpoint remains non-implementation work.
