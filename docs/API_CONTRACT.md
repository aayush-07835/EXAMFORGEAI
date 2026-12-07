# ExamForge AI API contract

Version prefix: `/api/v1`. JSON encoding is UTF-8. All timestamps are ISO-8601 UTC strings. Unless an endpoint says `multipart/form-data`, requests and successful responses use JSON. Authenticated calls use `Authorization: Bearer <session-token>`; tokens are opaque, random, expire server-side, and are never accepted from request bodies. IDs are opaque strings.

## Envelope and common rules

Successful response:

```json
{"success":true,"data":{},"message":"Operation completed","timestamp":"2026-01-01T00:00:00Z"}
```

Failure response (same shape for every HTTP error):

```json
{"success":false,"code":"VALIDATION_ERROR","message":"A human-readable explanation","status":400,"timestamp":"2026-01-01T00:00:00Z"}
```

The `status` field equals the HTTP status. Error codes are stable machine-readable identifiers. Common statuses: `400` invalid input, `401` missing/invalid/expired session, `402` insufficient credits, `403` forbidden, `404` missing or not-owned resource (ownership-sensitive resources return 404), `409` duplicate/conflicting operation, `413` request/file too large, `415` unsupported content, `422` semantically invalid document/configuration, `429` rate limit, `500` internal error, `502` provider failure, `503` unavailable dependency, `504` provider timeout. Error responses never disclose stack traces, SQL, secrets, password/session material, or another user's resource existence.

All endpoints reject unknown or malformed values where practical. JSON request bodies are bounded. Account-owned resources are scoped to the authenticated user. SQLite is authoritative for identity, credits, question banks, practice, preferences, and usage. The browser's displayed credit estimate is advisory only. Register and login are limited to 10 requests per IP per hour and 10 per 15 minutes, respectively. In production, generation is limited to 10 requests per IP per hour; local development allows 100 requests per hour for integration testing.

## Data structures

`User`:

```json
{"id":"usr_...","fullName":"Student Name","email":"student@example.com","institution":"University","targetExam":"Finals","memberSince":"2026-01-01T00:00:00Z","planName":"Academic Standard","credits":500}
```

`QuestionOption`: `{ "id":"opt_...", "label":"A", "text":"..." }`.

`Question` safe form: `{ "id":"q_...", "format":"mcq|short_answer|long_answer", "marks":1, "difficulty":"easy|medium|hard", "prompt":"...", "options":[...], "topicTag":"..." }`. `options` exists for MCQ only. Private answer fields are `correctOptionId`, `modelAnswer`, and `explanation`; those fields are not present on practice-start responses.

`QuestionBank` metadata and permitted content: `{ "id":"bank_...", "title":"...", "subject":"...", "topic":"...", "sourceFileName":"...", "sourceFileType":"PDF|TXT|DOCX", "questionType":"mcq|short_answer|long_answer|mixed", "difficulty":"easy|medium|hard|mixed", "questionCount":10, "includeAnswers":true, "includeExplanations":true, "creditCost":10, "createdAt":"...", "lastPracticedAt":null, "bestScorePercent":null, "questions":[...] }`. For library review, answer fields are included only if `includeAnswers` was enabled; explanations only if `includeExplanations` was enabled. A bank detail response is not a practice response.

`UserPreferences`: `{ "practiceReminders":true, "weeklySummary":true, "lowCreditAlerts":true, "reducedMotion":false, "compactDensity":false }`.

`PracticeAnswer`: `{ "questionId":"q_...", "selectedOptionId":"opt_..." }` for MCQ or `{ "questionId":"q_...", "writtenResponse":"..." }` for written responses.

## Authentication

| Method and path | Auth | Request | Success `data` |
|---|---|---|---|
| `POST /auth/register` | No | `{ "fullName":"...", "email":"...", "password":"..." }` | `{ "user": User, "token":"opaque-session-token", "expiresAt":"..." }`. Creates user and exactly 500 credits atomically. Duplicate normalized email: `409 EMAIL_EXISTS`. |
| `POST /auth/login` | No | `{ "email":"...", "password":"...", "rememberMe":true }` | `{ "user": User, "token":"opaque-session-token", "expiresAt":"..." }`. Wrong email/password: generic `401 INVALID_CREDENTIALS`. The current backend uses the configured `SESSION_HOURS` for all sessions; `rememberMe` is accepted for frontend compatibility but does not change expiry. |
| `POST /auth/logout` | Yes | `{}` | `{ "loggedOut":true }`. Revokes the current session; idempotent for a valid session. |
| `POST /auth/forgot-password` | No | `{ "email":"..." }` | Current implementation: `{ "sent":false, "delivery":"not_configured" }`. No mail transport or queued delivery is implemented. Response does not reveal whether an account exists. |
| `GET /users/me` | Yes | None | `{ "user": User }`. Validates/restores a browser session. |

Registration creates the account, initial 500-credit balance, `+500` auditable ledger entry, default preferences, and session in one database transaction. Passwords are never returned.

## Users and preferences

| Method and path | Auth | Request | Success `data` |
|---|---|---|---|
| `GET /users/me` | Yes | None | `{ "user": User }` |
| `PUT /users/profile` | Yes | `{ "fullName":"...", "institution":"...", "targetExam":"..." }` | `{ "user": User }` |
| `PUT /users/password` | Yes | `{ "currentPassword":"...", "newPassword":"..." }` | `{ "updated":true }`. Invalid current password: `401`; password policy violation: `400`. Revoke other sessions after successful change; current-session policy may remain configured. |
| `GET /users/preferences` | Yes | None | `{ "preferences": UserPreferences }` |
| `PUT /users/preferences` | Yes | Partial or complete `UserPreferences` object | `{ "preferences": UserPreferences }`. Only known boolean keys accepted. |

## Credits

| Method and path | Auth | Request/query | Success `data` |
|---|---|---|---|
| `GET /credits/balance` | Yes | None | `{ "availableCredits":500, "monthlyAllocation":0, "usedThisMonth":0 }`. No monthly grants/billing are implemented; allocation is always `0`, and `usedThisMonth` reports ledger debits for the current calendar month. |
| `GET /credits/transactions` | Yes | Optional `?limit=1..100&before=<opaque-id>` | `{ "transactions":[{ "id":"...", "kind":"grant|debit|refund", "amount":500, "balanceAfter":500, "reason":"initial_grant|generation|generation_refund", "referenceId":"...", "createdAt":"..." }], "nextCursor":null }` |

All mutations of credits occur in SQLite transactions and the ledger is authoritative. No endpoint accepts a client-supplied balance or price.

## Question generation and retrieval

### `POST /questions/generate`

- Auth: Yes.
- Content type: `multipart/form-data`.
- Header: `Idempotency-Key: <client-generated UUID>` is required (same key plus same authenticated user replays the original outcome; reuse with a different request returns `409 IDEMPOTENCY_CONFLICT`).
- Parts: `file` (one PDF, TXT, or DOCX; maximum 100 MiB), `subject` (required string), `topic` (string, may be empty), `questionType` (`mcq|short_answer|long_answer|mixed`), `difficulty` (`easy|medium|hard|mixed`), `questionCount` (integer 5–30), `additionalInstructions` (bounded plain text), `includeAnswers` and `includeExplanations` (`true|false`). File name, byte count, MIME type, extension, and content signature are checked server-side; metadata from the client is never trusted. The 100 MiB request is streamed to disk, but extracted text is capped at 2 MiB, so a large upload may be accepted by transport and then rejected as `DOCUMENT_TOO_LONG`.
- Cost policy (server-only and versioned): base rate `mcq=1`, `short_answer=2`, `long_answer=3`, `mixed=1.5` credits per requested question; explanations apply a `1.2` multiplier; cost is `max(1, round(count × rate × factor))` using the same deterministic rounding rule as the browser estimate. `includeAnswers` does not alter price. The computed `creditCost` is returned and shown in the bank.
- Workflow: validate and extract before reservation; atomically reserve/debit with idempotency protection; call Gemini with a bounded retry/timeout; validate exact count, types, options/answers, duplicate prompts, and requested optional fields; insert bank/questions/options and commit together. Any eligible failure compensates exactly once and records a refund. No partial bank is visible.
- Success `data`: complete saved `QuestionBank` with generated questions and permitted answers. `data.creditBalance` is not included because `QuestionBank` typing currently disallows it; callers refresh `GET /credits/balance` (integration may extend the user/bank response deliberately). `Idempotency-Key` replay returns the same bank outcome.
- Errors: `402 INSUFFICIENT_CREDITS`, `413 FILE_TOO_LARGE`, `422 INVALID_DOCUMENT|DOCUMENT_TOO_LONG|INVALID_PROVIDER_OUTPUT`, `429 RATE_LIMITED` (production generation throttle), `502 AI_PROVIDER_ERROR`, `503 AI_NOT_CONFIGURED|AI_PROVIDER_RATE_LIMITED`, `504 AI_PROVIDER_TIMEOUT`, and `500 DATABASE_ERROR|CREDIT_REFUND_FAILED`.
- Provider configuration is backend-only: `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-3.5-flash-lite`), and `GEMINI_API_BASE_URL` (default official GenerateContent REST base). Provider request and response behavior is documented in `GEMINI_INTEGRATION.md`.

### `GET /questions/{questionId}`

- Auth: Yes, owner of containing bank only.
- Request: no body.
- Success `data`: `{ "question": Question }` using the library-review form, with answer/explanation fields gated by the saved bank's flags. Practice never uses this endpoint to request its initial question set.

## Library

| Method and path | Auth | Query/body | Success `data` |
|---|---|---|---|
| `GET /library/banks` | Yes | Optional `q`, `subject`, `questionType`, `sort=newest|oldest|most_questions`, `limit=1..100`, `before=<opaque-id>` | `{ "banks":[QuestionBank metadata without questions], "nextCursor":null }`. No answer fields in list summaries. |
| `GET /library/banks/{bankId}` | Yes, owner only | None | `{ "bank": QuestionBank }` with answers/explanations subject to bank flags. Unknown and other-user IDs both return `404 BANK_NOT_FOUND`. |
| `DELETE /library/banks/{bankId}` | Yes, owner only | None | `{ "deletedId":"bank_..." }`. Removes owned bank and dependent practice data according to FK cascade policy; records activity. |

Search/filter controls currently filter in the browser; server query support is part of the contract to keep results correct at scale. The frontend may continue local sorting/filtering of a loaded page.

## Practice

| Method and path | Auth | Request | Success `data` |
|---|---|---|---|
| `POST /practice/start` | Yes, bank owner | `{ "bankId":"bank_..." }` | `{ "sessionId":"practice_...", "bankId":"bank_...", "bankTitle":"...", "expiresAt":<Unix epoch seconds>, "questions":[safe Question...] }`. No correct answers, model answers, explanations, hidden fields, or answer-bearing IDs are returned. |
| `POST /practice/submit` | Yes, owner of active session | `{ "sessionId":"practice_...", "answers":[PracticeAnswer...], "durationSeconds":123 }` | A persisted `PracticeResult`: `{ "id":"result_...", "bankId":"...", "bankTitle":"...", "submittedAt":"...", "durationSeconds":123, "totalQuestions":10, "answeredCount":9, "earnedMarks":5, "totalMarks":10, "scorePercent":50, "correctMcqCount":5, "totalMcqCount":8, "feedback":[{ "questionId":"...", "format":"mcq|short_answer|long_answer", "marks":1, "earnedMarks":1, "isCorrect":true, "selectedOptionId":"...", "correctOptionId":"...", "writtenResponse":null, "modelAnswer":"...", "explanation":"...", "requiresManualReview":false }] }`. Keys and explanations appear only in this post-submission result. MCQ marks are calculated by the server. Written answers are saved and marked `requiresManualReview:true`, `isCorrect:null`, and `earnedMarks:0` unless a real configured rubric evaluator is implemented. Duplicate submission returns the stored result without scoring twice. |
| `GET /practice/history` | Yes | Optional `?limit=1..100&before=<opaque-id>` | `{ "attempts":[{ "id":"...", "bankId":"...", "bankTitle":"...", "startedAt":"...", "submittedAt":"...", "scorePercent":50, "earnedMarks":5, "totalMarks":10, "totalQuestions":10 }], "nextCursor":null }` |
| `GET /practice/results/{resultId}` | Yes, owner only | None | `{ "result": PracticeResult }`. Hidden answers are returned only because this is a persisted submitted result. |

Reject answers for question IDs outside the session bank, duplicate question answers, invalid option IDs, mismatched answer kinds, oversized written text, empty/expired sessions, and client scores (no client score fields are accepted). Session start response must always omit correct answers.

## Dashboard

| Method and path | Auth | Query | Success `data` |
|---|---|---|---|
| `GET /dashboard/summary` | Yes | None | `{ "questionBankCount":4, "questionsGenerated":40, "practiceSessionsCount":6, "credits":240, "recentBanks":[QuestionBank metadata...], "bestScorePercent":84 }` computed from the current user only. |
| `GET /dashboard/activity` | Yes | Optional `?limit=1..100&before=<opaque-id>` | `{ "activities":[{ "id":"...", "type":"generated|practiced|credits", "title":"...", "detail":"...", "timestamp":"..." }], "nextCursor":null }` |
| `GET /dashboard/usage` | Yes | `range=weekly|monthly` (default `weekly`) | `{ "range":"weekly", "points":[{ "label":"Mon", "questionsGenerated":12, "questionsPracticed":10 }] }`. Bins use current user records and local calendar interpretation documented by backend; empty periods return zeros. |

## Not-found and health behavior

Unknown API paths return the common `404 NOT_FOUND` JSON envelope. A non-authenticated `GET /health` outside `/api/v1` may be added for local process checks; it returns server/dependency readiness only and no secrets or personal data. CORS allows the configured local frontend origin `http://localhost:3000` in development; production uses an explicit origin allowlist, never wildcard credentials.
