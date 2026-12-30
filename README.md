# Final-Avya

Official web platform and AI Academy LMS for **MaVionix India Private Limited** (`https://www.mavionix.in/`).

## Overview

- **Core Services:** AI Solutions (custom RAG chatbots, WhatsApp AI assistants, workflow automation) and Website Development (React 19, Vite, Tailwind CSS, Express).
- **MaVionix AI Academy LMS:** 12-week self-reading, project-based *AI-Powered Application Development* programme with 63 technical reading chapters, 12 PDF study guides (`public/course-guides/`), 6 major projects, 12 weekly quizzes (20 MCQ + 5 numerical each), 3 formal 180-minute proctored Sunday examinations, Razorpay integration, and verified digital certificates.
- **Standalone Admin & CRM Portal:** Separate `#admin-login` and `#crm` dashboard tracking Query, Contact, and Academy leads.
- **MaVi Chatbot:** Grounded FAQ assistant powered by `data/rules.json` and Groq (with local fallback).

## Setup

1. Copy `.env.example` to `.env` and fill in your credentials (`GROQ_API_KEY`, `RAZORPAY_*`, `RESEND_API_KEY` / SMTP, Google OAuth, Turnstile, optional Frappe CRM).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run development server:
   ```bash
   npx tsx server.ts --port=5173
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Security Notes

`.env`, `data/.auth-secret`, local SQLite databases (`data/*.db`), `data/users.json`, uploaded files, and CSV submission logs are intentionally excluded via `.gitignore`.
