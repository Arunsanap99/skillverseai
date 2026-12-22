# SkillVerse AI

A study and placement preparation workspace for students. Bring a PDF, practice the concepts in it, then rehearse how you would explain them in an interview.

[Quick start](#quick-start) · [Features](#features) · [Project structure](#project-structure) · [Testing](#testing)

![Seven SkillVerse modules, from the AI Study Assistant and coding practice to interviews, résumés and jobs](docs/images/features.png)

## Features

| Workspace | What you can do |
| --- | --- |
| Study Studio | Read and annotate PDFs, ask questions about the current page, and create notes, quizzes and flashcards. |
| AI Video Teacher | Generate a narrated lesson and revisit individual chapters. |
| Deep Research | Compare findings, follow source links and ask follow-up questions. |
| Coding and aptitude | Practice problems by topic or company, take timed tests and review attempts. |
| Mock interviews | Choose a role, rehearse responses in text or voice and review feedback. |
| Résumé and jobs | Build a résumé, compare it with a job description and explore openings by company, location or experience. |
| Skillio | Navigate by text or voice and ask about the current page when context sharing is enabled. |

Portfolio Builder and Project Workspace currently show **Coming Soon**. AI, voice and recruitment data depend on the integrations configured for your environment.

### Try a study session

![Practice preview showing a coding problem alongside a mock interview question, response and feedback](docs/images/showcase.png)

1. Open **Study Studio → PDF Workspace** and upload lecture notes with selectable text.
2. Select a passage or choose **Explain Page**. Save an explanation as a note.
3. Use **Quiz & Flashcards** to check what you remember.
4. Open **Mock Interviews** and practice explaining the same topic aloud.

<details>
<summary>Preview the home and sign-in screens</summary>

![SkillVerse AI home page and workspace overview](docs/images/skillverse-home.png)

![SkillVerse AI login page with email sign-in and password reset](docs/images/skillverse-login.png)

</details>

## Quick start

Use Node.js 22 and npm. Run these commands from the repository root after cloning.

### 1. Install dependencies

```sh
npm ci
npm --prefix client ci
npm --prefix server ci
```

### 2. Configure local development

Copy [client/.env.example](client/.env.example) to `client/.env` and [server/.env.example](server/.env.example) to `server/.env`. Keep existing local settings if these files already exist.

- **Authentication** — Set the client’s `VITE_FIREBASE_*` values for your development Firebase project. Enable the sign-in methods you intend to use. Configure the server’s Firebase Admin credentials for the same project.
- **API** — The default server port is `5000`. Set `CLIENT_ORIGIN=http://localhost:5173` for the local Vite client.
- **Optional providers** — Configure the services needed for your chosen AI, speech and media features in the server environment. See [server configuration](server/src/config/env.js) for the supported settings.

Keep service account files and provider keys outside version control. Values prefixed with `VITE_` are visible to browsers.

### 3. Start the API and web app

In one terminal, run

```sh
npm run dev:server
```

In a second terminal, run

```sh
npm run dev:client
```

Open [SkillVerse AI](http://localhost:5173) and check [API health](http://localhost:5000/api/v1/health).

## Project structure

| Path | Responsibility |
| --- | --- |
| [client/src/app](client/src/app) | React routes, layouts and providers |
| [client/src/pages](client/src/pages) and [components](client/src/components) | Feature screens and reusable UI built with Tailwind CSS |
| [client/src/stores](client/src/stores) and [services](client/src/services) | Zustand state, Firebase Web SDK and API clients |
| [server/src/routes](server/src/routes) and [controllers](server/src/controllers) | Express endpoints under `/api/v1` |
| [server/src/services](server/src/services) | AI adapters, study tools, recruitment and voice sessions |
| [firestore.rules](firestore.rules) | Firestore access rules for client requests |
| [server/test](server/test) | Node.js test suites |

The browser uses Firebase Authentication and sends API requests through the Vite development proxy. The Node.js server handles REST and WebSocket traffic. Production hosting needs SPA route fallback and support for API and WebSocket forwarding.

### Hiring deadlines

Active listings disappear when their deadline passes. A date-only deadline includes the entire day in India (IST). An explicit timestamp uses its supplied offset. Saved records remain available for reference. Listings without a known deadline rely on a status update from the source or an administrator.

## Testing

| Command | Purpose |
| --- | --- |
| `npm run test:server` | Run backend tests |
| `npm run test:rules` | Check Firestore rules |
| `npm run lint` | Run the configured lint checks |
| `npm run build:client` | Create the production web bundle in `client/dist` |
| `npm test` | Run backend tests followed by the client build |

Use an isolated development project or emulator for integration tests. Review [authentication and security notes](docs/AUTH_SECURITY.md) before deployment.

## License

MIT · © 2026 SkillVerse AI Team.

![alt text](image.png)