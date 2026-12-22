<div align="center">

<a href="https://skillverse.web.app">
  <img src="client/public/apple-touch-icon.png" alt="SkillVerse AI Logo" width="88" height="88" />
</a>

# SkillVerse AI

### **Learn • Build • Grow • Get Placed**

An AI-powered student learning, skill development, and placement preparation workspace — upload a PDF, master concepts with AI notes and quizzes, practice coding and aptitude, and rehearse mock interviews in one platform.

<br />

<p>
  <a href="https://skillverse.web.app"><img src="https://img.shields.io/badge/LIVE_DEMO-skillverse.web.app-5064F5?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live Demo" /></a>
  <a href="https://skillverse-api-jplm.onrender.com/api/v1/health"><img src="https://img.shields.io/badge/API_HEALTH-Live-10B981?style=for-the-badge&logo=render&logoColor=white" alt="API Health" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge" alt="MIT License" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=111827" alt="React 18" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 3" />
  <img src="https://img.shields.io/badge/Node.js-24-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 24" />
  <img src="https://img.shields.io/badge/Express-4-111827?style=flat-square&logo=express&logoColor=white" alt="Express 4" />
  <img src="https://img.shields.io/badge/Firebase-Hosting_%7C_Auth_%7C_Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=111827" alt="Firebase" />
  <img src="https://img.shields.io/badge/Docker-node%3A24--slim-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/AI-Gemini_%7C_Groq-5064F5?style=flat-square&logo=google&logoColor=white" alt="Gemini and Groq" />
</p>

<sub>
  <a href="#overview">Overview</a> •
  <a href="#features">Features</a> •
  <a href="#screenshots">Screenshots</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#tech-stack">Tech Stack</a> •
  <a href="#quick-start">Quick Start</a> •
  <a href="#deployment">Deployment</a> •
  <a href="#security--testing">Security</a> •
  <a href="#roadmap">Roadmap</a> •
  <a href="#license--acknowledgments">License</a>
</sub>

</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Deployment](#deployment)
- [Project Structure](#project-structure)
- [Security & Testing](#security--testing)
- [Contributing](#contributing)
- [Roadmap](#roadmap)
- [License & Acknowledgments](#license--acknowledgments)

---

## Overview

**SkillVerse AI** unifies academic study workflows and placement preparation in a responsive full-stack web application deployed on **free-tier cloud infrastructure**.

| Area | Production Setup |
| --- | --- |
| **Frontend** | [skillverse.web.app](https://skillverse.web.app) — Firebase Hosting (Spark Free), SPA rewrites, security headers, immutable `/assets/**` caching |
| **Backend API** | [skillverse-api-jplm.onrender.com](https://skillverse-api-jplm.onrender.com) — Render Free (Docker `node:24-slim`), `/api/v1` REST + WebSocket relay |
| **Auth & Database** | Firebase Authentication (Email/Password, Google SSO), Cloud Firestore, Firebase Realtime Database |
| **AI & Real-Time** | Multi-provider routing across Gemini, Groq, OpenAI, and OpenRouter + LiveKit voice sessions |
| **Media Storage** | Cloudinary integration for media and document workflows |
| **Free-Tier Tuning** | `--max-old-space-size=320`, `DISABLE_LOCAL_SNAPSHOTS=true`, and excluded large `.mp4` previews from Hosting deploys |

> **Cold-start note:** Render Free spins down after 15 minutes of inactivity. The first backend request after sleep typically takes ~30–50 seconds to wake up.

---

## Features

<div align="center">
  <img src="docs/images/features.png" alt="SkillVerse AI modules: Study Studio, coding practice, mock interviews, résumés, and job matching" width="100%" />
</div>

<br />

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>📚 Study Studio</h4>
      Upload and annotate PDFs, ask page-aware AI questions, and generate structured notes, quizzes, and spaced-repetition flashcards (<code>ts-fsrs</code>).
    </td>
    <td width="50%" valign="top">
      <h4>🎥 AI Video Teacher &amp; Deep Research</h4>
      Generate narrated lessons by chapter and run cited multi-source research comparisons with follow-up Q&amp;A.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>💻 Coding &amp; Aptitude Practice</h4>
      Solve DSA problems by topic or company, take timed aptitude tests (including company-specific and repeated-question sets), and review attempts.
    </td>
    <td width="50%" valign="top">
      <h4>🎤 Mock Interviews &amp; Communication Coach</h4>
      Choose interviewer personas and roles, practice in text or voice (LiveKit / WebSocket relay), and review structured evaluation reports.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h4>📄 Résumé Builder &amp; Career Advisor</h4>
      Build ATS-friendly résumés, compare against job descriptions, export PDFs, and generate personalized career roadmaps.
    </td>
    <td width="50%" valign="top">
      <h4>💼 Recruitment &amp; Job Matching</h4>
      Browse verified companies A–Z, filter openings by work mode, level, industry, and ATS provider, track applications, and match jobs to your profile.
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <h4>🤖 Skillio AI Assistant</h4>
      Floating context-aware assistant with chat history, Mermaid diagram rendering, voice mode, transcription, and page-level guidance across modules.
    </td>
  </tr>
</table>

<sub><i>Portfolio Builder and Project Workspace modules are actively evolving. AI, voice, avatar, and recruitment features depend on the provider keys configured in your environment.</i></sub>

---

## Screenshots

<div align="center">
  <img src="docs/images/showcase.png" alt="Practice preview showing a coding problem alongside a mock interview question, response, and feedback" width="100%" />
  <br />
  <sub>Coding practice workspace alongside mock interview Q&amp;A and structured feedback</sub>
</div>

<br />

<details>
<summary><strong>View Home &amp; Sign-In Screens</strong></summary>

<br />

| Home &amp; Workspace Overview | Sign-In Screen |
| :---: | :---: |
| <img src="docs/images/skillverse-home.png" alt="SkillVerse AI home page" width="100%" /> | <img src="docs/images/skillverse-login.png" alt="SkillVerse AI login page" width="100%" /> |

</details>

<details>
<summary><strong>Try a Sample Study-to-Interview Flow</strong></summary>

1. Open **Study Studio → PDF Workspace** and upload lecture notes with selectable text.
2. Highlight a passage or click **Explain Page**, then save the explanation as a note.
3. Generate **Quiz &amp; Flashcards** to reinforce key concepts.
4. Open **Mock Interviews** and rehearse explaining the same topic aloud.

</details>

---

## Architecture

```mermaid
flowchart TB
  subgraph Client["Frontend (Firebase Hosting — Spark Free)"]
    Web["React 18 + Vite 6 SPA (skillverse.web.app)"]
  end

  subgraph Firebase["Firebase Services"]
    Auth["Firebase Auth (Google SSO / Email)"]
    DB["Cloud Firestore & Realtime DB"]
  end

  subgraph Backend["Backend (Render Free — Docker node:24-slim)"]
    API["Express 4 API Gateway (/api/v1)"]
    WS["Voice WebSocket Relay (/api/v1/voice/live)"]
  end

  subgraph Providers["AI, Voice & Media Providers"]
    AI["Gemini / Groq / OpenAI / OpenRouter"]
    Voice["LiveKit & Speech Services"]
    Media["Cloudinary Media Storage"]
  end

  Web -->|"Sign-in & ID Token"| Auth
  Web -->|"Direct Scoped Reads/Writes"| DB
  Web -->|"HTTPS + Bearer Token (CORS)"| API
  Web -->|"WSS"| WS
  API -->|"Admin SDK Token Verify"| Auth
  API -->|"Admin SDK"| DB
  API --> AI
  API --> Voice
  API --> Media
  WS --> AI
```

---

## Tech Stack

| Layer | Stack |
| --- | --- |
| **Frontend** | React 18, Vite 6 (SWC), React Router 6, Tailwind CSS 3, Radix UI, Zustand 4, Framer Motion, Axios, i18next |
| **Rich UI & Editors** | Monaco Editor, Mermaid, KaTeX, TipTap, Recharts, Excalidraw, Remotion Player, PDF.js |
| **Backend** | Node.js 24 (ESM), Express 4, Zod, Helmet, CORS, `express-rate-limit`, Pino, `ws` |
| **Cloud & Data** | Firebase Web SDK 13, Firebase Admin SDK 12, Cloud Firestore, Firebase Realtime Database |
| **AI & Real-Time** | Google Gemini, Groq, OpenAI SDK, OpenRouter, LiveKit Server & Client SDKs |
| **Media & Docs** | Cloudinary, `multer`, `pdf-parse`, `pdf-lib`, `mammoth`, `pptxgenjs` |
| **Hosting & Tooling** | Firebase Hosting (Spark Free), Render Free, Docker (`node:24-slim`), GitHub, ESLint |

---

## Quick Start

**Prerequisites:** Node.js `>=24` (required by `ts-fsrs@6.0.1` and Docker) and npm.

### 1. Clone and install

```sh
git clone https://github.com/Arunsanap99/skillverseai.git
cd skillverseai
npm ci
npm --prefix client ci
npm --prefix server ci
```

### 2. Configure environment variables

Copy [client/.env.example](client/.env.example) → `client/.env` and [server/.env.example](server/.env.example) → `server/.env`.

| File | Required / Key Variables |
| --- | --- |
| `client/.env` | `VITE_API_BASE_URL`, `VITE_FIREBASE_*`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, `VITE_LIVEKIT_URL` |
| `server/.env` | `NODE_ENV`, `PORT`, `CLIENT_ORIGIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `AI_PROVIDER`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `LIVEKIT_*`, `CLOUDINARY_*` |

> **Keep secrets safe:** Never commit `.env` files, `render.production.env`, or `serviceAccountKey.json`. All `VITE_*` variables are visible to browsers — keep private API keys strictly server-side.

### 3. Run locally

```sh
# Terminal 1 — Express API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Vite Web App (http://localhost:5173)
npm run dev:client
```

Verify the backend at `http://localhost:5000/api/v1/health`.

---

## Deployment

### Frontend — Firebase Hosting (Spark Free)

Configured via [firebase.json](firebase.json) and [.firebaserc](.firebaserc) using multisite target `primary` (`skillverse.web.app`). Includes SPA fallback rewrites, security headers (`COOP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), and immutable caching for `/assets/**`. Large local avatar preview videos (`avatars/**/*.mp4`) are excluded from Hosting deploys while source files stay intact.

```sh
# Set VITE_API_BASE_URL=https://skillverse-api-jplm.onrender.com/api/v1 in client/.env.production
npm run build:client
.\node_modules\.bin\firebase.cmd deploy --only hosting:primary --project skillverse-45dfc
```

### Backend — Render Free (Docker)

Configured via [render.yaml](render.yaml), [server/Dockerfile](server/Dockerfile) (`node:24-slim`), and [server/.dockerignore](server/.dockerignore) (excludes local caches, backups, and storage artifacts). Use [render.env.example](render.env.example) as a reference template.

| Setting | Production Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `NODE_OPTIONS` | `--max-old-space-size=320` |
| `DISABLE_LOCAL_SNAPSHOTS` | `true` (uses Firestore directly for 512 MB RAM safety) |
| `CLIENT_ORIGIN` | `https://skillverse.web.app,https://skillverse.firebaseapp.com,https://skillverse-45dfc.web.app` |
| `VOICE_SESSION_TTL_MS` | `900000` |
| `YOUTUBE_DAILY_UNLOCK_LIMIT` | `10` |
| `YOUTUBE_DAILY_QUOTA_BUDGET` | `10000` |
| `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` | From your service account (supports both real newlines and escaped `\n`) |

---

## Project Structure

```text
skillverse-ai/
├── client/                  # React 18 + Vite 6 + Tailwind CSS web app
│   ├── public/              # Static icons, loader SVG, avatar images
│   └── src/
│       ├── app/             # Router, layouts & providers
│       ├── components/      # Reusable UI & feature components
│       ├── config/          # Environment & navigation config
│       ├── pages/           # Application screens (study, jobs, interviews, etc.)
│       ├── services/        # Axios API client, Firebase Web SDK & domain services
│       └── stores/          # Zustand feature state
├── server/                  # Node.js 24 + Express 4 API Gateway
│   ├── Dockerfile           # Production container (node:24-slim, low-memory tuned)
│   ├── src/
│   │   ├── config/          # Zod env validation, Firebase Admin SDK, Pino logger
│   │   ├── controllers/     # HTTP route handlers
│   │   ├── middleware/      # Auth, RBAC, CORS, rate limiting & error handler
│   │   ├── routes/          # /api/v1 Express routers
│   │   └── services/        # AI, RAG, study, recruitment, job matching & voice WS
│   └── test/                # Node.js unit, integration & Firestore rules tests
├── docs/                    # Images, architecture & security documentation
├── firebase.json            # Hosting, Firestore rules/indexes & emulator config
├── firestore.rules          # Least-privilege Firestore Security Rules
├── firestore.indexes.json   # Composite Firestore query indexes
├── render.yaml              # Render Free Blueprint config
└── render.env.example       # Placeholder template for Render env variables
```

---

## Security & Testing

- **Token-verified API boundary:** Protected endpoints verify Firebase ID tokens via Firebase Admin SDK (`authenticate`, `authorize`, `requireOwnerOrRole`). Demo tokens are unconditionally rejected.
- **Role escalation protection:** New accounts default to `student`; `firestore.rules` blocks client-side privilege escalation on `users/{userId}` create/update.
- **Anti-cheat separation:** `aptitudeAnswerKeys` denies all client SDK reads and writes; grading runs server-side.
- **PEM & secret safety:** `.env`, `render.production.env`, and `serviceAccountKey.json` are gitignored; private key normalization never logs key material.
- See [docs/AUTH_SECURITY.md](docs/AUTH_SECURITY.md) for details.

| Command | Purpose |
| --- | --- |
| `npm run test:server` | Run backend unit & integration tests |
| `npm run test:rules` | Run Firestore Security Rules tests (requires Java + emulator) |
| `npm run lint` | Run ESLint across auth, middleware, security & API files |
| `npm run build:client` | Build the production frontend bundle in `client/dist` |

---

## Contributing

1. Fork the repository and create a branch (`git checkout -b feat/your-feature`).
2. Keep changes focused, preserve existing routes/schemas, and never commit secrets or local snapshots.
3. Run `npm run test:server` and `npm run build:client` before opening a Pull Request.

---

## Roadmap

- [x] Frontend live on Firebase Hosting ([skillverse.web.app](https://skillverse.web.app))
- [x] Backend live on Render Free ([skillverse-api-jplm.onrender.com](https://skillverse-api-jplm.onrender.com))
- [x] Firebase Admin Auth, Firestore connection, and production CORS verified
- [x] Mobile UI polish for Companies A–Z and Job Matching
- [ ] Run Firestore emulator rules suite in CI and deploy hardened `firestore.rules`
- [ ] Move large avatar preview `.mp4` assets to Cloudinary CDN
- [ ] Complete Portfolio Builder public hosting and Project Workspace workflows

---

## License & Acknowledgments

- **License:** [MIT License](LICENSE) · © 2026 Arun Sanap.
- **Built with:** [React](https://react.dev/) · [Vite](https://vite.dev/) · [Tailwind CSS](https://tailwindcss.com/) · [Firebase](https://firebase.google.com/) · [Render](https://render.com/) · [Google Gemini](https://ai.google.dev/) · [Groq](https://groq.com/) · [LiveKit](https://livekit.io/) · [Cloudinary](https://cloudinary.com/)

<div align="center">
  <sub>If you find SkillVerse AI useful, consider giving this repository a ⭐</sub>
</div>
