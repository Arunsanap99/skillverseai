# Andrej Karpathy Engineering & Coding Guidelines

These guidelines are inspired by Andrej Karpathy's core principles for AI-assisted coding and engineering. They govern all implementation, debugging, and refactoring work in this repository.

---

## 1. Think Before Coding
- **Surface Load-Bearing Assumptions:** Explicitly state critical assumptions before writing code.
- **Clarify Ambiguities:** If a requirement is ambiguous, has conflicting interpretations, or is under-specified, ask clarifying questions instead of silently guessing.
- **Constructive Pushback:** If a simpler, more robust architectural pattern exists or if requirements conflict, propose the simpler alternative upfront.

---

## 2. Simplicity First
- **Minimal Code Principle:** Write the minimum code strictly necessary to solve the problem.
- **Zero Speculative Bloat:** No speculative abstractions, premature generalization, unrequested flexibility, or unnecessary configuration files for single-use code.
- **Senior Engineer Benchmark:** Always evaluate: *"Would a senior software engineer consider this solution over-engineered?"* If yes, simplify immediately.
- **Rule of Thumb:** If a clean 50-line implementation solves the task reliably, never write 200 lines.

---

## 3. Surgical Changes
- **Targeted Scope:** Touch only what you must to achieve the objective.
- **Preserve Unrelated Code:** Never "improve" or format adjacent code, comments, or unchanged files.
- **No Unrequested Refactoring:** Do not rewrite or refactor functional code that is not broken; respect and match existing repository style and conventions.
- **Traceability Test:** Every single changed line must trace directly back to the user's explicit request. Clean up only your own temporary variables, unused imports, or debug logs.

---

## 4. Goal-Driven Execution
- **Verifiable Success Criteria:** Transform vague tasks into explicit, testable, and demonstrable milestones.
- **Reproduction First for Bugs:** Instead of guessing a fix, write a minimal reproduction or automated test, observe it fail, apply the surgical fix, and verify it passes.
- **Step-by-Step Verification:** For multi-step features, define clear checkpoints and run deterministic verification (builds, lint checks, tests) at each stage.



## Project scope and source of truth

SkillVerse AI is a student learning and placement-preparation portal. This inventory describes the local source snapshot. Use the route tables, services and checked-in rules to establish current behavior. The README and `docs/plans/2026-11-02-skillverse-ai-master-plan.md` also contain intended capabilities. This review did not query deployed Firebase, invoke paid AI providers, or exercise production endpoints. The supplied directory has no usable Git metadata, so Git could not establish tracked-file status.

## Repository map and architecture

| Path | Responsibility |
| --- | --- |
| Root `package.json` and lockfile | Private npm command wrapper for two independent packages, plus root tooling dependencies. |
| `client/src/main.jsx`, `app/` | React bootstrap, shared providers and lazy route tree. Public landing and account routes sit outside the authenticated `/app` shell. Legacy paths redirect or alias into the portal. |
| `client/src/pages/`, `components/` | Route screens and feature components. Domains include dashboard, profile, coding, career, interview, résumé, study and Skillio. Shared layout, UI primitives and common states live alongside them. |
| `client/src/stores/`, `hooks/`, `services/` | Zustand feature state, session and UI hooks, Firebase and REST access, browser persistence and provider adapters. |
| `client/src/config/`, `locales/`, `styles/`, `lib/`, `utils/` | Navigation, environment and quick actions, i18n, global CSS and utilities for résumé parsing/export, diagrams, coding and interview timing. |
| `client/src/data/`, `client/public/`, `client/dist/` | Imported fixtures and fallbacks, static datasets and avatar assets, and generated Vite output. |
| `client/scripts/` and client-root import scripts | Firestore inspection and data import utilities. Review the target project before running imports. |
| `server/src/server.js`, `app.js`, `routes/` | HTTP startup, shutdown and WebSocket attachment, Express middleware, and the versioned API router. |
| `server/src/controllers/`, `services/`, `middleware/`, `validators/`, `config/` | Request handling, domain logic and provider adapters, security and logging middleware, Zod validation and environment/Firebase setup. |
| `server/src/data/`, `scripts/`, `server/test/` | Catalogs, role and company registries, training JSONL, local history and backups, plus import/ingestion/export/probe scripts and Node tests. |
| `firestore.rules`, `docs/`, `scratch/` | Checked-in Firestore access policy, planning, and exploratory scripts or snapshots. Scratch scripts can call providers or write data. |
| `.agents/`, `.codex/`, `.cursor/`, `.impeccable/`, `CLAUDE.md`, `node_modules/` | Local assistant and editor configuration, additional project notes, and installed dependencies. |

The client uses React 18, React Router 6, JavaScript/JSX, Vite 6 with SWC, Tailwind 3/PostCSS, Radix/shadcn components, Zustand 4, Axios and the Firebase Web SDK. Supporting UI libraries include Framer Motion, Lucide/Tabler, Sonner, Recharts, Monaco, Mermaid and i18next. The backend uses Node ESM, Express 4, Firebase Admin, Zod, Helmet, CORS, express-rate-limit, Pino, ws, OpenAI SDK and LiveKit Server SDK. The client also declares LiveKit Client SDK. Cloudinary appears in server dependencies and configuration. See package manifests and lockfiles for dependency ranges and resolutions.

Browser data flows through two paths. Firebase Web SDK handles account identity and direct database access. Axios in `client/src/services/api.js` calls the Express gateway under `/api/v1`. Express applies headers, CORS, body limits, request logging, rate limiting and centralized error handling. Route families are `health`, `auth`, `interviews`, `admin/knowledge`, `resume`, `career`, `study`, `aptitude` and `ai-assistant`. The Node HTTP server also attaches the voice WebSocket gateway. Vite proxies HTTP and WebSocket requests under `/api` to local port 5000.

## Modules and current behavior

| Module | Implemented paths and limitations |
| --- | --- |
| Accounts, dashboard and profile | Firebase email/password, Google popup, reset and logout. The auth observer feeds session state and the client route guard. The dashboard, profile and settings combine user preferences/profile data with browser state and seeded content. |
| Coding and DSA | Topic and company navigation, question workspace, problem catalogs and progress tracking. Coding progress uses direct Firebase sync and a browser cache. Verify assessment behavior independently of the interview code evaluator. |
| Aptitude and company placement practice | Category/topic drilldown, timed tests, repeated questions, company-specific sets, result review and retakes. Firestore catalogs, REST and bundled datasets provide overlapping paths. Backend scoring and local fallback scoring coexist. |
| Mock interviews | Role/company configuration, personas, device setup, live room, coding panel, evaluation and reports. Services cover LiveKit token issuance, question retrieval and adaptive follow-ups, speech and session history. Code evaluation includes deterministic simulation. Treat training JSONL export and benchmark tools as dataset tooling, with deployed training status requiring independent verification. |
| Résumé builder | Templates, profile import, editing and preview, local drafts, PDFs, ATS checks, job-description matching and AI assistance. Firestore sync is attempted from the browser and depends on deployed rules. |
| Career advisor | Role data, personalized plan and coaching views, generated recommendations, milestone tracking and saved plans. Browser and Firestore persistence paths coexist. |
| Study assistant | Document library and workspace, PDF handling and chat. IndexedDB stores PDF blobs, with localStorage and attempted Firestore sync for metadata/activity. |
| Skillio assistant | Floating chat, model fallback, Mermaid content, chat history, voice modes, transcription and streaming speech. |
| Communication coach and support | Practice prompts, feedback/history and support content. Communication history and support tickets have browser-local persistence. |
| Jobs, projects, portfolio, placement, recruiter and notifications | Routed UI with fixtures and local/component state flows. Live job feeds, durable project/application workflows, public portfolio hosting, recruiter-side authorization and delivery of real notifications are outstanding integration work. |

## Firebase, auth and storage

- `client/src/services/firebase.js` initializes Firebase Auth, Cloud Firestore and Realtime Database. Firebase Admin setup is in `server/src/config/firebase.js`. Align the browser project ID and the Admin credential project before testing. Client Firebase config has defaults and the server has its own default project ID.
- The Axios client can send a Firebase ID token. `server/src/middleware/authenticate.js` is the server token verifier and `authorize.js` provides role enforcement. Inspect middleware registration at each route. The React `AuthGuard` governs page navigation.
- Owner-scoped Firestore paths in the checked-in rules include `users/{uid}`, its `aptitudeAttempts`, `skillioChats` and `aiPlacementChats` subcollections, and `coding_progress/{uid}`. Server assistant history uses Admin access to `aiPlacementChats`.
- `placementCompanies`, `aptitudeCategories`, `aptitudeTopics`, `aptitudeTests` and `aptitudeQuestions` are publicly readable with admin-claim writes. `aptitudeAnswerKeys` denies Web SDK access. Top-level `aptitudeTestAttempts` permits owner reads and creates and disallows updates and deletes. Those create rules check ownership, so client-created result fields should be treated as user-supplied.
- Browser services also reference `users/{uid}/resumes`, `careerAdvisor`, `study_documents`, `study_activities`, and `preferences`, alongside interview collections such as `interviewQuestions`, `interviewRoles`, `interviewSources`, `interviewImports`, `interview_sessions`, `interview_knowledge_base` and `interview_user_history`. These paths lack matching allows in the checked-in rules. The Firebase Admin SDK operates with its own credentials and bypasses Firestore Security Rules.
- Coding also references RTDB `coding_progress/{uid}`. Firestore rules only cover Firestore. Establish RTDB access policy from the deployed RTDB configuration before relying on its protections.
- Local fallback storage is part of current behavior. Some interview state lives in process memory, and student question history writes to a JSON file. Browser PDF blobs, browser caches, local server files and cloud records have distinct lifetimes.

## AI and voice integrations

- `aiPlacementAssistant.service.js` handles provider routing and fallback across Groq, Gemini and OpenAI, with a local Skillio fallback. The voice gateway implementation in `geminiLiveSession.service.js` orchestrates transcription, answer streaming and speech via the assistant service. Its filename alone is insufficient to identify the provider used for a turn.
- `groqCareerAdvisor.service.js` powers career plan generation and validates model output. `career.controller.js`, `resume.controller.js` and `study.routes.js` are entry points for coaching, résumé AI and study chat.
- `aiInterview.service.js` and `geminiRAG.service.js` implement interview orchestration and retrieval/evaluation. Role registries, taxonomy, question histories and local datasets support question selection, repetition checks and fallback behavior.
- LiveKit supports interview room media, with tokens minted by the server. Voice paths include Groq transcription, ElevenLabs service, Fish Audio and browser voice fallbacks. Verify the exact pipeline for the feature being changed. Provider and media behavior depends on configured credentials, browser permissions and deployment.
- Use `server/src/config/env.js` and each package's `.env.example` for configuration. Client `VITE_*` values are browser-visible. Keep Firebase Admin credentials and private provider keys server-side. Review what document text, résumé content, transcripts and audio are sent to external providers when changing a feature.

## Source audit and priorities

| Priority | Finding and evidence | Direction |
| --- | --- | --- |
| High | Several sensitive HTTP route families lack registered authentication or role middleware. In particular, `adminKnowledge.routes.js` exposes import, sync and mutation handlers, and `interview.routes.js` exposes admin operations and token issuance. `aiPlacementAssistant.controller.js` accepts client-selected user IDs for history operations backed by Admin SDK access. | Enforce identity, ownership and admin roles at server boundaries and cover authorization in route tests. |
| High | `geminiLiveSession.service.js` accepts WebSocket connections without visible identity or origin checks and runs outside the Express HTTP rate limiter. AI HTTP routes also admit unauthenticated requests. | Add authenticated connection handling, message validation and per-user connection, payload and provider budgets. |
| High | `client/src/services/interviewService.js` can send the configured Fish Audio credential from the browser. Client config also defines a provider-key slot for ElevenLabs. | Keep private provider credentials on the server. Confirm whether any private values have shipped before deciding whether rotation is required. |
| High for assessed use | The checked-in rules protect the answer-key collection, but `client/src/services/aptitudeService.js` uses bundled answer keys to grade offline. The client-safe API tests only cover response shape. | Use server-authoritative scoring for assessed tests and reserve answer-bearing bundles for practice. |
| High for privacy | Study document metadata falls back to a shared local key in `studyAssistantService.js`. Coding progress also uses an unscoped cache, and local aptitude history keys are test-scoped. | Scope private caches by authenticated UID and test same-browser account switching and migration of old records. |
| Medium | Aptitude controllers resolve a shared anonymous identity when no authenticated user is attached. Interview history and profile handlers likewise use demo/shared fallbacks on some paths. | Define guest behavior explicitly and verify separation of state between users. |
| Medium | Checked-in Firestore rules omit multiple browser sync paths, while local fallbacks can conceal permission failures. | Reconcile intended data paths with explicit least-privilege rules and emulator coverage. |
| Medium | Portfolio Builder copies a `/p/:slug` link, but `client/src/app/router.jsx` has no matching public route. Recruiter, notifications and other fixture-backed pages lack complete service workflows. | Wire the public portfolio route and persistence when implementing publication. Verify other modules independently against their intended workflows. |
| Medium | Interview code checking uses deterministic simulation, while some session/history data is process-local or file-backed. | Present simulated checks accurately and define durable storage before relying on cross-instance session recovery or persistent history. |
| Medium | Aptitude, company, repeated-question and coding datasets recur across source, static assets and server data. Client and server repeat parts of scoring and catalog logic. Skillio has two chat history paths. | Choose an authoritative source per dataset, generate supported derivatives, and preserve backward-compatible history reads through any migration. |
| Medium | Root `test` delegates to backend tests and a Vite build. Client `test` is a build, and server `build` prints a message without checking the source. Multiple npm/pnpm lockfiles also leave package-manager choice implicit. | Record a reproducible install path and add targeted coverage for auth, rules, fallback parity and account switching. |

These are source findings. Live Firebase rules, external access controls, deployed provider availability, credential exposure, end-to-end media and dependency advisories require separate verification.

## Development and verification

- Install dependencies in `client` and `server` using their package manifests and the lockfile matching the package manager in use. Use the root commands `npm run dev:client` and `npm run dev:server` in separate terminals. Vite defaults to port 5173 and Express to 5000. Match `CLIENT_ORIGIN` and adjust the Vite proxy if changing the API port.
- Configure local Firebase and only the providers needed for your task. Production needs SPA deep-link handling, API routing and WebSocket upgrade support. Confirm Firebase OAuth origins and the server/client project pairing for the target environment.
- Use `npm run test:server` for the Node suites in `server/test`, and `npm run build:client` for bundle verification. The backend suites cover aptitude hierarchy, scoring and retakes plus interview role registry, retrieval, history and dataset behavior. Some tests exercise history persistence. Use disposable data or an isolated working copy when running suites that can write, and an emulator or dedicated development project for Firebase checks.
- Trace a feature from its route or screen through its store/service, API middleware, authorized identity and actual storage path. Exercise empty data, permission failures and provider fallbacks. For authenticated features, test two distinct users and guest access. Keep dataset imports and administrative scripts pointed at explicitly selected development targets during verification.
- Preserve existing route contracts, theme conventions and data schemas unless the requested change requires a migration. Reuse shared UI components and keep provider I/O behind the relevant services. Review the real user flow when changing resumable sessions, synchronization or offline scoring.

