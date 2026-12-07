# Gemini integration

The C backend calls Gemini from `backend/src/generation/generation.c` with libcurl. The frontend has no Gemini key or provider endpoint configuration.

## Provider configuration

- `GEMINI_API_KEY`: required in the backend process environment. It is sent in the `x-goog-api-key` request header and is not logged or returned.
- `GEMINI_API_BASE_URL`: defaults to `https://generativelanguage.googleapis.com/v1beta`. Production accepts only this exact HTTPS endpoint. Development can additionally use an HTTP loopback URL ending in `/v1beta` for local tests.
- `GEMINI_MODEL`: defaults to `gemini-3.5-flash-lite`. Model names are restricted to letters, digits, dots, and hyphens before they are used in the URL.
- `REQUEST_TIMEOUT_SECONDS`: defaults to 90 seconds. Each generation makes at most two provider attempts.

The request is `POST /v1beta/models/{model}:generateContent` with `x-goog-api-key` and JSON content type. The body uses `contents` and `generationConfig` with `responseMimeType: application/json`, `responseJsonSchema` using JSON Schema type names, and a bounded output-token setting. The schema is validated independently in C. TLS peer/host verification is enabled, redirects are disabled, and provider responses are capped at 8 MiB.

In development, failed provider calls log only the upstream HTTP status, validated provider error code, validated Google field path when supplied, a coarse error class, and numeric libcurl transport code. They never log the API key, prompt, document text, raw provider error message, or response body. Production does not emit this diagnostic.

The C backend parses the GenerateContent candidate response and independently validates the nested JSON: exact requested count, supported type/difficulty, complete fields, four unique A–D options for MCQs, a correct option that exists, and no normalized duplicate prompts. Invalid output is retried once; no partial bank is saved. After reservation, provider or database failure uses an idempotent refund ledger entry. Bank, document metadata, questions, options, and request completion are committed in one SQLite transaction. The returned bank is reloaded from SQLite and follows the saved answer/explanation visibility flags.

## Local setup

In the PowerShell terminal that starts the backend, set the key without placing it in the frontend or this repository:

```powershell
$env:GEMINI_API_KEY = 'set-your-key-in-this-local-terminal'
$env:GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'
$env:GEMINI_MODEL = 'gemini-3.5-flash-lite'
.\backend\build\examforge-backend.exe
```

The key is not read from `.env` by the backend. Do not paste the key into chat, source files, or test output. If `GEMINI_API_KEY` is absent, generation returns `503 AI_NOT_CONFIGURED`; password recovery separately reports that email delivery is not configured.

## Verification

`backend/tests/gemini_integration.ps1` uses a dedicated SQLite database and a local mock of the Gemini REST response. It verifies route, auth header presence, `responseJsonSchema` structured JSON configuration, valid persistence, saved response shape, key-based replay/conflict behavior, bounded retry, malformed/duplicate/missing fields, provider 500/429, timeout, insufficient credits, one-time refunds, and rollback/refund on an injected database failure. The mock uses a synthetic test key and does not read the user's configured key.

The live test first returned HTTP 400 with provider code `INVALID_ARGUMENT`. A C/libcurl probe isolated it: plain text, JSON MIME, and a minimal JSON schema returned HTTP 200, while the full question schema returned 400. The schema builder was incorrectly serializing scalar property definitions (for example, `prompt: "string"`) instead of JSON Schema objects (`prompt: {"type":"string"}`). It now emits proper schema objects for each question and MCQ-option property. The full live question schema must still be rechecked after restarting the updated backend.

The default model name follows Google's current model catalog. Confirm model availability and account access before deployment; provider model availability can change.
