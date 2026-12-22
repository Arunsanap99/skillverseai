<div align="center">
  <a href="https://skillverse.web.app">
    <img src="client/public/apple-touch-icon.png" alt="SkillVerse AI" width="76" height="76" />
  </a>
  <h1>SkillVerse AI</h1>
  <p><strong>Learn Smarter. Build Faster. Get Hired.</strong></p>
  <p>An AI-powered student learning and placement preparation platform — study PDFs, practice DSA and aptitude, rehearse mock interviews, and match with real jobs in one workspace.</p>
  <p>
    <a href="https://skillverse.web.app"><img src="https://img.shields.io/badge/Live_Demo-skillverse.web.app-5064F5?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Live Demo" /></a>
    <a href="https://skillverse-api-jplm.onrender.com/api/v1/health"><img src="https://img.shields.io/badge/API_Health-Live-10B981?style=for-the-badge&logo=render&logoColor=white" alt="API Health" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge" alt="MIT License" /></a>
  </p>
</div>

## Table of Contents

[Overview](#overview) · [Features](#features) · [Screenshots](#screenshots) · [Architecture](#architecture) · [Tech Stack](#tech-stack) · [Quick Start](#quick-start) · [Deployment](#deployment) · [Project Structure](#project-structure) · [Security & Testing](#security--testing) · [Roadmap](#roadmap) · [License](#license)

## Overview

SkillVerse AI brings academic study tools and placement prep into a single full-stack web app deployed on **free-tier cloud infrastructure** — Firebase Hosting (Spark Free), Render Free (Docker `node:24-slim`), Cloud Firestore, Cloudinary, and LiveKit.

| Component | Production Setup |
| --- | --- |
| **Frontend** | [skillverse.web.app](https://skillverse.web.app) — SPA rewrites, security headers, immutable `/assets/**` caching |
| **Backend API** | [skillverse-api-jplm.onrender.com](https://skillverse-api-jplm.onrender.com) — `/api/v1` REST API + WebSocket voice relay |
| **Auth & Database** | Firebase Authentication (Email/Password, Google SSO), Cloud Firestore, Realtime Database |
| **AI & Media** | Gemini, Groq, OpenAI, and OpenRouter routing · LiveKit voice · Cloudinary storage |
| **Free-Tier Tuning** | `--max-old-space-size=320`, `DISABLE_LOCAL_SNAPSHOTS=true`, large `.mp4` previews excluded from Hosting |

> Render Free sleeps after 15 minutes of inactivity; the first API call after idle may take ~30–50 seconds.

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>📚 Study Studio</strong><br />
      Annotate PDFs, ask page-aware AI questions, and generate notes, quizzes, and spaced-repetition flashcards (<code>ts-fsrs</code>).
    </td>
    <td width="50%" valign="top">
      <strong>🎥 AI Video Teacher &amp; Deep Research</strong><br />
      Generate narrated chapter-based lessons and compare cited multi-source research with follow-up Q&amp;A.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>💻 Coding &amp; Aptitude Practice</strong><br />
      Solve DSA problems by topic or company, take timed aptitude tests, and review attempt history.
    </td>
    <td width="50%" valign="top">
      <strong>🎤 Mock Interviews &amp; Communication Coach</strong><br />
      Choose roles and interviewer personas, practice in text or voice, and review structured evaluation reports.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>📄 Résumé Builder &amp; Career Advisor</strong><br />
      Build ATS-friendly résumés, match against job descriptions, export PDFs, and generate personalized career plans.
    </td>
    <td width="50%" valign="top">
      <strong>💼 Recruitment &amp; Job Matching</strong><br />
      Browse verified companies A–Z, filter jobs by mode, level, industry, and ATS provider, and track applications.
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <strong>🤖 Skillio AI Assistant</strong><br />
      Floating context-aware assistant supporting chat history, Mermaid diagrams, voice mode, transcription, and page-level help.
    </td>
  </tr>
</table>

<sub>Portfolio Builder and Project Workspace are actively evolving. AI, voice, avatar, and recruitment features depend on configured provider keys.</sub>

## Screenshots

<p align="center">
  <img src="docs/images/features.png" alt="SkillVerse AI feature modules overview" width="100%" />
</p>

<p align="center">
  <img src="docs/images/showcase.png" alt="Coding practice alongside mock interview Q&A and feedback" width="100%" />
  <br />
  <sub>Coding practice workspace alongside mock interview Q&amp;A and structured feedback</sub>
</p>

<details>
<summary><strong>Home &amp; Sign-In Screens</strong></summary>

<br />

| Home &amp; Workspace Overview | Sign-In Screen |
| :---: | :---: |
| <img src="docs/images/skillverse-home.png" alt="SkillVerse AI home page" width="100%" /> | <img src="docs/images/skillverse-login.png" alt="SkillVerse AI login page" width="100%" /> |

</details>

<details>
<summary><strong>Sample Study-to-Interview Flow</strong></summary>

1. Open **Study Studio → PDF Workspace** and upload lecture notes with selectable text.
2. Highlight a passage or click **Explain Page**, then save the explanation as a note.
3. Generate **Quiz &amp; Flashcards** to reinforce key concepts.
4. Open **Mock Interviews** and practice explaining the same topic aloud.

</details>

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

## Tech Stack

<p>
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=111827" alt="React 18" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 3" />
  <img src="https://img.shields.io/badge/Node.js-24-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 24" />
  <img src="https://img.shields.io/badge/Express-4-111827?style=flat-square&logo=express&logoColor=white" alt="Express 4" />
  <img src="https://img.shields.io/badge/Firebase-Hosting_%7C_Auth_%7C_Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=111827" alt="Firebase" />
  <img src="https://img.shields.io/badge/Docker-node%3A24--slim-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/AI-Gemini_%7C_Groq-5064F5?style=flat-square&logo=google&logoColor=white" alt="Gemini and Groq" />
  <img src="https://img.shields.io/badge/LiveKit-WebRTC-000000?style=flat-square&logo=webrtc&logoColor=white" alt="LiveKit" />
  <img src="https://img.shields.io/badge/Cloudinary-Media-3448C5?style=flat-square&logo=cloudinary&logoColor=white" alt="Cloudinary" />
</p>

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6 (SWC), React Router 6, Tailwind CSS 3, Radix UI, Zustand 4, Framer Motion, Axios, i18next |
| **Editors & Visuals** | Monaco Editor, Mermaid, KaTeX, TipTap, Recharts, Excalidraw, Remotion Player, PDF.js |
| **Backend** | Node.js 24 (ESM), Express 4, Zod, Helmet, CORS, `express-rate-limit`, Pino, `ws` |
| **Cloud & Data** | Firebase Web SDK 13, Firebase Admin SDK 12, Cloud Firestore, Firebase Realtime Database |
| **AI & Real-Time** | Google Gemini, Groq, OpenAI SDK, OpenRouter, LiveKit Server & Client SDKs |
| **Media & Docs** | Cloudinary, `multer`, `pdf-parse`, `pdf-lib`, `mammoth`, `pptxgenjs` |

## Quick Start

**Prerequisites:** Node.js `>=24` (matches `ts-fsrs@6.0.1` and Docker) and npm.

```sh
git clone https://github.com/Arunsanap99/skillverseai.git
cd skillverseai
npm ci && npm --prefix client ci && npm --prefix server ci
```

Copy [client/.env.example](client/.env.example) → `client/.env` and [server/.env.example](server/.env.example) → `server/.env`.

| Scope | Key Variables |
| --- | --- |
| `client/.env` | `VITE_API_BASE_URL`, `VITE_FIREBASE_*`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`, `VITE_LIVEKIT_URL` |
| `server/.env` | `NODE_ENV`, `PORT`, `CLIENT_ORIGIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `AI_PROVIDER`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `LIVEKIT_*`, `CLOUDINARY_*` |

> Never commit `.env`, `render.production.env`, or `serviceAccountKey.json`. Any `VITE_*` variable is visible in browser bundles — keep private API keys server-side.

```sh
# Terminal 1 — API Server (http://localhost:5000)
npm run dev:server

# Terminal 2 — Web App (http://localhost:5173)
npm run dev:client
```

Check API health at `http://localhost:5000/api/v1/health`.

## Deployment

### Frontend — Firebase Hosting (Spark Free)

Configured via [firebase.json](firebase.json) and [.firebaserc](.firebaserc) with multisite target `primary` (`skillverse.web.app`). Includes SPA fallback rewrites, security headers (`COOP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), and immutable caching for `/assets/**`. Local avatar preview videos (`avatars/**/*.mp4`) are excluded from Hosting deploys while source files stay intact.

```sh
# Set VITE_API_BASE_URL=https://skillverse-api-jplm.onrender.com/api/v1 in client/.env.production
npm run build:client
.\node_modules\.bin\firebase.cmd deploy --only hosting:primary --project skillverse-45dfc
```

### Backend — Render Free (Docker)

Configured via [render.yaml](render.yaml), [server/Dockerfile](server/Dockerfile) (`node:24-slim`), and [server/.dockerignore](server/.dockerignore). Use [render.env.example](render.env.example) as the variable template.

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
| `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` | Service account credentials (supports real newlines and escaped `\n`) |

## Project Structure

```text
skillverse-ai/
├── client/                  # React 18 + Vite 6 + Tailwind CSS web app
│   ├── public/              # Static icons, loader SVG, avatar images
│   └── src/                 # app, components, config, pages, services, stores
├── server/                  # Node.js 24 + Express 4 API Gateway
│   ├── Dockerfile           # Production container (node:24-slim, low-memory tuned)
│   ├── src/                 # config, controllers, middleware, routes, services
│   └── test/                # Unit, integration & Firestore rules tests
├── docs/                    # Screenshots, architecture & security docs
├── firebase.json            # Hosting, Firestore rules/indexes & emulators
├── firestore.rules          # Least-privilege Firestore Security Rules
├── firestore.indexes.json   # Composite Firestore indexes
├── render.yaml              # Render Free Blueprint config
└── render.env.example       # Placeholder template for Render env variables
```

## Security & Testing

- **Firebase Auth verification:** Protected endpoints verify ID tokens via Firebase Admin SDK (`authenticate`, `authorize`, `requireOwnerOrRole`). Demo tokens are rejected in all environments.
- **Role isolation:** Accounts default to `student`; `firestore.rules` blocks client-side privilege escalation on `users/{userId}` create/update.
- **Anti-cheat separation:** `aptitudeAnswerKeys` blocks all client SDK access; scoring runs server-side.
- **Credential safety:** `.env`, `render.production.env`, and `serviceAccountKey.json` are gitignored; private key parsing never logs key material.
- See [docs/AUTH_SECURITY.md](docs/AUTH_SECURITY.md) for details.

| Command | Purpose |
| --- | --- |
| `npm run test:server` | Run backend unit & integration tests |
| `npm run test:rules` | Run Firestore Security Rules tests (requires Java + emulator) |
| `npm run lint` | Run ESLint across auth, middleware, security & API files |
| `npm run build:client` | Build the production frontend bundle in `client/dist` |

## Roadmap

- [x] Frontend live on Firebase Hosting ([skillverse.web.app](https://skillverse.web.app))
- [x] Backend live on Render Free ([skillverse-api-jplm.onrender.com](https://skillverse-api-jplm.onrender.com))
- [x] Firebase Admin Auth, Firestore connection, and production CORS verified
- [x] Mobile UI polish for Companies A–Z and Job Matching
- [ ] Run Firestore emulator rules suite in CI and deploy hardened `firestore.rules`
- [ ] Protect remaining Skillio AI routes and split WebSocket `CLIENT_ORIGIN` parsing
- [ ] Move large avatar preview `.mp4` assets to Cloudinary CDN
- [ ] Complete Portfolio Builder public hosting and Project Workspace workflows

## Contributing

1. Fork the repo and create a branch (`git checkout -b feat/your-feature`).
2. Keep changes focused, preserve existing routes/schemas, and never commit secrets or local snapshots.
3. Run `npm run test:server` and `npm run build:client` before opening a Pull Request.

## License

Released under the [MIT License](LICENSE) · © 2026 Arun Sanap.

<sub>Built with [React](https://react.dev/) · [Vite](https://vite.dev/) · [Tailwind CSS](https://tailwindcss.com/) · [Firebase](https://firebase.google.com/) · [Render](https://render.com/) · [Gemini](https://ai.google.dev/) · [Groq](https://groq.com/) · [LiveKit](https://livekit.io/) · [Cloudinary](https://cloudinary.com/)</sub>
