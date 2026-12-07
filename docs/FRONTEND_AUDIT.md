# Frontend audit

## Project and source confirmation

- The existing and authoritative React application is `D:\ExamForgeAI\frontend`.
- The root currently contains only that frontend directory. `backend`, `database`, `storage`, and `docs` were absent at the time of audit; this audit creates only `docs` artifacts.
- No `AGENTS.md` files were present in the project tree.
- The frontend uses React 19, TypeScript 7, and Vite 8. `frontend/package.json` defines `npm run dev` on port 3000, `npm run build`, and `npm run lint` (`tsc --noEmit`). `frontend/vite.config.ts` enables React and Tailwind plugins, an `@` alias, configurable HMR, and a build hook that copies `src/assets` into `dist/src/assets`. That hook is intentionally preserved.
- All files beneath `frontend/src` were enumerated and source inspection focused on every service, shared type, context/provider, page, and component involved in the requested backend flows. The frontend has routes for landing, login, registration, dashboard, generation, library, practice, and settings. There is no router package; `AppContext` parses hash routes and blocks protected routes based on in-memory/local-storage demo profile state.

## Existing frontend contract (as implemented)

The centralized client is `src/services/api.ts`. It sends JSON by default, attaches an in-memory bearer token when set, and uses `http://localhost:8080/api/v1` by default. `VITE_APP_MODE` defaults to `demo`; only an exact value other than `demo` enables the service API branches. Requests time out after 15 seconds. Responses are expected to be `{ success, data, message?, timestamp }`. Errors are read from top-level `code` and `message`; the `ApiError` type also expects `status`. Non-JSON error responses become a generic network error. The token is held only in module memory and is cleared on logout.

The service API branches currently call:

| Service method | Request |
|---|---|
| `authService.login` | `POST /auth/login`, JSON `{ email, password, rememberMe }` |
| `authService.register` | `POST /auth/register`, JSON `{ fullName, email, password }` (confirmation and accepted-terms flags are intentionally not sent) |
| `authService.requestPasswordReset` | `POST /auth/forgot-password`, JSON `{ email }` |
| `authService.logout` | `POST /auth/logout`, empty JSON body |
| `authService.updateProfile` | `PUT /users/profile`, JSON `{ fullName, institution, targetExam }` |
| `authService.changePassword` | `PUT /users/password`, JSON `{ currentPassword, newPassword }` |
| `questionService.generateQuestions` | `POST /questions/generate`, JSON config (currently only `document` metadata, no file bytes) |
| `libraryService.listBanks` | `GET /library/banks` |
| `libraryService.getBankById` | `GET /library/banks/{id}` |
| `libraryService.deleteBank` | `DELETE /library/banks/{id}` |
| `practiceService.submitAttempt` | `POST /practice/submit`, JSON `{ bankId, answers: [{ questionId, selectedOptionId?, writtenResponse? }], durationSeconds }` |
| `creditService.getBalance` | `GET /credits/balance` |

These are the only calls through `apiClient`. There is currently no API call for session validation/restoration, preference read/write, practice start, practice history/results, dashboard summary/activity/usage, or credit transaction history. `questionService.estimateCost` computes display-only cost in the browser; the server must calculate and enforce the actual charge.

## Data types and behaviors

- `User` exposes `id`, `fullName`, `email`, `institution`, `targetExam`, `memberSince`, `planName`, `credits`, and optional `isNewAccount`.
- `QuestionBank` includes metadata and a full `questions` array. A question has `format`, `marks`, `difficulty`, `prompt`, optional MCQ options and `correctOptionId`, `modelAnswer`, optional `explanation`, and `topicTag`.
- `GenerateQuestionConfig` carries document metadata, subject/topic, question type (`mcq`, `short_answer`, `long_answer`, `mixed`), difficulty (`easy`, `medium`, `hard`, `mixed`), count, additional instructions, and answer/explanation flags.
- `PracticeResult` returns attempt metadata, score/counts and per-question feedback. Current demo feedback includes correct option IDs, model answers, and explanations after submission.
- `UserPreferences` has three notification settings (`practiceReminders`, `weeklySummary`, `lowCreditAlerts`) and two client appearance settings (`reducedMotion`, `compactDensity`). All five are currently saved to browser local storage and none are sent to the backend.
- New demo registrations receive **150** demo credits, not the requested production initial allocation of 500. Existing sample accounts and sample workspaces use hard-coded credit values.
- Displayed cost is rounded from per-question rates of 1 MCQ, 2 short answer, 3 long answer, 1.5 mixed, with a 1.2 factor for explanations. This estimate must not be authoritative; backend pricing is defined separately in the API contract.

## Flow audit and demo-only interactions

### Authentication and session

Login accepts any syntactically valid email/password in demo mode and creates a deterministic demo token; the quick-login button signs into a hard-coded demo account. Registration makes a simulated account and stores non-sensitive profile data, but not the token, in local storage. On reload, `AppContext` trusts that local profile as an active session without validating the token. In real mode the service sets the bearer token, but `AppContext` still initializes account state from demo-profile storage, seeds demo question banks after login, and does not persist or validate the real token. A real integration must remove that demo restoration path when real mode is active and call session validation on startup.

Forgot password is currently a fake success in demo mode. Real mode calls the endpoint, but the page always announces that a reset link was prepared. The production API must return an explicit truthful result when outbound email is not configured; the UI should display that result. The Terms checkbox is client-side validation only and is not sent to the current registration service.

### Generation and documents

`FileDropzone` validates filename extension and browser-reported size (100 MiB), then discards the actual `File` object and retains only `{ name, sizeBytes, extension, mimeType }`. Its progress is a timer and does not represent upload. A “Use sample PDF notes” button fabricates metadata without supplying file content. `GeneratorPage` calls the service with JSON and exposes a QA failure simulation toggle; in real mode that toggle is still passed to the method but the API branch ignores it. The page shows demo-specific notices and success wording in both modes. Actual integration needs to preserve the `File`, upload it as multipart data, use request progress only if supported, remove or clearly demo-gate fabricated sample file/failure controls, and render errors from the API client.

The demo credit-cost formula and `addQuestionBank` in `AppContext` deduct/update credits in client state. A backend response must be the sole source of the balance and deduction. The frontend currently lets the generator page pre-check using `user.credits`; this may remain an advisory display only.

### Library and practice

`LibraryPage` filters and sorts the in-memory `questionBanks`; it only calls the backend when deleting. It does not load or refresh bank data, and opening details uses an already-held full bank. The details modal can reveal keys. The API must enforce bank ownership and must not include correct answers in practice-start responses.

`PracticePage` selects the active bank from context and renders the full stored `QuestionBank` locally. It does not call a practice-start endpoint. Submission passes the bank ID and answers but also passes the whole bank as a local helper for demo grading; the backend service branch ignores that helper and submits only the payload. Demo grading awards subjective marks based on answer length, which is not a defensible evaluation; production written answers must be marked for manual review (zero objectively awarded marks unless a real rubric evaluator is implemented). Only the post-submission result may contain correct answers/explanations. Practice history and retrieval are absent.

### Dashboard and settings

Dashboard totals, recent banks, activities, session count, and chart series are computed from context or hard-coded demo arrays. `UsageChart` always reads demo usage. “Load Sample Demo Banks”, “Load Samples”, and “Empty State” mutate local demo state, including balances, in settings/context. Production mode must load dashboard endpoints and remove/disable those demo mutations. The account profile and password forms call services, but success text is demo-specific. Preferences are only local state/local storage. `creditService` exists but is not currently consumed by dashboard/settings. Credit transaction history has no frontend UI.

## Integration risks and required frontend changes

1. Preserve the existing design and files; update the existing centralized client/services/context/pages in place.
2. Keep the actual `File` in generator state and send multipart `POST /questions/generate`; do not send caller-controlled size/type metadata as proof of file validity.
3. Support longer upload/generation deadlines than the current 15 seconds; normalize nested/top-level error fields and avoid treating valid non-JSON diagnostics as a generic CORS/network error.
4. Add real-mode session restoration through `GET /users/me`, clear invalid/expired tokens, and use server-returned `user.credits`/balance only.
5. Load banks and dashboard data after authenticated startup and refresh after generation, deletion, or practice submission.
6. Start practice through the API and hold a safe question projection without answers; use returned results only after submit.
7. Persist account preferences through API calls while keeping local-only appearance settings distinct if backend persistence is not needed.
8. The requested CORS frontend origin is `http://localhost:3000`, matching the existing Vite port.

## Source preservation

No frontend source, package manifest, lockfile, Vite configuration, or existing database was modified during the initial audit. Subsequent integration changes are documented here and remain within the existing `frontend` application.

## Integration follow-up

- Real API mode is the default; demo mode is an explicit `VITE_APP_MODE=demo` option. Session attachment, actual multipart upload, library, practice, credits, dashboard, activity/usage, profile, and preferences now use the C API.
- The generator sends the selected file bytes. The backend is authoritative for question banks and balances.
- Route pages use React lazy loading and Vite configuration uses ESM-safe `import.meta.dirname`. `npm run lint` and `npm run build` pass without a Vite configuration or 500 KiB chunk warning.
- Headless Edge verification covered landing, registration validation, registration, dashboard, document selection, successful mock generation, library retrieval, answer concealment before practice submission, results, settings, logout/login, and a 390px viewport.
