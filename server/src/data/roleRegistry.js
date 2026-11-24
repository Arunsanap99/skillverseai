/**
 * SkillVerse AI — Universal Technology Role & Skill Knowledge Registry
 * 
 * Replaces company-wise format with pure role, technology, skill, and domain intelligence.
 * Covers 40+ technology roles across 5 major technical sectors:
 * 1. Software Development
 * 2. Web Development
 * 3. Data & AI
 * 4. Infrastructure & Cloud
 * 5. Specialized Engineering (Mobile, QA, DB, Systems, Architecture)
 * 
 * Expandable at runtime via Admin API.
 */

export const UNIVERSAL_ROLE_REGISTRY = {
  // =========================================================================
  // 1. SOFTWARE DEVELOPMENT
  // =========================================================================
  'software-engineer': {
    id: 'software-engineer',
    name: 'Software Engineer',
    sector: 'Software Development',
    badge: 'Core Engineering',
    accentColor: '#6366F1',
    description: 'Focuses on end-to-end software craft, clean algorithms, maintainable design patterns, and scalable systems.',
    primaryTechnologies: ['Java', 'Python', 'C++', 'Go', 'Data Structures', 'SQL'],
    topics: [
      'Programming Fundamentals', 'Data Structures & Algorithms', 'Object-Oriented Design (SOLID)',
      'Memory Management & Concurrency', 'Relational & NoSQL Databases', 'RESTful API Design',
      'System Architecture', 'Debugging & Profiling', 'CI/CD & Unit Testing', 'Behavioral & Leadership'
    ],
    dsaFocus: ['Trees & Graphs', 'Dynamic Programming', 'Sliding Window', 'Hash Maps', 'Heap / Priority Queue'],
    systemDesignFocus: ['Distributed Rate Limiter', 'URL Shortener with Base62', 'High-Throughput Notification Dispatcher'],
    behavioralFocus: ['STAR method for technical disagreements', 'Overcoming project roadblocks', 'Prioritizing tech debt vs features'],
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 }
  },

  'software-developer': {
    id: 'software-developer',
    name: 'Software Developer',
    sector: 'Software Development',
    badge: 'Core Engineering',
    accentColor: '#4F46E5',
    description: 'Emphasizes practical feature implementation, bug isolation, code maintainability, and standard libraries.',
    primaryTechnologies: ['Java', 'C#', 'Python', 'JavaScript', 'SQL', 'Git'],
    topics: [
      'Core Programming Syntax', 'OOP & Design Patterns', 'Basic Data Structures',
      'Database Queries & Joins', 'Web Services & APIs', 'Testing & Debugging', 'Version Control (Git)'
    ],
    dsaFocus: ['Arrays & Strings', 'Linked Lists', 'Searching & Sorting', 'Hash Sets'],
    systemDesignFocus: ['E-Commerce Cart State Machine', 'Student Record Database Schema', 'File Upload Processing Service'],
    behavioralFocus: ['Handling sprint deadlines', 'Collaborating with QA and Product Managers', 'Continuous learning agility'],
    difficultyDistribution: { easy: 35, medium: 55, hard: 10 }
  },

  'java-developer': {
    id: 'java-developer',
    name: 'Java Developer',
    sector: 'Software Development',
    badge: 'JVM Ecosystem',
    accentColor: '#F59E0B',
    description: 'Covers modern Java 8-21, JVM architecture, garbage collection tuning, multithreading, and Spring Boot microservices.',
    primaryTechnologies: ['Java 17/21', 'Spring Boot', 'Hibernate/JPA', 'JVM Internals', 'PostgreSQL/MySQL', 'Kafka'],
    topics: [
      'Core Java & Streams API', 'JVM Memory Model (Heap/Stack, GC: G1/ZGC)', 'Multithreading & Concurrency (CAS, ConcurrentHashMap)',
      'Collections Framework Internals', 'Spring Boot Autoconfiguration & IoC', 'Hibernate First/Second Level Cache',
      'REST & Microservices Resiliency', 'SQL Indexing & ACID Transactions', 'DSA & Algorithmic Complexity'
    ],
    dsaFocus: ['Hash Maps & Collision Resolution', 'Binary Trees', 'Priority Queues', 'Sliding Window'],
    systemDesignFocus: ['Spring Boot Order Processing Microservice', 'Distributed Caching with Redis', 'Kafka Event Consumer with Idempotency'],
    behavioralFocus: ['Refactoring monolithic legacy Java codebases', 'Handling production GC pause spikes', 'Cross-team API contract agreements'],
    difficultyDistribution: { easy: 25, medium: 55, hard: 20 }
  },

  'python-developer': {
    id: 'python-developer',
    name: 'Python Developer',
    sector: 'Software Development',
    badge: 'Python Ecosystem',
    accentColor: '#3B82F6',
    description: 'Covers CPython internals, GIL mechanics, asyncio concurrency, FastAPI/Django architectures, and data pipelining.',
    primaryTechnologies: ['Python 3.11+', 'FastAPI', 'Django', 'Celery', 'PostgreSQL', 'Redis', 'Docker'],
    topics: [
      'Python Data Model (Dunder methods, Generators)', 'CPython Internals & GIL (PEP 703 Free Threading)',
      'Asyncio & Non-Blocking Event Loops', 'FastAPI Pydantic Validation & OpenAPI', 'Django ORM Query Optimization',
      'Task Queues (Celery/RabbitMQ)', 'Unit Testing (Pytest, Mocking)', 'Memory Profiling & Cython/C-Extensions'
    ],
    dsaFocus: ['Hash Tables & Dictionaries', 'Dynamic Programming', 'Graph Traversals', 'Two Pointers'],
    systemDesignFocus: ['Async Web Scraping Crawler', 'Real-Time Telemetry Ingestion API (FastAPI)', 'Background Report Generation Pipeline'],
    behavioralFocus: ['Choosing between Django monolithic simplicity and FastAPI microservices', 'Optimizing memory footprint in production', 'Mentoring juniors'],
    difficultyDistribution: { easy: 25, medium: 60, hard: 15 }
  },

  'c-developer': {
    id: 'c-developer',
    name: 'C Developer',
    sector: 'Software Development',
    badge: 'Low-Level & Embedded',
    accentColor: '#6B7280',
    description: 'Focuses on manual memory allocation, pointer arithmetic, bitwise operations, POSIX systems, and performance.',
    primaryTechnologies: ['C11/C17', 'GDB', 'Valgrind', 'POSIX APIs', 'Make/CMake', 'Linux Kernel Basics'],
    topics: [
      'Pointers, Void Pointers & Function Pointers', 'Dynamic Memory (malloc, free, memory leaks, fragmentation)',
      'Bitwise Manipulations & Masking', 'Struct Padding, Alignment & Unions', 'File I/O & System Calls (read, write, fork)',
      'Buffer Overflows & Memory Safety', 'Data Structures in Pure C (Linked lists, Ring buffers)'
    ],
    dsaFocus: ['Linked Lists & Custom Allocators', 'Ring Buffers / Circular Queues', 'Binary Search', 'Bit Manipulation'],
    systemDesignFocus: ['Custom Memory Pool Allocator', 'Lock-Free Single-Producer Single-Consumer Queue', 'Device Driver Ring Buffer'],
    behavioralFocus: ['Debugging intermittent memory corruption bugs with Valgrind', 'Rigorous zero-defect mindset', 'Adhering to strict safety standards'],
    difficultyDistribution: { easy: 25, medium: 55, hard: 20 }
  },

  'cpp-developer': {
    id: 'cpp-developer',
    name: 'C++ Developer',
    sector: 'Software Development',
    badge: 'High-Performance & Systems',
    accentColor: '#00599C',
    description: 'Mastery of Modern C++ (C++17/20), RAII, Move Semantics, Smart Pointers, STL algorithms, templates, and low latency.',
    primaryTechnologies: ['C++17/20', 'STL', 'Boost', 'CMake', 'GDB/Valgrind', 'Multithreading'],
    topics: [
      'Modern C++ Features (constexpr, auto, lambdas, concepts)', 'RAII & Smart Pointers (unique_ptr, shared_ptr, weak_ptr)',
      'Move Semantics & Rvalue References (std::move, perfect forwarding)', 'Template Metaprogramming & Type Traits',
      'Memory Models & Atomic Operations (std::atomic)', 'Virtual Functions & VTABLE Memory Layout',
      'Cache Locality & SIMD Optimization', 'Low-Latency Concurrency Patterns'
    ],
    dsaFocus: ['Custom Vector/Map Implementations', 'Segment Trees & BSTs', 'Heap / Priority Queue', 'Graph Algorithms'],
    systemDesignFocus: ['High-Frequency Order Book Matching Engine', 'In-Memory Key-Value Store with Custom Cache', 'Lock-Free Multi-Threaded Queue'],
    behavioralFocus: ['Modernizing legacy C++98 codebases to C++20', 'Benchmarking performance trade-offs objectively', 'Maintaining software stability under stress'],
    difficultyDistribution: { easy: 15, medium: 55, hard: 30 }
  },

  'javascript-developer': {
    id: 'javascript-developer',
    name: 'JavaScript Developer',
    sector: 'Software Development',
    badge: 'Web & Runtime Core',
    accentColor: '#F7DF1E',
    description: 'Deep understanding of V8 engine, Event Loop execution, closures, prototypal inheritance, and asynchronous architectures.',
    primaryTechnologies: ['JavaScript (ES2023+)', 'Node.js', 'V8 Internals', 'Web APIs', 'Bundlers (Vite/Webpack)'],
    topics: [
      'Event Loop, Call Stack & Microtask Queue', 'Closures & Lexical Scope', 'Prototypes & Prototypal Inheritance',
      'Asynchronous JS (Promises, Async/Await, Promise.allSettled)', 'ES Modules vs CommonJS',
      'Memory Leaks & Garbage Collection (Mark and Sweep)', 'DOM Manipulation & Browser Rendering Cycle'
    ],
    dsaFocus: ['Hash Maps & Sets', 'Two Pointers & Sliding Window', 'Recursion & Memoization', 'Array Transformations'],
    systemDesignFocus: ['Client-Side Caching & LocalStorage Sync', 'Real-Time Event Pub/Sub in Browser', 'Infinite Scrolling Virtual List'],
    behavioralFocus: ['Resolving browser cross-compatibility challenges', 'Refactoring callback spaghetti into async/await', 'Working with UI designers'],
    difficultyDistribution: { easy: 30, medium: 55, hard: 15 }
  },

  'typescript-developer': {
    id: 'typescript-developer',
    name: 'TypeScript Developer',
    sector: 'Software Development',
    badge: 'Type-Safe Engineering',
    accentColor: '#3178C6',
    description: 'Advanced type system mastery, conditional types, mapped types, generics, strict mode safety, and full-stack ergonomics.',
    primaryTechnologies: ['TypeScript 5.x', 'Node.js', 'React/Next.js', 'Zod', 'TSConfig Optimization'],
    topics: [
      'Generics & Generic Constraints', 'Conditional Types & `infer` Keyword', 'Mapped Types & Key Remapping',
      'Utility Types (Partial, Record, Pick, Omit, ReturnType)', 'Type Narrowing & Discriminated Unions',
      'Runtime Validation with Zod / Typebox', 'Ambient Declarations (`.d.ts`) & Module Augmentation'
    ],
    dsaFocus: ['Type-Safe Data Structures (Tree, Stack, Queue)', 'Array Manipulations', 'Graph Traversals'],
    systemDesignFocus: ['End-to-End Type-Safe RPC Protocol (tRPC-like)', 'Form State Management with Type-Safe Schemas', 'Extensible Plugin Architecture'],
    behavioralFocus: ['Introducing strict TypeScript to a legacy JavaScript team', 'Balancing type complexity with developer velocity', 'Code review discipline'],
    difficultyDistribution: { easy: 25, medium: 60, hard: 15 }
  },

  // =========================================================================
  // 2. WEB DEVELOPMENT
  // =========================================================================
  'frontend-developer': {
    id: 'frontend-developer',
    name: 'Frontend Developer',
    sector: 'Web Development',
    badge: 'UI & User Experience',
    accentColor: '#EC4899',
    description: 'Specializes in performant web interfaces, state management, CSS architecture, accessibility (WCAG), and responsive UX.',
    primaryTechnologies: ['HTML5/CSS3', 'JavaScript/TypeScript', 'React', 'Tailwind CSS', 'Next.js', 'Web Vitals'],
    topics: [
      'Core Web Vitals (LCP, FID/INP, CLS)', 'Responsive Design & CSS Flexbox/Grid', 'State Management (Zustand, Redux, Context)',
      'Browser Rendering Performance & Reflow/Repaint', 'Accessibility (WCAG 2.2 AA, ARIA attributes)',
      'Security (XSS, CSRF, CSP Headers)', 'API Fetching & Stale-While-Revalidate Caching'
    ],
    dsaFocus: ['DOM Tree Traversal & Virtual DOM Diffing', 'Sliding Window', 'Debounce & Throttle Implementations', 'Hash Maps'],
    systemDesignFocus: ['Autocomplete Search Bar with Debounce & Cache', 'Complex Form Wizard with Offline Drafts', 'Micro-Frontend Shell Architecture'],
    behavioralFocus: ['Advocating for user accessibility during sprints', 'Collaborating tightly with UX designers', 'Resolving tricky mobile browser rendering bugs'],
    difficultyDistribution: { easy: 30, medium: 55, hard: 15 }
  },

  'backend-developer': {
    id: 'backend-developer',
    name: 'Backend Developer',
    sector: 'Web Development',
    badge: 'APIs & Data Layers',
    accentColor: '#10B981',
    description: 'Designs robust APIs, database schemas, asynchronous queues, authentication, and high-throughput server backends.',
    primaryTechnologies: ['Node.js', 'Python', 'Java', 'PostgreSQL', 'Redis', 'Kafka/RabbitMQ', 'Docker'],
    topics: [
      'RESTful & GraphQL API Design', 'Database Modeling & Indexing (B-Trees, Composite Indexes)',
      'Caching Strategies (Cache-Aside, Write-Through, Redis LRU)', 'Asynchronous Processing & Message Queues',
      'Authentication & Authorization (JWT, OAuth2, RBAC)', 'Connection Pooling & Database Deadlocks',
      'API Security (Rate Limiting, SQL Injection, HTTPS, CORS)', 'Observability (Logging, Metrics, Tracing)'
    ],
    dsaFocus: ['Hash Maps & Sets', 'Tree & Graph Traversals', 'Priority Queues / Heaps', 'Dynamic Programming Basics'],
    systemDesignFocus: ['Idempotent Payment Webhook Service', 'Distributed Rate Limiter with Redis Token Bucket', 'User Authentication & Session Management at Scale'],
    behavioralFocus: ['Handling production database connection spikes', 'Negotiating backward-compatible API contracts with mobile teams', 'Post-mortem reviews'],
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 }
  },

  'full-stack-developer': {
    id: 'full-stack-developer',
    name: 'Full Stack Developer',
    sector: 'Web Development',
    badge: 'End-to-End Engineering',
    accentColor: '#8B5CF6',
    description: 'Bridges frontend client experiences with scalable backend APIs, database architecture, and deployment pipelines.',
    primaryTechnologies: ['React/Next.js', 'Node.js/Express', 'TypeScript', 'PostgreSQL/MongoDB', 'Docker', 'AWS/Vercel'],
    topics: [
      'Client-Server Data Flow & State Hydration', 'Server-Side Rendering (SSR) vs Static Site Generation (SSG)',
      'Database Schema Design & ORM/Query Builders (Prisma/Drizzle)', 'Full-Stack Authentication & Cookie Security',
      'Real-Time WebSockets & SSE (Server-Sent Events)', 'End-to-End Testing (Playwright/Cypress)',
      'CI/CD Deployment Pipelines & Containerization', 'Performance Optimization Across Stack'
    ],
    dsaFocus: ['Hash Maps & Sets', 'Two Pointers & Sliding Window', 'Tree Traversals', 'Sorting & Filtering Algorithms'],
    systemDesignFocus: ['Real-Time Collaborative Document Editor', 'E-Commerce Marketplace with Search & Stripe Checkout', 'Content Management System (CMS) with Role-Based Access'],
    behavioralFocus: ['Balancing frontend polish with backend data integrity', 'Prioritizing features across the entire stack for MVP releases', 'Technical ownership'],
    difficultyDistribution: { easy: 25, medium: 60, hard: 15 }
  },

  'react-developer': {
    id: 'react-developer',
    name: 'React Developer',
    sector: 'Web Development',
    badge: 'React & Modern Frontend',
    accentColor: '#06B6D4',
    description: 'Mastery of React 18/19, Fiber reconciliation, custom hooks, Server Components (RSC), concurrent rendering, and Next.js.',
    primaryTechnologies: ['React 18/19', 'Next.js App Router', 'TypeScript', 'Zustand', 'React Query / TanStack', 'Tailwind CSS'],
    topics: [
      'React Fiber Architecture & Reconciliation', 'Hooks Deep Dive (useEffect, useMemo, useCallback, useRef)',
      'React 18 Concurrent Rendering (useTransition, useDeferredValue)', 'Server Components (RSC) vs Client Components',
      'State Management Patterns (Zustand, Redux Toolkit, Context)', 'Server Actions & Form Handling in Next.js',
      'Performance Tuning (React.memo, Code Splitting, Bundle Analysis)', 'Custom Hook Composition'
    ],
    dsaFocus: ['Virtual DOM Tree Reconciliation Algorithms', 'Debounce / Throttle Hooks', 'Memoization & Caching', 'Array Operations'],
    systemDesignFocus: ['Infinite Scrolling Feed with Virtualized Rendering', 'Global Toast Notification Manager with Queueing', 'Interactive Dashboard with Real-Time Chart Widgets'],
    behavioralFocus: ['Refactoring bloated component trees with excessive prop drilling', 'Adopting modern Next.js patterns gracefully', 'Championing clean UX'],
    difficultyDistribution: { easy: 25, medium: 60, hard: 15 }
  },

  'angular-developer': {
    id: 'angular-developer',
    name: 'Angular Developer',
    sector: 'Web Development',
    badge: 'Enterprise Frontend',
    accentColor: '#DD0031',
    description: 'Covers modern Angular (Signals, Standalone Components), RxJS reactive streams, dependency injection, and NgRx.',
    primaryTechnologies: ['Angular 17/18', 'TypeScript', 'RxJS', 'NgRx', 'Angular Signals', 'HTML5/SCSS'],
    topics: [
      'Angular Signals vs Zone.js Change Detection', 'RxJS Operators (switchMap, mergeMap, catchError, debounceTime)',
      'Dependency Injection & Hierarchical Injectors', 'Standalone Components vs NgModules',
      'State Management with NgRx Store & Effects', 'Route Guards & Lazy Loading Modules',
      'Forms (Reactive Forms vs Template-Driven Forms)', 'Pipes, Directives & Lifecycle Hooks'
    ],
    dsaFocus: ['Reactive Stream Pipelines & Buffers', 'Tree Traversals', 'Sorting & Filtering Lists'],
    systemDesignFocus: ['Enterprise Financial Grid with Virtual Scrolling and RxJS Filtering', 'Multi-Step Enterprise Loan Application Form Wizard'],
    behavioralFocus: ['Upgrading enterprise applications from legacy AngularJS/NgModules to Signals', 'Enforcing clean code standards', 'Cross-team collaboration'],
    difficultyDistribution: { easy: 25, medium: 60, hard: 15 }
  },

  'vue-developer': {
    id: 'vue-developer',
    name: 'Vue Developer',
    sector: 'Web Development',
    badge: 'Vue & Nuxt Ecosystem',
    accentColor: '#42B883',
    description: 'Covers Vue 3 Composition API, Reactivity System (Proxies), Pinia state management, Nuxt 3, and composable functions.',
    primaryTechnologies: ['Vue 3', 'Nuxt 3', 'TypeScript', 'Pinia', 'Vite', 'Tailwind CSS'],
    topics: [
      'Vue 3 Reactivity System (Proxy vs Object.defineProperty)', 'Composition API (`<script setup>`) vs Options API',
      'Composables & Reusable Logic Extraction', 'Pinia Store Architecture & Plugins',
      'Nuxt 3 Server-Side Rendering (SSR) & Nitro Engine', 'Slots, Teleport, Suspense & Transitions',
      'Vite Configuration & Performance Optimization', 'Vue Router Navigation Guards'
    ],
    dsaFocus: ['Reactivity Dependency Graph Tracking', 'Array Transformations', 'Tree Components'],
    systemDesignFocus: ['Nuxt 3 Multilingual E-Commerce Storefront', 'Interactive Admin Portal with Pinia State Cache'],
    behavioralFocus: ['Migrating teams from Vue 2 Options API to Vue 3 Composition API', 'Writing clean composables', 'Delivering fast responsive UI'],
    difficultyDistribution: { easy: 30, medium: 55, hard: 15 }
  },

  'node-developer': {
    id: 'node-developer',
    name: 'Node.js Developer',
    sector: 'Web Development',
    badge: 'V8 Server & Asynchronous I/O',
    accentColor: '#68A063',
    description: 'Deep dive into libuv event loop, streams, worker threads, microservices, clustering, and asynchronous I/O architectures.',
    primaryTechnologies: ['Node.js 20+', 'Express/Fastify', 'TypeScript', 'libuv', 'Redis', 'PostgreSQL', 'Docker'],
    topics: [
      'libuv Event Loop Phases (Timers, I/O Polling, Check, Close)', 'Streams & Buffer Management (Readable, Writable, Transform, Backpressure)',
      'Worker Threads vs Cluster Module for CPU-Bound Work', 'Child Processes (fork, exec, spawn)',
      'Fastify vs Express Performance Trade-Offs', 'Error Handling & Unhandled Promise Rejections',
      'Security (Helmet, Rate Limiting, ReDoS Prevention, JWT)', 'Memory Leak Profiling with Chrome DevTools & Heap Snapshots'
    ],
    dsaFocus: ['Circular Buffer & Ring Buffers', 'Hash Maps', 'Priority Queues / Task Schedulers', 'Trie for Route Matching'],
    systemDesignFocus: ['High-Throughput File Streaming Server with Chunked Encryption', 'Distributed Rate Limiter with Redis Lua Scripts', 'Real-Time WebSocket Server with Redis Adapter'],
    behavioralFocus: ['Diagnosing event loop blocking spikes in production', 'Refactoring memory-intensive streams', 'Incident response protocols'],
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 }
  },

  'spring-boot-developer': {
    id: 'spring-boot-developer',
    name: 'Spring Boot Developer',
    sector: 'Web Development',
    badge: 'Enterprise Java Microservices',
    accentColor: '#6DB33F',
    description: 'Enterprise Java standard. Autoconfiguration, Spring Security, Spring Cloud, Spring Data JPA, reactive web (WebFlux), and Kafka.',
    primaryTechnologies: ['Java 17/21', 'Spring Boot 3', 'Spring Security', 'Spring Data JPA', 'Kafka', 'PostgreSQL', 'Docker'],
    topics: [
      'Spring Boot Autoconfiguration & Starters Architecture', 'Spring Bean Lifecycle & Dependency Injection',
      'Spring Security 6 (OAuth2 Resource Server, JWT Filters, CSRF)', 'Spring Data JPA & Hibernate Query Performance (N+1 Problem)',
      'Spring Cloud Gateway, Eureka & Resilience4j Circuit Breakers', 'Spring WebFlux & Project Reactor Reactive Streams',
      'Spring Kafka Event Publishing & Consumer Group Management', 'Spring Boot Actuator & Prometheus Observability'
    ],
    dsaFocus: ['Hash Maps & Caching Strategies', 'Binary Trees', 'Priority Queues', 'Searching & Sorting'],
    systemDesignFocus: ['Scalable Banking Transaction Service with Saga Orchestration', 'Distributed Microservices Architecture with Spring Cloud & Resilience4j', 'High-Volume Kafka Event Processing Consumer'],
    behavioralFocus: ['Handling distributed transaction failures across microservices', 'Tuning database connection pools (HikariCP)', 'Collaborative architecture discussions'],
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 }
  },

  // =========================================================================
  // 3. DATA AND AI
  // =========================================================================
  'data-engineer': {
    id: 'data-engineer',
    name: 'Data Engineer',
    sector: 'Data and AI',
    badge: 'Pipelines & Lakehouses',
    accentColor: '#0EA5E9',
    description: 'Constructs ETL/ELT pipelines, distributed computing (Spark), data warehouses (Snowflake/BigQuery), and data lakehouses.',
    primaryTechnologies: ['Apache Spark', 'Python/PySpark', 'SQL', 'Apache Airflow', 'Kafka', 'Snowflake', 'dbt'],
    topics: [
      'Batch vs Streaming Processing (Spark vs Flink vs Kafka Streams)', 'Data Modeling (Star Schema, Snowflake Schema, Data Vault)',
      'Distributed Shuffling, Partitioning & Skew Handling in Spark', 'Data Lakehouse Architecture (Delta Lake, Apache Iceberg, Parquet)',
      'Orchestration with Apache Airflow (DAGs, Operators, Sensors)', 'dbt (Data Build Tool) Transformations & Testing',
      'Data Quality Monitoring & Anomaly Detection', 'CDC (Change Data Capture) with Debezium'
    ],
    dsaFocus: ['External Merge Sort', 'Graph Topological Sort (DAG Execution)', 'Hash Joins vs Broadcast Joins', 'Sliding Window Aggregations'],
    systemDesignFocus: ['Real-Time Clickstream Ingestion & Analytics Pipeline', 'Multi-Source Enterprise Data Warehouse Star Schema', 'Automated Change Data Capture Pipeline with Kafka & Delta Lake'],
    behavioralFocus: ['Addressing silent data corruption in production pipelines', 'Balancing real-time streaming costs with business value', 'Collaborating with data scientists'],
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 }
  },

  'ai-engineer': {
    id: 'ai-engineer',
    name: 'AI Engineer',
    sector: 'Data and AI',
    badge: 'LLMs & AI Systems',
    accentColor: '#8B5CF6',
    description: 'Builds production LLM applications, RAG architectures, model fine-tuning (LoRA), prompt engineering, and agentic workflows.',
    primaryTechnologies: ['Python', 'Gemini API', 'OpenAI API', 'LangChain/LlamaIndex', 'Vector DBs (Chroma/Pinecone)', 'HuggingFace', 'FastAPI'],
    topics: [
      'Transformer Architecture & Attention Mechanisms', 'RAG (Retrieval-Augmented Generation) Architecture & Chunking Strategies',
      'Vector Embeddings & Similarity Search (HNSW, Cosine vs Dot Product)', 'Fine-Tuning Paradigms (SFT, LoRA, QLoRA, DPO)',
      'Prompt Optimization (Few-Shot, CoT, ReAct Framework)', 'Agentic Workflows & Multi-Agent Orchestration',
      'LLM Evaluation (Ragas, TruLens, Groundedness, Hallucination Detection)', 'Inference Optimization (vLLM, TensorRT-LLM, Quantization)'
    ],
    dsaFocus: ['Vector Similarity Search & Nearest Neighbors', 'Graph Algorithms & Knowledge Graphs', 'Tree Search (Beam Search / MCTS)', 'Priority Queues'],
    systemDesignFocus: ['Production Enterprise RAG System with Hybrid Search', 'Multi-Agent Autonomous Coding Assistant Architecture', 'Real-Time Voice AI Agent with WebSocket Streaming'],
    behavioralFocus: ['Mitigating AI hallucinations in critical applications', 'Balancing LLM API token costs with response quality', 'Ethical AI guardrails'],
    difficultyDistribution: { easy: 20, medium: 55, hard: 25 }
  },

  'machine-learning-engineer': {
    id: 'machine-learning-engineer',
    name: 'Machine Learning Engineer',
    sector: 'Data and AI',
    badge: 'MLOps & Model Training',
    accentColor: '#6366F1',
    description: 'Trains predictive ML models, builds feature stores, optimizes inference latency, and automates CI/CD for machine learning (MLOps).',
    primaryTechnologies: ['Python', 'PyTorch', 'Scikit-Learn', 'MLflow', 'Docker', 'Kubeflow', 'Triton Inference Server'],
    topics: [
      'Supervised vs Unsupervised vs Reinforcement Learning', 'Loss Functions & Gradient Descent Optimization (Adam, SGD)',
      'Bias-Variance Trade-Off & Regularization (L1, L2, Dropout)', 'Feature Engineering & Feast Feature Stores',
      'Model Evaluation Metrics (ROC-AUC, Precision, Recall, F1, PR Curves)', 'Model Serving & Inference Latency Optimization (ONNX)',
      'Data Drift & Concept Drift Detection in Production', 'Distributed Training (DDP, DeepSpeed)'
    ],
    dsaFocus: ['Matrix Computations & Linear Algebra Algorithms', 'Dynamic Programming', 'Graph Neural Networks Basics', 'Sorting & Ranking'],
    systemDesignFocus: ['Real-Time Recommendation System with Two-Tower Architecture', 'Automated MLOps Training & Deployment Pipeline with MLflow', 'High-Throughput Fraud Detection Model Server'],
    behavioralFocus: ['Handling sudden performance drop caused by concept drift', 'Convincing stakeholders to deploy simpler models over complex black-box networks', 'Experiment reproducibility'],
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 }
  },

  'data-scientist': {
    id: 'data-scientist',
    name: 'Data Scientist',
    sector: 'Data and AI',
    badge: 'Analytics & Predictive Modeling',
    accentColor: '#14B8A6',
    description: 'Extracts actionable business insights, conducts rigorous hypothesis testing and A/B experiments, and builds statistical models.',
    primaryTechnologies: ['Python', 'R', 'Pandas/NumPy', 'Statsmodels', 'SQL', 'Tableau/PowerBI', 'Scikit-Learn'],
    topics: [
      'Probability Distributions & Central Limit Theorem', 'Hypothesis Testing (p-values, Type I & Type II Errors, t-tests, ANOVA)',
      'A/B Testing Experiment Design (Sample Size, Power Analysis, MDE)', 'Regression & Classification Modeling',
      'Time Series Forecasting (ARIMA, Prophet)', 'Exploratory Data Analysis (EDA) & Data Cleansing',
      'Data Visualization & Executive Storytelling', 'Customer Churn & Lifetime Value (LTV) Modeling'
    ],
    dsaFocus: ['Array Operations with Vectorized Broadcasting', 'Search & Filtering Algorithms', 'Statistical Calculations'],
    systemDesignFocus: ['Enterprise A/B Testing Metric Computation Platform', 'Dynamic Customer Churn Prediction Engine', 'E-Commerce Lifetime Value Forecasting Model'],
    hrBehavioralFocus: ['Communicating complex statistical findings to non-technical executives', 'Defending experiment results when counter-intuitive', 'Prioritizing data integrity'],
    difficultyDistribution: { easy: 25, medium: 60, hard: 15 }
  },

  // =========================================================================
  // 4. INFRASTRUCTURE AND CLOUD
  // =========================================================================
  'devops-engineer': {
    id: 'devops-engineer',
    name: 'DevOps Engineer',
    sector: 'Infrastructure and Cloud',
    badge: 'CI/CD & Automation',
    accentColor: '#F97316',
    description: 'Automates deployment pipelines, provisions infrastructure as code (Terraform), manages Kubernetes clusters, and monitors uptime.',
    primaryTechnologies: ['Docker', 'Kubernetes', 'Terraform', 'GitHub Actions', 'AWS/Azure', 'Prometheus/Grafana', 'Linux'],
    topics: [
      'Containerization & Docker Multi-Stage Builds', 'Kubernetes Architecture (Control Plane, Pods, Services, Ingress, Operators)',
      'Infrastructure as Code (Terraform State, Modules, Drift Detection)', 'CI/CD Pipelines (GitHub Actions / GitLab CI with Security Scans)',
      'Deployment Strategies (Blue-Green, Canary, Rolling Updates)', 'Linux System Administration & Bash Scripting',
      'Observability Stack (Prometheus Metrics, Grafana, OpenTelemetry, Loki)', 'Secrets Management (HashiCorp Vault, AWS Secrets Manager)'
    ],
    dsaFocus: ['Graph Dependency Trees', 'String Parsing & Log Filtering', 'Queue & Scheduling Implementations'],
    systemDesignFocus: ['Multi-Region Zero-Downtime Kubernetes Deployment Architecture', 'Automated Secure CI/CD Pipeline with Automated Rollback', 'Centralized Log Aggregation and Alerting System'],
    behavioralFocus: ['Leading blameless post-mortem retrospectives after outages', 'Enforcing security guardrails without slowing development teams', 'Incident triage under pressure'],
    difficultyDistribution: { easy: 25, medium: 60, hard: 15 }
  },

  'cloud-engineer': {
    id: 'cloud-engineer',
    name: 'Cloud Engineer',
    sector: 'Infrastructure and Cloud',
    badge: 'Cloud Architecture & Migration',
    accentColor: '#0284C7',
    description: 'Designs secure, highly available, and cost-optimized multi-region cloud infrastructures across AWS, Azure, or GCP.',
    primaryTechnologies: ['AWS / Azure', 'Terraform', 'VPC Networking', 'Serverless (Lambda/Cloud Functions)', 'IAM', 'CloudWatch'],
    topics: [
      'Cloud Well-Architected Framework (Security, Reliability, Cost, Performance)', 'Cloud Networking (VPC, Subnets, Route Tables, NAT, VPN, Direct Connect)',
      'Identity & Access Management (IAM Policies, Roles, Least Privilege)', 'Serverless Architecture (AWS Lambda, API Gateway, DynamoDB)',
      'Cloud Storage (S3 Storage Classes, Lifecycle Rules, Encryption at Rest/Transit)', 'Disaster Recovery Strategies (Backup & Restore, Pilot Light, Warm Standby, Multi-Region)',
      'FinOps & Cloud Cost Optimization', 'Cloud Migration Strategies (6 Rs: Rehost, Replatform, Refactor...)'
    ],
    dsaFocus: ['Graph Network Traversal', 'Hash Maps', 'Resource Cost Calculation Algorithms'],
    systemDesignFocus: ['Highly Available Multi-Tier Web Application on AWS with Auto-Scaling', 'Disaster Recovery Architecture with Sub-Minute RPO and RTO', 'Secure Multi-Account Cloud Foundation (AWS Organizations)'],
    behavioralFocus: ['Migrating mission-critical on-premises systems to the cloud without downtime', 'Balancing cloud security compliance with developer velocity', 'Cost reduction initiatives'],
    difficultyDistribution: { easy: 25, medium: 60, hard: 15 }
  },

  'cybersecurity-engineer': {
    id: 'cybersecurity-engineer',
    name: 'Cybersecurity Engineer',
    sector: 'Infrastructure and Cloud',
    badge: 'Security & DevSecOps',
    accentColor: '#DC2626',
    description: 'Protects enterprise systems against cyber threats, conducts penetration testing, enforces zero trust, and audits code vulnerabilities.',
    primaryTechnologies: ['Linux', 'Wireshark/Nmap', 'Burp Suite', 'OWASP Top 10', 'Cryptography (TLS/AES/RSA)', 'SIEM/SOAR'],
    topics: [
      'OWASP Top 10 Web Vulnerabilities (SQLi, XSS, SSRF, IDOR, Broken Auth)', 'Zero Trust Architecture & Principle of Least Privilege',
      'Modern Cryptography (Symmetric vs Asymmetric, Hashing, Salt, TLS 1.3)', 'Network Security (Firewalls, IDS/IPS, WAF, DDoS Mitigation)',
      'DevSecOps (SAST, DAST, Container Vulnerability Scanning)', 'Identity & Access Management (MFA, SSO, SAML, OAuth 2.0)',
      'Incident Response & Forensic Investigation', 'Cloud Security Posture Management (CSPM)'
    ],
    dsaFocus: ['Cryptographic Hash Algorithms', 'Graph Attack Trees', 'Bitwise XOR & Encryption Operations', 'Trie / IP Matching'],
    systemDesignFocus: ['Enterprise Zero Trust Access Proxy with Continuous Authentication', 'Centralized Security Information and Event Management (SIEM) Ingestion Pipeline', 'Automated Web Application Firewall (WAF) Rule Engine'],
    behavioralFocus: ['Coaching developers on security vulnerabilities constructively', 'Managing high-stakes security incidents with calm leadership', 'Balancing usability with security gates'],
    difficultyDistribution: { easy: 20, medium: 55, hard: 25 }
  },

  'site-reliability-engineer': {
    id: 'site-reliability-engineer',
    name: 'Site Reliability Engineer',
    sector: 'Infrastructure and Cloud',
    badge: 'Reliability & Chaos Eng',
    accentColor: '#EA580C',
    description: 'Applies software engineering to operations problems. Manages SLIs/SLOs, error budgets, incident command, and chaos engineering.',
    primaryTechnologies: ['Go/Python', 'Kubernetes', 'Prometheus', 'Linux Kernel', 'Chaos Mesh', 'Terraform'],
    topics: [
      'SRE Principles: SLIs, SLOs, SLAs & Error Budgets', 'Incident Response & On-Call Engineering Command',
      'Eliminating Toil through Automation', 'Capacity Planning & Auto-Scaling Architectures',
      'Chaos Engineering & Resilience Testing', 'Distributed Tracing with OpenTelemetry',
      'Linux Kernel Tuning (TCP sockets, epoll, ulimit)', 'Disaster Recovery Drills (GameDays)'
    ],
    dsaFocus: ['Queue & Scheduling Algorithms', 'Sliding Window Rate Counters', 'Heap for Event Timers', 'Hash Maps'],
    systemDesignFocus: ['High-Frequency Alerting Engine with Deduplication & Flapping Prevention', 'Global Multi-Region Failover Controller', 'Automated Canary Analysis & Rollback Controller'],
    behavioralFocus: ['Running blameless post-mortems after severe downtime', 'Enforcing error budget freezes when stability is compromised', 'On-call sustainability'],
    difficultyDistribution: { easy: 20, medium: 55, hard: 25 }
  },

  // =========================================================================
  // 5. OTHER TECHNOLOGY ROLES
  // =========================================================================
  'android-developer': {
    id: 'android-developer',
    name: 'Android Developer',
    sector: 'Other Technology Roles',
    badge: 'Mobile Engineering',
    accentColor: '#3DDC84',
    description: 'Builds native Android applications using Kotlin, Jetpack Compose, Coroutines, Flow, Dagger Hilt, and Clean Architecture.',
    primaryTechnologies: ['Kotlin', 'Jetpack Compose', 'Coroutines & Flow', 'Dagger Hilt', 'Room DB', 'Retrofit'],
    topics: [
      'Activity & Fragment Lifecycle', 'Jetpack Compose State Hoisting & Recomposition Optimization',
      'Kotlin Coroutines & Flow (StateFlow, SharedFlow, Dispatchers)', 'Dependency Injection with Dagger Hilt',
      'Local Storage with Room DB & Paging 3', 'Network Layer with Retrofit & OkHttp Interceptors',
      'Background Work with WorkManager', 'Clean Architecture (MVI / MVVM)'
    ],
    dsaFocus: ['Recycler / LazyList Memory Optimization', 'Tree Traversal for View Hierarchies', 'LRU Cache for Image Loading'],
    systemDesignFocus: ['Offline-First Mobile App with Bi-Directional Room-Cloud Sync', 'Real-Time Chat Mobile Application with Local Message Queue', 'Image Loading & In-Memory Bitmap Caching Library'],
    behavioralFocus: ['Optimizing apps for low-end devices with limited memory', 'Navigating breaking Android OS version updates', 'Collaboration with designers'],
    difficultyDistribution: { easy: 25, medium: 60, hard: 15 }
  },

  'ios-developer': {
    id: 'ios-developer',
    name: 'iOS Developer',
    sector: 'Other Technology Roles',
    badge: 'Mobile Engineering',
    accentColor: '#007AFF',
    description: 'Builds native iOS applications using Swift, SwiftUI, Combine, Swift Concurrency (Async/Await, Actors), and CoreData/SwiftData.',
    primaryTechnologies: ['Swift 5.9+', 'SwiftUI', 'Swift Concurrency', 'Combine', 'CoreData / SwiftData', 'UIKit'],
    topics: [
      'Swift Memory Management (ARC, Retain Cycles, Weak vs Unowned)', 'SwiftUI State & Data Flow (@State, @Binding, @Observable)',
      'Modern Swift Concurrency (Actors, Tasks, Sendable Protocol)', 'Combine Framework (Publishers, Subscribers, Operators)',
      'Local Persistence with CoreData / SwiftData', 'Network Layer with URLSession & Decodable',
      'App Architecture (MVVM, Clean Swift, VIPER)', 'Memory Profiling with Xcode Instruments'
    ],
    dsaFocus: ['Custom Linked Lists', 'LRU Image Caches', 'Tree Traversals', 'Sorting Algorithms'],
    systemDesignFocus: ['Offline-First iOS Application with Background BackgroundTasks Sync', 'High-Performance Video Feed with Prefetching in SwiftUI', 'Real-Time Financial Stock Tracker with CoreData Caching'],
    behavioralFocus: ['Resolving subtle memory retain cycles with Instruments', 'Supporting legacy iOS versions while adopting new SwiftUI APIs', 'Craftsmanship'],
    difficultyDistribution: { easy: 25, medium: 60, hard: 15 }
  },

  'qa-engineer': {
    id: 'qa-engineer',
    name: 'QA Engineer / Automation Tester',
    sector: 'Other Technology Roles',
    badge: 'Testing & Quality Engineering',
    accentColor: '#10B981',
    description: 'Designs end-to-end automation frameworks, API testing suites, performance load tests, and ensures zero production defects.',
    primaryTechnologies: ['Selenium', 'Playwright', 'Cypress', 'Postman/Newman', 'JMeter', 'Python/Java/JavaScript'],
    topics: [
      'Test Automation Framework Design (Page Object Model, BDD/Cucumber)', 'API Testing & Validation (Status Codes, Schema Validation, Auth)',
      'End-to-End Browser Automation with Playwright / Cypress', 'Performance & Load Testing with JMeter / k6',
      'Test Pyramid (Unit, Integration, Component, E2E)', 'CI/CD Test Integration & Flaky Test Stabilization',
      'Defect Lifecycle & Root Cause Analysis', 'Security & Accessibility Testing Basics'
    ],
    dsaFocus: ['String Matching & Regex', 'Array Assertions', 'Tree Traversals (DOM Parsing)'],
    systemDesignFocus: ['Scalable Parallel Test Execution Grid with Docker', 'Automated API Regression Test Suite in CI/CD Pipeline', 'Synthetic Monitoring & E2E Health Check Framework'],
    behavioralFocus: ['Advocating for software quality under aggressive release schedules', 'Investigating non-reproducible flaky test runs', 'Collaborating with developers constructively'],
    difficultyDistribution: { easy: 35, medium: 55, hard: 10 }
  },

  'database-developer': {
    id: 'database-developer',
    name: 'Database Developer / DBA',
    sector: 'Other Technology Roles',
    badge: 'Data Persistence & Storage',
    accentColor: '#336791',
    description: 'Specializes in database query optimization, index tuning, transaction isolation, replication, sharding, and schema architecture.',
    primaryTechnologies: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'PL/pgSQL / T-SQL', 'Cassandra'],
    topics: [
      'ACID Properties & Transaction Isolation Levels (MVCC, Locking)', 'Index Architectures (B-Trees, Hash, GiST, GIN, Composite Indexes)',
      'Query Optimization & Execution Plans (EXPLAIN ANALYZE)', 'Database Sharding & Horizontal Partitioning',
      'Replication Strategies (Active-Active, Active-Passive, Read Replicas)', 'Normalization (1NF to 3NF) vs Denormalization',
      'NoSQL Storage Models (Key-Value, Document, Columnar, Graph)', 'Backup, Disaster Recovery & Point-In-Time Recovery'
    ],
    dsaFocus: ['B-Trees & B+ Trees', 'Hash Tables & Hashing Functions', 'External Sorting', 'Graph Traversals'],
    systemDesignFocus: ['Globally Sharded Database Architecture for 100M+ Users', 'High-Throughput Timeseries Metric Storage Schema', 'Zero-Downtime Database Migration Strategy'],
    behavioralFocus: ['Preventing accidental table lockups during production migrations', 'Balancing normalization purity with high-throughput query performance', 'Collaborating with backend engineers'],
    difficultyDistribution: { easy: 25, medium: 60, hard: 15 }
  },

  'software-architect': {
    id: 'software-architect',
    name: 'Software Architect',
    sector: 'Other Technology Roles',
    badge: 'Enterprise Architecture & Scale',
    accentColor: '#7C3AED',
    description: 'Guides high-level system design, technology evaluation, microservices boundaries, domain-driven design (DDD), and resilience.',
    primaryTechnologies: ['Distributed Systems', 'Cloud Native (AWS/Azure)', 'Domain-Driven Design', 'Event-Driven Architectures', 'Kafka', 'Kubernetes'],
    topics: [
      'Domain-Driven Design (Bounded Contexts, Ubiquitous Language, Aggregates)', 'Distributed Systems Fallacies & CAP Theorem',
      'Event-Driven Architecture & Event Sourcing (CQRS)', 'Microservices Decomposition & API Gateway Patterns',
      'Resiliency Patterns (Circuit Breakers, Bulkheads, Outbox Pattern)', 'Technology Selection & Trade-Off Matrix (ADRs)',
      'Security Architecture & Zero Trust Principles', 'Scalability to Millions of Concurrent Users'
    ],
    dsaFocus: ['Graph Dependency Algorithms', 'Consistent Hashing Rings', 'Bloom Filters & Count-Min Sketch', 'Tree Traversals'],
    systemDesignFocus: ['Enterprise Financial Core Banking Platform Architecture', 'Global Content Delivery & Streaming Network with Edge Compute', 'Next-Gen Multi-Tenant SaaS Platform with Zero-Downtime Upgrades'],
    behavioralFocus: ['Aligning technical architecture with commercial business strategy', 'Influencing without direct authority across engineering teams', 'Communicating complex trade-offs to executives'],
    difficultyDistribution: { easy: 10, medium: 50, hard: 40 }
  },

  'embedded-systems-engineer': {
    id: 'embedded-systems-engineer',
    name: 'Embedded Systems Engineer',
    sector: 'Other Technology Roles',
    badge: 'Hardware & Firmware',
    accentColor: '#059669',
    description: 'Develops low-level firmware and embedded software running on microcontrollers (ARM Cortex, ESP32) with RTOS and protocols.',
    primaryTechnologies: ['Embedded C', 'C++', 'ARM Cortex-M', 'FreeRTOS', 'SPI/I2C/UART/CAN', 'Oscilloscopes/Logic Analyzers'],
    topics: [
      'Microcontroller Architecture (Registers, Timers, DMA, Interrupts)', 'Communication Protocols (I2C, SPI, UART, CAN Bus)',
      'Real-Time Operating Systems (FreeRTOS Tasks, Queues, Semaphores)', 'Low-Power Sleep Modes & Battery Optimization',
      'Memory Constraints (SRAM vs Flash, Stack Overflow Detection)', 'Bootloaders & Firmware Over-The-Air (FOTA) Updates',
      'Hardware Debugging (JTAG, SWD, Logic Analyzers)', 'Safety-Critical Standards (MISRA C)'
    ],
    dsaFocus: ['Circular Buffers / Ring Buffers', 'Bit Manipulation & Bitmasks', 'Linked Lists', 'State Machines'],
    systemDesignFocus: ['Battery-Powered IoT Sensor Node with FOTA', 'CAN Bus Automotive Telemetry Gateway', 'Medical Device Firmware with Fail-Safe Redundancy'],
    behavioralFocus: ['Working collaboratively between hardware and software teams', 'Debugging intermittent physical signal glitches with patience', 'Commitment to safety-critical reliability'],
    difficultyDistribution: { easy: 25, medium: 55, hard: 20 }
  }
};

/**
 * Get role specification with safe fallback to software-engineer
 */
export function getRoleSpecification(roleId) {
  if (!roleId) return UNIVERSAL_ROLE_REGISTRY['software-engineer'];
  const key = roleId.toLowerCase().replace(/[^a-z0-9-]/g, '').trim();

  if (UNIVERSAL_ROLE_REGISTRY[key]) {
    return UNIVERSAL_ROLE_REGISTRY[key];
  }

  // Search by name match
  for (const [id, role] of Object.entries(UNIVERSAL_ROLE_REGISTRY)) {
    if (role.name.toLowerCase().includes(key) || key.includes(id)) {
      return role;
    }
  }

  return UNIVERSAL_ROLE_REGISTRY['software-engineer'];
}

/**
 * Register a new technology role dynamically
 */
export function registerNewRole(roleSpec) {
  if (!roleSpec || !roleSpec.id || !roleSpec.name) {
    throw new Error('Role specification must have an id and name');
  }
  const key = roleSpec.id.toLowerCase().trim();
  UNIVERSAL_ROLE_REGISTRY[key] = {
    ...roleSpec,
    accentColor: roleSpec.accentColor || '#6366F1',
    topics: roleSpec.topics || ['Core Technical Concepts', 'Problem Solving', 'System Design'],
    difficultyDistribution: roleSpec.difficultyDistribution || { easy: 25, medium: 55, hard: 20 }
  };
  return UNIVERSAL_ROLE_REGISTRY[key];
}

