# Authentication & Authorization (AuthN / AuthZ) Architecture

SkillVerse AI uses a **simplified two-tier model** built on **Firebase Authentication** (client) and **Firebase Admin SDK** (Express backend), paired with Cloud Firestore Security Rules and owner-scoped resource checks.

## 1. Account Model
- **Standard User (`student`)**: One common signup, login, and Google Sign-In flow with one common dashboard. The backend automatically assigns `role: 'student'` to every newly registered account and ignores any client-supplied role.
- **Internal Administrator (`admin`)**: Assigned **exclusively** via Firebase Admin SDK custom claims (`auth.setCustomUserClaims(uid, { role: 'admin', admin: true })`). No role selector, no role-switching endpoint, and no self-service escalation path.

## 2. Backend Middleware & Verification
- [authenticate.js](file:///f:/skillverse%20ai/server/src/middleware/authenticate.js): `authenticate`, `optionalAuthenticate`, `requireVerifiedEmail` (`403 EMAIL_NOT_VERIFIED` for unverified regular users; admins exempt). Non-admin tokens normalize to `{ role: 'student', admin: false }`.
- [authorize.js](file:///f:/skillverse%20ai/server/src/middleware/authorize.js): `authorize(allowedRoles)`, `requirePermission(permissions)`, `requireOwnerOrRole(getOwnerId, allowedRoles)`.
- [firebase.js](file:///f:/skillverse%20ai/server/src/config/firebase.js): Disables live Firebase Admin connections during `NODE_ENV=test` when `FIRESTORE_EMULATOR_HOST` is not set (zero production quota consumed).
- [auth.service.js](file:///f:/skillverse%20ai/server/src/services/auth.service.js): Fails closed with `503 AUTH_STORAGE_UNAVAILABLE` in production if Firestore is unavailable.

## 3. Auth API & Role–Permission Matrix
- `POST /api/v1/auth/sync-session` — rate-limited, authenticated, strips `role`, assigns `student` to new accounts, preserves `admin` claim.
- `GET /api/v1/auth/me` — authenticated.
- `POST /api/v1/auth/switch-role` — **removed** (`404`).

| Role | Self-Assignable | Permissions |
| --- | --- | --- |
| `student` | Default (server-assigned) | `profile:read:own`, `profile:write:own`, `assessment:take`, `ai:use`, `portfolio:manage:own`, `study:manage:own`, `jobs:save:own` |
| `admin` | No (Firebase Admin SDK only) | All permissions (`admin:knowledge`, `admin:interviews`, `admin:recruitment`, `admin:users`, `admin:system`) |

## 4. Installed Verification & Testing Toolchain
- Java runtime: OpenJDK `21.0.8` (`C:\Program Files\Android\Android Studio\jbr`)
- Node.js / npm: `v26.13.1` / `11.6.2`
- `firebase-tools`: `14.27.0` (pinned to `^14` because `firebase-tools@16` requires JDK 25+)
- `@firebase/rules-unit-testing`: installed in root `devDependencies`
- `eslint@^9`, `@eslint/js@^9`, `globals`, `eslint-plugin-react`, `eslint-plugin-react-hooks` (pinned to ESLint 9 for `eslint-plugin-react@7` peer compatibility)
- Config files: [firebase.json](file:///f:/skillverse%20ai/firebase.json), [eslint.config.js](file:///f:/skillverse%20ai/eslint.config.js), [firestore.rules](file:///f:/skillverse%20ai/firestore.rules)

## 5. Actual Verification Results (2026-12-22)
- **Firestore Security Rules Emulator Tests**:
  `firebase emulators:exec --only auth,firestore --project demo-skillverse "npm run test:rules"` -> **9/9 passed, 0 failed** (`4.82s`).
  - Verified: unauthenticated denial, owner create/read/write isolation, privilege escalation blocked (`admin`, `recruiter`, `faculty`, `admin: true` on create/update), `resumes`/`preferences`/`study_documents`/`coding_progress` owner rules, `aptitudeAnswerKeys` full client lockout, immutable `aptitudeTestAttempts`, admin-only catalog & `scan_history` writes, `studyNotes` & `portfolios` owner isolation, and admin-only user deletion.
- **Backend Auth Security & Aptitude Tests**:
  `node --test server/test/authSecurity.test.js server/test/aptitude.test.js` -> **25/25 passed, 0 failed** (`3.73s`, offline — zero production quota consumed).
- **ESLint**:
  `npm run lint` -> **0 errors, 4 warnings** (non-blocking unused `e`/`backendErr` catch vars in `api.js` and `useAuthStore.js`).
- **Secret Audit** (no values printed):
  - Git history (`*serviceAccountKey*`, `server/.env`, `client/.env`, `.env`): **0 commits found**.
  - `.gitignore` properly ignores private credential and env files.
  - Built client bundle: only public Firebase Web SDK `apiKey` (`AIzaSy...`) and a 7-char `gsk_` UI placeholder matched.

## 6. Remaining Limitations & Manual Configuration
- `npm run lint` scopes to the auth/security files to avoid noise from legacy code; run `npm run lint:all` when auditing the rest of the repo.
- `firebase-tools@14` triggers npm deprecation warnings and `npm audit` findings in transitive dev-only dependencies (not shipped to production bundles).
- Rotate any private keys previously stored in local `.env` files if ever shared or exposed.
- Run `firebase deploy --only firestore:rules` only after reviewing and approving production deployment.
- Assign admin accounts exclusively via Firebase Admin SDK (`auth.setCustomUserClaims(uid, { role: 'admin', admin: true })`).
