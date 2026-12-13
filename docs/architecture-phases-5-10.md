# SkillVerse AI — Recruitment & Career Intelligence (Phases 2A–10)

## 1. Architecture & Implemented Capabilities
- **Phases 2A–2D & 3–4 (Job Matching, Eligibility & Tailoring)**:
  - Posting integrity gate, prompt-injection stripping, work-authorization & language gates, echo-trap detection (`server/src/services/jobMatching/jobIntelligence.service.js`).
  - Resume parsing & OCR fallback (`server/src/services/jobMatching/resumeIntelligence.service.js`), deterministic + hybrid matching & explainable breakdowns (`server/src/services/jobMatching/matchingEngine.service.js`), grounded cover letter drafting (`server/src/controllers/resume.controller.js`).
- **Phase 5 — AI Company Research Agent**:
  - `server/src/services/recruitment/companyResearch.service.js` & `companyVerification.service.js`.
  - 7-day cached reports in `company_research`, separating `verifiedFacts`, `aiSummary`, `unavailableFields`, per-source `reliabilityScore`, SSRF/unsafe-URL blocking, and frontend `CompanyResearchModal.jsx` on `CompanyProfilePage.jsx` and `MatchAnalysisDrawer.jsx`.
- **Phase 6 — Job-Specific Interview Prep**:
  - `server/src/services/jobMatching/interviewPrep.service.js` & `InterviewPrepModal` (`client/src/components/job-matching/JobActionsModals.jsx`).
  - Adaptive `internship`/`fresher`/`experienced` modes, grounded resume project/internship questions, rubric-based answer evaluator, and launch context into `/app/career/mock-interviews`.
- **Phase 7 — Application Lifecycle Tracker**:
  - `server/src/services/jobMatching/applicationTracker.service.js` supporting 16 lifecycle statuses (`saved` to `archived`), `statusHistory`, `interviewSchedules`, `assessmentDeadlines`, `staleFollowUps`, `upcomingDeadlines`, and approval-gated `FollowUpDraftModal`.
- **Phase 8 — Secure Gmail & Calendar Intelligence (Optional / Unconfigured)**:
  - `server/src/services/jobMatching/gmailIntelligence.service.js` with AES-256-GCM token encryption (`gmail_oauth_tokens`), untrusted body sanitization, phishing detection, and confirmation gates (`requiresConfirmation: true`).
  - **Status**: Optional and **unconfigured** by default. Set `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI`, and `GMAIL_TOKEN_ENCRYPTION_KEY` in `server/.env` to enable live OAuth. UI accurately displays `OAuth Not Configured` when unset.
- **Phase 9 — Career & Institution Analytics**:
  - `server/src/services/jobMatching/careerAnalytics.service.js` with zero-denominator protection (`insufficientSample: true`), `observedFacts` vs `readinessIndicators`, admin-only aggregated institution analytics, and `Career Analytics Summary` card on `JobMatchingPage.jsx`.
- **Phase 10 — Skillo Integration & Security**:
  - Registered `read_career_analytics`, `read_application_tracker`, and `research_company_profile` in `server/src/services/skillioPlatformTools.service.js`. Fixed `appendVoiceTurn` handling in `client/src/components/ai-assistant/FloatingAIAssistant.jsx`.

## 2. API Endpoints
- `GET/POST /api/v1/recruitment/companies/:companyId/research`
- `POST /api/v1/job-matching/cover-letter`
- `POST /api/v1/job-matching/interview-prep`
- `POST /api/v1/job-matching/interview-prep/evaluate`
- `GET/PUT /api/v1/job-matching/applications`
- `POST /api/v1/job-matching/applications/:jobId/follow-up-draft`
- `GET /api/v1/job-matching/analytics` & `GET /api/v1/job-matching/admin/analytics`
- `GET /api/v1/job-matching/gmail/status`, `GET /gmail/auth-url`, `POST /gmail/disconnect`, `POST /gmail/sync-analyze`, `POST /gmail/draft`

## 3. Firestore Collections & Configuration
- Collections: `company_research`, `job_applications`, `gmail_oauth_tokens`, `gmail_sync_logs`, `candidate_profiles`, `job_preferences`, `matching_feedback`, `job_notifications`, `companies`, `jobs`.
- Optional OAuth env vars (placeholders in `server/.env.example`): `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI`, `GMAIL_TOKEN_ENCRYPTION_KEY`.

## 4. Verification Results & Known Limitations
- **Backend Automated Suite**: `50/50` tests passed (`phases5To10.test.js`, `phase3JobMatching.test.js`, `phase4ApplicationAndPrep.test.js`, `jobMatching.test.js`, `recruitment.test.js`, `universalRecruitment.test.js`, `skillioAgent.test.js`).
- **Client Production Build**: `npm run build:client` succeeded (`2863 modules transformed`, `✓ built in 41.69s`, `SWC OK`).
- **Live Chrome CDP E2E Verification**: Verified via Playwright CDP (`127.0.0.1:9222`) using Student Instant Test Drive (`0` console errors, `0` page errors, `0` failed `/api/v1/` requests) across `CompanyCard`, `CompanyResearchModal`, `MatchAnalysisDrawer`, `CoverLetterModal`, `InterviewPrepModal`, `Application Tracker`, `FollowUpDraftModal`, `Career Analytics Summary`, `Skillo`, and `390x844` mobile layout.
- **Known Limitations**: Gmail & Google Calendar live OAuth synchronization remains **unconfigured** until valid Google OAuth credentials and user consent are supplied.

## 5. Rollback
- All new Firestore collections and route additions are additive and backward-compatible; unset `GOOGLE_OAUTH_CLIENT_ID` to keep Gmail OAuth disabled.
