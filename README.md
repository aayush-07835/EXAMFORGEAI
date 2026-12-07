# ExamForge AI

ExamForge AI combines the existing React + TypeScript + Vite application in `frontend/` with a C11 backend in `backend/`. The backend uses Mongoose for HTTP, SQLite for durable data, cJSON, libcurl, OpenSSL, Argon2id, Poppler for PDF text extraction, and libzip/libxml2 for DOCX extraction. It stores database files in `database/` and uploaded/temporary documents under `storage/`.

The authoritative frontend remains `D:\ExamForgeAI\frontend`; do not create another frontend directory. API request and response shapes, auth, ownership, answer visibility, and status codes are documented in [docs/API_CONTRACT.md](docs/API_CONTRACT.md). The existing frontend's current behavior and integration gaps are in [docs/FRONTEND_AUDIT.md](docs/FRONTEND_AUDIT.md).

## Windows setup with MSYS2 UCRT64

1. Install MSYS2 from [msys2.org](https://www.msys2.org/) if it is not already installed. Open **MSYS2 UCRT64** (not MSYS, MinGW 32-bit, or MinGW 64-bit) and update package metadata:

   ```sh
   pacman -Syu
   ```

   Close and reopen the UCRT64 terminal if the installer requests it, then update again:

   ```sh
   pacman -Syu
   ```

2. Install the C compiler, CMake/Ninja, and native dependencies:

   ```sh
   pacman -S --needed base-devel mingw-w64-ucrt-x86_64-toolchain mingw-w64-ucrt-x86_64-cmake mingw-w64-ucrt-x86_64-ninja mingw-w64-ucrt-x86_64-pkgconf mingw-w64-ucrt-x86_64-sqlite3 mingw-w64-ucrt-x86_64-libcjson mingw-w64-ucrt-x86_64-libcurl mingw-w64-ucrt-x86_64-openssl mingw-w64-ucrt-x86_64-argon2 mingw-w64-ucrt-x86_64-libzip mingw-w64-ucrt-x86_64-libxml2 mingw-w64-ucrt-x86_64-poppler
   ```

   `backend/third_party/mongoose` contains the Mongoose 7.24 source pinned at commit `91b87a6`. Mongoose is dual licensed under GPL-2.0-only or a commercial license; review its included license before distributing a closed-source product.

3. Build and run backend unit tests from the project root in that UCRT64 shell:

   ```sh
   cmake -S backend -B backend/build -G Ninja -DCMAKE_C_COMPILER=gcc
   cmake --build backend/build
   ctest --test-dir backend/build --output-on-failure
   ```

4. Configure the backend in a PowerShell terminal (or set equivalent process environment variables in UCRT64). The key is a placeholder in `.env.example`; set a real key only in your terminal environment. The server does not parse `.env` files:

   ```powershell
   $env:PATH = 'C:\msys64\ucrt64\bin;' + $env:PATH
   $env:APP_ENV = 'development'
   $env:HOST = '127.0.0.1'
   $env:PORT = '8080'
   $env:DATABASE_PATH = 'database/examforge-dev.sqlite3'
   $env:UPLOAD_DIR = 'storage/uploads'
   $env:TEMPORARY_DIR = 'storage/temporary'
   $env:CORS_ORIGIN = 'http://localhost:3000'
   $env:SESSION_HOURS = '24'
   $env:MAX_UPLOAD_MIB = '100'
   $env:REQUEST_TIMEOUT_SECONDS = '90'
   $env:GEMINI_API_KEY = 'your_key_here'
   $env:GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'
   $env:GEMINI_MODEL = 'gemini-3.5-flash-lite'
   .\backend\build\examforge-backend.exe
   ```

   The C API listens at `http://localhost:8080`. `GET /health` reports local readiness without personal data.

5. In a second PowerShell terminal install frontend dependencies if needed, copy the frontend environment example, and start Vite:

   ```powershell
   Set-Location D:\ExamForgeAI\frontend
   npm ci
   Copy-Item .env.example .env
   npm run dev
   ```

   Vite serves `http://localhost:3000`. For build verification, run `npm run lint` and `npm run build` from `frontend/`.

## Environment reference

The root `.env.example` lists backend environment variable names with placeholders only. Vite reads `frontend/.env`; `frontend/.env.example` selects real API mode and the local API URL. Do not commit actual secrets.

| Variable | Default | Purpose |
|---|---|---|
| `APP_ENV` | `development` | Exact value `production` enables production validation behavior. |
| `HOST`, `PORT` | `127.0.0.1`, `8080` | Mongoose listener. |
| `DATABASE_PATH` | `database/examforge-dev.sqlite3` | New SQLite development database path. |
| `UPLOAD_DIR`, `TEMPORARY_DIR` | `storage/uploads`, `storage/temporary` | Uploaded source files and temporary extraction/request files. |
| `CORS_ORIGIN` | `http://localhost:3000` | Explicit allowed browser origin; do not use `*`. |
| `GEMINI_API_KEY` | unset | Required only for AI generation. Keep it backend-only. |
| `GEMINI_API_BASE_URL` | `https://generativelanguage.googleapis.com/v1beta` | Gemini REST API base. Development tests may use a loopback-only mock. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Google Gemini model identifier. |
| `SESSION_HOURS` | `24` | Server-side session lifetime. |
| `MAX_UPLOAD_MIB` | `100` | File limit; maximum accepted setting is 100 MiB. |
| `REQUEST_TIMEOUT_SECONDS` | `90` | External Gemini HTTP timeout. |

## Troubleshooting

- **MSYS2 package commands fail:** use the UCRT64 terminal and update it with `pacman -Syu`; the UCRT64 compiler path must be `C:\msys64\ucrt64\bin\gcc.exe`.
- **CMake cannot find a library:** check `pkg-config --modversion sqlite3 libcjson libcurl openssl libargon2 libzip libxml-2.0` in UCRT64, then reconfigure with `cmake -S backend -B backend/build -G Ninja`.
- **Backend executable cannot load DLLs from PowerShell:** prepend `C:\msys64\ucrt64\bin` to `PATH` in that process before launching.
- **PDF text extraction fails:** verify `pdftotext -v` is on `PATH`, and that the PDF contains extractable text (scanned image-only pages need OCR, which is not currently included).
- **Gemini generation returns `AI_NOT_CONFIGURED`:** set `GEMINI_API_KEY` in the backend process environment and restart it. Never put this key in `frontend/.env`.
- **Password reset reports not configured:** no mail transport is configured; the API truthfully returns `sent:false` and `delivery:not_configured`.
- **CORS failure:** confirm the frontend origin exactly matches `CORS_ORIGIN`, including scheme and port.
- **Port in use:** change `PORT` for the backend and update `VITE_API_BASE_URL` to match.

## Verification status and incomplete features

The completed local checks were run against dedicated disposable databases. Run them from the project root in PowerShell:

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

Verified results:

- C backend compiled; C unit tests passed, including SQLite credit idempotency/refund checks, Argon2id, PDF/TXT/DOCX extraction, corrupt PDF rejection, and filename traversal sanitization.
- HTTP regression passed registration/login/session expiry/revocation, profile/preferences, initial 500 credits, CORS, multipart TXT, invalid PDF, oversized request, and logout checks.
- Production rate-limit integration passed: the 11th generation request from the same source returns HTTP 429, and rejected requests do not change credits.
- Gemini mock integration passed valid saved generation, replay/conflict behavior, malformed/duplicate/missing outputs, bounded retries, provider failure/rate limit/timeout, insufficient credits, exactly-once refunds, database rollback, and structured REST request checks.
- Document upload integration passed valid PDF/TXT/DOCX, corrupt/empty/unsupported documents, cleanup checks, and a real 100 MiB streamed upload from disk. Extracted text is capped at 2 MiB; the 100 MiB test verifies streaming and safe post-upload rejection, not successful extraction of a document with 100 MiB of text.
- Headless Edge browser smoke passed landing, registration, dashboard, generation/upload, library, practice answer concealment and results, settings, logout/login, mobile-width overflow, and no runtime exceptions.
- `npm run lint` and `npm run build` passed. Lazy route loading reduced the main chunk below 500 KiB; no Vite configuration or chunk warning remains.

Remaining checks and limitations: a live Gemini request was not made because `GEMINI_API_KEY` was absent from the backend test process environment. The backend does not load `.env`; set the key in the same PowerShell terminal that starts the backend and restart it, then follow [Gemini integration](docs/GEMINI_INTEGRATION.md). No key or `.env` secret value was read or printed. The two-account ownership and dashboard-isolation tests pass on disposable data. `npm audit` could not contact the npm registry because DNS/network access was unavailable. Installed esbuild 0.28.0 is below upstream's 0.28.1 Windows dev-server security fix; the normal Vite workflow does not invoke the vulnerable esbuild `--servedir` mode, but updating and validating dependencies remains outstanding. Password-reset email delivery is intentionally unconfigured, OCR is not included for image-only PDFs, extracted text is limited to 2 MiB after a streamed upload of up to 100 MiB, and written practice answers require manual review. See [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) for the detailed status.
