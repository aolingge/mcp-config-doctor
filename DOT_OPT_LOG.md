# Dot optimization log

## 2026-12-24 — BOM support and annotation escaping

- Baseline: `cb0ccba651f30a69cbd910522bc2fc6bbd732e42` (main; isolated optimization branch).
- Changes: accept one leading UTF-8 BOM without changing the saved configuration; encode GitHub Actions annotation properties and data consistently so punctuation and newline input stay within the intended annotation.
- Verification in Dot cloud:
  - Dot cloud Linux; Node v24.24.0, npm 11.21.3; reproduced both new regressions before fix.
  - 29 original Git blob SHAs checked; original npm test: 10/10; npm run check: 100/100.
  - Final npm ci --offline --ignore-scripts --no-audit --no-fund: passed (no dependencies).
  - Final npm test: 12 passed, 0 failed, 0 skipped. npm run check: 100/100; node --check on src/doctor.js, src/cli.js and test/config-output.test.js passed. No independent lint script configured.
  - Additional real CLI: --annotations on a comma/percent filename and colon-bearing server label emitted exactly one correctly encoded warning (exit 0).
  - Re-verified final complete tree: only the two listed paths differ, with no deletion or workflow changes.
- Existing open PRs #18/#22 cover other diagnoses; #20 and related #21–#23/#12 cover redaction/client discovery and may touch the same functions, but do not implement these exact fixes. Review integration if those PRs merge. Never inspect real credentials while testing.
- Next: assess existing open PR backlog first rather than duplicate work; keep any future diagnostics inert by default.

## 2026-12-25 — complete CLI reports and safe locations

- Previous dot-opt: `835a870d446063d3c3e17047ad64dcf4090f6173`.
- Changes: Fix piped CLI report truncation using process.exitCode, keep Markdown findings in four columns with escaped pipes/backslashes and line breaks inside a single row, and emit valid encoded SARIF locations for absolute and repository-relative file paths. Suggested commit: fix: preserve complete CLI reports and valid report locations
- Verification in Dot cloud:
  - Read the current dot-opt ref and DOT_OPT_LOG.md; all 31 tracked blob hashes and modes matched commit 835a870d446063d3c3e17047ad64dcf4090f6173. Reviewed actual file patches of all 15 open PRs (#8, #10–#23): none implement these fixes. Rechecked the ref immediately before handoff.
  - Dot cloud Linux; Node v24.24.0, npm 11.21.3; isolated empty HOME, offline npm ci --ignore-scripts --no-audit --no-fund. Baseline npm test: 12/12; npm run check: 100/100. No separate lint script.
  - Red before changes: all three new tests failed. Real piped CLI produced invalid JSON at both success (0) and threshold failure (1): 65,536 bytes instead of 1,562,808 bytes (4,096 synthetic URL entries). A literal # split a SARIF artifact path into a fragment; one Markdown finding with a pipe and CRLF became extra columns/rows.
  - Green after one fix pass: npm test 15/15, npm run check 100/100; node --check src/cli.js, src/doctor.js and test/report-delivery.test.js all passed; git diff --check passed on tracked changes. Compared final complete tracked-file contents and modes with pinned GitHub tree; exactly two original source files changed and one test was added, no removal or workflow changes.
  - End-to-end offline CLI after fix: the pipe and a regular-file redirection produced byte-identical complete JSON at each threshold (1,562,807 bytes in the separate final temp location, 8,194 checks, last service present; exit codes 0 and 1 preserved). Relative SARIF uri %C3%A9tude%20%231%25.json and absolute file URI resolve to the original filename with no fragment. Two Markdown findings each occupied one table row with an escaped literal pipe and <br> for CRLF. --help and --version returned 0; unknown option returned 2. Only committed synthetic fixtures and isolated fabricated configs used. No service launches, network probes, real MCP client data or credentials.
  - Scope note: only Linux runtime was available. The pre-existing Node DEP0190 default shell lookup warning is already addressed independently in PR #18 and is intentionally not duplicated. When integrating stacked redaction PRs #12/#20–#23, keep report redaction before deriving the SARIF URI.
- Next: review the isolated commits, avoid duplicating existing stacked PRs, and keep testing on synthetic configurations, never on a real user's credentials.

## 2026-12-25 — Directory profile gates
- Score directory contents, not path headings; preserve labeled redacted reports. Reject trees with more than 120 supported files before emitting partial results.
- 18/18 tests, 100/100 self-check and all six JS syntax checks passed. Both profiles: filename-only evidence 100→0; 120 accepted, 121 exit 2 with no partial output in four modes. PRs touching readTarget need manual integration. Synthetic offline data only.
