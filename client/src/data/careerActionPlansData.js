/**
 * SkillVerse AI — Structured Career Action Plans
 *
 * Detailed milestone blueprints with actionable tasks, priorities, durations,
 * and curated learning resources for target technical career paths.
 */

export const DEFAULT_CAREER_ACTION_PLANS = {
  'full-stack-developer': [
    {
      id: 'fsd-m1',
      title: 'Strengthen Modern JavaScript & Core Fundamentals',
      description: 'Solidify asynchronous programming, Event Loop mechanics, prototype chains, closures, and ES6+ features required for modern full-stack architectures.',
      relatedSkills: ['JavaScript', 'ES6+', 'TypeScript', 'Web APIs'],
      priority: 'High',
      estimatedDuration: '2 - 3 Weeks',
      status: 'In Progress',
      resources: [
        { title: 'MDN Web Docs: Modern JavaScript Handbook', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript', type: 'Documentation' },
        { title: 'JavaScript.info: Advanced Working with Functions', url: 'https://javascript.info/', type: 'Tutorial' },
        { title: 'SkillVerse JS Benchmark Assessment', url: '/app/learning/skill-assessments', type: 'Assessment' },
      ],
      tasks: [
        { id: 'fsd-t1-1', title: 'Deep-dive into Event Loop, Microtasks (Promises) vs Macrotasks (setTimeout)', completed: true },
        { id: 'fsd-t1-2', title: 'Implement custom polyfills for Array methods, Promise.all, and debounce/throttle', completed: true },
        { id: 'fsd-t1-3', title: 'Master Lexical Scoping, Closures, and Memory Leak prevention patterns', completed: false },
        { id: 'fsd-t1-4', title: 'Transition key JavaScript utilities to strict TypeScript with interfaces & generics', completed: false },
      ],
    },
    {
      id: 'fsd-m2',
      title: 'Master React & Client-Side Architecture',
      description: 'Design composable component hierarchies, custom hooks, performant state stores, and client-side caching strategies.',
      relatedSkills: ['React', 'TypeScript', 'Zustand / Redux', 'Tailwind CSS'],
      priority: 'High',
      estimatedDuration: '3 Weeks',
      status: 'In Progress',
      resources: [
        { title: 'React.dev Official Documentation & Learn Guides', url: 'https://react.dev/', type: 'Documentation' },
        { title: 'Zustand State Management Patterns', url: 'https://zustand-demo.pmnd.rs/', type: 'Guide' },
        { title: 'SkillVerse Frontend Diagnostic', url: '/app/learning/skill-assessments', type: 'Assessment' },
      ],
      tasks: [
        { id: 'fsd-t2-1', title: 'Build custom hooks for API polling, local storage sync, and window resizing', completed: true },
        { id: 'fsd-t2-2', title: 'Optimize re-renders using useMemo, useCallback, and React.memo diagnostics', completed: false },
        { id: 'fsd-t2-3', title: 'Implement global client state with Zustand or Redux Toolkit with persistent middleware', completed: false },
        { id: 'fsd-t2-4', title: 'Configure client routing with nested layouts and protected route guards', completed: false },
      ],
    },
    {
      id: 'fsd-m3',
      title: 'Learn Node.js, Express & RESTful API Engineering',
      description: 'Engineer production-grade backend servers with modular routers, middleware pipelines, JWT auth, and centralized error handling.',
      relatedSkills: ['Node.js', 'Express', 'REST APIs', 'JWT Auth'],
      priority: 'High',
      estimatedDuration: '3 Weeks',
      status: 'In Progress',
      resources: [
        { title: 'Node.js Production Best Practices Guide', url: 'https://github.com/goldbergyoni/nodebestpractices', type: 'Best Practices' },
        { title: 'Express.js Routing & Middleware Guide', url: 'https://expressjs.com/', type: 'Documentation' },
        { title: 'OWASP Node.js Security Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/', type: 'Security' },
      ],
      tasks: [
        { id: 'fsd-t3-1', title: 'Structure modular layered MVC/Clean Architecture controllers and service layers', completed: true },
        { id: 'fsd-t3-2', title: 'Implement secure JWT authentication with HTTP-only cookies and refresh token rotation', completed: true },
        { id: 'fsd-t3-3', title: 'Add schema validation middleware using Zod or Joi with structured error payloads', completed: false },
        { id: 'fsd-t3-4', title: 'Implement rate limiting and helmet security headers for public endpoints', completed: false },
      ],
    },
    {
      id: 'fsd-m4',
      title: 'Understand Relational & NoSQL Databases',
      description: 'Master SQL indexing, query execution plans, ACID transactions in PostgreSQL, and high-speed document caching in MongoDB/Redis.',
      relatedSkills: ['SQL', 'PostgreSQL', 'MongoDB', 'Redis', 'ORM / Prisma'],
      priority: 'High',
      estimatedDuration: '2 - 3 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'Use The Index, Luke (SQL Indexing Mastery)', url: 'https://use-the-index-luke.com/', type: 'Guide' },
        { title: 'Prisma Schema & Relational Modeling', url: 'https://www.prisma.io/docs', type: 'Documentation' },
        { title: 'Redis University: In-Memory Caching', url: 'https://university.redis.com/', type: 'Course' },
      ],
      tasks: [
        { id: 'fsd-t4-1', title: 'Design 3NF normalized database schema for an e-commerce / SaaS order system', completed: false },
        { id: 'fsd-t4-2', title: 'Benchmark SQL query execution plans (EXPLAIN ANALYZE) before & after B-tree indexes', completed: false },
        { id: 'fsd-t4-3', title: 'Integrate Redis as a cache layer with TTL and LRU eviction policies', completed: false },
        { id: 'fsd-t4-4', title: 'Handle database migrations safely in development and CI environments', completed: false },
      ],
    },
    {
      id: 'fsd-m5',
      title: 'Build Full-Stack Production Projects',
      description: 'Architect and deploy non-trivial, multi-tier web applications featuring real-time WebSockets, cloud storage, and background processing.',
      relatedSkills: ['Full-Stack', 'Docker', 'WebSockets', 'Cloud Deployment'],
      priority: 'High',
      estimatedDuration: '4 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'Docker for Full-Stack Developers Guide', url: 'https://docs.docker.com/get-started/', type: 'Documentation' },
        { title: 'SkillVerse Project Workspace Specs', url: '/app/career/projects', type: 'SkillVerse Module' },
      ],
      tasks: [
        { id: 'fsd-t5-1', title: 'Build and deploy a full-stack SaaS platform with auth, Stripe/Razorpay webhooks, and dashboard', completed: false },
        { id: 'fsd-t5-2', title: 'Containerize backend and database services using Docker and docker-compose.yml', completed: false },
        { id: 'fsd-t5-3', title: 'Deploy frontend on Vercel and backend services on Render / AWS EC2 with environment secrets', completed: false },
        { id: 'fsd-t5-4', title: 'Set up automated GitHub Actions workflow to run unit and integration tests on push', completed: false },
      ],
    },
    {
      id: 'fsd-m6',
      title: 'Improve DSA & Algorithmic Problem Solving',
      description: 'Practice fundamental data structures and algorithmic paradigms to clear campus and off-campus technical coding rounds.',
      relatedSkills: ['Data Structures', 'Algorithms', 'C++ / Java / Python', 'Problem Solving'],
      priority: 'High',
      estimatedDuration: '4 - 6 Weeks (Concurrent)',
      status: 'In Progress',
      resources: [
        { title: 'SkillVerse DSA Coding Platform (Curated Sheet)', url: '/app/learning/dsa-platform', type: 'SkillVerse Module' },
        { title: 'NeetCode 150 Problem Roadmap', url: 'https://neetcode.io/roadmap', type: 'Roadmap' },
        { title: 'Striver A2Z DSA Placement Sheet', url: 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/', type: 'Sheet' },
      ],
      tasks: [
        { id: 'fsd-t6-1', title: 'Solve 40+ problems on Arrays, Two Pointers, and Sliding Window techniques', completed: true },
        { id: 'fsd-t6-2', title: 'Master Binary Trees, BSTs, and Tree Traversals (BFS & DFS recursion)', completed: true },
        { id: 'fsd-t6-3', title: 'Solve 25+ Graph problems (BFS/DFS, Topological Sort, Dijkstra, Disjoint Set)', completed: false },
        { id: 'fsd-t6-4', title: 'Practice 1-D and 2-D Dynamic Programming patterns (Knapsack, LCS, Grid paths)', completed: false },
      ],
    },
    {
      id: 'fsd-m7',
      title: 'Prepare for Technical & System Design Interviews',
      description: 'Master Low-Level Design (OOP & Design Patterns) and High-Level System Design (load balancing, caching, databases, CDN).',
      relatedSkills: ['System Design', 'OOP', 'LLD', 'Mock Interviews'],
      priority: 'Medium',
      estimatedDuration: '3 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'SkillVerse AI Mock Interview Arena', url: '/app/career/mock-interviews', type: 'SkillVerse Module' },
        { title: 'System Design Primer (Donne Martin)', url: 'https://github.com/donnemartin/system-design-primer', type: 'Guide' },
        { title: 'Refactoring Guru: Design Patterns in Depth', url: 'https://refactoring.guru/design-patterns', type: 'Guide' },
      ],
      tasks: [
        { id: 'fsd-t7-1', title: 'Complete 3 AI Mock Technical Interviews on SkillVerse with instant feedback', completed: false },
        { id: 'fsd-t7-2', title: 'Design a URL Shortener (TinyURL) with hash collision resolution and database sharding', completed: false },
        { id: 'fsd-t7-3', title: 'Design a Real-Time Chat System (WhatsApp/Slack) handling WebSockets and pub/sub', completed: false },
        { id: 'fsd-t7-4', title: 'Prepare 5 STAR format behavioral stories highlighting technical leadership and conflict resolution', completed: false },
      ],
    },
    {
      id: 'fsd-m8',
      title: 'Improve Resume & Professional Portfolio',
      description: 'Produce an ATS-verified 1-page resume, polish GitHub repository READMEs, and showcase live production demos.',
      relatedSkills: ['ATS Resume', 'Technical Writing', 'GitHub Portfolio', 'LinkedIn'],
      priority: 'High',
      estimatedDuration: '1 - 2 Weeks',
      status: 'In Progress',
      resources: [
        { title: 'SkillVerse AI Resume Builder (ATS Heuristics & PDF)', url: '/app/career/resume-builder', type: 'SkillVerse Module' },
        { title: 'Tech Interview Handbook Resume Checklist', url: 'https://www.techinterviewhandbook.org/resume/', type: 'Checklist' },
      ],
      tasks: [
        { id: 'fsd-t8-1', title: 'Generate 1-page ATS-compliant resume on SkillVerse with 85+ heuristic score', completed: true },
        { id: 'fsd-t8-2', title: 'Quantify project and experience bullet points using XYZ format (Accomplished [X] by [Y] resulting in [Z])', completed: true },
        { id: 'fsd-t8-3', title: 'Update GitHub repository root READMEs with architecture diagrams, live URLs, and setup instructions', completed: false },
        { id: 'fsd-t8-4', title: 'Align LinkedIn headline, about section, and featured links with target full-stack roles', completed: false },
      ],
    },
    {
      id: 'fsd-m9',
      title: 'Apply for Internships & Placement Drives',
      description: 'Execute a disciplined outreach campaign across on-campus placement portals, LinkedIn referrals, Wellfound, and company career pages.',
      relatedSkills: ['Job Applications', 'Cold Outreach', 'Referrals', 'Interview Tracking'],
      priority: 'High',
      estimatedDuration: 'Ongoing Sprints',
      status: 'Not Started',
      resources: [
        { title: 'SkillVerse Job Matching & Placement Portal', url: '/app/career/jobs', type: 'SkillVerse Module' },
        { title: 'LinkedIn Referral Message Templates for Students', url: 'https://www.linkedin.com', type: 'Templates' },
      ],
      tasks: [
        { id: 'fsd-t9-1', title: 'Register on campus placement cell portal and verify all semester grade sheets', completed: false },
        { id: 'fsd-t9-2', title: 'Submit 25+ tailored applications targeting Product-Based Companies and funded startups', completed: false },
        { id: 'fsd-t9-3', title: 'Request referrals from alumni and engineers on LinkedIn for 10 target companies', completed: false },
        { id: 'fsd-t9-4', title: 'Log and track interview stages, feedback, and post-round retrospective notes', completed: false },
      ],
    },
  ],

  'software-engineer': [
    {
      id: 'sde-m1',
      title: 'Strengthen Algorithmic Foundations & Core CS',
      description: 'Master time and space complexity analysis, fundamental data structures, and standard library algorithmic utilities.',
      relatedSkills: ['Data Structures', 'Algorithms', 'C++ / Java', 'Time Complexity'],
      priority: 'High',
      estimatedDuration: '3 Weeks',
      status: 'In Progress',
      resources: [
        { title: 'SkillVerse DSA Coding Arena', url: '/app/learning/dsa-platform', type: 'SkillVerse Module' },
        { title: 'CLRS Introduction to Algorithms', url: 'https://mitpress.mit.edu/', type: 'Book' },
      ],
      tasks: [
        { id: 'sde-t1-1', title: 'Master Big-O analysis across iterative, recursive, and divide-and-conquer paradigms', completed: true },
        { id: 'sde-t1-2', title: 'Solve 30 Array and String manipulation problems with two pointers and sliding window', completed: true },
        { id: 'sde-t1-3', title: 'Implement custom Linked Lists, Stacks, Queues, and Priority Queues from scratch', completed: false },
        { id: 'sde-t1-4', title: 'Solve 20 Recursion and Backtracking problems (Subsets, Permutations, N-Queens)', completed: false },
      ],
    },
    {
      id: 'sde-m2',
      title: 'Deepen Object-Oriented Design & Clean Code',
      description: 'Apply SOLID principles, design patterns (Factory, Observer, Singleton, Strategy), and decoupled class diagrams.',
      relatedSkills: ['OOP', 'Design Patterns', 'SOLID', 'UML'],
      priority: 'High',
      estimatedDuration: '2 - 3 Weeks',
      status: 'In Progress',
      resources: [
        { title: 'Clean Architecture (Robert C. Martin)', url: 'https://clean-code.org/', type: 'Book' },
        { title: 'Refactoring Guru Design Patterns Catalog', url: 'https://refactoring.guru/', type: 'Guide' },
      ],
      tasks: [
        { id: 'sde-t2-1', title: 'Implement classic LLD problems: Parking Lot, Elevator System, and Splitwise clone', completed: false },
        { id: 'sde-t2-2', title: 'Refactor procedural code to enforce Dependency Inversion and Single Responsibility', completed: false },
        { id: 'sde-t2-3', title: 'Write comprehensive unit tests with mocks and stubs achieving >80% coverage', completed: false },
      ],
    },
    {
      id: 'sde-m3',
      title: 'Operating Systems & Concurrency Fundamentals',
      description: 'Learn thread synchronization, mutexes, semaphores, virtual memory, paging, and CPU scheduling algorithms.',
      relatedSkills: ['Operating Systems', 'Multithreading', 'Memory Management', 'Linux CLI'],
      priority: 'High',
      estimatedDuration: '2 - 3 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'Operating Systems: Three Easy Pieces (OSTEP)', url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/', type: 'Book' },
        { title: 'Linux CLI Command Survival Guide', url: 'https://linuxcommand.org/', type: 'Tutorial' },
      ],
      tasks: [
        { id: 'sde-t3-1', title: 'Solve the Producer-Consumer problem using threads, mutex locks, and condition variables', completed: false },
        { id: 'sde-t3-2', title: 'Revise virtual memory translation, page fault handling, and LRU page replacement', completed: false },
        { id: 'sde-t3-3', title: 'Master Linux shell navigation, grep/awk/sed file processing, and system process inspection', completed: false },
      ],
    },
    {
      id: 'sde-m4',
      title: 'Master Relational Databases & SQL Optimization',
      description: 'Understand ACID guarantees, transaction isolation levels, join algorithms, and query indexing strategies.',
      relatedSkills: ['SQL', 'DBMS', 'PostgreSQL / MySQL', 'Transactions'],
      priority: 'High',
      estimatedDuration: '2 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'PostgreSQL Official Documentation', url: 'https://www.postgresql.org/docs/', type: 'Documentation' },
        { title: 'Database Internals by Alex Petrov', url: 'https://www.databass.dev/', type: 'Book' },
      ],
      tasks: [
        { id: 'sde-t4-1', title: 'Write complex SQL queries involving window functions, CTEs, and multi-table joins', completed: false },
        { id: 'sde-t4-2', title: 'Understand Dirty Reads, Non-repeatable Reads, and Phantom Reads across isolation levels', completed: false },
        { id: 'sde-t4-3', title: 'Analyze query plans and optimize slow queries using composite and partial indexes', completed: false },
      ],
    },
    {
      id: 'sde-m5',
      title: 'Build Distributed Systems & Capstone Project',
      description: 'Build a scalable, distributed backend service with caching, message queues, and metrics monitoring.',
      relatedSkills: ['Distributed Systems', 'Kafka / RabbitMQ', 'Redis', 'Docker'],
      priority: 'High',
      estimatedDuration: '4 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'Designing Data-Intensive Applications (Martin Kleppmann)', url: 'https://dataintensive.net/', type: 'Book' },
        { title: 'SkillVerse Project Workspace', url: '/app/career/projects', type: 'SkillVerse Module' },
      ],
      tasks: [
        { id: 'sde-t5-1', title: 'Build a distributed rate limiter with Redis and sliding window token bucket algorithm', completed: false },
        { id: 'sde-t5-2', title: 'Implement asynchronous message publishing and consuming using Kafka / RabbitMQ', completed: false },
        { id: 'sde-t5-3', title: 'Instrument distributed tracing and structured telemetry logging', completed: false },
      ],
    },
    {
      id: 'sde-m6',
      title: 'High-Level System Design (HLD) Mastery',
      description: 'Design large-scale distributed architectures: load balancers, CDN caching, sharding, and consensus.',
      relatedSkills: ['System Design', 'Scalability', 'Microservices', 'CDN'],
      priority: 'Medium',
      estimatedDuration: '3 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer', type: 'Guide' },
        { title: 'SkillVerse Mock Interview Arena', url: '/app/career/mock-interviews', type: 'SkillVerse Module' },
      ],
      tasks: [
        { id: 'sde-t6-1', title: 'Design a distributed key-value store with consistent hashing and replication', completed: false },
        { id: 'sde-t6-2', title: 'Design an Instagram / Twitter timeline service with fan-out on write vs fan-out on read', completed: false },
        { id: 'sde-t6-3', title: 'Estimate storage, bandwidth, and QPS requirements for high-traffic endpoints', completed: false },
      ],
    },
    {
      id: 'sde-m7',
      title: 'Intensive Placement Interview Rounds Prep',
      description: 'Practice simulated algorithmic coding rounds and technical whiteboarding sessions.',
      relatedSkills: ['Mock Interviews', 'DSA Coding', 'STAR Stories', 'Speed Solving'],
      priority: 'High',
      estimatedDuration: '3 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'SkillVerse AI Mock Interview Arena', url: '/app/career/mock-interviews', type: 'SkillVerse Module' },
        { title: 'LeetCode Top Interview Questions', url: 'https://leetcode.com/problemset/all/', type: 'Practice' },
      ],
      tasks: [
        { id: 'sde-t7-1', title: 'Complete 5 timed 45-minute coding rounds with live test case evaluation', completed: false },
        { id: 'sde-t7-2', title: 'Refine technical communication: articulate approach before writing code', completed: false },
        { id: 'sde-t7-3', title: 'Prepare answers for deep dive questions on your capstone repository architecture', completed: false },
      ],
    },
    {
      id: 'sde-m8',
      title: 'Resume Finalization & Placement Applications',
      description: 'Verify ATS score, tailor technical bullet points to job descriptions, and apply to Tier-1 hiring drives.',
      relatedSkills: ['Resume Builder', 'Job Applications', 'Placement Portals'],
      priority: 'High',
      estimatedDuration: 'Ongoing Sprints',
      status: 'Not Started',
      resources: [
        { title: 'SkillVerse AI Resume Builder', url: '/app/career/resume-builder', type: 'SkillVerse Module' },
      ],
      tasks: [
        { id: 'sde-t8-1', title: 'Finalize ATS resume highlighting competitive coding ratings and system projects', completed: false },
        { id: 'sde-t8-2', title: 'Apply to top 20 target tech companies during campus placement season', completed: false },
        { id: 'sde-t8-3', title: 'Attend online hiring assessments and maintain interview retrospective notes', completed: false },
      ],
    },
  ],

  'backend-developer': [
    {
      id: 'be-m1',
      title: 'Strengthen Backend Language & Concurrency',
      description: 'Deep dive into language-level concurrency, memory profiling, and asynchronous I/O in Node.js, Go, or Java.',
      relatedSkills: ['Node.js / Go / Java', 'Async I/O', 'REST', 'TypeScript'],
      priority: 'High',
      estimatedDuration: '3 Weeks',
      status: 'In Progress',
      resources: [
        { title: 'Node.js Event Loop Architecture', url: 'https://nodejs.org/en/learn', type: 'Documentation' },
        { title: 'Go by Example (Concurrency & Goroutines)', url: 'https://gobyexample.com/', type: 'Tutorial' },
      ],
      tasks: [
        { id: 'be-t1-1', title: 'Understand Non-blocking I/O, worker threads, and event emitter patterns', completed: true },
        { id: 'be-t1-2', title: 'Write clean RESTful microservices following OpenAPI / Swagger specifications', completed: true },
        { id: 'be-t1-3', title: 'Implement structured error handling and graceful shutdown triggers for SIGINT/SIGTERM', completed: false },
      ],
    },
    {
      id: 'be-m2',
      title: 'Relational & NoSQL Database Engineering',
      description: 'Master advanced SQL, indexes, connection pooling, and Redis caching topologies.',
      relatedSkills: ['PostgreSQL', 'Redis', 'SQL Optimization', 'Connection Pooling'],
      priority: 'High',
      estimatedDuration: '3 Weeks',
      status: 'In Progress',
      resources: [
        { title: 'PostgreSQL Performance Tuning', url: 'https://pgtune.leopard.in.ua/', type: 'Tool' },
        { title: 'Redis University for Backend Engineers', url: 'https://university.redis.com/', type: 'Course' },
      ],
      tasks: [
        { id: 'be-t2-1', title: 'Configure PgBouncer / HikariCP connection pooling for backend services', completed: false },
        { id: 'be-t2-2', title: 'Implement Redis caching with cache-aside and write-through patterns', completed: false },
        { id: 'be-t2-3', title: 'Benchmark throughput difference between indexed and sequential table scans', completed: false },
      ],
    },
    {
      id: 'be-m3',
      title: 'Asynchronous Messaging & Distributed Systems',
      description: 'Implement event-driven workflows with Apache Kafka, RabbitMQ, and distributed locks.',
      relatedSkills: ['Kafka', 'RabbitMQ', 'Event-Driven', 'Docker'],
      priority: 'High',
      estimatedDuration: '3 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'Confluent Kafka Fundamentals', url: 'https://developer.confluent.io/', type: 'Guide' },
        { title: 'RabbitMQ Official Tutorials', url: 'https://www.rabbitmq.com/tutorials', type: 'Tutorial' },
      ],
      tasks: [
        { id: 'be-t3-1', title: 'Build an event-driven payment webhook handler with Kafka consumer groups', completed: false },
        { id: 'be-t3-2', title: 'Implement Dead Letter Queues (DLQ) and exponential backoff retry policies', completed: false },
        { id: 'be-t3-3', title: 'Implement distributed locking with Redis Redlock to avoid race conditions', completed: false },
      ],
    },
    {
      id: 'be-m4',
      title: 'API Security, Authentication & Rate Limiting',
      description: 'Harden APIs using OAuth2, JWTs, RBAC, input sanitization, and API gateways.',
      relatedSkills: ['Security', 'OAuth 2.0', 'JWT', 'Rate Limiting'],
      priority: 'High',
      estimatedDuration: '2 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'OWASP Top 10 API Security Risks', url: 'https://owasp.org/www-project-api-security/', type: 'Security' },
      ],
      tasks: [
        { id: 'be-t4-1', title: 'Implement Token-bucket or Leaky-bucket rate limiting middleware', completed: false },
        { id: 'be-t4-2', title: 'Enforce Role-Based Access Control (RBAC) with fine-grained permissions', completed: false },
        { id: 'be-t4-3', title: 'Audit endpoints against SQL injection, SSRF, and Cross-Site Scripting', completed: false },
      ],
    },
    {
      id: 'be-m5',
      title: 'Docker, CI/CD & Cloud Infrastructure',
      description: 'Containerize backend workloads and deploy automated CI pipelines on cloud providers.',
      relatedSkills: ['Docker', 'Kubernetes Basics', 'GitHub Actions', 'AWS / Render'],
      priority: 'Medium',
      estimatedDuration: '3 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'Docker Official Documentation', url: 'https://docs.docker.com/', type: 'Documentation' },
        { title: 'GitHub Actions Automated Testing', url: 'https://docs.github.com/en/actions', type: 'Guide' },
      ],
      tasks: [
        { id: 'be-t5-1', title: 'Create multi-stage Dockerfiles optimizing container image size under 150MB', completed: false },
        { id: 'be-t5-2', title: 'Automate build, linting, and integration test runs via GitHub Actions', completed: false },
        { id: 'be-t5-3', title: 'Deploy containerized service to cloud with automated health checks', completed: false },
      ],
    },
    {
      id: 'be-m6',
      title: 'System Design & Scalability Interviews',
      description: 'Prepare for backend engineering interviews by designing high-throughput services.',
      relatedSkills: ['System Design', 'Caching', 'Load Balancing', 'Database Sharding'],
      priority: 'High',
      estimatedDuration: '3 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'SkillVerse AI Mock Interview Arena', url: '/app/career/mock-interviews', type: 'SkillVerse Module' },
        { title: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer', type: 'Guide' },
      ],
      tasks: [
        { id: 'be-t6-1', title: 'Design a distributed rate-limiting gateway handling 50k QPS', completed: false },
        { id: 'be-t6-2', title: 'Design a notification service dispatching emails and push alerts concurrently', completed: false },
        { id: 'be-t6-3', title: 'Practice 3 mock interview rounds with live architecture diagrams', completed: false },
      ],
    },
  ],
};

/**
 * Helper to generate or retrieve an action plan for any career role
 */
export const getActionPlanForRole = (roleId, customPlans = {}) => {
  // 1. Check custom saved plans in store
  if (customPlans && customPlans[roleId] && customPlans[roleId].length > 0) {
    return customPlans[roleId];
  }

  // 2. Check predefined defaults
  if (DEFAULT_CAREER_ACTION_PLANS[roleId]) {
    return JSON.parse(JSON.stringify(DEFAULT_CAREER_ACTION_PLANS[roleId]));
  }

  // 3. Synthesize structured plan dynamically for other roles (e.g. data-scientist, ai-ml-engineer, etc.)
  const roleName = roleId
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return [
    {
      id: `${roleId}-m1`,
      title: `Core Foundations for ${roleName}`,
      description: `Establish mathematical, algorithmic, and foundational technical competencies required for ${roleName}.`,
      relatedSkills: ['Core Fundamentals', 'Problem Solving', 'Tooling'],
      priority: 'High',
      estimatedDuration: '3 Weeks',
      status: 'In Progress',
      resources: [
        { title: `${roleName} Roadmap Overview`, url: 'https://roadmap.sh', type: 'Roadmap' },
        { title: 'SkillVerse Skill Diagnostic', url: '/app/learning/skill-assessments', type: 'Assessment' },
      ],
      tasks: [
        { id: `${roleId}-t1-1`, title: 'Audit core syntax, paradigms, and runtime environments', completed: true },
        { id: `${roleId}-t1-2`, title: 'Solve 20 baseline problem sets on SkillVerse coding arena', completed: false },
        { id: `${roleId}-t1-3`, title: 'Set up standardized development environment with git and linting', completed: false },
      ],
    },
    {
      id: `${roleId}-m2`,
      title: `Specialized Technical Competencies in ${roleName}`,
      description: `Deep dive into primary libraries, architectures, and standard industry frameworks.`,
      relatedSkills: ['Framework Mastery', 'Architecture', 'API Integration'],
      priority: 'High',
      estimatedDuration: '4 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'Official Documentation & Guides', url: 'https://docs.github.com', type: 'Documentation' },
      ],
      tasks: [
        { id: `${roleId}-t2-1`, title: 'Complete targeted tutorials and build 2 prototype modules', completed: false },
        { id: `${roleId}-t2-2`, title: 'Pass the SkillVerse role verification benchmark', completed: false },
        { id: `${roleId}-t2-3`, title: 'Implement automated unit and integration tests', completed: false },
      ],
    },
    {
      id: `${roleId}-m3`,
      title: `Capstone Production Project`,
      description: `Engineer an end-to-end portfolio project demonstrating full domain competence.`,
      relatedSkills: ['Project Architecture', 'Deployment', 'Documentation'],
      priority: 'High',
      estimatedDuration: '4 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'SkillVerse Project Workspace', url: '/app/career/projects', type: 'SkillVerse Module' },
      ],
      tasks: [
        { id: `${roleId}-t3-1`, title: 'Draft technical design specification and schema model', completed: false },
        { id: `${roleId}-t3-2`, title: 'Implement production features with error handling and logging', completed: false },
        { id: `${roleId}-t3-3`, title: 'Deploy to live staging environment with continuous delivery', completed: false },
      ],
    },
    {
      id: `${roleId}-m4`,
      title: `Interview Readiness & Placement Sprints`,
      description: `Complete technical mock interviews, behavioral STAR rounds, and ATS resume verification.`,
      relatedSkills: ['Interview Prep', 'Resume Optimization', 'Placement Drives'],
      priority: 'High',
      estimatedDuration: '3 Weeks',
      status: 'Not Started',
      resources: [
        { title: 'SkillVerse AI Mock Interview Arena', url: '/app/career/mock-interviews', type: 'SkillVerse Module' },
        { title: 'SkillVerse AI Resume Builder', url: '/app/career/resume-builder', type: 'SkillVerse Module' },
      ],
      tasks: [
        { id: `${roleId}-t4-1`, title: 'Tailor 1-page ATS resume in SkillVerse Resume Builder', completed: false },
        { id: `${roleId}-t4-2`, title: 'Complete 3 AI technical mock interview sessions', completed: false },
        { id: `${roleId}-t4-3`, title: 'Apply to 15+ verified campus and off-campus recruitment drives', completed: false },
      ],
    },
  ];
};

