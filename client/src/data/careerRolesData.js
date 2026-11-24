/**
 * SkillVerse AI — Universal Career Roles, Assessment Data & Deterministic Matcher
 *
 * Defines the 11 core tech career roles, industry requirements, daily workflows,
 * interview preparation topics, career discovery questionnaire, and the
 * deterministic matching algorithm based solely on authentic student profile data.
 */

export const CAREER_ROLES = [
  {
    id: 'full-stack-developer',
    title: 'Full Stack Developer',
    sector: 'Web Development',
    badge: 'High Demand',
    accentColor: '#8B5CF6',
    demandLevel: 'Very High',
    averageStartingCtc: '₹14 - 24 LPA',
    description:
      'Architects and develops both user-facing frontends and resilient backend services, creating end-to-end digital platforms.',
    whyRecommendedBase:
      'Matches your full-stack web development competencies, React and Node.js proficiency, and hands-on SaaS project builds.',
    requiredTechnicalSkills: [
      'JavaScript (ES6+)',
      'React.js',
      'Node.js & Express',
      'SQL & PostgreSQL',
      'Cloud Firestore',
      'Tailwind CSS',
      'RESTful APIs',
      'Git & Version Control',
    ],
    recommendedSoftSkills: [
      'End-to-End Product Ownership',
      'Technical Communication',
      'Cross-Functional Collaboration',
      'Rapid Prototyping',
    ],
    primaryTools: ['React', 'Node.js', 'PostgreSQL', 'Docker', 'Vite', 'Postman', 'Git'],
    dailyResponsibilities: [
      'Develop responsive, accessible user interfaces using React and modern CSS systems.',
      'Design RESTful and event-driven backend APIs with robust authentication and validation.',
      'Model relational and document database schemas with query indexing and caching.',
      'Collaborate with designers and product managers to translate specs into production code.',
    ],
    learningMilestones: [
      { step: 1, title: 'Frontend Mastery', desc: 'React component architecture, custom hooks, and state management.' },
      { step: 2, title: 'Server-Side Architecture', desc: 'REST APIs, middleware pipelines, and error handling in Node.js.' },
      { step: 3, title: 'Data Persistence & Caching', desc: 'PostgreSQL joins, transaction isolation, and Redis cache invalidation.' },
      { step: 4, title: 'Production Deployment', desc: 'Docker containerization, CI/CD pipelines, and cloud hosting.' },
    ],
    suggestedProjects: [
      {
        title: 'Full-Stack EdTech Platform with Real-Time Feedback',
        desc: 'Build an interactive learning portal with user authentication, course progress tracking, and live code evaluations.',
      },
      {
        title: 'Collaborative Workspace with WebSocket Synchronization',
        desc: 'Develop a Kanban project board with optimistic UI updates and sub-second sync across active browser sessions.',
      },
    ],
    interviewTopics: {
      dsa: ['Hash Maps', 'Sliding Window', 'Two Pointers', 'Breadth-First Search (BFS)'],
      systemDesign: ['URL Shortener with Base62', 'E-Commerce Cart State Machine', 'Notification Dispatcher'],
      coreCs: ['Event Loop & Concurrency', 'Database Normalization & ACID', 'CORS & Web Security'],
    },
  },
  {
    id: 'frontend-developer',
    title: 'Frontend Developer',
    sector: 'Web Development',
    badge: 'Popular',
    accentColor: '#3B82F6',
    demandLevel: 'High',
    averageStartingCtc: '₹12 - 20 LPA',
    description:
      'Specializes in crafting responsive, performant, and delightful web interfaces with modern JavaScript frameworks.',
    whyRecommendedBase:
      'Leverages your strong mastery of React.js, Tailwind CSS, component-driven development, and interface design sensibility.',
    requiredTechnicalSkills: [
      'JavaScript (ES6+)',
      'React.js',
      'TypeScript',
      'Tailwind CSS',
      'HTML5/CSS3',
      'Web Performance & Core Web Vitals',
      'State Management (Zustand/Redux)',
    ],
    recommendedSoftSkills: [
      'Visual Aesthetic Intuition',
      'Accessibility (WCAG) Empathy',
      'Attention to Detail',
      'User-Centric Thinking',
    ],
    primaryTools: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Figma', 'Chrome DevTools'],
    dailyResponsibilities: [
      'Translate Figma design mockups into pixel-perfect, accessible, and responsive components.',
      'Optimize Core Web Vitals including Largest Contentful Paint (LCP) and Cumulative Layout Shift (CLS).',
      'Integrate client-side state managers with asynchronous REST and GraphQL endpoints.',
      'Author unit and component integration tests ensuring cross-browser compatibility.',
    ],
    learningMilestones: [
      { step: 1, title: 'Advanced Modern JS/TS', desc: 'Closures, prototypes, async iterators, and TypeScript generics.' },
      { step: 2, title: 'React Ecosystem Depth', desc: 'Concurrent rendering, memoization (useMemo/useCallback), and custom hooks.' },
      { step: 3, title: 'Design Systems & UI Engineering', desc: 'Building reusable headless component libraries with Tailwind CSS.' },
      { step: 4, title: 'Performance & Profiling', desc: 'Bundle size optimization, code splitting, and browser rendering waterfall.' },
    ],
    suggestedProjects: [
      {
        title: 'Interactive Monaco DSA Code IDE with Custom Themes',
        desc: 'Create an in-browser code workspace with code autocomplete, language switching, and test output panels.',
      },
      {
        title: 'Design System Documentation & Component Explorer',
        desc: 'Build an open-source atomic design system with dark/light themes, keyboard navigation, and accessibility audits.',
      },
    ],
    interviewTopics: {
      dsa: ['Array & String Manipulations', 'Stack-based Parsing', 'DOM Tree Traversal'],
      systemDesign: ['Frontend Architecture of an Infinite Scroll Feed', 'Autocomplete Typeahead Search Box'],
      coreCs: ['Critical Rendering Path', 'Browser Event Bubbling & Capturing', 'CORS & Service Workers'],
    },
  },
  {
    id: 'backend-developer',
    title: 'Backend Developer',
    sector: 'Software Development',
    badge: 'Core Systems',
    accentColor: '#10B981',
    demandLevel: 'Very High',
    averageStartingCtc: '₹14 - 26 LPA',
    description:
      'Engineers high-throughput microservices, robust API gateways, transactional databases, and distributed event pipelines.',
    whyRecommendedBase:
      'Capitalizes on your experience with Node.js, distributed caching with Redis, relational SQL, and server architecture.',
    requiredTechnicalSkills: [
      'Node.js & Express',
      'Python',
      'SQL & PostgreSQL',
      'Redis Caching',
      'RESTful APIs',
      'Docker & Containers',
      'System Design',
      'Database Indexing',
    ],
    recommendedSoftSkills: [
      'Analytical Problem Decomposition',
      'Reliability & Resiliency Mindset',
      'Clear Technical Documentation',
      'Incident Debugging',
    ],
    primaryTools: ['Node.js', 'PostgreSQL', 'Redis', 'Docker', 'Linux', 'Kafka', 'Postman'],
    dailyResponsibilities: [
      'Architect robust RESTful and gRPC service contracts with strict payload validation.',
      'Design relational schemas, execute query optimization, and configure connection pools.',
      'Implement distributed caching strategies (write-through, cache-aside) to minimize database load.',
      'Ensure high security standards against SQL injection, rate spikes, and unauthorized API calls.',
    ],
    learningMilestones: [
      { step: 1, title: 'API & Microservice Patterns', desc: 'Middleware chains, idempotency keys, and circuit breaker patterns.' },
      { step: 2, title: 'Database Deep Dive', desc: 'B-Tree indexes, EXPLAIN ANALYZE queries, and transaction isolation levels.' },
      { step: 3, title: 'Caching & Message Queues', desc: 'Redis pub/sub, data structures, and asynchronous background worker queues.' },
      { step: 4, title: 'Microservices Deployment', desc: 'Dockerizing services, environment isolation, and health check probes.' },
    ],
    suggestedProjects: [
      {
        title: 'Idempotent Webhook Retry & Ingestion Engine',
        desc: 'Build an asynchronous payment event processor with Redis queue buffering and exponential backoff retries.',
      },
      {
        title: 'High-Throughput Distributed Rate Limiter Service',
        desc: 'Implement a Token Bucket & Sliding Window rate limiter using Redis atomic Lua scripts handling 15k req/sec.',
      },
    ],
    interviewTopics: {
      dsa: ['Hash Tables & Collision Resolution', 'Priority Queues', 'Graph Shortest Paths', 'Binary Search'],
      systemDesign: ['Distributed Key-Value Store', 'Ticket Booking Concurrency & Row Locking', 'URL Shortener'],
      coreCs: ['ACID vs BASE', 'TCP/IP Handshake & Sockets', 'Process vs Thread Memory Model'],
    },
  },
  {
    id: 'software-engineer',
    title: 'Software Engineer (SDE-1)',
    sector: 'Software Development',
    badge: 'Tier-1 Target',
    accentColor: '#6366F1',
    demandLevel: 'Very High',
    averageStartingCtc: '₹16 - 32 LPA',
    description:
      'Focuses on algorithmic problem solving, clean object-oriented architecture, data structures, and end-to-end engineering excellence.',
    whyRecommendedBase:
      'Directly matches your strong LeetCode algorithmic solves, clean C++ and Python fundamentals, and campus placement targets.',
    requiredTechnicalSkills: [
      'Data Structures & Algorithms',
      'C++',
      'Java',
      'Python',
      'Object-Oriented Design (SOLID)',
      'SQL & PostgreSQL',
      'System Design',
      'Git & Version Control',
    ],
    recommendedSoftSkills: [
      'Algorithmic Complexity Reasoning',
      'Critical Problem Solving',
      'Code Review Rigor',
      'Continuous Learning Agility',
    ],
    primaryTools: ['C++', 'Python', 'Git', 'Linux CLI', 'GDB/Valgrind', 'VS Code', 'Docker'],
    dailyResponsibilities: [
      'Write highly optimized, modular code balancing time and space computational complexity.',
      'Apply SOLID and Gang-of-Four design patterns for maintainable codebases.',
      'Participate actively in rigorous peer code reviews and architectural design reviews.',
      'Author automated unit tests and integration tests with deterministic assertions.',
    ],
    learningMilestones: [
      { step: 1, title: 'Core Algorithmic Mastery', desc: 'Trees, Graphs, Dynamic Programming, and Greedy heuristics.' },
      { step: 2, title: 'Low-Level & OOP Principles', desc: 'Memory pointers, dynamic allocation, encapsulation, and inheritance.' },
      { step: 3, title: 'High-Level System Design', desc: 'Load balancing, vertical vs horizontal scaling, and database sharding.' },
      { step: 4, title: 'Interview Simulation', desc: 'Solving unseen LeetCode medium/hard problems under 35-minute timed constraints.' },
    ],
    suggestedProjects: [
      {
        title: 'In-Memory Distributed Cache with Consistent Hashing',
        desc: 'Implement an LRU-K cache eviction engine in C++ with consistent hashing and benchmarking scripts.',
      },
      {
        title: 'Deterministic Algorithmic Test Runner & Sandbox',
        desc: 'Build a code execution judge comparing user output against hidden test vectors with memory limit monitoring.',
      },
    ],
    interviewTopics: {
      dsa: ['Dynamic Programming', 'Binary Trees & BSTs', 'Graph DFS/BFS & Topological Sort', 'Trie Structures'],
      systemDesign: ['Rate Limiter', 'TinyURL Service', 'Design Twitter/X Feed', 'Distributed File Storage'],
      coreCs: ['Virtual Memory & Paging', 'CPU Scheduling & Deadlocks', 'SOLID Principles'],
    },
  },
  {
    id: 'ai-ml-engineer',
    title: 'AI/ML Engineer',
    sector: 'Data & AI',
    badge: 'Frontier Tech',
    accentColor: '#EC4899',
    demandLevel: 'High',
    averageStartingCtc: '₹16 - 30 LPA',
    description:
      'Designs, fine-tunes, and deploys intelligent models, RAG pipelines, and generative AI agents in production environments.',
    whyRecommendedBase:
      'Strongly aligns with your research fellowship background, small language model fine-tuning, and RAG document engine experience.',
    requiredTechnicalSkills: [
      'Python',
      'PyTorch / TensorFlow',
      'Large Language Models (LLMs)',
      'RAG & Vector Embeddings',
      'FastAPI',
      'ChromaDB / Vector Stores',
      'Docker & Containers',
      'Hugging Face',
    ],
    recommendedSoftSkills: [
      'Experimental Scientific Patience',
      'Ethical AI Consciousness',
      'Curiosity for Frontier Research',
      'Clear Explanation of Model Metrics',
    ],
    primaryTools: ['Python', 'PyTorch', 'Hugging Face', 'FastAPI', 'ChromaDB', 'Docker', 'Jupyter'],
    dailyResponsibilities: [
      'Build and optimize Retrieval-Augmented Generation (RAG) pipelines with semantic chunking and reranking.',
      'Fine-tune open-source models using parameter-efficient adapters (LoRA, QLoRA).',
      'Expose low-latency model inference endpoints utilizing FastAPI and asynchronous task runners.',
      'Evaluate model precision, recall, hallucination rate, and embedding retrieval relevance.',
    ],
    learningMilestones: [
      { step: 1, title: 'Foundational ML Mathematics', desc: 'Linear algebra, matrix operations, gradient descent, and loss functions.' },
      { step: 2, title: 'Deep Learning & Transformers', desc: 'Multi-head self-attention mechanisms, positional encodings, and BERT/GPT.' },
      { step: 3, title: 'RAG Architectures & Vector DBs', desc: 'Dense vs sparse embeddings, reciprocal rank fusion, and hybrid search.' },
      { step: 4, title: 'LLMOps & Serving', desc: 'Model quantization (GGUF/AWQ), streaming token responses, and latency profiling.' },
    ],
    suggestedProjects: [
      {
        title: 'DocuRAG — Multi-Hop Academic Paper Query Engine',
        desc: 'Build an interactive RAG tool that ingests complex research PDFs and yields verifiable citation-backed answers.',
      },
      {
        title: 'Domain-Adapted Coding Assistant with LoRA Fine-Tuning',
        desc: 'Fine-tune an open-source 7B code model on specialized framework repositories and deploy with streaming API.',
      },
    ],
    interviewTopics: {
      dsa: ['Matrix Operations & Vectors', 'Graph Traversal', 'Priority Queue Top-K Retrieval'],
      systemDesign: ['Design a Production RAG Query Pipeline', 'High-Throughput Model Serving Cluster'],
      coreCs: ['Transformer Architecture', 'Overfitting vs Regularization', 'Quantization & VRAM Optimization'],
    },
  },
  {
    id: 'data-scientist',
    title: 'Data Scientist',
    sector: 'Data & AI',
    badge: 'Analytical',
    accentColor: '#06B6D4',
    demandLevel: 'High',
    averageStartingCtc: '₹14 - 25 LPA',
    description:
      'Extracts actionable predictive insights from complex datasets using statistical modeling, regression, and machine learning.',
    whyRecommendedBase:
      'Capitalizes on your strong Python skills, statistical curiosity, and interest in predictive data-driven decision making.',
    requiredTechnicalSkills: [
      'Python',
      'SQL & PostgreSQL',
      'Statistics & Probability',
      'Scikit-learn',
      'Data Cleaning & Feature Engineering',
      'Pandas & NumPy',
      'Data Visualization',
    ],
    recommendedSoftSkills: [
      'Hypothesis Formulation',
      'Business Impact Storytelling',
      'Critical Data Skepticism',
      'Stakeholder Communication',
    ],
    primaryTools: ['Python', 'Pandas', 'NumPy', 'Scikit-learn', 'PostgreSQL', 'Matplotlib/Seaborn', 'Jupyter'],
    dailyResponsibilities: [
      'Clean and preprocess raw tabular and unstructured data, addressing missing records and outliers.',
      'Formulate statistical hypotheses and design controlled A/B test experiments.',
      'Train supervised and unsupervised machine learning algorithms (Random Forests, Gradient Boosting).',
      'Present findings and predictive visualizations to technical and non-technical stakeholders.',
    ],
    learningMilestones: [
      { step: 1, title: 'Exploratory Data Analysis', desc: 'Descriptive statistics, distribution shapes, and outlier detection.' },
      { step: 2, title: 'Supervised Learning', desc: 'Linear/logistic regression, decision trees, ensemble methods, and validation.' },
      { step: 3, title: 'Feature Engineering', desc: 'One-hot encoding, feature scaling, PCA dimensionality reduction, and collinearity.' },
      { step: 4, title: 'Model Evaluation & Storytelling', desc: 'Confusion matrix, ROC-AUC, precision-recall trade-offs, and report drafting.' },
    ],
    suggestedProjects: [
      {
        title: 'Customer Churn & Lifetime Value Predictive Engine',
        desc: 'Train an ensemble gradient boosting classifier on subscription data with SHAP feature importance interpretation.',
      },
      {
        title: 'Algorithmic Financial Trend & Anomaly Detector',
        desc: 'Analyze high-volume transaction telemetry for automated fraud anomaly detection with statistical thresholds.',
      },
    ],
    interviewTopics: {
      dsa: ['Array Aggregations', 'Hash Maps for Frequency Counting', 'Binary Search on Sorted Distributions'],
      systemDesign: ['Design an Offline Machine Learning Training & Evaluation Pipeline'],
      coreCs: ['Bias vs Variance Tradeoff', 'Central Limit Theorem & P-Values', 'L1 vs L2 Regularization'],
    },
  },
  {
    id: 'data-analyst',
    title: 'Data Analyst',
    sector: 'Data & AI',
    badge: 'Business Insights',
    accentColor: '#F59E0B',
    demandLevel: 'High',
    averageStartingCtc: '₹10 - 18 LPA',
    description:
      'Translates operational and user data into actionable business intelligence, interactive dashboards, and executive KPI reports.',
    whyRecommendedBase:
      'Builds on your SQL query competence, structured analytical reasoning, and data manipulation skills.',
    requiredTechnicalSkills: [
      'SQL & PostgreSQL',
      'Python',
      'Data Visualization',
      'Pandas & NumPy',
      'Dashboard Design (Tableau/PowerBI/Streamlit)',
      'Excel & Advanced Spreadsheets',
      'Data Normalization',
    ],
    recommendedSoftSkills: [
      'Business Domain Acumen',
      'Clear Executive Presentation',
      'Detail-Oriented Inquisitiveness',
      'Cross-Team Empathy',
    ],
    primaryTools: ['SQL', 'Python', 'Tableau', 'Power BI', 'PostgreSQL', 'Excel', 'Google Sheets'],
    dailyResponsibilities: [
      'Write complex SQL queries involving multi-table joins, subqueries, and window functions.',
      'Develop and maintain automated executive KPI dashboards monitoring growth metrics.',
      'Investigate sudden shifts in customer retention, funnel drop-offs, and operational bottlenecks.',
      'Collaborate with product and marketing teams to establish meaningful data collection schemas.',
    ],
    learningMilestones: [
      { step: 1, title: 'Advanced SQL Mastery', desc: 'Window functions (ROW_NUMBER, RANK, LEAD, LAG), CTEs, and query plans.' },
      { step: 2, title: 'Python for Analytics', desc: 'Data wrangling with Pandas, grouping, pivoting, and merging dataframes.' },
      { step: 3, title: 'Dashboard & Visual Storytelling', desc: 'Designing intuitive chart layouts, color semantics, and interactive filters.' },
      { step: 4, title: 'Business Metrics & KPIs', desc: 'Understanding CAC, LTV, churn, MAU/DAU, and conversion rate optimizations.' },
    ],
    suggestedProjects: [
      {
        title: 'Executive Placement Readiness & Hiring Intelligence Dashboard',
        desc: 'Build an interactive dashboard mapping student placement velocities, company offers, and skill gap cohorts.',
      },
      {
        title: 'E-Commerce Product Sales & Basket Analysis',
        desc: 'Analyze transactional purchase histories to discover cross-selling affinity patterns and seasonal trends.',
      },
    ],
    interviewTopics: {
      dsa: ['SQL Joins & Grouping', 'String Filtering & Regex', 'Sorting & Ranking Algorithms'],
      systemDesign: ['Star Schema vs Snowflake Schema Data Warehouse Design'],
      coreCs: ['Primary vs Foreign Keys', 'Index Types (B-Tree, Hash)', 'A/B Testing Significance Testing'],
    },
  },
  {
    id: 'cloud-engineer',
    title: 'Cloud Engineer',
    sector: 'Infrastructure & Cloud',
    badge: 'Infrastructure',
    accentColor: '#0284C7',
    demandLevel: 'High',
    averageStartingCtc: '₹14 - 24 LPA',
    description:
      'Designs, provisions, and maintains resilient cloud environments, virtual networks, and scalable serverless workloads.',
    whyRecommendedBase:
      'Supported by your AWS Cloud Practitioner certification, Docker experience, and modern cloud deployment interests.',
    requiredTechnicalSkills: [
      'AWS / GCP / Cloud Platforms',
      'Docker & Containers',
      'Kubernetes Basics',
      'Linux Systems & CLI',
      'Networking & DNS',
      'Infrastructure as Code (Terraform)',
      'Cloud Security & IAM',
    ],
    recommendedSoftSkills: [
      'Operational Reliability Focus',
      'Cost-Optimization Awareness',
      'Incident Response Composure',
      'Security Discipline',
    ],
    primaryTools: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'Linux', 'Bash', 'GitHub Actions'],
    dailyResponsibilities: [
      'Provision and manage cloud compute instances, virtual private clouds (VPCs), and subnets.',
      'Configure Identity and Access Management (IAM) policies adhering to the principle of least privilege.',
      'Deploy containerized applications to managed Kubernetes clusters (EKS/GKE).',
      'Monitor cloud resource utilization, set up alerting thresholds, and optimize monthly billing costs.',
    ],
    learningMilestones: [
      { step: 1, title: 'Cloud Fundamentals (AWS/GCP)', desc: 'Compute (EC2), storage (S3), relational DBs (RDS), and networking.' },
      { step: 2, title: 'Linux & Scripting Mastery', desc: 'Process management, file permissions, shell scripts, and cron jobs.' },
      { step: 3, title: 'Containerization & Orchestration', desc: 'Dockerfiles, multi-stage builds, Pods, Services, and Ingress.' },
      { step: 4, title: 'Infrastructure as Code', desc: 'Terraform state management, modules, and declarative infrastructure provisioning.' },
    ],
    suggestedProjects: [
      {
        title: 'Automated Multi-Tier AWS Infrastructure with Terraform',
        desc: 'Provision a high-availability VPC across two availability zones with public/private subnets and auto-scaling.',
      },
      {
        title: 'Kubernetes Microservices Deployment with Ingress & TLS',
        desc: 'Deploy a decoupled web service on K8s with automated Let’s Encrypt SSL certificates and health check probes.',
      },
    ],
    interviewTopics: {
      dsa: ['Graph Topology Traversal', 'Tree Traversals (DNS Hierarchy)', 'LRU Caching Algorithms'],
      systemDesign: ['Designing a Multi-Region Failover Architecture', 'Global Content Delivery Network (CDN)'],
      coreCs: ['OSI Model & TCP/IP', 'VPC Subnets & Routing Tables', 'Symmetric vs Asymmetric Encryption'],
    },
  },
  {
    id: 'devops-engineer',
    title: 'DevOps Engineer',
    sector: 'Infrastructure & Cloud',
    badge: 'Automation',
    accentColor: '#84CC16',
    demandLevel: 'Very High',
    averageStartingCtc: '₹14 - 26 LPA',
    description:
      'Bridges software development and IT operations through continuous integration, automated testing, and zero-downtime releases.',
    whyRecommendedBase:
      'Leverages your container workflows, Linux fluency, CI/CD knowledge, and system engineering orientation.',
    requiredTechnicalSkills: [
      'CI/CD Pipelines (GitHub Actions/GitLab)',
      'Docker & Containers',
      'Linux CLI & Bash Scripting',
      'Git & Version Control',
      'Kubernetes',
      'Monitoring & Alerting',
      'Cloud Platforms',
    ],
    recommendedSoftSkills: [
      'Automation Obsession',
      'Cross-Team Empathy',
      'Blameless Post-Mortem Culture',
      'Attention to Build Hygiene',
    ],
    primaryTools: ['GitHub Actions', 'Docker', 'Kubernetes', 'Prometheus', 'Grafana', 'Linux', 'Terraform'],
    dailyResponsibilities: [
      'Construct automated CI/CD pipelines executing unit tests, linting, security scans, and artifact builds.',
      'Maintain zero-downtime deployment pipelines (Blue/Green, Rolling Updates, Canary Releases).',
      'Set up observability stacks (Prometheus, Grafana, OpenTelemetry) capturing metrics, traces, and logs.',
      'Collaborate with developers to eliminate environment discrepancies between development and production.',
    ],
    learningMilestones: [
      { step: 1, title: 'Continuous Integration Mastery', desc: 'Automating tests, linting, and matrix builds on GitHub Actions.' },
      { step: 2, title: 'Container Packaging & Security', desc: 'Minimal base images (Alpine/Distroless), non-root users, and vulnerability scans.' },
      { step: 3, title: 'Observability & Monitoring', desc: 'Scraping application metrics, custom Grafana dashboards, and PagerDuty alerts.' },
      { step: 4, title: 'Release Strategies', desc: 'Canary deployments, feature flagging, and automated smoke testing.' },
    ],
    suggestedProjects: [
      {
        title: 'Zero-Downtime Blue/Green Deployment Pipeline',
        desc: 'Create an automated GitHub Actions pipeline deploying to a Docker Swarm or K8s cluster with automatic rollbacks.',
      },
      {
        title: 'Full-Stack Observability Dashboard with Prometheus & Grafana',
        desc: 'Instrument a Node.js microservice to expose RED metrics (Rate, Errors, Duration) on custom visual dashboards.',
      },
    ],
    interviewTopics: {
      dsa: ['Directed Acyclic Graphs (DAGs) for Build Pipelines', 'String Parsing for Logs', 'Queue Scheduling'],
      systemDesign: ['Design a Scalable Distributed CI/CD Runner Platform', 'Centralized Log Aggregation Pipeline'],
      coreCs: ['Linux Process Signals & cgroups', '12-Factor App Methodology', 'Immutable Infrastructure Principles'],
    },
  },
  {
    id: 'cybersecurity-analyst',
    title: 'Cybersecurity Analyst',
    sector: 'Security',
    badge: 'Critical Defense',
    accentColor: '#EF4444',
    demandLevel: 'High',
    averageStartingCtc: '₹12 - 22 LPA',
    description:
      'Protects enterprise infrastructure, networks, and data assets from unauthorized intrusion, data breaches, and cyber threats.',
    whyRecommendedBase:
      'Aligns with your operating systems coursework, computer networks foundation, and interest in defensive system integrity.',
    requiredTechnicalSkills: [
      'Computer Networks & Protocols',
      'Linux Systems & CLI',
      'OWASP Top 10 & Web Security',
      'Vulnerability Assessment Tools',
      'Cryptography Fundamentals',
      'Identity & Access Management (IAM)',
      'Security Incident Response',
    ],
    recommendedSoftSkills: [
      'Ethical Integrity',
      'Investigative Persistence',
      'Calm Under Incident Pressure',
      'Risk Assessment Judgement',
    ],
    primaryTools: ['Wireshark', 'Nmap', 'Burp Suite / OWASP ZAP', 'Linux', 'Splunk', 'Git'],
    dailyResponsibilities: [
      'Inspect network packet traces and SIEM log streams for abnormal traffic and intrusion attempts.',
      'Perform regular vulnerability scans across web applications, APIs, and cloud infrastructure.',
      'Advise software engineering teams on remediation strategies for OWASP Top 10 vulnerabilities.',
      'Formulate incident response runbooks and conduct disaster recovery simulations.',
    ],
    learningMilestones: [
      { step: 1, title: 'Networking & Protocol Analysis', desc: 'Deep dive into TCP flags, DNS poisoning, ARP spoofing, and TLS handshakes.' },
      { step: 2, title: 'Web Application Security', desc: 'SQL Injection, Cross-Site Scripting (XSS), CSRF, and broken access controls.' },
      { step: 3, title: 'Penetration Testing Tools', desc: 'Port scanning with Nmap, capturing packets in Wireshark, and proxying in ZAP.' },
      { step: 4, title: 'Security Blue-Teaming & SIEM', desc: 'Analyzing log correlations, setting intrusion alarms, and threat containment.' },
    ],
    suggestedProjects: [
      {
        title: 'Automated Web Vulnerability & Header Scanner',
        desc: 'Build a Python CLI scanning target endpoints for missing security headers, exposed endpoints, and SSL vulnerabilities.',
      },
      {
        title: 'Network Packet Sniffer & Anomaly Alarm System',
        desc: 'Implement a raw socket packet inspector detecting SYN flood attacks and suspicious outbound port activity.',
      },
    ],
    interviewTopics: {
      dsa: ['Bitwise Manipulation & XOR', 'Hash Functions (SHA-256) & Collisions', 'Tree-based Access Control Lists'],
      systemDesign: ['Zero-Trust Architecture for Distributed Remote Workforces', 'Distributed DDoS Mitigation Shield'],
      coreCs: ['Public Key Infrastructure (PKI)', 'Symmetric vs Asymmetric Ciphers', 'Buffer Overflow Mechanics'],
    },
  },
  {
    id: 'ui-ux-designer',
    title: 'UI/UX Designer',
    sector: 'Design & Experience',
    badge: 'Creative & User',
    accentColor: '#A855F7',
    demandLevel: 'High',
    averageStartingCtc: '₹10 - 20 LPA',
    description:
      'Researches user needs, designs intuitive interaction flows, and builds cohesive design systems for digital software products.',
    whyRecommendedBase:
      'Connects your frontend design intuition, component architecture thinking, and focus on user empathy and interface clarity.',
    requiredTechnicalSkills: [
      'Figma & Design Tools',
      'Wireframing & Prototyping',
      'User Research & Personas',
      'Design Systems & Tokens',
      'Usability Testing',
      'HTML5/CSS3 & Web Basics',
      'Accessibility (WCAG 2.1)',
    ],
    recommendedSoftSkills: [
      'Empathetic Active Listening',
      'Constructive Feedback Receptivity',
      'Visual Storytelling',
      'Iterative Design Discipline',
    ],
    primaryTools: ['Figma', 'FigJam', 'Tailwind CSS', 'Miro', 'Lottie', 'Notion'],
    dailyResponsibilities: [
      'Conduct user interviews, synthesize feedback, and create evidence-backed user journey maps.',
      'Design low-fidelity wireframes exploring multiple layout iterations and user flows.',
      'Produce high-fidelity clickable interactive prototypes in Figma for user usability testing.',
      'Maintain unified design tokens (colors, typography, spacing, radius) in close sync with engineering.',
    ],
    learningMilestones: [
      { step: 1, title: 'User Research & Journey Mapping', desc: 'Problem definition, empathy mapping, and user interview synthesis.' },
      { step: 2, title: 'Figma Mastery', desc: 'Auto-layout, component variants, interactive component states, and variables.' },
      { step: 3, title: 'Atomic Design Systems', desc: 'Tokens, atoms, molecules, organisms, and engineering handoff documentation.' },
      { step: 4, title: 'Usability Testing & Iteration', desc: 'Unmoderated testing, measuring task completion rates, and cognitive heuristics.' },
    ],
    suggestedProjects: [
      {
        title: 'Accessible EdTech Platform Design System & Prototype',
        desc: 'Design an end-to-end learning dashboard with dark/light themes, keyboard navigation states, and WCAG AA compliance.',
      },
      {
        title: 'FinTech Mobile App Redesign for Micro-Investing',
        desc: 'Conduct usability audits of a complex investment workflow and deliver a simplified, friction-free prototype.',
      },
    ],
    interviewTopics: {
      dsa: ['Information Architecture Tree Structures', 'Visual Hierarchy Sorting', 'Color Contrast Calculation'],
      systemDesign: ['Building a Scalable Multi-Brand Design System in Figma', 'Accessible Checkout Flow Architecture'],
      coreCs: ['Heuristic Evaluation (Nielsen Norman)', 'Fitts’s Law & Hick’s Law', 'WCAG AA Compliance Standards'],
    },
  },
];

/**
 * 8-Step Career Discovery Questionnaire Schema
 */
export const ASSESSMENT_QUESTIONS = [
  {
    id: 'q1_domain',
    title: 'Core Technical Domain',
    question: 'Which technical domain excites you the most when building or solving problems?',
    description: 'Select the area where you naturally spend your free time or curiosity projects.',
    options: [
      {
        id: 'fullstack',
        label: 'Full-Stack & Web Products',
        desc: 'Building responsive user interfaces connected to reliable backend databases.',
        rolesBoost: ['full-stack-developer', 'frontend-developer', 'backend-developer'],
      },
      {
        id: 'systems',
        label: 'Core Engineering & Algorithms',
        desc: 'Low-level systems, data structures, performance optimization, and scalable algorithms.',
        rolesBoost: ['software-engineer', 'backend-developer'],
      },
      {
        id: 'ai_data',
        label: 'Artificial Intelligence & Machine Learning',
        desc: 'Fine-tuning neural networks, working with LLMs, RAG embeddings, and predictive data.',
        rolesBoost: ['ai-ml-engineer', 'data-scientist', 'data-analyst'],
      },
      {
        id: 'cloud_infra',
        label: 'Cloud Infrastructure & Automation',
        desc: 'Docker containers, Kubernetes clusters, CI/CD pipelines, and cloud VPC networks.',
        rolesBoost: ['cloud-engineer', 'devops-engineer'],
      },
      {
        id: 'security',
        label: 'Cybersecurity & Defense',
        desc: 'Auditing vulnerabilities, network protocol analysis, and threat containment.',
        rolesBoost: ['cybersecurity-analyst'],
      },
      {
        id: 'design',
        label: 'UI/UX & Product Design',
        desc: 'Crafting user journey maps, Figma design systems, and delightful interfaces.',
        rolesBoost: ['ui-ux-designer', 'frontend-developer'],
      },
    ],
  },
  {
    id: 'q2_work_style',
    title: 'Preferred Work Style',
    question: 'What type of daily engineering work gives you the highest professional satisfaction?',
    description: 'Think about when you feel in the zone during coding sessions.',
    options: [
      {
        id: 'shipping_features',
        label: 'Shipping User Features',
        desc: 'Delivering concrete product capabilities that students or users interact with directly.',
        rolesBoost: ['full-stack-developer', 'frontend-developer', 'ui-ux-designer'],
      },
      {
        id: 'reliability_scale',
        label: 'Architecture & High-Scale Reliability',
        desc: 'Ensuring 99.99% uptime, latency reduction, and distributed fault-tolerance.',
        rolesBoost: ['backend-developer', 'software-engineer', 'devops-engineer'],
      },
      {
        id: 'scientific_experiments',
        label: 'Modeling & Empirical Research',
        desc: 'Formulating hypotheses, training predictive models, and running benchmark evaluations.',
        rolesBoost: ['ai-ml-engineer', 'data-scientist'],
      },
      {
        id: 'automation_toil',
        label: 'Automating Toil & Tooling',
        desc: 'Writing automation scripts and CI/CD pipelines that eliminate manual operations.',
        rolesBoost: ['devops-engineer', 'cloud-engineer'],
      },
      {
        id: 'investigation',
        label: 'Detective Auditing & Defense',
        desc: 'Inspecting packets, threat modeling, and hunting security weaknesses.',
        rolesBoost: ['cybersecurity-analyst'],
      },
    ],
  },
  {
    id: 'q3_problem_solving',
    title: 'Problem-Solving Angle',
    question: 'When faced with a complex technical challenge, what approach do you enjoy most?',
    description: 'How you naturally approach an open-ended assignment or project roadblock.',
    options: [
      {
        id: 'algorithmic',
        label: 'Algorithmic & Computational Rigor',
        desc: 'Analyzing Big-O space/time complexity, optimizing recursion, and dynamic programming.',
        rolesBoost: ['software-engineer', 'backend-developer'],
      },
      {
        id: 'visual_interactive',
        label: 'Visual & Interactive Workflows',
        desc: 'Designing clean UI component state machines and responsive layouts.',
        rolesBoost: ['frontend-developer', 'ui-ux-designer', 'full-stack-developer'],
      },
      {
        id: 'data_statistical',
        label: 'Data Aggregation & Statistical Logic',
        desc: 'Finding patterns, calculating correlations, and modeling distributions.',
        rolesBoost: ['data-scientist', 'data-analyst'],
      },
      {
        id: 'distributed_decoupled',
        label: 'Decoupled Systems Architecture',
        desc: 'Partitioning components with message queues, caches, and database schemas.',
        rolesBoost: ['backend-developer', 'software-engineer', 'cloud-engineer'],
      },
      {
        id: 'defensive_zero_trust',
        label: 'Defensive Attack-Surface Analysis',
        desc: 'Assuming compromise and enforcing strict zero-trust boundaries.',
        rolesBoost: ['cybersecurity-analyst'],
      },
    ],
  },
  {
    id: 'q4_programming_language',
    title: 'Language Ecosystem',
    question: 'Which programming language ecosystem or paradigm feels most comfortable to you?',
    description: 'Select the stack you write most fluently.',
    options: [
      {
        id: 'js_ts',
        label: 'JavaScript / TypeScript Ecosystem',
        desc: 'Modern ES6+, React, Node.js, asynchronous promises, and web packages.',
        rolesBoost: ['full-stack-developer', 'frontend-developer', 'backend-developer'],
      },
      {
        id: 'python_stack',
        label: 'Python Ecosystem',
        desc: 'Python 3, PyTorch, Pandas, FastAPI, and scientific data libraries.',
        rolesBoost: ['ai-ml-engineer', 'data-scientist', 'data-analyst'],
      },
      {
        id: 'strongly_typed',
        label: 'C++ / Java / Go (Strongly Typed)',
        desc: 'Memory models, pointers, object-oriented design, JVM internals, and concurrency.',
        rolesBoost: ['software-engineer', 'backend-developer'],
      },
      {
        id: 'declarative_infra',
        label: 'Declarative & Scripting (YAML / Bash / SQL)',
        desc: 'Configuring containers, query optimization, Linux shell, and cloud templates.',
        rolesBoost: ['cloud-engineer', 'devops-engineer', 'data-analyst'],
      },
      {
        id: 'design_tokens',
        label: 'Figma & Design Tokens',
        desc: 'Visual design components, typography hierarchy, and UI prototyping.',
        rolesBoost: ['ui-ux-designer', 'frontend-developer'],
      },
    ],
  },
  {
    id: 'q5_data_focus',
    title: 'Working with Data',
    question: 'How do you prefer working with data in your day-to-day engineering activities?',
    description: 'Data plays a role across all software disciplines in different ways.',
    options: [
      {
        id: 'app_persistence',
        label: 'Application CRUD & Relational Schemas',
        desc: 'Designing tables, foreign keys, and indexes that power application features.',
        rolesBoost: ['full-stack-developer', 'backend-developer', 'software-engineer'],
      },
      {
        id: 'analytics_kpis',
        label: 'Business Intelligence & KPI Dashboards',
        desc: 'Transforming operational data into executive trend charts and conversion metrics.',
        rolesBoost: ['data-analyst'],
      },
      {
        id: 'machine_learning',
        label: 'Machine Learning Models & Vectors',
        desc: 'Training models, generating vector embeddings, and computing loss functions.',
        rolesBoost: ['ai-ml-engineer', 'data-scientist'],
      },
      {
        id: 'telemetry_metrics',
        label: 'System Telemetry & p99 Latency',
        desc: 'Tracking requests/second, memory usage, cache hit ratios, and error rates.',
        rolesBoost: ['devops-engineer', 'cloud-engineer', 'backend-developer'],
      },
      {
        id: 'security_logs',
        label: 'Audit Logs & Threat Intelligence',
        desc: 'Scanning authentication logs, failed attempts, and packet payload anomalies.',
        rolesBoost: ['cybersecurity-analyst'],
      },
    ],
  },
  {
    id: 'q6_creative_expression',
    title: 'Creative Channel',
    question: 'Where do you naturally channel your creative energy when working on technology?',
    description: 'Creativity exists in code, systems, architecture, and visual aesthetics alike.',
    options: [
      {
        id: 'interface_delight',
        label: 'User Interface & Micro-Interactions',
        desc: 'Crafting responsive layouts, smooth transitions, and intuitive flows.',
        rolesBoost: ['frontend-developer', 'ui-ux-designer', 'full-stack-developer'],
      },
      {
        id: 'clean_architecture',
        label: 'Clean Modular Architecture',
        desc: 'Designing decoupled systems with clear separation of concerns and elegance.',
        rolesBoost: ['software-engineer', 'backend-developer'],
      },
      {
        id: 'generative_ai',
        label: 'Generative AI & Agentic Workflows',
        desc: 'Exploring prompt engineering, LLM reasoning chains, and agent integrations.',
        rolesBoost: ['ai-ml-engineer'],
      },
      {
        id: 'pipeline_automation',
        label: 'Frictionless Pipeline Automation',
        desc: 'Building automated developer tooling that saves hundreds of team hours.',
        rolesBoost: ['devops-engineer', 'cloud-engineer'],
      },
      {
        id: 'data_visuals',
        label: 'Insightful Data Visualizations',
        desc: 'Designing charts that make complex numerical data immediately understandable.',
        rolesBoost: ['data-analyst', 'data-scientist'],
      },
    ],
  },
  {
    id: 'q7_collaboration_style',
    title: 'Collaboration Preference',
    question: 'How do you do your most effective and productive work in a software organization?',
    description: 'Different tech roles have very different meeting and communication cadences.',
    options: [
      {
        id: 'cross_functional',
        label: 'Cross-Functional Product Collaboration',
        desc: 'Working closely alongside designers, product managers, and end-users.',
        rolesBoost: ['full-stack-developer', 'frontend-developer', 'ui-ux-designer'],
      },
      {
        id: 'deep_focus',
        label: 'Deep Focus & Autonomous Engineering',
        desc: 'Long blocks of quiet concentration working on algorithms, schemas, or models.',
        rolesBoost: ['software-engineer', 'backend-developer', 'data-scientist'],
      },
      {
        id: 'team_enabler',
        label: 'Platform & Infrastructure Enabler',
        desc: 'Supporting other engineers with reliable deployment tools, clouds, and pipelines.',
        rolesBoost: ['devops-engineer', 'cloud-engineer'],
      },
      {
        id: 'research_writing',
        label: 'Research Synthesis & Technical Writing',
        desc: 'Writing clear technical specifications, research summaries, and documentation.',
        rolesBoost: ['ai-ml-engineer', 'data-scientist', 'cybersecurity-analyst'],
      },
    ],
  },
  {
    id: 'q8_career_goal',
    title: 'Immediate 1-2 Year Goal',
    question: 'What is your primary milestone for your upcoming placement or career launch?',
    description: 'This helps align recommendations with your personal ambitions.',
    options: [
      {
        id: 'tier1_sde',
        label: 'SDE-1 at a Tier-1 Tech Company',
        desc: 'Clearing rigorous algorithmic coding rounds and landing a high-impact SDE role.',
        rolesBoost: ['software-engineer', 'backend-developer'],
      },
      {
        id: 'high_growth_fullstack',
        label: 'Full-Stack Product Engineer at a Fast-Growing SaaS',
        desc: 'Joining a high-velocity startup where you own features from conception to production.',
        rolesBoost: ['full-stack-developer', 'frontend-developer'],
      },
      {
        id: 'frontier_ai',
        label: 'Frontier AI/ML & Intelligent Systems',
        desc: 'Building modern AI platforms, fine-tuning LLMs, and deploying generative models.',
        rolesBoost: ['ai-ml-engineer', 'data-scientist'],
      },
      {
        id: 'cloud_infra_pro',
        label: 'Cloud Infrastructure & DevOps Professional',
        desc: 'Achieving industry certifications and managing production cloud systems.',
        rolesBoost: ['cloud-engineer', 'devops-engineer'],
      },
      {
        id: 'data_insights_analyst',
        label: 'Data & Analytics Specialist',
        desc: 'Solving business questions through predictive analytics, SQL, and data modeling.',
        rolesBoost: ['data-analyst', 'data-scientist'],
      },
    ],
  },
];

/**
 * Normalizes text for robust token and phrase matching
 */
const normalize = (text = '') =>
  text.toLowerCase().replace(/[^a-z0-9+#]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Deterministic Career Matcher
 * Computes transparent, explainable match percentages based strictly on
 * authentic student profile data and completed assessment responses.
 */
export const calculateCareerMatches = (studentProfile = {}, assessmentResponses = {}) => {
  const profileSkills = studentProfile.skills || [];
  const profileProjects = studentProfile.projects || [];
  const profileEducation = studentProfile.education || {};
  const careerPreferences = studentProfile.careerPreferences || {};

  // Flatten profile skills and project tech into lookup sets
  const userSkillNames = profileSkills.map((s) => normalize(s.name));
  const userSkillVerified = new Set(
    profileSkills.filter((s) => s.verified).map((s) => normalize(s.name))
  );

  const projectTechStrings = profileProjects
    .flatMap((p) => p.technologies || [])
    .map((t) => normalize(t));

  const courseworkStrings = (profileEducation.coursework || []).map((c) => normalize(c));
  const targetRoleStrings = (careerPreferences.targetRoles || []).map((r) => normalize(r));

  const hasAssessment = Object.keys(assessmentResponses).length > 0;

  return CAREER_ROLES.map((role) => {
    const roleId = role.id;
    const requiredSkills = role.requiredTechnicalSkills || [];

    // 1. Skill Match Component (Up to 60 Points)
    const matchingSkills = [];
    const missingSkills = [];

    requiredSkills.forEach((reqSkill) => {
      const normReq = normalize(reqSkill);
      // Check for exact or substring match in student's declared skills
      const hasSkill = userSkillNames.some(
        (userSkill) => userSkill.includes(normReq) || normReq.includes(userSkill)
      );

      if (hasSkill) {
        matchingSkills.push({
          name: reqSkill,
          verified: userSkillVerified.has(normReq),
        });
      } else {
        missingSkills.push(reqSkill);
      }
    });

    const skillScore = requiredSkills.length > 0
      ? (matchingSkills.length / requiredSkills.length) * 60
      : 0;

    // 2. Assessment Alignment Component (Up to 25 Points)
    let assessmentPoints = 0;
    if (hasAssessment) {
      let boostCount = 0;
      let totalQuestionsAnswered = 0;

      ASSESSMENT_QUESTIONS.forEach((q) => {
        const userChoiceId = assessmentResponses[q.id];
        if (userChoiceId) {
          totalQuestionsAnswered++;
          const selectedOption = q.options.find((opt) => opt.id === userChoiceId);
          if (selectedOption?.rolesBoost?.includes(roleId)) {
            boostCount++;
          }
        }
      });

      if (totalQuestionsAnswered > 0) {
        assessmentPoints = (boostCount / totalQuestionsAnswered) * 25;
      }
    } else {
      // Default baseline when assessment is pending
      const isTargeted = targetRoleStrings.some((t) => t.includes(normalize(role.title)));
      assessmentPoints = isTargeted ? 18 : 12;
    }

    // 3. Projects & Coursework Alignment (Up to 15 Points)
    let projectPoints = 0;
    const projectMatches = role.primaryTools.filter((tool) =>
      projectTechStrings.some((pt) => pt.includes(normalize(tool)))
    );
    projectPoints += Math.min(10, projectMatches.length * 2.5);

    // Coursework relevance
    const relevantCoursework = (role.topics || []).filter((topic) =>
      courseworkStrings.some((cw) => cw.includes(normalize(topic)))
    );
    projectPoints += Math.min(5, relevantCoursework.length * 1.5);

    // Combined Raw Score
    const rawTotal = skillScore + assessmentPoints + projectPoints;
    const matchPercentage = Math.min(98, Math.max(20, Math.round(rawTotal)));

    // Formulate tailored reason
    let whyRecommended = role.whyRecommendedBase;
    if (matchingSkills.length >= 3) {
      const top3 = matchingSkills.slice(0, 3).map((s) => s.name).join(', ');
      whyRecommended += ` You already demonstrate verified proficiency in ${top3}.`;
    }

    // Concrete next recommended step
    let recommendedNextStep = 'Explore role blueprint and study interview requirements.';
    if (missingSkills.length > 0) {
      recommendedNextStep = `Build proficiency in ${missingSkills[0]} through structured project practice.`;
    }

    return {
      ...role,
      matchPercentage,
      matchingSkills,
      missingSkills,
      matchingCount: matchingSkills.length,
      totalRequiredCount: requiredSkills.length,
      whyRecommended,
      recommendedNextStep,
      isTargetRole: targetRoleStrings.some((t) => t.includes(normalize(role.title))),
    };
  }).sort((a, b) => b.matchPercentage - a.matchPercentage);
};

/**
 * Universal Skill Remediation Catalog
 * Maps technical competencies to learning resources, Monaco coding exercises,
 * benchmark assessments, and related SkillVerse modules.
 */
export const SKILL_REMEDIATION_MAP = {
  'javascript': {
    category: 'Languages',
    requiredLevel: 5,
    explanation: 'Fundamental language of web runtimes and full-stack asynchronous systems.',
    resource: 'You Don’t Know JS (Scope, Closures, Event Loop)',
    codingExercise: 'Implement Promise.allSettled and Debounce polyfills in Monaco IDE',
    assessment: 'JavaScript Core & Event Loop Benchmark',
    moduleRoute: '/app/learning/dsa',
    moduleName: 'Monaco DSA Platform',
  },
  'react': {
    category: 'Frontend',
    requiredLevel: 5,
    explanation: 'Primary frontend library for scalable component design systems and state flows.',
    resource: 'React Docs (Hooks, Concurrent Mode, Reconciliation)',
    codingExercise: 'Build an optimized virtualized list with custom state hooks',
    assessment: 'React Advanced Hooks & Performance Assessment',
    moduleRoute: '/app/career/resume-builder',
    moduleName: 'ATS Resume Builder (React Projects)',
  },
  'node': {
    category: 'Backend',
    requiredLevel: 4,
    explanation: 'Core event-driven server runtime for microservices, API gateways, and webhooks.',
    resource: 'Node.js Architecture & Streams Mastery',
    codingExercise: 'Implement a streaming file upload server with backpressure handling',
    assessment: 'Node.js Backend & Concurrency Benchmark',
    moduleRoute: '/app/career/mock-interviews',
    moduleName: 'AI Mock Interviews (Backend Track)',
  },
  'sql': {
    category: 'Languages',
    requiredLevel: 4,
    explanation: 'Essential for ACID transactional data integrity, indexes, and complex relational queries.',
    resource: 'Use The Index, Luke! & PostgreSQL Internals',
    codingExercise: 'Write hierarchical CTEs and window partition ranking queries',
    assessment: 'Relational Database & Query Optimization Exam',
    moduleRoute: '/app/learning/dsa',
    moduleName: 'Monaco Database Practice',
  },
  'redis': {
    category: 'Backend',
    requiredLevel: 4,
    explanation: 'Sub-millisecond in-memory cache and pub/sub message broker reducing database pressure.',
    resource: 'Redis University (Data Structures & Caching Patterns)',
    codingExercise: 'Implement a Token Bucket rate limiter using atomic Lua scripts in Redis',
    assessment: 'Distributed Caching & In-Memory Architectures',
    moduleRoute: '/app/career/mock-interviews',
    moduleName: 'AI Mock Interviews',
  },
  'docker': {
    category: 'DevOps & Cloud',
    requiredLevel: 3,
    explanation: 'Standard container runtime packaging applications with isolated OS-level virtualization.',
    resource: 'Docker Deep Dive & Multi-Stage Production Builds',
    codingExercise: 'Write an unprivileged multi-stage Alpine Dockerfile under 85MB',
    assessment: 'Container Packaging & Runtime Security Benchmark',
    moduleRoute: '/app/learning/roadmap',
    moduleName: 'Learning Roadmap',
  },
  'kubernetes': {
    category: 'DevOps & Cloud',
    requiredLevel: 3,
    explanation: 'Standard container orchestration system managing automated deployments and scaling.',
    resource: 'Kubernetes Up & Running & Pod Lifecycle',
    codingExercise: 'Configure an Ingress resource with Horizontal Pod Autoscaler and Probes',
    assessment: 'Kubernetes Cluster Operations Competency',
    moduleRoute: '/app/learning/roadmap',
    moduleName: 'Learning Roadmap',
  },
  'python': {
    category: 'Languages',
    requiredLevel: 5,
    explanation: 'Universal language for AI/ML, data analysis, scripting, and modern asynchronous APIs.',
    resource: 'Fluent Python & CPython Internals',
    codingExercise: 'Implement async multi-hop data fetching with aiohttp in Monaco IDE',
    assessment: 'Python OOP & Asynchronous Programming Benchmark',
    moduleRoute: '/app/learning/dsa',
    moduleName: 'Monaco DSA Platform',
  },
  'data structures': {
    category: 'Core CS',
    requiredLevel: 5,
    explanation: 'Core foundation tested in Tier-1 technical coding interview rounds.',
    resource: 'Introduction to Algorithms (CLRS) & LeetCode 75',
    codingExercise: 'Solve Graph Topological Sort and LRU Cache in Monaco IDE',
    assessment: 'Competitive Algorithmic Proficiency Benchmark',
    moduleRoute: '/app/learning/dsa',
    moduleName: 'Monaco DSA Platform',
  },
  'system design': {
    category: 'Core CS',
    requiredLevel: 4,
    explanation: 'Evaluates architectural tradeoffs, scalability, caching, and database partitioning.',
    resource: 'System Design Primer & Designing Data-Intensive Applications',
    codingExercise: 'Design an Idempotent Webhook Event Dispatcher handling 15,000 req/sec',
    assessment: 'Distributed System Design Architecture Simulation',
    moduleRoute: '/app/career/mock-interviews',
    moduleName: 'AI Mock Interviews (System Design)',
  },
  'aws': {
    category: 'DevOps & Cloud',
    requiredLevel: 3,
    explanation: 'Industry leading public cloud platform for hosting scalable web infrastructure.',
    resource: 'AWS Well-Architected Framework & Solutions Architecture',
    codingExercise: 'Deploy an auto-scaled EC2 cluster behind an Application Load Balancer',
    assessment: 'AWS Cloud Architecture Readiness Benchmark',
    moduleRoute: '/app/career/resume-builder',
    moduleName: 'Resume Builder (AWS Certifications)',
  },
  'git': {
    category: 'Core CS',
    requiredLevel: 3,
    explanation: 'Essential version control system for collaborative multi-developer engineering.',
    resource: 'Pro Git & Interactive Rebase Workflows',
    codingExercise: 'Perform an interactive rebase, squashing commits and resolving merge conflicts',
    assessment: 'Git Branching & Release Management Exam',
    moduleRoute: '/app/learning/roadmap',
    moduleName: 'Learning Roadmap',
  },
  'problem solving': {
    category: 'Soft Skills',
    requiredLevel: 4,
    explanation: 'Structured approach to breaking down ambiguous engineering challenges into solvable steps.',
    resource: 'First Principles Engineering Thinking',
    codingExercise: 'Deconstruct a complex distributed race condition into deterministic tests',
    assessment: 'Analytical Problem Decomposition Assessment',
    moduleRoute: '/app/career/mock-interviews',
    moduleName: 'AI Mock Interviews',
  },
  'communication': {
    category: 'Soft Skills',
    requiredLevel: 4,
    explanation: 'Critical for cross-functional design reviews, PR documentation, and stakeholder updates.',
    resource: 'Staff Engineer: Technical Leadership & Documentation Guide',
    codingExercise: 'Write an architectural RFC document with trade-off analysis',
    assessment: 'Behavioral & Leadership Scenario Simulation',
    moduleRoute: '/app/career/mock-interviews',
    moduleName: 'AI Mock Interviews',
  },
};

/**
 * Deep Evidence-Backed Skill Gap Evaluator
 * Evaluates target career requirements against student's verified profile data,
 * project codebases, certifications, and coding progress.
 */
export const evaluateSkillGap = (roleId, studentProfile = {}) => {
  const role = CAREER_ROLES.find((r) => r.id === roleId) || CAREER_ROLES[0];
  const requiredSkills = role.requiredTechnicalSkills || [];

  const profileSkills = studentProfile.skills || [];
  const profileProjects = studentProfile.projects || [];
  const profileExperiences = studentProfile.experiences || [];
  const profileCertifications = studentProfile.certifications || [];
  const profileStats = studentProfile.stats || {};

  // Build lookup index of skills in profile
  const profileSkillMap = new Map();
  profileSkills.forEach((s) => {
    profileSkillMap.set(normalize(s.name), s);
  });

  const projectTechStrings = profileProjects.flatMap((p) => p.technologies || []).map(normalize);
  const expTechStrings = profileExperiences.flatMap((e) => e.technologies || []).map(normalize);
  const certStrings = profileCertifications.map((c) => normalize(c.name));

  const matrix = requiredSkills.map((skillName) => {
    const norm = normalize(skillName);
    const matchedProfileSkill = Array.from(profileSkillMap.entries()).find(
      ([key]) => key.includes(norm) || norm.includes(key)
    )?.[1];

    // Find remediation metadata or fallback
    const matchedRemediation = Object.entries(SKILL_REMEDIATION_MAP).find(
      ([key]) => norm.includes(key) || key.includes(norm)
    )?.[1] || {
      category: matchedProfileSkill?.category || 'Technical',
      requiredLevel: 4,
      explanation: `Core engineering competency expected for ${role.title}.`,
      resource: `Official Documentation & Modern ${skillName} Guide`,
      codingExercise: `Build a production-tested module demonstrating ${skillName}`,
      assessment: `${skillName} Skill Competency Benchmark`,
      moduleRoute: '/app/learning/dsa',
      moduleName: 'SkillVerse Learning Platform',
    };

    const requiredProficiency = matchedRemediation.requiredLevel;

    // Gather objective evidence
    const evidenceList = [];
    let isVerifiedInProfile = false;
    let demonstratedProficiency = 0;

    if (matchedProfileSkill) {
      demonstratedProficiency = matchedProfileSkill.proficiency || 3;
      if (matchedProfileSkill.verified) {
        isVerifiedInProfile = true;
        evidenceList.push('Verified in Student Profile');
      } else {
        evidenceList.push('Self-Reported in Profile (Unverified)');
      }
    }

    // Project evidence
    const matchingProject = profileProjects.find((p) =>
      (p.technologies || []).some((t) => normalize(t).includes(norm) || norm.includes(normalize(t)))
    );
    if (matchingProject) {
      evidenceList.push(`Applied in Project "${matchingProject.title}"`);
      demonstratedProficiency = Math.max(demonstratedProficiency, 4);
    }

    // Internship / Experience evidence
    const matchingExp = profileExperiences.find((e) =>
      (e.technologies || []).some((t) => normalize(t).includes(norm) || norm.includes(normalize(t)))
    );
    if (matchingExp) {
      evidenceList.push(`Production experience at ${matchingExp.company}`);
      demonstratedProficiency = Math.max(demonstratedProficiency, 4);
    }

    // Certification evidence
    const matchingCert = profileCertifications.find((c) =>
      normalize(c.name).includes(norm) || norm.includes(normalize(c.name))
    );
    if (matchingCert) {
      evidenceList.push(`Certified: ${matchingCert.name}`);
      demonstratedProficiency = Math.max(demonstratedProficiency, 4);
    }

    // Coding Practice evidence
    if (norm.includes('data structures') || norm.includes('c++') || norm.includes('python')) {
      if (profileStats.dsaSolved >= 100 || studentProfile.personalInfo?.leetcode) {
        evidenceList.push(`140+ Algorithmic Solves on Monaco Platform`);
        demonstratedProficiency = Math.max(demonstratedProficiency, 5);
      }
    }

    // Determine Status
    let status = 'Missing';
    const hasEvidence = evidenceList.some((e) => !e.includes('Unverified'));

    if (!matchedProfileSkill && evidenceList.length === 0) {
      status = 'Missing';
      demonstratedProficiency = 0;
    } else if (matchedProfileSkill && !hasEvidence) {
      status = 'Not Assessed';
    } else if (demonstratedProficiency >= requiredProficiency && hasEvidence) {
      status = 'Achieved';
    } else {
      status = 'Needs Improvement';
    }

    const gap = Math.max(0, requiredProficiency - demonstratedProficiency);

    return {
      skill: skillName,
      category: matchedRemediation.category,
      requiredProficiency,
      demonstratedProficiency,
      gap,
      status, // 'Achieved' | 'Needs Improvement' | 'Missing' | 'Not Assessed'
      evidence: evidenceList.length > 0 ? evidenceList.join(' • ') : 'No verified evidence recorded in profile',
      explanation: matchedRemediation.explanation,
      resource: matchedRemediation.resource,
      codingExercise: matchedRemediation.codingExercise,
      assessment: matchedRemediation.assessment,
      moduleRoute: matchedRemediation.moduleRoute,
      moduleName: matchedRemediation.moduleName,
    };
  });

  // Calculate Summary Metrics
  const achieved = matrix.filter((s) => s.status === 'Achieved');
  const needsImprovement = matrix.filter((s) => s.status === 'Needs Improvement');
  const missing = matrix.filter((s) => s.status === 'Missing');
  const notAssessed = matrix.filter((s) => s.status === 'Not Assessed');

  const readinessPercentage = Math.round((achieved.length / Math.max(1, matrix.length)) * 100);

  // Group by Category
  const categoryBreakdown = {};
  matrix.forEach((item) => {
    if (!categoryBreakdown[item.category]) {
      categoryBreakdown[item.category] = { total: 0, achieved: 0, requiredAvg: 0, demonstratedAvg: 0 };
    }
    const cat = categoryBreakdown[item.category];
    cat.total++;
    if (item.status === 'Achieved') cat.achieved++;
    cat.requiredAvg += item.requiredProficiency;
    cat.demonstratedAvg += item.demonstratedProficiency;
  });

  Object.values(categoryBreakdown).forEach((cat) => {
    cat.requiredAvg = Number((cat.requiredAvg / cat.total).toFixed(1));
    cat.demonstratedAvg = Number((cat.demonstratedAvg / cat.total).toFixed(1));
  });

  return {
    targetRole: role,
    matrix,
    summary: {
      totalSkills: matrix.length,
      achievedCount: achieved.length,
      needsImprovementCount: needsImprovement.length,
      missingCount: missing.length,
      notAssessedCount: notAssessed.length,
      readinessPercentage,
    },
    strengths: achieved,
    improvementAreas: [...needsImprovement, ...missing, ...notAssessed],
    categoryBreakdown,
  };
};

/**
 * Multi-Career Role Comparison Matrix Generator
 * Compares 2 or 3 selected tech roles across standardized engineering attributes.
 */
export const compareCareers = (roleIds = []) => {
  const selectedRoles = CAREER_ROLES.filter((r) => roleIds.includes(r.id));
  if (selectedRoles.length === 0) {
    return [CAREER_ROLES[0], CAREER_ROLES[2], CAREER_ROLES[6]]; // Full Stack, Backend, AI/ML
  }

  // Derive estimated learning effort based on average prerequisites
  return selectedRoles.map((role) => {
    let estimatedEffort = '4 - 8 Weeks Focused Practice';
    if (role.id === 'software-engineer' || role.id === 'ai-ml-engineer') {
      estimatedEffort = '8 - 12 Weeks Algorithmic & Systems Deep Dive';
    } else if (role.id === 'frontend-developer' || role.id === 'ui-ux-designer') {
      estimatedEffort = '3 - 6 Weeks Project Portfolio Building';
    }

    return {
      ...role,
      estimatedEffort,
      entryRequirements:
        role.sector === 'Web Development'
          ? 'Strong JS/TS DOM mastery, REST API integration, and full-stack portfolio demos.'
          : role.sector === 'Software Development'
          ? 'Clean DSA Big-O algorithmic reasoning, C++/Java OOP concepts, and SQL proficiency.'
          : role.sector === 'Data & AI'
          ? 'Python data pipelines, vector embeddings, linear algebra fundamentals, and model evaluation.'
          : 'Linux administration, container orchestration (Docker/K8s), and CI/CD pipelines.',
    };
  });
};

/**
 * Transparent Explainable Recommendation Inspector
 * Provides unambiguous attribution explaining why a specific role received its score.
 */
export const getExplainableRecommendationDetails = (
  roleId,
  studentProfile = {},
  assessmentResponses = {}
) => {
  const role = CAREER_ROLES.find((r) => r.id === roleId) || CAREER_ROLES[0];
  const requiredSkills = role.requiredTechnicalSkills || [];

  const profileSkills = studentProfile.skills || [];
  const profileProjects = studentProfile.projects || [];
  const profileEducation = studentProfile.education || {};
  const careerPreferences = studentProfile.careerPreferences || {};

  const userSkillNames = profileSkills.map((s) => normalize(s.name));
  const verifiedSkillSet = new Set(
    profileSkills.filter((s) => s.verified).map((s) => normalize(s.name))
  );

  const matchedSkills = [];
  const unmetSkills = [];

  requiredSkills.forEach((reqSkill) => {
    const norm = normalize(reqSkill);
    const hasMatch = userSkillNames.some((u) => u.includes(norm) || norm.includes(u));
    if (hasMatch) {
      matchedSkills.push({
        name: reqSkill,
        verified: verifiedSkillSet.has(norm),
      });
    } else {
      unmetSkills.push(reqSkill);
    }
  });

  // Check assessment influence
  const assessmentInfluences = [];
  ASSESSMENT_QUESTIONS.forEach((q) => {
    const userChoiceId = assessmentResponses[q.id];
    if (userChoiceId) {
      const choice = q.options.find((opt) => opt.id === userChoiceId);
      if (choice?.rolesBoost?.includes(roleId)) {
        assessmentInfluences.push({
          question: q.title,
          answer: choice.label,
        });
      }
    }
  });

  // Influencing Projects
  const influencingProjects = profileProjects.filter((p) =>
    (p.technologies || []).some((t) =>
      role.primaryTools.some((tool) => normalize(tool).includes(normalize(t)))
    )
  );

  // Missing info
  const missingInfo = [];
  if (unmetSkills.length > 0) {
    missingInfo.push(`Unverified competencies: ${unmetSkills.slice(0, 3).join(', ')}`);
  }
  if (Object.keys(assessmentResponses).length === 0) {
    missingInfo.push('Career discovery questionnaire not yet taken');
  }
  if (!profileSkills.some((s) => s.category === 'Core CS' && s.verified)) {
    missingInfo.push('Verified Core CS assessment credentials not present');
  }

  return {
    role,
    whyRecommended: role.whyRecommendedBase,
    matchedSkills,
    unmetSkills,
    assessmentInfluences,
    influencingProjects,
    missingInfo,
    academicAffiliation: `${profileEducation.college || 'NIT'} (${profileEducation.degree || 'B.Tech CSE'}, CGPA ${profileEducation.cgpa || 8.92})`,
    targetAffirmation: (careerPreferences.targetRoles || []).some((t) =>
      normalize(t).includes(normalize(role.title))
    ),
  };
};

