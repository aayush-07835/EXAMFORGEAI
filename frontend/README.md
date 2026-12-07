# ExamForge AI — Frontend

A complete, responsive React + TypeScript + Vite frontend for **ExamForge AI**, an educational examination preparation platform. Designed to connect cleanly to a separate pure C REST backend via the centralized service layer in `src/services/`.

## Features Implemented

- **Landing Page (`/`)**: Animated hero with floating study documents and question cards, asymmetric capability showcase, 3-step workflow, interactive supported question format switcher, benefits, and footer.
- **Authentication (`/login`, `/register`)**: Email/password validation, password visibility toggles, remember-me option, forgot-password modal, terms modal, and 1-click Demo Student Account access.
- **Dashboard (`/dashboard`)**: Personalized greeting, animated KPI stat cards (credits, question banks, total questions, practice sessions), interactive 7-day / 4-week study activity chart, recent activity feed, recent question banks, and empty states for new accounts.
- **Generate Questions Studio (`/generate`)**: Drag-and-drop & browse upload zone validating `.pdf`, `.docx`, and `.txt` files up to `100 MB` with upload progress UI, question blueprint controls (MCQ, 2-mark Short Answer, 5-mark Long Answer, Mixed), difficulty selection, live credit cost estimation, animated generation progress, and clear frontend demo notifications.
- **My Library (`/library`)**: Live search, subject & question-type filters, date sorting, details preview modal (with hidden answer keys by default), and delete confirmation modal.
- **Practice Mode (`/practice`)**: Zero-spoiler practice interface (answers and explanations are never shown prior to submission), question navigator, live timer, pre-submission confirmation modal, and detailed post-submission score summary & rubric review.
- **Settings (`/settings`)**: Profile editing, password change form, notification preferences, reduced-motion & density preferences, account summary, and logout confirmation.

## Project Structure

```text
├── public/
│   └── logo/
│       └── examforge-logo.svg
├── src/
│   ├── components/
│   │   ├── common/
│   │   ├── dashboard/
│   │   ├── generator/
│   │   ├── landing/
│   │   ├── library/
│   │   ├── navigation/
│   │   └── practice/
│   ├── context/
│   ├── data/
│   ├── hooks/
│   ├── layouts/
│   ├── pages/
│   │   ├── Dashboard/
│   │   ├── Generator/
│   │   ├── Landing/
│   │   ├── Library/
│   │   ├── Login/
│   │   ├── Practice/
│   │   ├── Register/
│   │   └── Settings/
│   ├── services/
│   │   ├── api.ts
│   │   ├── authService.ts
│   │   ├── creditService.ts
│   │   ├── libraryService.ts
│   │   ├── practiceService.ts
│   │   └── questionService.ts
│   ├── styles/
│   │   └── animations.css
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Connecting a C Backend Later

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `VITE_API_BASE_URL` to your C REST server address (for example `http://localhost:8080/api/v1`) and set `VITE_APP_MODE="production"`.
3. Every REST endpoint (`authService.ts`, `questionService.ts`, `libraryService.ts`, `practiceService.ts`, `creditService.ts`) is isolated from UI components and uses `src/services/api.ts`.

## Local Setup & Commands

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (runs on port 3000)
npm run dev

# 3. Type-check and build for production
npm run lint
npm run build
```


## Cleaned delivery notes

This folder contains the frontend source only. Duplicate nested ZIP archives, AI Studio temporary artifact folders, and unused Express, dotenv, and Gemini SDK dependencies were removed. The public favicon asset was retained because `index.html` references it. The C backend will be added separately under the parent `ExamForgeAI/backend/` folder.
