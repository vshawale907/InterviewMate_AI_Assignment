# InterviewMate AI — Project Context & Rules

We are building **InterviewMate AI**, an AI-powered mock interview platform, in 8 phases.

## Tech Stack
- **Frontend:** React (Vite), JavaScript, Tailwind CSS, React Router DOM, Axios, Context API, Recharts, Framer Motion, react-hot-toast.
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT, bcrypt, express-validator.
- **AI:** Google Gemini API. Model name must come from the `GEMINI_MODEL` environment variable.

## Monorepo Structure
```
InterviewMate_AI_Assignment/
  client/src/{api,components,context,hooks,layouts,pages,routes,utils}
  server/src/{config,controllers,middleware,models,routes,services,utils,validators}
  docs/phases/   <- one summary file per phase
  README.md
```

## Global Rules
- Clean, modular, reusable code. Controllers stay thin, logic goes in services.
- No hardcoded or static data for core features. Everything comes from the DB or Gemini.
- All secrets in `.env`. Provide `.env.example` only. `.gitignore` must cover `node_modules` and `.env`.
- Consistent API response shape: `{ success, message, data }`.
- Dark, professional SaaS UI, responsive, with loading states, error states, and toasts.

## End-of-Phase Mandatory Checklist
1. Run the app and verify what was built. State exactly what was tested.
2. Create `docs/phases/phase-N.md` covering:
   - What was built
   - Folder/file map
   - How the data flows
   - Key decisions and why
   - How to demo it
   - 5 likely interview/viva questions with answers
3. Provide a short plain-English summary in chat so the user can explain the phase themselves.
4. List known limitations. Then STOP and wait for the next phase.
