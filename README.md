<div align="center">

<img src="client/public/apple-touch-icon.png" alt="SkillVerse AI Logo" width="84" height="84" />

# SkillVerse AI

**Learn • Build • Grow • Get Placed**

An AI-powered student learning, skill development, and placement preparation ecosystem — bring a PDF, master its concepts, practice coding and aptitude, and rehearse interviews in one workspace.

<p>
  <a href="https://skillverse.web.app"><strong>🌐 Live Demo</strong></a> ·
  <a href="https://skillverse-api-jplm.onrender.com/api/v1/health"><strong>⚡ API Health</strong></a> ·
  <a href="#-quick-start"><strong>🚀 Quick Start</strong></a> ·
  <a href="#%EF%B8%8F-architecture"><strong>🏗️ Architecture</strong></a> ·
  <a href="#-deployment"><strong>☁️ Deployment</strong></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Frontend-Firebase_Hosting-FFCA28?style=for-the-badge&logo=firebase&logoColor=111827" alt="Firebase Hosting" />
  <img src="https://img.shields.io/badge/Backend-Render_Free-46E3B7?style=for-the-badge&logo=render&logoColor=111827" alt="Render" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=111827" alt="React 18" />
  <img src="https://img.shields.io/badge/Node.js-24-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 24" />
  <img src="https://img.shields.io/badge/Firestore-NoSQL-FF6F00?style=for-the-badge&logo=firebase&logoColor=white" alt="Cloud Firestore" />
  <img src="https://img.shields.io/badge/AI-Gemini_%7C_Groq-5064F5?style=for-the-badge&logo=google&logoColor=white" alt="Gemini and Groq" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge" alt="MIT License" /></a>
</p>

</div>

---

## ✨ Overview

**SkillVerse AI** combines academic study tools and placement preparation into a unified full-stack portal deployed on **free-tier cloud infrastructure** (Firebase Hosting Spark + Render Free + Cloud Firestore + Cloudinary + LiveKit).

| Key Highlight | Details |
| --- | --- |
| **Live Production Frontend** | [skillverse.web.app](https://skillverse.web.app) (SPA routing, security headers, immutable asset caching) |
| **Live Production API** | [skillverse-api-jplm.onrender.com](https://skillverse-api-jplm.onrender.com) (Node.js 24 Docker container, `/api/v1` REST + WebSocket) |
| **Authentication & Data** | Firebase Auth (Email/Password, Google SSO) + Cloud Firestore + Firebase Realtime Database |
| **AI Provider Routing** | Multi-provider fallback across Gemini, Groq, OpenAI, and OpenRouter |
| **Free-Tier Optimized** | Memory-capped backend (`--max-old-space-size=320`), `DISABLE_LOCAL_SNAPSHOTS=true`, scale-to-zero Hosting |

> **Note:** On Render Free, the backend spins down after 15 minutes of inactivity. The first request after idle may take ~30–50 seconds to wake up.

---

## 🎯 Features

![Seven SkillVerse modules, from the AI Study Assistant and coding practice to interviews, résumés and jobs](docs/images/features.png)

| Module | What You Can Do |
| --- | --- |
| **Study Studio** | Upload and annotate PDFs, ask page-aware AI questions, and generate structured notes, quizzes, and spaced-repetition flashcards (`ts-fsrs`). |
| **AI Video Teacher** | Generate narrated lessons and revisit individual topic chapters. |
| **Deep Research** | Compare findings across sources, inspect citations, and ask follow-up questions. |
| **Coding & Aptitude** | Practice DSA problems by topic/company, take timed aptitude tests (including company sets and repeated questions), and review attempts. |
| **Mock Interviews** | Choose an interviewer persona and target role, practice in text or voice (LiveKit / WebSocket relay), and review multi-metric evaluation reports. |
| **Résumé & Career Advisor** | Build ATS-friendly résumés, compare against job descriptions, generate personalized career plans, and export PDFs. |
| **Recruitment & Job Matching** | Browse verified hiring companies A–Z, filter jobs by mode/level/industry/ATS provider, track applications, and match skills against your profile. |
| **Skillio Assistant** | Floating AI assistant supporting chat, Mermaid diagrams, voice mode, transcription, and page-aware context. |
| **Communication Coach** | Rehearse spoken and written communication prompts with feedback history. |

*Portfolio Builder and Project Workspace modules are actively evolving; availability of AI, voice, avatar, and recruitment features depends on the configured provider keys.*

---

## 📸 Screenshots

![Practice preview showing a coding problem alongside a mock interview question, response and feedback](docs/images/showcase.png)

<details>
<summary><strong>View Home &amp; Sign-In Screenshots</strong></summary>

<br />

| Home &amp; Workspace Overview | Sign-In Screen |
| :---: | :---: |
| ![SkillVerse AI home page and workspace overview](docs/images/skillverse-home.png) | ![SkillVerse AI login page with email sign-in and password reset](docs/images/skillverse-login.png) |

</details>

<details>
<summary><strong>Try a Sample Study-to-Interview Workflow</strong></summary>

1. Open **Study Studio → PDF Workspace** and upload lecture notes with selectable text.
2. Highlight a passage or click **Explain Page**, then save the explanation as a note.
3. Generate **Quiz & Flashcards** to reinforce key concepts.
4. Open **Mock Interviews** and rehearse explaining the same topic aloud.

</details>

---

## 🏗️ Architecture

```mermaid
flowchart LR
  User["Student Browser (Web / Mobile)"]
  FH["Firebase Hosting (skillverse.web.app)"]
  FA["Firebase Auth (Google SSO / Email)"]
  FS["Cloud Firestore & RTDB"]
  API["Express API Gateway (Render Free / Docker)"]
  WS["Voice WebSocket Relay (/api/v1/voice/live)"]
  AI["AI Providers (Gemini / Groq / OpenAI)"]
  Voice["LiveKit & Speech Services"]
  Media["Cloudinary Media Storage"]

  User --> FH
  User --> FA
  User --> FS
  User -->|"HTTPS + Bearer ID Token"| API
  User -->|"WSS"| WS
  API -->|"Firebase Admin SDK"| FA
  API -->|"Admin SDK"| FS
  API --> AI
  API --> Voice
  API --> Media
  WS --> AI
```

---

## 🧰 Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6 (SWC), React Router 6, Tailwind CSS 3, Radix UI, Zustand 4, Framer Motion, Axios, i18next |
| **Rich Editors & Visuals** | Monaco Editor, Mermaid, KaTeX, TipTap, Recharts, Excalidraw, Remotion Player, PDF.js |
| **Backend** | Node.js 24 (ESM), Express 4, Zod, Helmet, CORS, `express-rate-limit`, Pino, `ws` |
| **Auth & Database** | Firebase Web SDK 13, Firebase Admin SDK 12, Cloud Firestore, Firebase Realtime Database |
| **AI & Real-Time** | Google Gemini API, Groq API, OpenAI SDK, OpenRouter, LiveKit Server & Client SDKs |
| **Media & Documents** | Cloudinary, `multer`, `pdf-parse`, `pdf-lib`, `mammoth`, `pptxgenjs` |
| **Deployment** | Firebase Hosting (Spark Free), Render Free (Docker `node:24-slim`), GitHub |

---

## 🚀 Quick Start

**Prerequisites:** Node.js `>=24` (matches `ts-fsrs@6.0.1` and Docker) and npm.

### 1. Clone & install dependencies

```sh
git clone https://github.com/Arunsanap99/skillverseai.git
cd skillverseai
npm ci
npm --prefix client ci
npm --prefix server ci
```

### 2. Configure environment variables

Copy [client/.env.example](client/.env.example) → `client/.env` and [server/.env.example](server/.env.example) → `server/.env`.

| Scope | Key Variables |
| --- | --- |
| **Client (`client/.env`)** | `VITE_API_BASE_URL`, `VITE_FIREBASE_*`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, `VITE_LIVEKIT_URL` |
| **Server (`server/.env`)** | `NODE_ENV`, `PORT`, `CLIENT_ORIGIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `AI_PROVIDER`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `LIVEKIT_*`, `CLOUDINARY_*` |

> **Security note:** Never commit `.env` files, `render.production.env`, or `serviceAccountKey.json`. Any variable prefixed with `VITE_` is exposed in browser bundles — keep private provider keys strictly on the server.

### 3. Run locally

```sh
# Terminal 1 — API Server (http://localhost:5000)
npm run dev:server

# Terminal 2 — Web App (http://localhost:5173)
npm run dev:client
```

Check local API health at `http://localhost:5000/api/v1/health`.

---

## ☁️ Deployment

### Frontend — Firebase Hosting (Spark Free)

Configured via [firebase.json](firebase.json) and [.firebaserc](.firebaserc) with multisite target `primary` (`skillverse.web.app`), SPA rewrites, security headers (`COOP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), and immutable caching for `/assets/**`. Large local avatar preview videos (`avatars/**/*.mp4`) are excluded from Hosting deploys without deleting source files.

```sh
# Set production API URL in client/.env.production
# VITE_API_BASE_URL=https://skillverse-api-jplm.onrender.com/api/v1

npm run build:client
.\node_modules\.bin\firebase.cmd deploy --only hosting:primary --project skillverse-45dfc
```

### Backend — Render Free (Docker)

Configured via [render.yaml](render.yaml), [server/Dockerfile](server/Dockerfile) (`node:24-slim`), and [server/.dockerignore](server/.dockerignore). Use [render.env.example](render.env.example) as the placeholder template when configuring **Render Dashboard → Environment**.

Key production settings:
- `NODE_ENV=production`
- `HOST=0.0.0.0`
- `NODE_OPTIONS=--max-old-space-size=320`
- `DISABLE_LOCAL_SNAPSHOTS=true` (uses Firestore directly to stay well inside 512 MB RAM)
- `CLIENT_ORIGIN=https://skillverse.web.app,https://skillverse.firebaseapp.com,https://skillverse-45dfc.web.app`
- `VOICE_SESSION_TTL_MS=900000`, `YOUTUBE_DAILY_UNLOCK_LIMIT=10`, `YOUTUBE_DAILY_QUOTA_BUDGET=10000`
- `FIREBASE_CLIENT_EMAIL` & `FIREBASE_PRIVATE_KEY` (supports both real newlines and escaped `\n` via `normalizePrivateKey()`)

---

## 📂 Project Structure

```text
skillverse-ai/
├── client/                  # React 18 + Vite 6 + Tailwind CSS frontend
│   ├── public/              # Static assets, icons, avatars
│   └── src/
│       ├── app/             # Router, layouts, providers
│       ├── components/      # Feature & shared UI components
│       ├── config/          # Environment & navigation config
│       ├── pages/           # Route screens (dashboard, jobs, study, interview, etc.)
│       ├── services/        # Axios API client, Firebase Web SDK, domain services
│       └── stores/          # Zustand feature stores
├── server/                  # Node.js 24 + Express 4 API Gateway
│   ├── Dockerfile           # Production container (node:24-slim, low-memory config)
│   ├── src/
│   │   ├── config/          # Env validation (Zod), Firebase Admin SDK, Pino logger
│   │   ├── controllers/     # HTTP handlers
│   │   ├── middleware/      # Auth, RBAC, CORS, rate limiting, error handling
│   │   ├── routes/          # /api/v1 routers
│   │   └── services/        # AI, RAG, study, recruitment, job matching, voice WS
│   └── test/                # Node.js unit, integration & Firestore rules tests
├── docs/                    # Architecture notes, images & security docs
├── firebase.json            # Hosting, Firestore rules/indexes & emulator config
├── firestore.rules          # Least-privilege Firestore Security Rules
├── firestore.indexes.json   # Composite Firestore indexes
├── render.yaml              # Render Free Blueprint configuration
└── render.env.example       # Safe placeholder template for Render env vars
```

---

## 🔐 Security

- **Zero-trust API authentication:** Protected endpoints verify Firebase ID tokens via Firebase Admin SDK (`authenticate`, `authorize`, `requireOwnerOrRole`). Demo tokens are rejected in all environments.
- **Role escalation protection:** Client accounts default to `student`; `firestore.rules` blocks client-side privilege escalation on `users/{userId}` create/update.
- **Anti-cheat separation:** `aptitudeAnswerKeys` denies all client SDK reads/writes; scoring runs server-side.
- **Credential safety:** `.env`, `render.production.env`, and `serviceAccountKey.json` are gitignored. Private key parsing never logs key material.
- See [docs/AUTH_SECURITY.md](docs/AUTH_SECURITY.md) for full details.

### Testing & Verification

| Command | Purpose |
| --- | --- |
| `npm run test:server` | Run backend unit & integration suites |
| `npm run test:rules` | Run Firestore Security Rules tests (requires Java + emulator) |
| `npm run lint` | Run ESLint on security, middleware, auth, and core API files |
| `npm run build:client` | Build production frontend bundle to `client/dist` |

---

## 🤝 Contributing

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Keep changes minimal, preserve existing routes/schemas, and avoid committing secrets or local snapshots.
3. Run `npm run test:server` and `npm run build:client` before opening a Pull Request.

---

## 🗺️ Roadmap

- [x] Production frontend deployed on Firebase Hosting (`https://skillverse.web.app`)
- [x] Production Express API deployed on Render Free (`https://skillverse-api-jplm.onrender.com`)
- [x] Live Firebase Admin Auth, Firestore connection, and CORS integration
- [x] Mobile UI polish for Recruitment Companies A–Z and Job Matching
- [ ] Run Firestore emulator rules suite in CI and deploy hardened `firestore.rules`
- [ ] Move large avatar preview `.mp4` assets to Cloudinary CDN
- [ ] Complete Portfolio Builder public hosting and Project Workspace workflows

---

## 📜 License & Acknowledgments

- **License:** [MIT License](LICENSE) · © 2026 Arun Sanap.
- **Acknowledgments:** Built with [React](https://react.dev/), [Vite](https://vite.dev/), [Tailwind CSS](https://tailwindcss.com/), [Firebase](https://firebase.google.com/), [Render](https://render.com/), [Google Gemini](https://ai.google.dev/), [Groq](https://groq.com/), [LiveKit](https://livekit.io/), and [Cloudinary](https://cloudinary.com/).
