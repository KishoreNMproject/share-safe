# Codex Capability and Tool Evidence Matrix

This matrix summarizes capabilities evidenced by repository artifacts or directly observed in this preparation. It is not a complete inventory of every tool available in every historical session.

| Capability | Evidence in this project | Coverage / boundary |
|---|---|---|
| Read repository files, instructions, skills, and docs | `functions.exec` / `exec_command`, PowerShell, `rg`; `AGENTS.md` and four `.agents/skills/sharesafe-*` skills | Directly observed; historical per-call transcript unavailable. |
| PowerShell command execution | Command rows and outputs in `verification.md`; current Git/document checks | Commands/results retained in part; no complete terminal transcript. |
| Java/Maven/JUnit development and verification | Source/tests, `pom.xml`, historical test/package records, CI run `48554269550` | Historical successful results are recorded; not rerun during documentation-only submission review. |
| Node tests and JavaScript syntax/workflow checks | JS test sources and historical verification records | Historical records only for this final pass. |
| Git history, commits, branches, pushes | Public commit history and current `main` | Commit IDs are available; commit events are not chat sessions. |
| GitHub read and release operations | `mcp__codex_apps__github_fetch`, `gh release create`, `gh release view`, `gh release download`; workflow/run `48554269550` | Public repository/release and assets verified; public ZIP downloaded and hash-checked. |
| Web research | `mcp__codex_apps__search_service_web_run`; official GFG Build with Codex page and Activation Guide PDF | Read for submission fields; neither is the missing `Day One on a Legacy Codebase.pdf`. |
| Repository-local skills | `sharesafe-sdlc-checkpoints`, `sharesafe-secure-file-processing`, `sharesafe-java-tdd`, `sharesafe-evidence-pack` | Skill files are present; exact historical invocation times are unavailable. |
| Graphical browser control | Owner-reported Edge validation is in `docs/product-validation/`; CUA limitation and owner actions are recorded | Do not attribute the owner's actions to Codex. Clear/reset remains unverified. |
| Codex chat/session archive retrieval | `mcp__codex_app__list_projects` and `mcp__codex_app__list_threads` | Could not scope archived Codex history to the E-drive repository; global history was not requested. |
| Model, reasoning, and token telemetry | No session metadata or usage record recovered | Exact values unavailable; no estimates. |

Sensitive file contents were not included in this matrix. See [`evidence-completeness-report.md`](evidence-completeness-report.md) for gaps and [`verification.md`](verification.md) for actual commands/results.
