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
