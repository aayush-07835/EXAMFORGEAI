# Implementation plan and current status

## Phase 1 — Frontend audit and API contract: complete

- Confirmed the existing authoritative React application is `D:\ExamForgeAI\frontend`; no second frontend was created.
- Inspected the Vite/package configuration, service and type files, application context, authentication/session flows, generator/upload, library, practice, dashboard, settings, and other `frontend/src` files.
- Recorded original demo-only behaviors, request/response shapes, and integration gaps in `FRONTEND_AUDIT.md`.
- Defined the C API methods, payloads, response envelopes, errors, authentication, and hidden answer policy in `API_CONTRACT.md`.

## Phase 2 — Backend foundation, configuration, SQLite, HTTP server: implemented and compiled

- Added modular C11 source, Mongoose 7.24, configuration, health/readiness, exact-origin CORS, request bounds, SQLite migrations, foreign-key enforcement, and graceful shutdown.
- Database defaults to the new path `database/examforge-dev.sqlite3`; existing database files were not changed.
- Native dependencies are documented for Windows/MSYS2 UCRT64 in the root README.

## Phase 3 — Authentication and credits: implemented; core HTTP coverage passed

- Added Argon2id passwords, random session tokens with SHA-256 hashes in SQLite, expiry/revocation checks, registration/login/logout, profile/password/preferences, and truthful unconfigured password recovery.
- Registration atomically creates the account, default preferences, session, 500-credit balance, and initial grant ledger row.
- Credit debit/refund operations use SQLite transactions and idempotency keys.
- Unit and HTTP tests cover registration, duplicate email, login failure, valid/invalid/expired sessions, profile/preferences, initial balance/ledger, and logout. Unit checks cover duplicate debit, insufficient balance, and refund.

## Phase 4 — Document upload and extraction: implemented and exercised

- Added bounded multipart streaming to disk, generated server filenames, content signature checks, PDF via Poppler, TXT reading, DOCX ZIP/XML parsing with non-network XML settings, and 100 MiB request/file limits.
- Unit tests extract valid PDF, TXT, and DOCX fixtures and reject corrupt PDF content. HTTP tests exercise streamed TXT parsing, invalid PDF content rejection, and early oversized-request rejection.
- Valid PDF, TXT, and DOCX upload/extraction checks passed, along with corrupt/empty/unsupported document cases. A real 100 MiB TXT was streamed from disk through HTTP, accepted under the request/file limit, then safely rejected at the separate 2 MiB extracted-text ceiling. Uploaded/temporary documents were cleaned.
- OCR is not included for image-only PDFs.

## Phase 5 — Gemini generation and validation: mock-provider workflow passed; live provider remains gated

- Inspected and retained the libcurl GenerateContent architecture. Added backend-only base URL configuration, exact official HTTPS endpoint enforcement in production, loopback-only HTTP mock support in development, model-name validation, and the `gemini-3.5-flash-lite` default.
- Fixed persistence to iterate the validated `questions` array, insert question rows before options, and reload the bank from SQLite with answer/explanation flags applied. Failed saves mark the idempotency request failed and attempt one idempotent refund.
- The mock suite passed for route/auth/schema, complete bank persistence, answer visibility, retries, malformed/duplicate/missing output, provider 500/429, timeout, credit reservation/refund, replay/conflict, insufficient balance, and injected database failure.
- No live request to Google was made because `GEMINI_API_KEY` was absent in the test process. No key value was read or printed.

## Phase 6 — Library and practice: browser and cross-account flows passed

- Added user-scoped bank list/detail/search/delete and question retrieval.
- Practice sessions return safe question objects without answer keys. The backend grades MCQs, stores written responses for manual review, persists result/history, and calculates score server-side.
- The browser run generated and retrieved a bank, started practice, verified answers/explanations were hidden before submission, submitted an answer, and saw server-scored results. The Gemini HTTP suite now verifies owner and cross-user access for bank detail/deletion, individual questions, practice start/submit/results, history, dashboard summary/activity/usage, and confirms the owner bank remains after a rejected delete.

## Phase 7 — Dashboard and settings: browser flow passed

- Added account-scoped summary, activity, usage, credit balance, profile, password, and preference endpoints.
- Browser checks loaded dashboard statistics and profile/preferences settings for the dedicated test account. Multi-user dashboard isolation has not been independently tested.

## Phase 8 — Frontend integration: implemented; build checks passed

- Updated the existing frontend in place. Real API mode is the default; demo behavior is available only with `VITE_APP_MODE=demo`.
- Added session-token attachment/restoration, server profile/preferences/credits, real multipart file upload, library loading/deletion/detail, server-started safe practice, result submission, dashboard/activity/usage loading, and production-mode removal of fake demo-success controls.
- Frontend checks passed: `npm run lint` and `npm run build`. Replaced ESM `__dirname` use with `import.meta.dirname` and split route pages using React lazy loading; the build has no configuration or 500 KiB chunk warnings.

## Phase 9 — Security audit and regression checks: local gates passed; external checks remain

- C build/unit tests, HTTP integration, production generation-rate enforcement, Gemini mock cases, document upload tests, headless Edge flows, TypeScript checks, and the Vite production build passed.
- `npm audit` could not reach `registry.npmjs.org` (`ENOTFOUND`). The lockfile and installed tree use esbuild 0.28.0, below upstream's patched version 0.28.1; treat it as affected until upgraded. This low-severity Windows issue is in esbuild's separate `--servedir` server. The project uses Vite's dev server and does not invoke esbuild `--servedir`, so the vulnerable server mode is not enabled by its normal workflow. A dependency update could not be installed or validated without registry access; upgrade to 0.28.1+ when package access is available. Aggregate audit status is unverified.
- Live Gemini account/model access was not tested because the test process had no configured key. Cross-user ownership and dashboard isolation cases passed in the disposable Gemini HTTP test.

## Verification commands

```powershell
cmake --build backend/build --parallel 6
ctest --test-dir backend/build --output-on-failure
powershell -NoProfile -ExecutionPolicy Bypass -File backend/tests/http_integration.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File backend/tests/rate_limit_integration.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File backend/tests/gemini_integration.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File backend/tests/upload_integration.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File backend/tests/browser_smoke.ps1
Set-Location frontend
npm run lint
npm run build
```
