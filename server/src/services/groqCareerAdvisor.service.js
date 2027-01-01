import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { geminiRAGService } from './geminiRAG.service.js';

let groqAuthCooldownUntil = 0;

/**
 * Generates an in-depth, multi-level architectural flowchart TD with subgraphs,
 * milestone gates, deliverables, and transition pathways for Mermaid.js
 */
export const generateDeepMermaidFlowchart = (phases = [], projects = [], goal = 'Target Career') => {
  const lines = ['flowchart TD'];

  // Professional class styling definitions
  lines.push('    classDef startNode fill:#4f46e5,stroke:#818cf8,stroke-width:2px,color:#ffffff,font-weight:bold;');
  lines.push('    classDef checkpoint fill:#7c3aed,stroke:#a78bfa,stroke-width:1.5px,color:#ffffff;');
  lines.push('    classDef projNode fill:#059669,stroke:#34d399,stroke-width:2px,color:#ffffff,font-weight:bold;');
  lines.push('    classDef topicNode fill:#1e293b,stroke:#475569,stroke-width:1px,color:#f8fafc;');
  lines.push('    classDef goalNode fill:#059669,stroke:#10b981,stroke-width:3px,color:#ffffff,font-weight:bold;');

  const cleanGoal = (goal || 'Software Engineering').replace(/["\\]/g, '').slice(0, 32);
  lines.push(`    Start["🎯 Career Direction: ${cleanGoal}"]:::startNode`);

  let prevCheckpoint = 'Start';

  const validPhases = phases && phases.length > 0 ? phases : [
    { title: 'Foundations & Algorithmic Core', duration: 'Weeks 1-4', topics: ['Language Idioms', 'Complexity & Memory', 'Linear Structures'], completionCriteria: 'Solve 40+ LeetCode Easy/Medium' },
    { title: 'Core Architecture & APIs', duration: 'Weeks 5-10', topics: ['RESTful APIs', 'Database Indexing', 'Auth & JWT'], completionCriteria: 'Deploy Tested CRUD Service' },
    { title: 'Full-Stack & Cloud Systems', duration: 'Weeks 11-16', topics: ['Frontend UI Stores', 'Docker Containers', 'CI/CD Pipelines'], completionCriteria: 'Live Production System' },
    { title: 'Placement Sprints & System Design', duration: 'Weeks 17-24', topics: ['Distributed Caching', 'Advanced DP & Graphs', 'STAR Behavioral'], completionCriteria: 'Score >85% in AI Mocks' },
  ];

  validPhases.forEach((phase, idx) => {
    const pNum = idx + 1;
    const safeTitle = (phase.title || `Phase ${pNum}`).replace(/["\\]/g, '').slice(0, 35);
    const safeDuration = (phase.duration || `Weeks ${(idx * 4) + 1}-${(idx + 1) * 4}`).replace(/["\\]/g, '').slice(0, 16);
    const sgId = `SG_${pNum}`;

    lines.push(`    subgraph ${sgId} ["Phase ${pNum}: ${safeTitle} (${safeDuration})"]`);

    // Top 2-3 topics
    const rawTopics = Array.isArray(phase.topics) && phase.topics.length > 0
      ? phase.topics.slice(0, 3)
      : ['Core Fundamentals', 'Architectural Patterns', 'Hands-on Coding'];

    rawTopics.forEach((t, tIdx) => {
      const tNodeId = `P${pNum}_T${tIdx + 1}`;
      const safeTopic = String(t).replace(/["\\]/g, '').slice(0, 30);
      lines.push(`        ${tNodeId}["📚 ${safeTopic}"]:::topicNode`);
      if (tIdx > 0) {
        lines.push(`        P${pNum}_T${tIdx} --> ${tNodeId}`);
      }
    });

    const firstTopicId = `P${pNum}_T1`;
    const lastTopicId = `P${pNum}_T${rawTopics.length}`;

    // Project deliverable if present for this phase
    const proj = Array.isArray(projects) && (projects[idx] || (idx === validPhases.length - 2 && projects[projects.length - 1]));
    let beforeCheckpointNode = lastTopicId;

    if (proj) {
      const projId = `P${pNum}_Proj`;
      const safeProjName = (proj.projectName || proj.name || 'Core Deliverable').replace(/["\\]/g, '').slice(0, 26);
      lines.push(`        ${projId}["💻 Deliverable: ${safeProjName}"]:::projNode`);
      lines.push(`        ${lastTopicId} --> ${projId}`);
      beforeCheckpointNode = projId;
    }

    // Checkpoint Gate
    const cpId = `CP_${pNum}`;
    const safeCriteria = (phase.completionCriteria || `Pass Phase ${pNum} Verification`).replace(/["\\]/g, '').slice(0, 30);
    lines.push(`        ${cpId}{"✔ Gate: ${safeCriteria}"}:::checkpoint`);
    lines.push(`        ${beforeCheckpointNode} --> ${cpId}`);
    lines.push('    end');

    // Link previous checkpoint to phase entry
    lines.push(`    ${prevCheckpoint} --> ${firstTopicId}`);
    prevCheckpoint = cpId;
  });

  lines.push(`    Goal["🚀 Career Ready: Verified ${cleanGoal}"]:::goalNode`);
  lines.push(`    ${prevCheckpoint} --> Goal`);

  return lines.join('\n');
};

/**
 * Sanitizes and validates Mermaid flowchart syntax.
 * Ensures robust execution with support for deep subgraphs and error resilience.
 */
export const sanitizeMermaidSyntax = (rawMermaid, phases = [], projects = [], goal = '') => {
  if (!rawMermaid || typeof rawMermaid !== 'string') {
    return generateDeepMermaidFlowchart(phases, projects, goal);
  }

  // Clean markdown wrappers
  let clean = rawMermaid
    .replace(/```mermaid/gi, '')
    .replace(/```/g, '')
    .trim();

  // Strip dangerous HTML tags
  clean = clean.replace(/<[^>]*>?/gm, '');

  if (!clean.startsWith('flowchart') && !clean.startsWith('graph')) {
    clean = `flowchart TD\n${clean}`;
  }

  // If the returned diagram is trivial (e.g. < 120 characters or missing subgraphs), elevate it
  if (clean.length < 120 || (!clean.includes('subgraph') && phases.length > 2)) {
    return generateDeepMermaidFlowchart(phases, projects, goal);
  }

  return clean;
};

/**
 * Detect the student's target career domain from their prompt and preferences
 * so deterministic/fallback plans are always tailored to the exact topic.
 */
export const detectCareerDomain = (goal = '', prompt = '') => {
  const text = `${goal} ${prompt}`.toLowerCase();
  if (/\b(cyber\s*security|ethical\s+hack|penetration\s+test|pentest|soc\s+analyst|info(?:rmation)?\s*security|infosec|appsec|devsecops|siem|network\s+security|malware|ctf)\b/.test(text)) {
    return 'cybersecurity';
  }
  if (/\b(ai\b|ml\b|machine\s+learning|deep\s+learning|data\s+scien|data\s+analy|gen(?:erative)?\s*ai|llm|nlp|computer\s+vision|mlops|rag|pytorch|tensorflow)\b/.test(text)) {
    return 'ai_ml';
  }
  if (/\b(devops|cloud\s+engineer|sre|site\s+reliability|kubernetes|terraform|aws|azure|gcp|ci\/cd|docker|platform\s+engineer)\b/.test(text)) {
    return 'cloud_devops';
  }
  if (/\b(android|ios\b|flutter|react\s+native|kotlin|swift|mobile\s+(?:app\s+)?dev)\b/.test(text)) {
    return 'mobile';
  }
  if (/\b(qa\b|sdet|automation\s+test|software\s+test|selenium|playwright|cypress|quality\s+assurance)\b/.test(text)) {
    return 'qa_testing';
  }
  if (/\b(ui\/ux|ux\/ui|ui\s+design|ux\s+design|product\s+design|figma|user\s+research)\b/.test(text)) {
    return 'ui_ux';
  }
  if (/\b(java\b|spring\s*boot|microservices|hibernate|jpa|kotlin\s+backend)\b/.test(text)) {
    return 'backend_java';
  }
  if (/\b(full[\s-]?stack|front[\s-]?end|back[\s-]?end|web\s+dev|mern|mean|react|next\.?js|angular|vue|node\.?js|express|html|css|javascript|typescript|software\s+(?:engineer|developer)|sde\b|swe\b)\b/.test(text)) {
    return 'fullstack';
  }
  return 'custom';
};

const DOMAIN_BLUEPRINTS = {
  ai_ml: {
    targetLevel: 'ML / Data Science Engineer',
    phases: [
      {
        title: 'Python, Math & Data Foundations',
        duration: 'Weeks 1-4',
        description: 'Build strong Python, linear algebra, probability, statistics, and data wrangling fluency.',
        topics: ['Python & NumPy/Pandas', 'Probability & Statistics', 'Linear Algebra', 'SQL & Exploratory Data Analysis'],
        tasks: ['Complete Python & Pandas data cleaning notebooks', 'Solve 20 SQL aggregation & window queries', 'Perform EDA on 2 Kaggle datasets with visualizations'],
        completionCriteria: 'Clean, analyze, and visualize a raw dataset end-to-end with reproducible notebooks.',
      },
      {
        title: 'Classical Machine Learning & Feature Engineering',
        duration: 'Weeks 5-10',
        description: 'Master supervised/unsupervised learning, cross-validation, metrics, and scikit-learn pipelines.',
        topics: ['Regression & Classification', 'Tree Models & XGBoost', 'Feature Engineering & PCA', 'Model Evaluation & Tuning'],
        tasks: ['Build baseline + tuned XGBoost classification pipeline', 'Implement k-fold cross-validation and SHAP explainability', 'Compare precision, recall, F1, and ROC-AUC trade-offs'],
        completionCriteria: 'Deploy a reproducible scikit-learn pipeline with documented error analysis.',
      },
      {
        title: 'Deep Learning, NLP & Generative AI (RAG)',
        duration: 'Weeks 11-16',
        description: 'Build neural networks in PyTorch and production LLM/RAG applications with evaluation.',
        topics: ['PyTorch Neural Networks', 'Transformers & Embeddings', 'RAG & Vector Databases', 'LLM Evaluation & Guardrails'],
        tasks: ['Train a CNN or Transformer model on a real dataset', 'Build a cited RAG assistant with embeddings and chunking', 'Benchmark hallucination rate and retrieval latency'],
        completionCriteria: 'Ship a working ML/GenAI API endpoint with FastAPI and evaluation metrics.',
      },
      {
        title: 'MLOps, Portfolio & ML Interviews',
        duration: 'Weeks 17-24',
        description: 'Containerize model serving, monitor drift, and practice ML theory + coding interviews.',
        topics: ['FastAPI Model Serving', 'Docker & Experiment Tracking', 'ML System Design', 'DSA & SQL Interviews'],
        tasks: ['Containerize your ML/RAG service with Docker', 'Log runs with MLflow or Weights & Biases', 'Complete 5 AI mock interviews covering ML theory and SQL'],
        completionCriteria: 'Live deployed ML project plus >85% readiness in mock interviews.',
      },
    ],
    projects: [
      { projectName: 'End-to-End Predictive Analytics Pipeline', difficulty: 'Beginner', technologies: ['Python', 'Pandas', 'Scikit-learn', 'SQL'], description: 'Cleaned dataset, EDA, feature engineering, baseline vs tuned models, and interactive report.' },
      { projectName: 'Cited Document Q&A (RAG) Assistant', difficulty: 'Intermediate', technologies: ['Python', 'FastAPI', 'Embeddings', 'Vector DB'], description: 'Upload PDFs, chunk & index embeddings, answer questions with exact source citations.' },
      { projectName: 'Production ML Serving & Monitoring API', difficulty: 'Advanced', technologies: ['PyTorch', 'FastAPI', 'Docker', 'MLflow'], description: 'Containerized inference service with experiment tracking, latency checks, and drift alerts.' },
    ],
    skills: [
      ['Python, NumPy & Pandas', 'Data Foundations', 'Critical', 'P0'],
      ['SQL & Data Analysis', 'Data Foundations', 'High', 'P0'],
      ['Statistics & Probability', 'Math Foundations', 'Critical', 'P0'],
      ['Scikit-learn & Feature Engineering', 'Machine Learning', 'Critical', 'P0'],
      ['PyTorch & Deep Learning', 'Deep Learning', 'High', 'P1'],
      ['LLMs, Embeddings & RAG', 'Generative AI', 'High', 'P1'],
      ['FastAPI & Docker MLOps', 'MLOps', 'Medium', 'P2'],
    ],
    interviewSubjects: ['Statistics & Probability', 'Bias-Variance & Overfitting', 'Feature Engineering & Evaluation Metrics', 'SQL & Python Coding', 'ML System Design'],
  },
  cybersecurity: {
    targetLevel: 'Junior Security / SOC Engineer',
    phases: [
      {
        title: 'Linux, Networking & Security Core',
        duration: 'Weeks 1-4',
        description: 'Master TCP/IP, DNS, HTTP, Linux administration, permissions, and packet analysis.',
        topics: ['TCP/IP, HTTP & DNS', 'Linux CLI & Hardening', 'Cryptography Basics', 'Wireshark Packet Analysis'],
        tasks: ['Configure firewall rules and SSH hardening in a VM lab', 'Inspect HTTP/TLS handshakes in Wireshark', 'Complete Linux & networking lab challenges'],
        completionCriteria: 'Diagnose network flows, open ports, and Linux privilege issues cleanly.',
      },
      {
        title: 'Web Application Security (OWASP Top 10)',
        duration: 'Weeks 5-10',
        description: 'Understand and remediate XSS, SQLi, SSRF, IDOR, CSRF, and authentication flaws.',
        topics: ['OWASP Top 10', 'Burp Suite Fundamentals', 'Auth, OAuth & JWT Flaws', 'Secure Code Review'],
        tasks: ['Solve 25 PortSwigger Web Security Academy labs', 'Audit a sample Express/Node app for injection & auth bugs', 'Write a concise vulnerability remediation report'],
        completionCriteria: 'Reproduce and fix top OWASP vulnerabilities with verified tests.',
      },
      {
        title: 'SOC, SIEM & Defensive Operations',
        duration: 'Weeks 11-16',
        description: 'Learn log analysis, threat detection rules, SIEM dashboards, and incident response.',
        topics: ['SIEM & Log Triage', 'MITRE ATT&CK Framework', 'Endpoint & Network Detection', 'Incident Response Playbooks'],
        tasks: ['Build alert queries for brute-force and privilege escalation logs', 'Map simulated attack chains to MITRE ATT&CK', 'Document an incident response post-mortem'],
        completionCriteria: 'Triage sample security alerts and write an actionable IR summary.',
      },
      {
        title: 'Cloud Security, Labs & Interviews',
        duration: 'Weeks 17-24',
        description: 'Cover IAM least privilege, container scanning, CTF practice, and security interviews.',
        topics: ['Cloud IAM & Secrets', 'Container/SAST Scanning', 'Threat Modeling', 'Security Interviews'],
        tasks: ['Run Trivy/CodeQL checks in a GitHub Actions workflow', 'Complete 3 blue-team/CTF labs', 'Practice security scenario mock interviews'],
        completionCriteria: 'Portfolio with lab writeups, remediation PRs, and threat models.',
      },
    ],
    projects: [
      { projectName: 'Home Lab SIEM & Log Analysis Dashboard', difficulty: 'Beginner', technologies: ['Linux', 'Wireshark', 'SIEM', 'Syslog'], description: 'Ingest auth/network logs, build detection alerts, and document triage playbooks.' },
      { projectName: 'OWASP Vulnerable App Audit & Patch Report', difficulty: 'Intermediate', technologies: ['Burp Suite', 'OWASP', 'Node/Python', 'Git'], description: 'Identify XSS/SQLi/IDOR flaws in a lab app, patch root causes, and verify fixes.' },
      { projectName: 'Automated DevSecOps CI Pipeline', difficulty: 'Advanced', technologies: ['GitHub Actions', 'Trivy', 'Semgrep', 'Docker'], description: 'Block secret leaks, vulnerable dependencies, and insecure container layers automatically.' },
    ],
    skills: [
      ['Networking (TCP/IP, DNS, TLS)', 'Security Foundations', 'Critical', 'P0'],
      ['Linux Administration & Hardening', 'Security Foundations', 'Critical', 'P0'],
      ['OWASP Top 10 & AppSec', 'Application Security', 'Critical', 'P0'],
      ['Burp Suite & Wireshark', 'Security Tooling', 'High', 'P1'],
      ['SIEM, Logs & MITRE ATT&CK', 'Defensive Ops', 'High', 'P1'],
      ['Cloud IAM & DevSecOps', 'Cloud Security', 'Medium', 'P2'],
    ],
    interviewSubjects: ['TCP/IP, TLS & HTTP Security', 'OWASP Top 10 & Remediations', 'Authentication & Session Security', 'Log Analysis & Incident Response', 'Threat Modeling'],
  },
  cloud_devops: {
    targetLevel: 'Cloud / DevOps Engineer',
    phases: [
      {
        title: 'Linux, Git & Networking Essentials',
        duration: 'Weeks 1-4',
        description: 'Build strong shell scripting, systemd, DNS, load balancing, and Git workflow skills.',
        topics: ['Linux & Bash Scripting', 'Git & Branching', 'DNS, TLS & Reverse Proxies', 'Process & Resource Debugging'],
        tasks: ['Write automated Bash log-rotation and health-check scripts', 'Configure Nginx reverse proxy with HTTPS locally', 'Troubleshoot CPU, memory, and disk bottlenecks'],
        completionCriteria: 'Automate routine server setup and health checks via reproducible scripts.',
      },
      {
        title: 'Containers, Docker & CI/CD Pipelines',
        duration: 'Weeks 5-10',
        description: 'Containerize multi-service apps and automate lint, test, build, and deploy pipelines.',
        topics: ['Dockerfiles & Multi-Stage Builds', 'Docker Compose Networking', 'GitHub Actions CI/CD', 'Artifact Security & Scanning'],
        tasks: ['Create slim multi-stage Docker images for web + API', 'Set up GitHub Actions for test, build, and container push', 'Add rollback and health-check verification steps'],
        completionCriteria: 'Zero-manual-step CI/CD pipeline deploying containerized services.',
      },
      {
        title: 'Cloud Infrastructure & Terraform IaC',
        duration: 'Weeks 11-16',
        description: 'Provision VPCs, IAM least privilege, compute, and managed databases with code.',
        topics: ['AWS/GCP/Azure Core Services', 'Terraform Modules & State', 'IAM & Secrets Management', 'Cost & Quota Controls'],
        tasks: ['Provision a networked app stack using Terraform', 'Separate staging and production variables safely', 'Document backup, restore, and least-privilege IAM policies'],
        completionCriteria: 'Reproducible infrastructure deployed and destroyed cleanly with Terraform.',
      },
      {
        title: 'Kubernetes, Observability & SRE Interviews',
        duration: 'Weeks 17-24',
        description: 'Learn cluster workloads, Prometheus/Grafana metrics, SLOs, and incident response.',
        topics: ['Kubernetes Deployments & Ingress', 'Prometheus & Grafana', 'Structured Logging & Alerts', 'SRE System Design'],
        tasks: ['Deploy a 2-tier app on kind/minikube with readiness probes', 'Create Grafana latency and error-rate dashboards', 'Practice incident triage and DevOps mock interviews'],
        completionCriteria: 'Observable Kubernetes deployment with working alerts and runbook.',
      },
    ],
    projects: [
      { projectName: 'Automated CI/CD Container Pipeline', difficulty: 'Beginner', technologies: ['Docker', 'GitHub Actions', 'Nginx'], description: 'Multi-stage builds, automated tests, image scanning, and zero-downtime deploys.' },
      { projectName: 'Terraform Cloud Environment Blueprint', difficulty: 'Intermediate', technologies: ['Terraform', 'AWS/GCP', 'IAM'], description: 'Reusable IaC modules for networking, compute, secrets, and billing guardrails.' },
      { projectName: 'Observable Kubernetes Microservices Lab', difficulty: 'Advanced', technologies: ['Kubernetes', 'Prometheus', 'Grafana', 'Docker'], description: 'Auto-scaling workloads with probes, SLO dashboards, and alert playbooks.' },
    ],
    skills: [
      ['Linux, Bash & Networking', 'Core Systems', 'Critical', 'P0'],
      ['Docker & Containerization', 'Containers', 'Critical', 'P0'],
      ['CI/CD (GitHub Actions)', 'Automation', 'Critical', 'P0'],
      ['Cloud (AWS / GCP / Azure)', 'Cloud Platforms', 'High', 'P1'],
      ['Terraform (IaC)', 'Infrastructure as Code', 'High', 'P1'],
      ['Kubernetes & Observability', 'Orchestration & SRE', 'Medium', 'P1'],
    ],
    interviewSubjects: ['Linux Internals & Networking', 'Docker vs VMs & CI/CD Design', 'Terraform State & Cloud IAM', 'Kubernetes Scheduling & Probes', 'Incident Response & SLOs'],
  },
  qa_testing: {
    targetLevel: 'QA Automation Engineer / SDET',
    phases: [
      {
        title: 'QA Fundamentals & Test Design',
        duration: 'Weeks 1-4',
        description: 'Master test planning, boundary/equivalence testing, bug reporting, and SQL verification.',
        topics: ['SDLC/STLC & Test Cases', 'Boundary Value Analysis', 'Bug Lifecycle & Triage', 'SQL & Data Verification'],
        tasks: ['Write a complete test plan and 30 test cases for a web app', 'File reproducible bug reports with logs and severity', 'Write SQL validation queries for user and order flows'],
        completionCriteria: 'Create traceable test suites covering happy, edge, and negative paths.',
      },
      {
        title: 'UI Test Automation (Playwright / Selenium)',
        duration: 'Weeks 5-10',
        description: 'Build reliable end-to-end automated browser tests using Page Object Model.',
        topics: ['Playwright / Selenium Locators', 'Page Object Model', 'Fixtures & Test Data', 'Flake Elimination'],
        tasks: ['Automate login, search, filter, and checkout flows', 'Run cross-browser tests in headless Chromium/Firefox', 'Attach screenshots and traces automatically on failure'],
        completionCriteria: 'Stable E2E suite passing consistently with <2% flake rate.',
      },
      {
        title: 'API, Contract & Performance Testing',
        duration: 'Weeks 11-16',
        description: 'Test REST APIs, auth boundaries, schema validation, and load thresholds.',
        topics: ['Postman & REST Assertions', 'Schema & Status Validation', 'Auth/RBAC Negative Tests', 'k6 / JMeter Load Testing'],
        tasks: ['Build automated API test suite for CRUD and 401/403 checks', 'Add JSON schema validation assertions', 'Run a baseline load test and summarize p95 latency'],
        completionCriteria: 'Automated API + performance checks integrated in repo scripts.',
      },
      {
        title: 'CI/CD Quality Gates & SDET Interviews',
        duration: 'Weeks 17-24',
        description: 'Integrate tests into GitHub Actions and prepare coding + testing scenario interviews.',
        topics: ['CI/CD Test Sharding', 'HTML/Allure Reporting', 'DSA for SDET', 'Test Strategy Interviews'],
        tasks: ['Run automated tests on every pull request in GitHub Actions', 'Publish HTML trace reports as CI artifacts', 'Practice 30 coding problems and 4 SDET mock interviews'],
        completionCriteria: 'CI-gated automation repository plus strong test design interview fluency.',
      },
    ],
    projects: [
      { projectName: 'Manual Test Plan & Defect Tracker Suite', difficulty: 'Beginner', technologies: ['Test Design', 'SQL', 'Jira/Sheets'], description: 'End-to-end test matrix, negative cases, and reproducible defect reports.' },
      { projectName: 'Playwright E2E Automation Framework', difficulty: 'Intermediate', technologies: ['Playwright', 'JavaScript/TypeScript', 'POM'], description: 'Cross-browser automated suite with fixtures, retries, screenshots, and traces.' },
      { projectName: 'CI-Integrated API & Load Testing Suite', difficulty: 'Advanced', technologies: ['Postman/Newman', 'k6', 'GitHub Actions'], description: 'Automated regression, auth-boundary, and p95 latency checks on every PR.' },
    ],
    skills: [
      ['Test Design & Bug Triage', 'QA Core', 'Critical', 'P0'],
      ['Playwright / Selenium Automation', 'UI Automation', 'Critical', 'P0'],
      ['API Testing (REST/Postman)', 'API QA', 'Critical', 'P0'],
      ['SQL & Backend Verification', 'Data QA', 'High', 'P1'],
      ['Performance Testing (k6/JMeter)', 'Non-Functional', 'Medium', 'P1'],
      ['CI/CD Test Pipelines', 'DevOps for QA', 'Medium', 'P2'],
    ],
    interviewSubjects: ['Test Case Design & Edge Cases', 'Playwright/Selenium Locator Strategy', 'API & Auth Testing', 'Handling Flaky Tests', 'Coding & Debugging Fundamentals'],
  },
  mobile: {
    targetLevel: 'Mobile Application Developer',
    phases: [
      {
        title: 'Mobile Language & Core UI Foundations',
        duration: 'Weeks 1-4',
        description: 'Master Dart/Flutter or Kotlin/React Native layouts, navigation, and responsive screens.',
        topics: ['Language Idioms & Async', 'Responsive Layouts', 'Navigation & Routing', 'Theming & Accessibility'],
        tasks: ['Build 3 responsive screens with light/dark theme support', 'Implement tab and stack navigation with typed args', 'Handle loading, empty, and error UI states cleanly'],
        completionCriteria: 'Multi-screen mobile app rendering cleanly on phone and tablet sizes.',
      },
      {
        title: 'State Management, REST APIs & Auth',
        duration: 'Weeks 5-10',
        description: 'Connect APIs with typed models, token refresh, secure storage, and optimistic UI.',
        topics: ['State Management', 'REST/JSON Integration', 'Secure Token Storage', 'Forms & Validation'],
        tasks: ['Integrate authenticated API calls with error retries', 'Persist tokens securely in Keychain/Keystore', 'Add pull-to-refresh and pagination'],
        completionCriteria: 'API-backed mobile app with reliable auth and offline error handling.',
      },
      {
        title: 'Offline Storage, Native APIs & Performance',
        duration: 'Weeks 11-16',
        description: 'Implement local DB caching, push notifications, camera/location, and profiling.',
        topics: ['Local DB (SQLite/Hive/Room)', 'Offline Sync Queue', 'Push Notifications', 'Frame-Rate & Memory Profiling'],
        tasks: ['Cache API responses locally for offline browsing', 'Integrate camera or notification permission flow', 'Profile startup time and eliminate frame drops'],
        completionCriteria: 'Smooth 60fps offline-capable mobile app with device integrations.',
      },
      {
        title: 'Testing, Store Release & Interviews',
        duration: 'Weeks 17-24',
        description: 'Write widget/unit tests, generate signed release builds, and prepare mobile interviews.',
        topics: ['Unit & Widget Testing', 'Signed APK/AAB/IPA Builds', 'Crash Reporting', 'Mobile Architecture Interviews'],
        tasks: ['Add unit tests for state logic and API parsers', 'Create signed release bundle and Play Store listing draft', 'Complete 4 mock interviews on mobile lifecycle and architecture'],
        completionCriteria: 'Published/installable release build with automated test suite.',
      },
    ],
    projects: [
      { projectName: 'Offline-First Habit & Study Tracker', difficulty: 'Beginner', technologies: ['Flutter/React Native', 'Local Storage'], description: 'Responsive mobile app with reminders, dark mode, and offline persistence.' },
      { projectName: 'Authenticated API Client & Marketplace App', difficulty: 'Intermediate', technologies: ['Flutter/Kotlin', 'REST API', 'Secure Storage'], description: 'Paginated feed, search, favorites, and clean token-based auth flow.' },
      { projectName: 'Real-Time Notification & Sync App', difficulty: 'Advanced', technologies: ['Mobile SDK', 'WebSocket/Push', 'SQLite'], description: 'Conflict-safe offline queue, background sync, and performance telemetry.' },
    ],
    skills: [
      ['Dart/Kotlin/Swift/RN Core', 'Mobile Core', 'Critical', 'P0'],
      ['Responsive UI & Navigation', 'UI Engineering', 'Critical', 'P0'],
      ['State Management & APIs', 'Architecture', 'Critical', 'P0'],
      ['Offline Storage & Caching', 'Data Layer', 'High', 'P1'],
      ['Testing & Release Pipelines', 'Quality & Shipping', 'Medium', 'P1'],
    ],
    interviewSubjects: ['App Lifecycle & Memory Management', 'State Management Trade-offs', 'Offline Caching & Sync', 'Performance & Frame Drops', 'Networking & Security'],
  },
  ui_ux: {
    targetLevel: 'UI/UX Product Designer',
    phases: [
      {
        title: 'UX Research & Information Architecture',
        duration: 'Weeks 1-4',
        description: 'Learn user interviews, problem framing, user journeys, flows, and low-fidelity wireframes.',
        topics: ['User Interviews & Personas', 'User Flows & Sitemaps', 'Low-Fi Wireframing', 'Heuristic Evaluation'],
        tasks: ['Audit an existing app using Nielsen heuristics', 'Map a complete end-to-end user flow', 'Sketch and test 3 low-fidelity wireframes'],
        completionCriteria: 'Evidence-backed UX flow document solving a clearly defined user problem.',
      },
      {
        title: 'Visual Design & Figma Systems',
        duration: 'Weeks 5-10',
        description: 'Master typography, spacing grids, color contrast, auto-layout, and reusable components.',
        topics: ['Typography & Hierarchy', 'Color & WCAG Contrast', 'Figma Auto-Layout & Variants', 'Design Tokens'],
        tasks: ['Build a reusable Figma component library (buttons, inputs, cards)', 'Create light and dark theme token variables', 'Verify AA color contrast across all interactive states'],
        completionCriteria: 'Clean Figma design system usable for multiple responsive screens.',
      },
      {
        title: 'Prototyping, Usability Testing & Iteration',
        duration: 'Weeks 11-16',
        description: 'Build clickable prototypes, run moderated tests, and iterate based on findings.',
        topics: ['Interactive Prototyping', 'Micro-interactions', 'Usability Testing Scripts', 'Design Iteration Metrics'],
        tasks: ['Prototype a 6-screen core journey with edge/empty states', 'Run 3-5 usability test sessions and log friction points', 'Ship v2 fixes addressing top usability findings'],
        completionCriteria: 'Tested clickable prototype with documented before/after improvements.',
      },
      {
        title: 'Case Studies, Handoff & Design Interviews',
        duration: 'Weeks 17-24',
        description: 'Craft recruiter-ready case studies, developer handoff specs, and whiteboard practice.',
        topics: ['Portfolio Case Studies', 'Developer Handoff Specs', 'Product Thinking', 'Design Critique Interviews'],
        tasks: ['Publish 3 detailed problem-to-outcome case studies', 'Prepare clean Figma redlines and responsive breakpoints', 'Practice 4 app-critique and whiteboard design challenges'],
        completionCriteria: 'Live UX portfolio with 3 tested, outcome-driven case studies.',
      },
    ],
    projects: [
      { projectName: 'Mobile App UX Redesign Case Study', difficulty: 'Beginner', technologies: ['Figma', 'Heuristic Audit', 'Wireframes'], description: 'End-to-end usability audit, redesigned flows, and measurable task-time gains.' },
      { projectName: 'Accessible Light/Dark Design System', difficulty: 'Intermediate', technologies: ['Figma', 'Variables', 'WCAG'], description: 'Component library with tokens, variants, states, and developer handoff docs.' },
      { projectName: '0-to-1 Product Prototype & Usability Study', difficulty: 'Advanced', technologies: ['Figma', 'Prototyping', 'User Testing'], description: 'Research insights, interactive flows, test synthesis, and final iterated UI.' },
    ],
    skills: [
      ['UX Research & User Flows', 'UX Strategy', 'Critical', 'P0'],
      ['Figma Auto-Layout & Variants', 'Design Tooling', 'Critical', 'P0'],
      ['Typography, Grid & Contrast', 'Visual Design', 'Critical', 'P0'],
      ['Prototyping & Usability Testing', 'Validation', 'High', 'P1'],
      ['Case Studies & Dev Handoff', 'Product Delivery', 'High', 'P1'],
    ],
    interviewSubjects: ['UX Process & Research Methods', 'App Critique & Trade-offs', 'Accessibility (WCAG)', 'Design Systems & Tokens', 'Whiteboard Design Challenges'],
  },
  backend_java: {
    targetLevel: 'Java / Spring Boot Backend Engineer',
    phases: [
      {
        title: 'Core Java, OOP & DSA Foundations',
        duration: 'Weeks 1-4',
        description: 'Solidify Java 17+, Collections, Streams, Exceptions, Generics, and DSA patterns.',
        topics: ['OOP & SOLID Principles', 'Java Collections & Streams', 'Concurrency Basics', 'Arrays, Maps & Trees'],
        tasks: ['Solve 35+ DSA problems in Java', 'Implement custom LRU cache with LinkedHashMap', 'Build unit tests with JUnit 5'],
        completionCriteria: 'Write clean, tested Java code with strong time/space complexity analysis.',
      },
      {
        title: 'Spring Boot, REST APIs & JPA/SQL',
        duration: 'Weeks 5-10',
        description: 'Build production REST services with validation, Spring Data JPA, migrations, and security.',
        topics: ['Spring Boot & DI', 'REST Controllers & DTOs', 'JPA/Hibernate & SQL Tuning', 'Spring Security & JWT'],
        tasks: ['Build layered CRUD API with Bean Validation and global error handler', 'Optimize N+1 queries using fetch joins and indexes', 'Add JWT authentication and role-based authorization'],
        completionCriteria: 'Secured, tested Spring Boot API backed by PostgreSQL/MySQL.',
      },
      {
        title: 'Caching, Messaging & Microservices',
        duration: 'Weeks 11-16',
        description: 'Scale services with Redis caching, Kafka/RabbitMQ async events, and Docker.',
        topics: ['Redis Caching Patterns', 'Async Events (Kafka/RabbitMQ)', 'Docker & Compose', 'Integration Testing'],
        tasks: ['Add Redis cache-aside layer for hot read endpoints', 'Publish and consume order/notification events asynchronously', 'Containerize app + DB + Redis with Docker Compose'],
        completionCriteria: 'Resilient multi-service Java backend running via one Compose command.',
      },
      {
        title: 'System Design, Performance & Interviews',
        duration: 'Weeks 17-24',
        description: 'Prepare JVM internals, concurrency, database transactions, and backend interviews.',
        topics: ['JVM & Garbage Collection', 'Transactions & Isolation Levels', 'Distributed System Design', 'Mock Interviews'],
        tasks: ['Review JVM memory model, GC tuning, and thread pools', 'Study 5 backend system design case studies', 'Complete 5 AI mock interviews on Java & Spring Boot'],
        completionCriteria: 'Production-ready Java portfolio plus confident backend interview delivery.',
      },
    ],
    projects: [
      { projectName: 'Task & Inventory REST Service', difficulty: 'Beginner', technologies: ['Java 17', 'Spring Boot', 'PostgreSQL', 'JUnit'], description: 'Layered API with DTO validation, Flyway migrations, and clean exception handling.' },
      { projectName: 'Secure Booking API with Redis & JWT', difficulty: 'Intermediate', technologies: ['Spring Security', 'JPA', 'Redis', 'Docker'], description: 'RBAC auth, transactional locking, cache invalidation, and integration tests.' },
      { projectName: 'Event-Driven Order Notification System', difficulty: 'Advanced', technologies: ['Spring Boot', 'Kafka', 'PostgreSQL', 'Docker'], description: 'Idempotent consumers, retry/DLQ handling, and observability metrics.' },
    ],
    skills: [
      ['Core Java, OOP & Collections', 'Language Core', 'Critical', 'P0'],
      ['Spring Boot & REST APIs', 'Backend Framework', 'Critical', 'P0'],
      ['JPA/Hibernate & SQL Indexing', 'Database', 'Critical', 'P0'],
      ['Spring Security & JWT', 'Security', 'High', 'P1'],
      ['Redis & Kafka/Messaging', 'Distributed Systems', 'High', 'P1'],
      ['Docker & JVM Internals', 'Production', 'Medium', 'P1'],
    ],
    interviewSubjects: ['Java Collections & Concurrency', 'Spring Bean Lifecycle & DI', 'Hibernate N+1 & Transactions', 'SQL Indexing & ACID', 'JVM Memory & System Design'],
  },
};

/**
 * High-quality deterministic fallback plan generator
 * Produces domain-accurate, multi-phase plans tailored to the student's exact topic.
 */
export const generateDeterministicCareerPlan = ({ prompt, preferences = {}, studentProfile = {} }) => {
  const goal = preferences.targetRole || prompt || 'Full-Stack Developer';
  const domain = detectCareerDomain(goal, prompt);
  const timeline = preferences.timeline || '6 months';
  const hours = preferences.dailyHours || '2-4 hours/day';
  const edu = preferences.education || 'Computer Science / Engineering';
  const exp = preferences.experienceLevel || 'Beginner / Student';
  const lang = preferences.preferredLanguage || 'JavaScript / TypeScript, Python';
  const targetCompanies = preferences.targetCompanies || 'Top Product Firms & High-Growth Startups';

  // Use dedicated domain blueprint when the goal is a specialized track
  const blueprint = DOMAIN_BLUEPRINTS[domain];
  if (blueprint) {
    const phases = blueprint.phases.map((p, idx) => ({
      phaseNumber: idx + 1,
      title: p.title,
      duration: p.duration,
      description: p.description,
      learningObjectives: p.topics.map((t) => `Master ${t}`),
      topics: p.topics,
      tasks: p.tasks.map((t, tIdx) => ({
        id: `t${idx + 1}_${tIdx + 1}`,
        title: t,
        completed: false,
        priority: tIdx === 0 ? 'High' : 'Medium',
      })),
      recommendedResources: ['SkillVerse Practice Hub', 'Official Documentation', 'Curated Hands-On Labs'],
      practicalExercises: [p.tasks[0]],
      completionCriteria: p.completionCriteria,
      expectedOutcomes: `Demonstrable hands-on capability in ${p.title}.`,
    }));

    const projectRecommendations = blueprint.projects.map((proj) => ({
      ...proj,
      featuresToImplement: proj.technologies.map((tech) => `Production-grade ${tech} implementation`),
      learningOutcomes: `End-to-end delivery for ${goal} using ${proj.technologies.join(', ')}.`,
      estimatedDuration: proj.difficulty === 'Beginner' ? '1-2 weeks' : proj.difficulty === 'Intermediate' ? '3-4 weeks' : '4-6 weeks',
      portfolioValue: `High relevance for ${goal} roles`,
    }));

    const mermaid = sanitizeMermaidSyntax(null, phases, projectRecommendations, goal);
    return {
      careerOverview: {
        careerTitle: goal,
        careerDescription: `Structured, domain-specific roadmap to become a job-ready ${goal} within ${timeline}, tailored to real industry expectations.`,
        careerSuitabilityExplanation: `Tailored for your profile (${edu}, ${exp}) with ${hours} daily study targeting ${targetCompanies}.`,
        currentExperienceLevel: exp,
        targetExperienceLevel: blueprint.targetLevel,
        estimatedPreparationTimeline: timeline,
        keyCareerMilestones: phases.map((p) => p.title),
      },
      careerAssessment: {
        currentKnowledge: `Starting ${goal} track from ${exp} level.`,
        existingSkills: (studentProfile.skills || []).map((s) => s.name).slice(0, 5),
        technicalStrengths: ['Structured learning commitment'],
        knowledgeGaps: blueprint.skills.slice(0, 3).map((s) => s[0]),
        areasRequiringImprovement: blueprint.skills.slice(0, 2).map((s) => s[0]),
        skillsNeedingAssessment: blueprint.skills.slice(2, 4).map((s) => s[0]),
      },
      requiredSkills: blueprint.skills.map(([name, category, importance, priority]) => ({
        name,
        category,
        importance,
        targetProficiency: priority === 'P0' ? 'Advanced' : 'Intermediate',
        currentProficiency: 'Beginner',
        priority,
        prerequisites: 'Core fundamentals',
        recommendedActivities: `Complete hands-on labs and portfolio tasks for ${name}.`,
      })),
      learningRoadmap: phases,
      projectRecommendations,
      dsaPreparation: {
        importantTopics: domain === 'ui_ux'
          ? ['Logical Problem Structuring', 'Information Hierarchy', 'Metrics & Trade-off Analysis']
          : ['Arrays & Hashing', 'Strings', 'Two Pointers', 'Trees', 'Graphs & BFS/DFS', 'Dynamic Programming'],
        recommendedOrder: domain === 'ui_ux'
          ? 'User Problem ➔ Information Architecture ➔ Prototype ➔ Usability Metrics'
          : 'Arrays ➔ Hashing ➔ Two Pointers ➔ Trees ➔ Graphs',
        dailyPracticeTarget: domain === 'ui_ux' ? '1 UI critique or wireframe drill daily' : '1-2 targeted problems daily',
        difficultyProgression: '40% Easy, 50% Medium, 10% Hard',
        codingPlatformRecommendations: ['SkillVerse Practice Hub', 'Domain-Specific Labs'],
        interviewPrepFocus: `Explain trade-offs clearly for ${goal} interviews.`,
      },
      interviewPreparation: {
        technicalSubjects: blueprint.interviewSubjects,
        frequentlyAssessedConcepts: blueprint.skills.slice(0, 4).map((s) => s[0]),
        companySpecificGuidance: `Focus on hands-on ${goal} proof points aligned with ${targetCompanies}.`,
        behavioralPreparation: 'Prepare 5 STAR stories covering ownership, debugging/problem solving, collaboration, trade-offs, and learning from failure.',
        mockInterviewRecommendations: `Complete 2 AI mock interviews per week focused on ${goal}.`,
      },
      careerMilestones: phases.map((p, i) => ({
        id: `m${i + 1}`,
        title: `${p.title}: Complete Gate Deliverable`,
        targetWeeks: p.duration,
        completed: false,
      })),
      dailyWeeklyPlan: {
        dailySchedule: [
          { timeSlot: 'First 60 mins', activity: `Core ${goal} Study & Drills`, focus: 'Foundations and concepts' },
          { timeSlot: 'Next 90 mins', activity: 'Hands-On Lab / Project Building', focus: 'Portfolio deliverables' },
          { timeSlot: 'Final 30 mins', activity: 'Revision, Notes & Commit', focus: 'Retention and progress' },
        ],
        weeklyGoals: phases[0].tasks.map((t) => t.title),
        practiceTimeAllocation: '35% Fundamentals, 50% Hands-On Projects, 15% Interview Practice',
      },
      mermaidRoadmap: mermaid,
    };
  }

  // Universal any-topic plan generator when the prompt is outside the 8 preset tech tracks
  if (domain === 'custom') {
    const topic = String(goal || prompt || 'Your Target Topic').trim();
    const phases = [
      {
        phaseNumber: 1,
        title: `${topic} Fundamentals`,
        duration: 'Weeks 1-4',
        description: `Build strong core understanding, terminology, and essential tools for ${topic}.`,
        learningObjectives: [
          `Understand core principles and landscape of ${topic}`,
          `Set up the standard tools and workflow used in ${topic}`,
          `Complete beginner exercises covering foundational ${topic} concepts`,
        ],
        topics: [`${topic} Core Concepts`, 'Key Terminology & Frameworks', 'Essential Tools & Setup', 'Beginner Exercises'],
        tasks: [
          { id: 't1_1', title: `Study core fundamentals and glossary of ${topic}`, completed: false, priority: 'High' },
          { id: 't1_2', title: `Set up primary tools/workspace for ${topic}`, completed: false, priority: 'High' },
          { id: 't1_3', title: `Complete 3 small guided exercises in ${topic}`, completed: false, priority: 'Medium' },
        ],
        recommendedResources: ['Official Documentation & Guides', 'Structured Beginner Course', 'SkillVerse Study Studio Notes'],
        practicalExercises: [`Summarize core ${topic} concepts in your own notes with 1 practical example`],
        completionCriteria: `Explain the core concepts of ${topic} clearly and complete 3 beginner exercises independently.`,
        expectedOutcomes: `Strong foundational fluency in ${topic}.`,
      },
      {
        phaseNumber: 2,
        title: `Applied ${topic} Skills`,
        duration: 'Weeks 5-10',
        description: `Move from theory to hands-on workflows, real-world techniques, and intermediate problem solving in ${topic}.`,
        learningObjectives: [
          `Apply standard techniques and best practices in ${topic}`,
          `Diagnose and fix common beginner mistakes in ${topic}`,
          `Build a small end-to-end sample project applying ${topic}`,
        ],
        topics: [`Core ${topic} Workflows`, 'Intermediate Techniques', 'Best Practices & Standards', 'Common Pitfalls'],
        tasks: [
          { id: 't2_1', title: `Practice daily intermediate drills focused on ${topic}`, completed: false, priority: 'High' },
          { id: 't2_2', title: `Build 1 guided mini-project applying ${topic}`, completed: false, priority: 'High' },
          { id: 't2_3', title: `Review real-world examples and case studies in ${topic}`, completed: false, priority: 'Medium' },
        ],
        recommendedResources: ['Real-World Case Studies', 'Hands-On Labs', 'Community Practice Sets'],
        practicalExercises: [`Create a mini-project solving a practical ${topic} problem`],
        completionCriteria: `Finish a working ${topic} mini-project following industry best practices.`,
        expectedOutcomes: `Confidence executing standard ${topic} tasks end-to-end.`,
      },
      {
        phaseNumber: 3,
        title: `Real-World ${topic} Projects`,
        duration: 'Weeks 11-16',
        description: `Create portfolio-ready deliverables demonstrating advanced competence and measurable results in ${topic}.`,
        learningObjectives: [
          `Plan and execute an independent project in ${topic}`,
          `Optimize quality, reliability, and documentation of your ${topic} work`,
          `Collect feedback and iterate to production standards`,
        ],
        topics: [`Advanced ${topic} Patterns`, 'Project Planning & Execution', 'Quality Review & Optimization', 'Portfolio Documentation'],
        tasks: [
          { id: 't3_1', title: `Build and publish a flagship portfolio project in ${topic}`, completed: false, priority: 'High' },
          { id: 't3_2', title: `Document your approach, results, and lessons learned`, completed: false, priority: 'High' },
          { id: 't3_3', title: `Get peer/mentor review and apply improvements`, completed: false, priority: 'Medium' },
        ],
        recommendedResources: ['Industry Portfolio Benchmarks', 'Official Advanced Guides', 'SkillVerse Resume & Portfolio'],
        practicalExercises: [`Present your flagship ${topic} project with clear before/after outcomes`],
        completionCriteria: `Published flagship ${topic} project with clear documentation and measurable outcomes.`,
        expectedOutcomes: `Portfolio-grade proof of real-world capability in ${topic}.`,
      },
      {
        phaseNumber: 4,
        title: `Mastery, Interviews & Career Readiness`,
        duration: 'Weeks 17-24',
        description: `Consolidate advanced knowledge, practice ${topic} interviews/assessments, and apply strategically.`,
        learningObjectives: [
          `Master high-frequency interview questions and scenarios in ${topic}`,
          `Tailor your resume and portfolio specifically for ${topic} roles`,
          `Build consistent readiness through mock interviews and timed practice`,
        ],
        topics: [`${topic} Interview Questions`, 'Scenario & Case Studies', 'Resume & Portfolio Tailoring', 'Mock Assessments'],
        tasks: [
          { id: 't4_1', title: `Review top interview questions and scenarios for ${topic}`, completed: false, priority: 'High' },
          { id: 't4_2', title: `Complete 4 mock interviews tailored to ${topic}`, completed: false, priority: 'High' },
          { id: 't4_3', title: `Update resume and start targeted applications for ${topic}`, completed: false, priority: 'High' },
        ],
        recommendedResources: ['SkillVerse AI Interview Room', 'Domain Interview Guides', 'Role-Specific Job Boards'],
        practicalExercises: [`Conduct timed mock sessions answering core ${topic} questions aloud`],
        completionCriteria: `Demonstrate consistent >85% readiness across ${topic} mock sessions and real applications.`,
        expectedOutcomes: `Job-ready confidence and verified portfolio for ${topic}.`,
      },
    ];

    const projectRecommendations = [
      {
        projectName: `${topic} Starter Case Study`,
        difficulty: 'Beginner',
        technologies: [topic, 'Core Tools'],
        description: `Hands-on beginner deliverable applying foundational ${topic} concepts to a clear problem.`,
        featuresToImplement: ['Clear problem statement', 'Core concept application', 'Documented workflow', 'Self-review checklist'],
        learningOutcomes: `Practical fluency with ${topic} fundamentals.`,
        estimatedDuration: '1-2 weeks',
        portfolioValue: `Shows genuine hands-on start in ${topic}`,
      },
      {
        projectName: `Applied ${topic} Workflow Project`,
        difficulty: 'Intermediate',
        technologies: [topic, 'Best Practices'],
        description: `Complete real-world workflow demonstrating standard tools, quality checks, and problem solving in ${topic}.`,
        featuresToImplement: ['End-to-end execution', 'Edge-case handling', 'Quality metrics', 'Clean documentation'],
        learningOutcomes: `Ability to deliver complete ${topic} solutions.`,
        estimatedDuration: '3-4 weeks',
        portfolioValue: `Strong proof of applied skill for ${topic} roles`,
      },
      {
        projectName: `Flagship ${topic} Capstone`,
        difficulty: 'Advanced',
        technologies: [topic, 'Production Standards'],
        description: `Independent capstone project with measurable results, portfolio presentation, and interview talking points.`,
        featuresToImplement: ['Full scope planning', 'Measurable outcome/KPI', 'Peer review iteration', 'Portfolio writeup'],
        learningOutcomes: `Deep real-world mastery of ${topic}.`,
        estimatedDuration: '4-6 weeks',
        portfolioValue: `Top-tier differentiator for ${topic} applications`,
      },
    ];

    const mermaid = sanitizeMermaidSyntax(null, phases, projectRecommendations, topic);
    return {
      careerOverview: {
        careerTitle: topic,
        careerDescription: `Complete, structured roadmap to learn and become job-ready in ${topic} within ${timeline}.`,
        careerSuitabilityExplanation: `Tailored for your background (${edu}, ${exp}) with ${hours} daily study targeting ${targetCompanies}.`,
        currentExperienceLevel: exp,
        targetExperienceLevel: `Job-Ready ${topic}`,
        estimatedPreparationTimeline: timeline,
        keyCareerMilestones: phases.map((p) => p.title),
      },
      careerAssessment: {
        currentKnowledge: `Starting ${topic} from ${exp} level.`,
        existingSkills: (studentProfile.skills || []).map((s) => s.name).slice(0, 5),
        technicalStrengths: ['Commitment to structured learning'],
        knowledgeGaps: [`Core ${topic} fundamentals`, `Applied ${topic} workflows`, `Portfolio proof in ${topic}`],
        areasRequiringImprovement: [`Hands-on practice in ${topic}`],
        skillsNeedingAssessment: [`Real-world problem solving in ${topic}`],
      },
      requiredSkills: [
        { name: `${topic} Fundamentals`, category: 'Core Foundations', importance: 'Critical', targetProficiency: 'Advanced', currentProficiency: 'Beginner', priority: 'P0', prerequisites: 'None', recommendedActivities: `Master core concepts and terminology of ${topic}.` },
        { name: `${topic} Tools & Workflows`, category: 'Practical Execution', importance: 'Critical', targetProficiency: 'Advanced', currentProficiency: 'Beginner', priority: 'P0', prerequisites: 'Fundamentals', recommendedActivities: `Practice daily using standard tools for ${topic}.` },
        { name: `Applied ${topic} Problem Solving`, category: 'Real-World Application', importance: 'High', targetProficiency: 'Intermediate', currentProficiency: 'Beginner', priority: 'P1', prerequisites: 'Core Workflows', recommendedActivities: `Complete case studies and guided mini-projects in ${topic}.` },
        { name: `${topic} Quality & Best Practices`, category: 'Professional Standards', importance: 'High', targetProficiency: 'Intermediate', currentProficiency: 'Novice', priority: 'P1', prerequisites: 'Applied Practice', recommendedActivities: `Review real examples and apply industry checklists.` },
        { name: `${topic} Portfolio & Communication`, category: 'Career Readiness', importance: 'Critical', targetProficiency: 'Advanced', currentProficiency: 'Beginner', priority: 'P0', prerequisites: 'Projects', recommendedActivities: `Publish clear writeups and practice explaining your ${topic} work.` },
      ],
      learningRoadmap: phases,
      projectRecommendations,
      dsaPreparation: {
        importantTopics: [`${topic} Core Concepts`, 'Structured Problem Solving', 'Real-World Scenarios', 'Case Study Analysis'],
        recommendedOrder: 'Fundamentals ➔ Guided Practice ➔ Independent Projects ➔ Scenarios',
        dailyPracticeTarget: `60-90 minutes focused daily practice on ${topic}`,
        difficultyProgression: '40% Foundational, 45% Applied, 15% Advanced',
        codingPlatformRecommendations: ['SkillVerse Study Studio', 'Domain-Specific Practice Labs'],
        interviewPrepFocus: `Explain your ${topic} reasoning, trade-offs, and project outcomes clearly.`,
      },
      interviewPreparation: {
        technicalSubjects: [`${topic} Fundamentals`, `Applied ${topic} Workflows`, 'Case Studies & Scenarios', 'Project Deep-Dive'],
        frequentlyAssessedConcepts: [`Core principles of ${topic}`, 'Common challenges and trade-offs', 'Real-world project impact'],
        companySpecificGuidance: `Align your ${topic} examples and portfolio directly with ${targetCompanies}.`,
        behavioralPreparation: 'Prepare 5 STAR stories covering problem solving, ownership, collaboration, handling setbacks, and measurable impact.',
        mockInterviewRecommendations: `Complete 2 AI mock interviews per week focused on ${topic}.`,
      },
      careerMilestones: phases.map((p, i) => ({
        id: `m${i + 1}`,
        title: `${p.title}: Complete Gate Deliverable`,
        targetWeeks: p.duration,
        completed: false,
      })),
      dailyWeeklyPlan: {
        dailySchedule: [
          { timeSlot: 'First 60 mins', activity: `Core ${topic} Concept Study`, focus: 'Deep understanding' },
          { timeSlot: 'Next 90 mins', activity: `Hands-On ${topic} Practice / Project`, focus: 'Portfolio deliverables' },
          { timeSlot: 'Final 30 mins', activity: 'Revision, Notes & Summary', focus: 'Retention and tracking' },
        ],
        weeklyGoals: phases[0].tasks.map((t) => t.title),
        practiceTimeAllocation: '35% Fundamentals, 50% Hands-On Practice, 15% Review & Mock Prep',
      },
      mermaidRoadmap: mermaid,
    };
  }

  const phases = [
    {
      phaseNumber: 1,
      title: 'Programming Fundamentals & Algorithmic Core',
      duration: 'Weeks 1-4',
      description: `Solidify core programming principles, data structures, and algorithmic complexity using ${lang}.`,
      learningObjectives: [
        'Master memory models, data types, operators, and control structures',
        'Analyze Big-O time and space complexity with dry runs',
        'Solve 50+ foundational LeetCode problems (Arrays, Strings, Hash Maps)',
      ],
      topics: ['Variables & Memory', 'Recursion & Stack Frames', 'Two Pointers', 'Sliding Window', 'Hash Tables'],
      tasks: [
        { id: 't1_1', title: 'Complete Language Syntax & Modern Idioms', completed: false, priority: 'High' },
        { id: 't1_2', title: 'Solve 20 Easy + 10 Medium Array Problems', completed: false, priority: 'High' },
        { id: 't1_3', title: 'Implement Custom Linked List and Hash Map from scratch', completed: false, priority: 'Medium' },
      ],
      recommendedResources: ['SkillVerse DSA Hub', 'Official Language Docs', 'NeetCode Core Sheet'],
      practicalExercises: ['Build a CLI memory-cache simulator', 'Implement binary search variants'],
      completionCriteria: 'Able to solve medium array and string problems within 25 minutes.',
      expectedOutcomes: 'Solid algorithmic intuition and strong syntax fluency.',
    },
    {
      phaseNumber: 2,
      title: 'Core Architecture, APIs & Data Layer',
      duration: 'Weeks 5-10',
      description: `Build production-grade REST APIs, relational/NoSQL databases, and authentication for ${goal}.`,
      learningObjectives: [
        'Design modular RESTful API endpoints with validation and error handling',
        'Model normalized database schemas with index optimization',
        'Implement stateless JWT auth and role-based access control (RBAC)',
      ],
      topics: ['HTTP & REST Standards', 'Database Indexing & ACID', 'Authentication & JWT', 'Middleware & Logging'],
      tasks: [
        { id: 't2_1', title: 'Build and deploy a secure CRUD API with JWT Auth', completed: false, priority: 'High' },
        { id: 't2_2', title: 'Design database schema with foreign keys and composite indexes', completed: false, priority: 'High' },
        { id: 't2_3', title: 'Integrate Redis caching for high-read endpoints', completed: false, priority: 'Medium' },
      ],
      recommendedResources: ['Prisma/SQL Documentation', 'Express/FastAPI Guides', 'Postman API Testing'],
      practicalExercises: ['Build an e-commerce inventory API with transaction rollbacks'],
      completionCriteria: 'API passes automated test suites with <100ms response times.',
      expectedOutcomes: 'Deep understanding of backend pipelines and data persistence.',
    },
    {
      phaseNumber: 3,
      title: 'Full-Stack Integration & Production Deployment',
      duration: 'Weeks 11-16',
      description: 'Integrate dynamic client interfaces, responsive state management, and cloud containerization.',
      learningObjectives: [
        'Connect reactive UI components with global state and server caching',
        'Containerize multi-container applications using Docker',
        'Set up automated GitHub Actions CI/CD workflows',
      ],
      topics: ['React / Modern Frontend', 'State Stores (Zustand/Redux)', 'Docker & Containers', 'CI/CD Pipelines'],
      tasks: [
        { id: 't3_1', title: 'Build responsive web interface with clean UX and dark/light themes', completed: false, priority: 'High' },
        { id: 't3_2', title: 'Write Dockerfile and docker-compose.yml for web + api + database', completed: false, priority: 'High' },
        { id: 't3_3', title: 'Configure GitHub Actions pipeline for build, test, and linting', completed: false, priority: 'Medium' },
      ],
      recommendedResources: ['Docker Documentation', 'Tailwind CSS Docs', 'GitHub Actions Guide'],
      practicalExercises: ['Deploy full-stack project live with custom domain and HTTPS'],
      completionCriteria: 'Working production deployment with automated CI/CD on every push.',
      expectedOutcomes: 'Portfolio-ready full-stack application operating in cloud production.',
    },
    {
      phaseNumber: 4,
      title: 'System Design, DSA Mastery & Placement Interviews',
      duration: 'Weeks 17-24',
      description: `Target high-frequency technical interview questions, system design trade-offs, and STAR behavioral stories.`,
      learningObjectives: [
        'Master Trees, Graphs, Dynamic Programming, and Greedy algorithms',
        'Design distributed architectures for URL shorteners, news feeds, and chat services',
        'Complete 10+ AI Mock Interviews on SkillVerse with >85% readiness',
      ],
      topics: ['Graphs & BFS/DFS', 'Dynamic Programming', 'Distributed Caching & Sharding', 'STAR Behavioral'],
      tasks: [
        { id: 't4_1', title: 'Complete Top 75 LeetCode / Blind 75 questions', completed: false, priority: 'High' },
        { id: 't4_2', title: 'Study 5 classic System Design case studies', completed: false, priority: 'High' },
        { id: 't4_3', title: 'Simulate 5 AI Mock Interviews on SkillVerse', completed: false, priority: 'High' },
        { id: 't4_4', title: 'Tailor ATS-compliant resume and publish portfolio', completed: false, priority: 'High' },
      ],
      recommendedResources: ['SkillVerse AI Interview Room', 'Designing Data-Intensive Applications', 'Blind 75 Sheet'],
      practicalExercises: ['Conduct peer or AI mock interviews focusing on live coding communication'],
      completionCriteria: 'Consistent performance solving medium DSA problems in <25 minutes.',
      expectedOutcomes: 'Total interview readiness and confidence for campus or off-campus recruitment.',
    },
  ];

  const projectRecommendations = [
    {
      projectName: 'Developer Portfolio & Career Showcase',
      difficulty: 'Beginner',
      technologies: ['React/Next.js', 'Tailwind CSS', 'Vercel Deployment'],
      description: 'Modern, responsive portfolio highlighting verified badges, live project links, and resume download.',
      featuresToImplement: ['Dual light/dark theme', 'Interactive project cards', 'Contact form integration', 'Lighthouse 95+ performance optimization'],
      learningOutcomes: 'Responsive CSS, component architecture, and web performance.',
      estimatedDuration: '1-2 weeks',
      portfolioValue: 'High for initial recruiter impressions',
    },
    {
      projectName: 'Scalable E-Commerce / SaaS API Platform',
      difficulty: 'Intermediate',
      technologies: ['Node.js/FastAPI', 'PostgreSQL', 'Redis', 'Docker'],
      description: 'Production-ready backend with authentication, rate-limiting, payment mock, and caching.',
      featuresToImplement: ['JWT Auth + RBAC', 'Database transactions & composite indexing', 'Redis cache invalidation pipeline', 'Stripe mock webhook integration'],
      learningOutcomes: 'Robust backend development, data integrity, and API security.',
      estimatedDuration: '3-4 weeks',
      portfolioValue: 'Essential core backend proof of competence',
    },
    {
      projectName: 'Real-Time Collaborative Application',
      difficulty: 'Advanced',
      technologies: ['WebSocket / WebRTC', 'React', 'Node.js / Go', 'PostgreSQL', 'Docker'],
      description: 'Multiplayer collaborative canvas or chat application with real-time state synchronization.',
      featuresToImplement: ['Bi-directional WebSocket messaging', 'Presence indicators & heartbeat', 'Operational transformation / conflict resolution', 'Message persistence with message brokers'],
      learningOutcomes: 'Event-driven systems, network concurrency, and socket state.',
      estimatedDuration: '4-6 weeks',
      portfolioValue: 'Top-tier portfolio differentiator for Tier-1 placements',
    },
  ];

  const mermaid = sanitizeMermaidSyntax(null, phases, projectRecommendations, goal);

  return {
    careerOverview: {
      careerTitle: goal,
      careerDescription: `Comprehensive, structured trajectory to master ${goal} within ${timeline}, balancing hands-on software development, system architecture, and placement interview benchmarks.`,
      careerSuitabilityExplanation: `Based on your background (${edu}, ${exp}) and desired commitment (${hours}), this strategy optimizes for high-yield practical competencies demanded by ${targetCompanies}.`,
      currentExperienceLevel: exp,
      targetExperienceLevel: 'Production Engineer (SDE-1)',
      estimatedPreparationTimeline: timeline,
      keyCareerMilestones: [
        'Complete Core Programming & 50 DSA Problems',
        'Ship Production API with JWT Auth & Database Indexing',
        'Deploy Full-Stack Portfolio Project with Docker CI/CD',
        'Achieve >85% in SkillVerse AI Mock Technical Interviews',
        'Begin Target Placements & Referrals',
      ],
    },
    careerAssessment: {
      currentKnowledge: 'Foundational programming concepts and interest in modern development workflows.',
      existingSkills: ['Problem Solving', 'Basic Programming Syntax', 'Computer Science Fundamentals'],
      technicalStrengths: ['Commitment to structured learning', 'Analytical reasoning'],
      knowledgeGaps: ['Distributed system trade-offs', 'Database optimization & caching', 'Advanced algorithmic paradigms (DP, Graphs)'],
      areasRequiringImprovement: ['Live coding communication during interviews', 'Containerized cloud deployments'],
      skillsNeedingAssessment: ['Complex concurrency handling', 'Production debugging and telemetry'],
    },
    requiredSkills: [
      { name: 'Core Programming & Data Structures', category: 'Programming fundamentals', importance: 'Critical', targetProficiency: 'Advanced', currentProficiency: 'Intermediate', priority: 'P0', prerequisites: 'None', recommendedActivities: 'Solve daily DSA problems on SkillVerse practice hub.' },
      { name: 'API Development & Architecture', category: 'Backend Development', importance: 'High', targetProficiency: 'Advanced', currentProficiency: 'Beginner', priority: 'P0', prerequisites: 'Core Syntax', recommendedActivities: 'Build REST APIs with validation and error handling.' },
      { name: 'Relational & NoSQL Databases', category: 'Database knowledge', importance: 'High', targetProficiency: 'Intermediate', currentProficiency: 'Beginner', priority: 'P1', prerequisites: 'Data modeling', recommendedActivities: 'Practice SQL joins, indexing, and Redis caching.' },
      { name: 'Modern Frontend & State Stores', category: 'Frontend Development', importance: 'Medium', targetProficiency: 'Intermediate', currentProficiency: 'Beginner', priority: 'P1', prerequisites: 'JavaScript/DOM', recommendedActivities: 'Build component hierarchies with clean UI state.' },
      { name: 'Docker & CI/CD Deployment', category: 'Tools and platforms', importance: 'Medium', targetProficiency: 'Working Knowledge', currentProficiency: 'Novice', priority: 'P2', prerequisites: 'Linux basics', recommendedActivities: 'Containerize projects and write GitHub Actions workflows.' },
      { name: 'System Design & Scalability', category: 'Problem-solving abilities', importance: 'High', targetProficiency: 'Intermediate', currentProficiency: 'Novice', priority: 'P1', prerequisites: 'APIs & Databases', recommendedActivities: 'Analyze URL shorteners, rate limiters, and cache patterns.' },
      { name: 'Technical Interview Communication', category: 'Interview preparation', importance: 'Critical', targetProficiency: 'Advanced', currentProficiency: 'Intermediate', priority: 'P0', prerequisites: 'Core Projects', recommendedActivities: 'Complete weekly AI Mock Interviews with real-time feedback.' },
    ],
    learningRoadmap: phases,
    projectRecommendations,
    dsaPreparation: {
      importantTopics: ['Arrays & Hashing', 'Two Pointers', 'Sliding Window', 'Stack & Queue', 'Binary Trees', 'Graphs (BFS/DFS)', 'Dynamic Programming'],
      recommendedOrder: 'Linear Structures ➔ Two Pointers ➔ Trees ➔ Graphs ➔ Dynamic Programming',
      dailyPracticeTarget: '2-3 problems daily (1 Easy + 1-2 Medium)',
      difficultyProgression: '30% Easy, 60% Medium, 10% Hard',
      codingPlatformRecommendations: ['SkillVerse DSA Practice', 'LeetCode Top 100', 'NeetCode 150'],
      interviewPrepFocus: 'Explain your approach aloud, state Big-O complexity upfront, and write clean variable names.',
    },
    interviewPreparation: {
      technicalSubjects: ['Data Structures & Algorithms', 'Operating Systems (Processes, Threads, Deadlocks)', 'DBMS (ACID, Indexing, Normalization)', 'Computer Networks (TCP/IP, HTTP/HTTPS, DNS)', 'System Design'],
      frequentlyAssessedConcepts: ['Hash map collision handling', 'Concurrency & race conditions', 'Database index B-Trees', 'REST vs GraphQL trade-offs'],
      companySpecificGuidance: targetCompanies ? `Focus on foundational coding speed, clean edge-case testing, and STAR behavioral answers aligned with ${targetCompanies}.` : 'Focus on clean modular code and problem-solving explanation.',
      behavioralPreparation: 'Prepare 5 STAR stories: technical challenge overcome, conflict resolution, ownership under deadline, failure and learning, and leadership.',
      mockInterviewRecommendations: 'Practice at least 2 full AI mock interviews per week on SkillVerse.',
    },
    careerMilestones: [
      { id: 'm1', title: 'Algorithmic Foundation: 50 Problems Solved', targetWeeks: 'Week 4', completed: false },
      { id: 'm2', title: 'Backend & Data: Secure REST API Shipped', targetWeeks: 'Week 8', completed: false },
      { id: 'm3', title: 'Full-Stack Integration: 2 Production Projects Live', targetWeeks: 'Week 14', completed: false },
      { id: 'm4', title: 'Interview Readiness: 5 AI Mock Interviews Completed', targetWeeks: 'Week 18', completed: false },
      { id: 'm5', title: 'Placement Sprints: Resume & Direct Applications', targetWeeks: 'Week 22', completed: false },
    ],
    dailyWeeklyPlan: {
      dailySchedule: [
        { timeSlot: 'First 60 mins', activity: 'DSA Problem Solving & Complexity Analysis', focus: 'Algorithmic muscle memory' },
        { timeSlot: 'Next 90 mins', activity: 'Core Technology Study & Milestone Building', focus: 'Frameworks, APIs, and project features' },
        { timeSlot: 'Final 30 mins', activity: 'Revision, Code Documentation & Review', focus: 'Consolidation and Git commits' },
      ],
      weeklyGoals: [
        'Solve 12-15 coding problems per week',
        'Commit code daily to GitHub',
        'Review one core CS fundamentals topic weekly (OS, Networks, or DBMS)',
        'Complete 1 weekly AI mock interview session',
      ],
      practiceTimeAllocation: '40% DSA & Problem Solving, 45% Project Development, 15% Theory & Mock Interviews',
    },
    mermaidRoadmap: mermaid,
  };
};

/**
 * Groq AI Career Advisor Service
 * Connects securely to Groq API (llama-3.3-70b-versatile) with graceful fallback
 */
export const generateAICareerPlan = async ({ prompt, preferences = {}, studentProfile = {} }) => {
  const groqKey = env.GROQ_API_KEY;
  const groqModel = env.GROQ_MODEL || 'llama-3.3-70b-versatile';
  const groqBaseUrl = env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1';

  const userContext = `
Student Career Ambition Prompt: "${prompt}"
Optional Career Preferences:
- Current Education: ${preferences.education || 'Not specified'}
- Current Experience Level: ${preferences.experienceLevel || 'Beginner / Student'}
- Target Job Role: ${preferences.targetRole || 'Not specified'}
- Target Companies: ${preferences.targetCompanies || 'Product-based technology companies'}
- Available Daily Hours: ${preferences.dailyHours || '2-4 hours/day'}
- Desired Timeline: ${preferences.timeline || '6 months'}
- Preferred Language: ${preferences.preferredLanguage || 'JavaScript/TypeScript, Python, Java'}
- Learning Preferences: ${preferences.learningStyle || 'Hands-on projects and problem solving'}

Student Profile Context:
- Degree: ${studentProfile.education?.degree || 'Computer Science / Engineering'}
- Existing Skills: ${(studentProfile.skills || []).map(s => s.name).join(', ') || 'Core Programming Fundamentals'}
`;

  const systemPrompt = `You are the Principal AI Career Advisor and Technical Architect at SkillVerse AI.
Your objective is to generate an authentic, realistic, deeply detailed, milestone-driven technical career development plan tailored to the student's exact goal.

STRICT IN-DEPTH GENERATION RULES:
1. Provide DEEP, EXHAUSTIVE, ACTIONABLE technical detail. Avoid generic or superficial bullet points.
2. In "requiredSkills", provide at least 8 to 12 distinct skills categorized across Programming Fundamentals, Backend Engineering, Frontend/UI, Cloud/DevOps, Database, and System Design. Specify exact priority (P0: Mandatory, P1: Core, P2: Competitive Edge), target proficiency (e.g. Advanced, Production-Ready), current proficiency, prerequisites, and specific hands-on learning activities.
3. In "learningRoadmap", generate 4 to 6 comprehensive, sequential phases. Each phase MUST contain:
   - Realistic duration (e.g. "Weeks 1-4", "Weeks 5-10")
   - At least 3-4 concrete learning objectives
   - 4-6 granular technical topics
   - 4-6 actionable checklist tasks with unique IDs (e.g. "t1_1"), titles, and priorities
   - Recommended high-quality learning resources
   - Practical exercises / mini-builds
   - Precise completion criteria and expected outcomes
4. In "projectRecommendations", provide at least 3 to 4 production-grade projects spanning Beginner, Intermediate, and Advanced/Capstone levels. For every project include:
   - Descriptive project name
   - Comprehensive architectural description
   - Modern technology stack list
   - 4-6 specific features/deliverables to implement
   - Key learning outcomes and recruiter portfolio value
5. In "dsaPreparation", provide an ordered sequence of algorithmic domains (Linear, Two Pointers, Trees, Graphs, DP), daily problem-solving quotas, platform recommendations, and technical interview guidance.
6. In "interviewPreparation", provide core CS fundamentals topics (OS, DBMS, Computer Networks, System Design), frequently assessed deep-dive concepts, target company benchmarks, and 4-6 behavioral STAR question prompts.
7. Build a coherent learningRoadmap for the requested role, starting skills and available time. Use short distinct phase names and non-overlapping week ranges matching the timeline. Each phase should turn a skill into a concrete artifact that the next phase uses. State a specific observable test for completionCriteria. Write concise action-first tasks, with unique IDs and completed false. End with a realistic demonstration of the user's goal. Avoid generic study advice.
   In mermaidRoadmap use flowchart LR. Include every phase in order with one short quoted node label per phase and a brief deliverable. Use simple ASCII node IDs and no HTML, styling or subgraphs. Keep it consistent with learningRoadmap.
8. Return ONLY valid JSON with no markdown wrapping or conversational commentary.

OUTPUT JSON SCHEMA:
{
  "careerOverview": {
    "careerTitle": "string",
    "careerDescription": "string",
    "careerSuitabilityExplanation": "string",
    "currentExperienceLevel": "string",
    "targetExperienceLevel": "string",
    "estimatedPreparationTimeline": "string",
    "keyCareerMilestones": ["string"]
  },
  "careerAssessment": {
    "currentKnowledge": "string",
    "existingSkills": ["string"],
    "technicalStrengths": ["string"],
    "knowledgeGaps": ["string"],
    "areasRequiringImprovement": ["string"],
    "skillsNeedingAssessment": ["string"]
  },
  "requiredSkills": [
    {
      "name": "string",
      "category": "string",
      "importance": "Critical" | "High" | "Medium",
      "targetProficiency": "string",
      "currentProficiency": "string",
      "priority": "P0" | "P1" | "P2",
      "prerequisites": "string",
      "recommendedActivities": "string"
    }
  ],
  "learningRoadmap": [
    {
      "phaseNumber": 1,
      "title": "string",
      "duration": "string",
      "description": "string",
      "learningObjectives": ["string"],
      "topics": ["string"],
      "tasks": [
        { "id": "string", "title": "string", "completed": false, "priority": "High" | "Medium" | "Low" }
      ],
      "recommendedResources": ["string"],
      "practicalExercises": ["string"],
      "completionCriteria": "string",
      "expectedOutcomes": "string"
    }
  ],
  "projectRecommendations": [
    {
      "projectName": "string",
      "difficulty": "Beginner" | "Intermediate" | "Advanced",
      "technologies": ["string"],
      "description": "string",
      "featuresToImplement": ["string"],
      "learningOutcomes": "string",
      "estimatedDuration": "string",
      "portfolioValue": "string"
    }
  ],
  "dsaPreparation": {
    "importantTopics": ["string"],
    "recommendedOrder": "string",
    "dailyPracticeTarget": "string",
    "difficultyProgression": "string",
    "codingPlatformRecommendations": ["string"],
    "interviewPrepFocus": "string"
  },
  "interviewPreparation": {
    "technicalSubjects": ["string"],
    "frequentlyAssessedConcepts": ["string"],
    "companySpecificGuidance": "string",
    "behavioralPreparation": "string",
    "mockInterviewRecommendations": "string"
  },
  "careerMilestones": [
    { "id": "string", "title": "string", "targetWeeks": "string", "completed": false }
  ],
  "dailyWeeklyPlan": {
    "dailySchedule": [
      { "timeSlot": "string", "activity": "string", "focus": "string" }
    ],
    "weeklyGoals": ["string"],
    "practiceTimeAllocation": "string"
  },
  "mermaidRoadmap": "flowchart TD\\n..."
}`;

  // 1. Try Groq API with candidate model chain
  if (groqKey && groqKey.startsWith('gsk_') && Date.now() >= groqAuthCooldownUntil) {
    const candidateModels = [
      groqModel,
      'openai/gpt-oss-120b',
      'qwen/qwen3.8-27b',
    ].filter(Boolean);
    const uniqueModels = [...new Set(candidateModels)];

    for (const currentModel of uniqueModels) {
      try {
        logger.info({ model: currentModel }, 'Calling Groq API for AI Career Plan Generation...');
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 35000); // 35s timeout

        const response = await fetch(`${groqBaseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${groqKey}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: currentModel,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userContext },
            ],
            response_format: { type: 'json_object' },
            temperature: 0.3,
            max_tokens: 8192,
          }),
        });
        clearTimeout(timeout);

        if (response.ok) {
          const data = await response.json();
          const content = data?.choices?.[0]?.message?.content;
          if (content) {
            const parsed = JSON.parse(content);
            if (parsed.careerOverview && parsed.learningRoadmap) {
              // Sanitize and elevate Mermaid code
              parsed.mermaidRoadmap = sanitizeMermaidSyntax(
                parsed.mermaidRoadmap,
                parsed.learningRoadmap,
                parsed.projectRecommendations,
                parsed.careerOverview?.careerTitle || prompt
              );
              logger.info({ model: currentModel }, 'Groq API successfully generated and validated career plan.');
              return {
                provider: `groq-${currentModel}`,
                plan: parsed,
              };
            }
          }
        } else {
          const errText = await response.text();
          logger.warn({ model: currentModel, status: response.status, errText }, 'Groq model attempt returned error status, trying next candidate');
          if (response.status === 401 || response.status === 403) {
            groqAuthCooldownUntil = Date.now() + 30 * 60 * 1000;
            break; // Invalid API key won't succeed on another model — skip straight to Gemini/domain fallback
          }
        }
      } catch (groqErr) {
        logger.warn({ model: currentModel, err: groqErr.message }, 'Groq model call failed or timed out, trying next candidate');
      }
    }
  }

  // 2. Try Gemini API as secondary fallback (with strict JSON responseMimeType for ANY topic)
  try {
    const geminiRes = await geminiRAGService.generateWithGeminiOrFallback({
      systemPrompt,
      userPrompt: userContext,
      temperature: 0.3,
      responseMimeType: 'application/json',
    });
    if (geminiRes?.text) {
      const jsonMatch = geminiRes.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.careerOverview && parsed.learningRoadmap) {
          parsed.mermaidRoadmap = sanitizeMermaidSyntax(
            parsed.mermaidRoadmap,
            parsed.learningRoadmap,
            parsed.projectRecommendations,
            parsed.careerOverview?.careerTitle || prompt
          );
          return {
            provider: geminiRes.provider || 'gemini-1.5-flash',
            plan: parsed,
          };
        }
      }
    }
  } catch (geminiErr) {
    logger.warn({ err: geminiErr.message }, 'Gemini fallback notice');
  }

  // 3. High-Quality Deterministic Grounded Fallback
  logger.info('Using high-quality deterministic career plan synthesizer.');
  const deterministicPlan = generateDeterministicCareerPlan({ prompt, preferences, studentProfile });
  return {
    provider: 'deterministic-knowledge-engine',
    plan: deterministicPlan,
  };
};

export default {
  generateAICareerPlan,
  sanitizeMermaidSyntax,
  generateDeterministicCareerPlan,
};
