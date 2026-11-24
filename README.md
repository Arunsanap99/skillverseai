# 🎓 SkillVerse AI

> **AI-Powered Student Learning, Skill Development & Career Placement Ecosystem**

[![Vite](https://img.shields.io/badge/Vite-6.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Node.js](https://img.shields.io/badge/Node.js-22_LTS-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Admin_&_Auth-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![LiveKit](https://img.shields.io/badge/LiveKit-WebRTC_Voice-002B49?logo=webrtc&logoColor=white)](https://livekit.io/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 📌 Overview

**SkillVerse AI** is an enterprise-grade EdTech and career placement platform that bridges the gap between academic preparation, real-world engineering proficiency, and corporate recruitment drives. Designed for engineering students, faculty advisors, placement officers, and tech recruiters, SkillVerse AI delivers a unified ecosystem driven by deterministic skill evaluation and state-of-the-art AI assistance.

From daily coding practice and curriculum milestone roadmaps to real-time voice AI mock interviews, automated ATS resume optimization, and campus placement drive eligibility gates, SkillVerse AI empowers students to navigate their entire journey from semester foundations to Tier-1 placement.

---

## ✨ Key Platform Features

### 1. 👤 Student Profile & Verified Credentials
- **Comprehensive Identity:** Manage personal information, Date of Birth, contact points, location, social links, and public developer portfolios.
- **Full Interactive CRUD:** Add, update, and remove Education records, Coursework focus areas, Skills & Tech Stack proficiencies, Work Experience, Projects, and Certifications.
- **Real-Time Auth Sync:** Seamless two-way state synchronization between Firebase Auth user identity and the student profile with persistent local caching.
- **Career Targets:** Configure target engineering roles, target CTC range (e.g., ₹18–28 LPA), preferred work locations, and job search status.

### 2. 📊 Real-Time Student Dashboard
- **Preparation Sprints:** Interactive daily task checklist with dynamic filters (All, Pending, Completed), add/delete modal, and instant completion tracking.
- **Weekly Activity Analytics:** Interactive Recharts visualizer tracking study velocity, daily DSA problems solved, and assessment scores.
- **Curriculum Learning Roadmap:** Milestone stepper tracking foundations to placement readiness with progress percentages.
- **Live Readiness Telemetry:** Real-time metrics bar showcasing Placement Readiness (All-Star Score), CGPA standing, LeetCode solves, and verified credentials.

### 3. 💻 DSA Coding Studio & Monaco Editor
- **Interactive Coding Workspace:** Full Monaco Editor integration supporting multiple programming languages (C++, Java, Python, JavaScript).
- **Question Bank:** Filterable repository of coding challenges categorized by difficulty, topic (Arrays, Graphs, Dynamic Programming), and company tags.
- **Code Execution Runner:** Isolated test runner evaluating user code against sample and hidden unit tests with deterministic execution time and memory benchmarks.

### 4. 🎙️ AI Mock Interview Simulation (Voice Duplex)
- **LiveKit Real-Time Audio:** Ultra-low latency two-way voice interview room with visual duplex canvas and animated wave indicators.
- **Role-Tailored Questioning:** Technical, HR, and behavioral interview tracks adaptively generated based on candidate experience and target role.
- **Deep Performance Scorecard:** Automated post-session breakdown analyzing technical accuracy, communication clarity, confidence metrics, and targeted improvement plans.

### 5. 🎯 Skill Gap Intelligence Engine
- **Deterministic Taxonomy Matching:** Mathematical comparison of student verified competencies against 20+ Tier-1 industry job benchmark matrixes.
- **Role Readiness Gauge:** Real-time percentage match for target job roles with highlighted missing core skills and upgrade recommendations.
- **Actionable Remediation:** One-click integration allowing students to convert identified skill gaps into daily dashboard learning tasks.

### 6. 📄 AI Resume Builder & ATS Scorer
- **Section-Driven Builder:** Structured editor for professional summary, education, experience bullets, and tech stack tags.
- **Heuristic ATS Scanner:** Instant algorithmic scan detecting missing keywords, formatting flaws, and role relevance.
- **Export & Formats:** Professional templates with clean styling and single-click export.

### 7. 🏢 Campus Placement & Recruiter Portal
- **Automated Eligibility Engine:** Deterministic rule evaluation filtering candidates based on CGPA criteria, backlogs allowed, and branch requirements.
- **Drive Management:** Placement officers can create drives, schedule rounds (Online Test, Technical Interview, HR), and track applicants.
- **Recruiter Candidate Review:** Candidate search with skill filtering, portfolio inspection, and pipeline status management (Shortlist, Reject, Offer).

### 8. 🌐 Internationalization & Accessibility
- **Multilingual Support:** Instant language toggle supporting **English**, **Hindi (हिन्दी)**, and **Marathi (मराठी)** powered by `i18next`.
- **Global Search:** Fast `Ctrl + K` global command palette for rapid navigation across all modules.

---

## 🎨 Design System & Eye-Friendly Dark Theme

SkillVerse AI features a modern, user-friendly **Dark Mode Theme** designed to minimize eye fatigue during extended coding and study sessions:

| Theme Variable | Light Mode | Dark Mode (Eye-Friendly Obsidian) | Description |
| :--- | :--- | :--- | :--- |
| **`--app-bg`** | `#F8FAFC` | `#0A0E17` | Deep Obsidian Slate canvas (neutral, soothing, low glare) |
| **`--sidebar-bg`** | `#FFFFFF` | `#0D1322` | Slightly elevated slate sidebar |
| **`--navbar-bg`** | `rgba(255, 255, 255, 0.85)` | `rgba(13, 19, 34, 0.85)` | Glassmorphic floating header with blur |
| **`--card-bg`** | `#FFFFFF` | `#131B2E` | Elevated slate card surface with crisp separation |
| **`--input-bg`** | `#F1F5F9` | `#192338` | Deep slate for inputs and nested blocks |
| **`--primary-purple`** | `#6366F1` | `#6366F1` | Modern Electric Indigo / Iris accent |
| **`--secondary-purple`** | `#818CF8` | `#818CF8` | Soft luminous Periwinkle highlight |
| **`--border-color`** | `#E2E8F0` | `rgba(255, 255, 255, 0.08)` | Crisp, subtle border with zero magenta haze |
| **`--text-primary`** | `#0F172A` | `#F8FAFC` | High-contrast AAA readable off-white |
| **`--text-secondary`** | `#475569` | `#94A3B8` | Cool balanced slate for descriptions |

---

## 🏛️ System Architecture

```mermaid
graph TD
    subgraph Client ["Client Tier (React 18 + Vite + Tailwind CSS)"]
        UI["Modern UI Design System (Obsidian & Indigo)"]
        Router["React Router v6 with Role Guards"]
        State["Zustand Stores (Auth, Profile, UI, Dashboard)"]
        MonacoEditor["Monaco Code Editor & LiveKit Voice"]
    end

    subgraph Server ["API Gateway (Node.js 22 + Express ESM)"]
        Security["Helmet, CORS, Rate Limiters, Zod Validator"]
        AuthMid["Firebase Admin SDK Token Verification"]
        Controllers["Domain Controllers (15 Modules)"]
        Services["Business Logic & Evaluation Services"]
    end

    subgraph Data ["Persistence & External Services"]
        Firestore[("Cloud Firestore DB")]
        LiveKitCloud["LiveKit WebRTC Cloud"]
        CloudinaryCDN[("Cloudinary Asset CDN")]
        AIService["AI Engine (Gemini / OpenAI / Anthropic)"]
    end

    Client -->|HTTPS / Bearer Auth Token| Server
    Client -.->|WebRTC Voice Duplex| LiveKitCloud
    Server -->|Admin SDK| Firestore
    Server -->|Room & Token Management| LiveKitCloud
    Server -->|Signed Uploads| CloudinaryCDN
    Server -->|Prompt Orchestration| AIService
```

---

## 📂 Repository Structure

```
skillverse-ai/
├── client/                           # React Single Page Application (Vite 6 + React 18)
│   ├── public/                       # Static public assets
│   ├── src/
│   │   ├── app/                      # App root, providers, ErrorBoundary, lazy router
│   │   ├── components/               # Modular component library
│   │   │   ├── coding/               # Monaco Editor & problem tabs
│   │   │   ├── common/               # ErrorBoundary, LoadingState, EmptyState, BrandLogo
│   │   │   ├── dashboard/            # Dashboard cards, charts, task checklists
│   │   │   ├── interview/            # LiveKit room & audio canvas
│   │   │   ├── layout/               # Sidebar, Navbar, MobileSidebar, GlobalSearch
│   │   │   ├── profile/              # Student profile modals & forms
│   │   │   ├── resume/               # Form wizards, ATS evaluators, Live SVG previews
│   │   │   └── ui/                   # Button, Card, Badge, Modal, Input primitives
│   │   ├── config/                   # Centralized env validation & navigation items
│   │   ├── hooks/                    # Custom hooks (useAuthSession, useResumeForm, useDebounce)
│   │   ├── locales/                  # i18n localization dictionaries (en, hi, mr)
│   │   ├── pages/                    # Lazy-loaded route pages (Code-split chunks)
│   │   ├── services/                 # Axios API client (401 interceptor) & Firebase auth
│   │   ├── stores/                   # Zustand stores (useAuthStore, useResumeStore, etc.)
│   │   ├── styles/                   # globals.css, index.css, Tailwind definitions
│   │   └── utils/                    # Utility helpers (cn, formatters, validation)
│   ├── index.html                    # Single-page HTML shell
│   ├── package.json                  # Client dependencies & scripts
│   ├── tailwind.config.js            # Tailwind theme tokens & extensions
│   └── vite.config.js                # Vite build configuration
│
├── server/                           # Express REST API Gateway (Node ESM)
│   ├── src/
│   │   ├── config/                   # Server environment & Firebase Admin config
│   │   ├── controllers/              # Domain controllers (Auth, DSA, Profile, Jobs, etc.)
│   │   ├── middleware/               # Auth guards, validation, error handlers
│   │   ├── routes/                   # API v1 route groups
│   │   ├── services/                 # Core business logic & AI orchestration
│   │   └── server.js                 # Express server bootstrap
│   ├── test/                         # API integration & unit tests
│   └── package.json                  # Server dependencies & scripts
│
├── docs/                             # Engineering specs & architecture documentation
│   └── plans/
│       └── 2026-11-02-skillverse-ai-master-plan.md
│
├── package.json                      # Workspace root orchestration scripts
└── README.md                         # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: `v18.0.0` or higher (`v22 LTS` recommended)
- **Package Manager**: `npm` (v9+) or `pnpm` (v9+)
- A **Firebase Project** with Authentication and Cloud Firestore enabled.

---

### Step 1: Clone and Install Dependencies

```bash
# Clone the repository
git clone https://github.com/your-org/skillverse-ai.git
cd skillverse-ai

# Install root, client, and server dependencies
npm install --prefix client
npm install --prefix server
```

---

### Step 2: Configure Environment Variables

#### Client Configuration (`client/.env`)
Create `client/.env` (or copy from `client/.env.example`):

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_CLOUDINARY_CLOUD_NAME=your_cloudinary_name
VITE_LIVEKIT_URL=wss://your-livekit-server.livekit.cloud
```

#### Server Configuration (`server/.env`)
Create `server/.env` (or copy from `server/.env.example`):

```env
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173

# Firebase Admin SDK
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@your_project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# AI & LiveKit Services
AI_PROVIDER=gemini
AI_API_KEY=your_gemini_or_openai_key
LIVEKIT_URL=wss://your-livekit-server.livekit.cloud
LIVEKIT_API_KEY=your_livekit_key
LIVEKIT_API_SECRET=your_livekit_secret
```

---

### Step 3: Run the Development Servers

You can start both frontend and backend concurrently or independently:

```bash
# Run Client (Vite Dev Server @ http://localhost:5173)
npm run dev:client

# Run Server (Express API Gateway @ http://localhost:5000)
npm run dev:server
```

Open your browser and navigate to `http://localhost:5173` to explore SkillVerse AI.

---

## 🛠️ Available Workspace Scripts

From the repository root:

| Command | Action |
| :--- | :--- |
| `npm run dev:client` | Starts Vite client dev server at `http://localhost:5173` |
| `npm run dev:server` | Starts Express server with file watch at `http://localhost:5000` |
| `npm run build:client` | Compiles client for production into `client/dist/` |
| `npm run build:server` | Verifies server configuration and build |
| `npm run build` | Runs full production build for both client and server |
| `npm run test:client` | Executes client validation and test suite |
| `npm run test:server` | Runs server unit and endpoint tests |

---

## 📡 API v1 Architecture Summary

All endpoints are mounted under `/api/v1` with Zod validation and structured JSON responses:

- `GET  /api/v1/health` — Health check & service readiness
- `POST /api/v1/auth/sync-session` — Verify Firebase bearer token and synchronize profile
- `GET  /api/v1/users/profile` — Fetch student / recruiter profile
- `PATCH /api/v1/users/profile` — Update student profile data & target goals
- `GET  /api/v1/dsa/problems` — Filterable coding problems library
- `POST /api/v1/dsa/execute` — Execute code against sample test cases
- `POST /api/v1/career/analyze-gaps` — Skill gap intelligence diagnostics
- `POST /api/v1/interviews/start` — Initialize LiveKit mock interview session
- `GET  /api/v1/placements/drives` — Placement drives with real-time student eligibility

---

## 🤝 Contributing

Contributions to SkillVerse AI are warmly welcomed:

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'feat: Add amazing new capability'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

© 2026 SkillVerse AI Team. All Rights Reserved.

