/**
 * SkillVerse AI — Universal Interview Taxonomy & Roles Registry
 * Extensible configuration covering 16 Core Engineering Roles,
 * 5 Difficulty Tiers, 17 Question Types, and 40+ Technologies.
 */

export const DIFFICULTY_LEVELS = [
  {
    level: 1,
    name: 'Beginner',
    label: 'Level 1: Basic Definitions & Fundamentals',
    description: 'Foundational syntax, core keywords, basic terminology, and standard definitions.',
    targetExperience: '0 - 1 years (Intern / Fresher)',
  },
  {
    level: 2,
    name: 'Elementary',
    label: 'Level 2: Concepts & Simple Practical Reasoning',
    description: 'Core concepts, control flows, simple data structure operations, and straightforward usage.',
    targetExperience: '1 - 2 years (Junior Engineer)',
  },
  {
    level: 3,
    name: 'Intermediate',
    label: 'Level 3: Implementation, Trade-offs & Practical Problem Solving',
    description: 'Real-world implementations, edge cases, library/framework paradigms, and trade-off analysis.',
    targetExperience: '2 - 5 years (Mid-Level Engineer)',
  },
  {
    level: 4,
    name: 'Advanced',
    label: 'Level 4: Advanced Concepts, Concurrency, Debugging & Internal Mechanics',
    description: 'Runtime internals, memory layout, multithreading/concurrency, complex debugging, and profiling.',
    targetExperience: '5 - 8 years (Senior Engineer)',
  },
  {
    level: 5,
    name: 'Expert',
    label: 'Level 5: System Architecture, Distributed Scale & High-Throughput Scenarios',
    description: 'Large-scale system design, microservices, fault tolerance, optimization, and production failure modes.',
    targetExperience: '8+ years (Staff / Principal Architect)',
  },
];

export const QUESTION_TYPES = [
  'Definition',
  'Conceptual',
  'Technical explanation',
  'Coding problem',
  'Code output prediction',
  'Find the bug',
  'Debugging',
  'DSA',
  'SQL query',
  'Scenario-based',
  'System design',
  'Architecture',
  'Practical implementation',
  'Behavioral',
  'HR',
  'Project-based',
  'Follow-up question',
];

export const UNIVERSAL_CATEGORIES = [
  {
    categoryId: 'cat_programming',
    name: 'Programming & Languages',
    slug: 'programming',
    description: 'Syntax, language runtimes, memory management, OOP, and type systems.',
  },
  {
    categoryId: 'cat_dsa',
    name: 'Data Structures & Algorithms',
    slug: 'dsa',
    description: 'Arrays, trees, graphs, dynamic programming, sorting, and algorithmic complexity.',
  },
  {
    categoryId: 'cat_web_frontend',
    name: 'Frontend Engineering',
    slug: 'frontend',
    description: 'Browser internals, DOM, CSS, React, TypeScript, state management, and web performance.',
  },
  {
    categoryId: 'cat_backend_apis',
    name: 'Backend & API Engineering',
    slug: 'backend',
    description: 'Server frameworks, REST, GraphQL, microservices, authentication, and caching.',
  },
  {
    categoryId: 'cat_databases',
    name: 'Databases & Data Modeling',
    slug: 'databases',
    description: 'SQL queries, normalization, indexing, transaction isolation (ACID), and NoSQL engines.',
  },
  {
    categoryId: 'cat_system_design',
    name: 'System Design & Distributed Architecture',
    slug: 'system-design',
    description: 'Scalability, load balancing, sharding, message queues, and high availability.',
  },
  {
    categoryId: 'cat_devops_cloud',
    name: 'DevOps & Cloud Engineering',
    slug: 'devops-cloud',
    description: 'Linux, Docker, Kubernetes, CI/CD, Terraform, monitoring, and cloud architecture.',
  },
  {
    categoryId: 'cat_ai_ml',
    name: 'AI, ML & Data Science',
    slug: 'ai-ml',
    description: 'Deep learning, LLMs, RAG, prompt engineering, computer vision, NLP, and model evaluation.',
  },
  {
    categoryId: 'cat_data_eng',
    name: 'Data Engineering & Analytics',
    slug: 'data-engineering',
    description: 'ETL/ELT pipelines, Spark, Kafka, data lakes, warehouses, and analytical modeling.',
  },
  {
    categoryId: 'cat_mobile',
    name: 'Mobile Development',
    slug: 'mobile',
    description: 'Android SDK, Kotlin, Jetpack Compose, app lifecycle, memory optimization, and mobile architecture.',
  },
  {
    categoryId: 'cat_security_qa',
    name: 'Security & Quality Assurance',
    slug: 'security-qa',
    description: 'OWASP Top 10, penetration testing, test automation, Selenium, and CI testing suites.',
  },
  {
    categoryId: 'cat_behavioral',
    name: 'Behavioral & Leadership',
    slug: 'behavioral',
    description: 'STAR methodology, Amazon Leadership Principles, conflict resolution, and teamwork.',
  },
];

export const TARGET_ENGINEERING_ROLES = [
  {
    roleId: 'java-developer',
    roleName: 'Java Developer',
    category: 'Programming & Languages',
    technologies: ['Java', 'Spring Boot', 'Hibernate', 'JVM', 'Maven/Gradle', 'JUnit'],
    topics: ['Core Java', 'OOP', 'Collections', 'JVM Internals', 'Multithreading', 'Java 8+ Streams', 'Spring Boot', 'Hibernate/JPA'],
    experienceDistribution: { fresher: 25, mid: 50, senior: 25 },
  },
  {
    roleId: 'python-developer',
    roleName: 'Python Developer',
    category: 'Programming & Languages',
    technologies: ['Python', 'FastAPI', 'Django', 'Flask', 'Pydantic', 'Pytest'],
    topics: ['Python Fundamentals', 'OOP & Magic Methods', 'Decorators & Generators', 'GIL & Concurrency', 'Django', 'FastAPI', 'Asyncio'],
    experienceDistribution: { fresher: 25, mid: 50, senior: 25 },
  },
  {
    roleId: 'frontend-developer',
    roleName: 'Frontend Developer',
    category: 'Frontend Engineering',
    technologies: ['JavaScript', 'TypeScript', 'React', 'HTML5', 'CSS3', 'Next.js', 'Redux', 'Tailwind CSS'],
    topics: ['DOM & Event Loop', 'HTML/CSS Layouts', 'React Hooks & Virtual DOM', 'State Management', 'Web Performance', 'TypeScript Types', 'Next.js SSR/SSG'],
    experienceDistribution: { fresher: 20, mid: 55, senior: 25 },
  },
  {
    roleId: 'backend-developer',
    roleName: 'Backend Developer',
    category: 'Backend & API Engineering',
    technologies: ['Node.js', 'Express', 'Java', 'Spring Boot', 'PostgreSQL', 'Redis', 'REST', 'JWT'],
    topics: ['REST API Design', 'Node.js Event Loop', 'Authentication & Authorization', 'Database Indexing & ACID', 'Caching Strategies', 'Microservices'],
    experienceDistribution: { fresher: 20, mid: 50, senior: 30 },
  },
  {
    roleId: 'fullstack-developer',
    roleName: 'Full Stack Developer',
    category: 'Backend & API Engineering',
    technologies: ['React', 'Node.js', 'TypeScript', 'SQL', 'MongoDB', 'Docker', 'REST APIs'],
    topics: ['Client-Server Architecture', 'API Integration', 'Fullstack Security', 'Database Design', 'State Hydration', 'Deployment Pipelines'],
    experienceDistribution: { fresher: 20, mid: 50, senior: 30 },
  },
  {
    roleId: 'cpp-developer',
    roleName: 'C/C++ Developer',
    category: 'Programming & Languages',
    technologies: ['C', 'C++', 'STL', 'GDB', 'CMake', 'Linux Systems'],
    topics: ['Pointers & Memory Allocation', 'RAII & Smart Pointers', 'Move Semantics', 'STL Containers & Iterators', 'Templates', 'Multithreading & Concurrency'],
    experienceDistribution: { fresher: 25, mid: 45, senior: 30 },
  },
  {
    roleId: 'data-analyst',
    roleName: 'Data Analyst',
    category: 'Data Engineering & Analytics',
    technologies: ['SQL', 'Excel', 'Python', 'Pandas', 'Power BI', 'Tableau'],
    topics: ['SQL Queries & Joins', 'Window Functions & CTEs', 'Data Cleaning with Pandas', 'Applied Statistics', 'Data Visualization', 'Business KPIs'],
    experienceDistribution: { fresher: 35, mid: 45, senior: 20 },
  },
  {
    roleId: 'data-engineer',
    roleName: 'Data Engineer',
    category: 'Data Engineering & Analytics',
    technologies: ['SQL', 'Apache Spark', 'Apache Kafka', 'Airflow', 'Snowflake', 'Python'],
    topics: ['ETL & ELT Architecture', 'Distributed Processing with Spark', 'Streaming with Kafka', 'Data Warehousing & Star Schema', 'Data Quality & Lineage'],
    experienceDistribution: { fresher: 15, mid: 50, senior: 35 },
  },
  {
    roleId: 'ai-ml-engineer',
    roleName: 'AI/ML Engineer',
    category: 'AI, ML & Data Science',
    technologies: ['Python', 'PyTorch', 'TensorFlow', 'Scikit-Learn', 'HuggingFace', 'LangChain', 'Vector DBs'],
    topics: ['Supervised & Unsupervised ML', 'Deep Learning & Neural Networks', 'Transformers & Attention', 'LLMs & Fine-Tuning', 'RAG & Vector Embeddings', 'AI Agent Workflows'],
    experienceDistribution: { fresher: 15, mid: 50, senior: 35 },
  },
  {
    roleId: 'devops-engineer',
    roleName: 'DevOps Engineer',
    category: 'DevOps & Cloud Engineering',
    technologies: ['Linux', 'Docker', 'Kubernetes', 'CI/CD', 'Terraform', 'Git', 'Prometheus'],
    topics: ['Linux Troubleshooting', 'Containerization & Dockerfiles', 'Kubernetes Pods & Ingress', 'CI/CD Automation Pipelines', 'Infrastructure as Code (IaC)', 'Monitoring & Alerting'],
    experienceDistribution: { fresher: 15, mid: 50, senior: 35 },
  },
  {
    roleId: 'cloud-engineer',
    roleName: 'Cloud Engineer',
    category: 'DevOps & Cloud Engineering',
    technologies: ['AWS', 'GCP', 'Azure', 'VPC', 'IAM', 'CloudFormation/Terraform'],
    topics: ['Cloud Architecture', 'Networking & VPC Peering', 'IAM Security Policies', 'Serverless Computing', 'High Availability & Multi-Region', 'Cost Governance'],
    experienceDistribution: { fresher: 20, mid: 50, senior: 30 },
  },
  {
    roleId: 'android-developer',
    roleName: 'Android Developer',
    category: 'Mobile Development',
    technologies: ['Kotlin', 'Java', 'Android SDK', 'Jetpack Compose', 'Coroutines', 'Room', 'Dagger/Hilt'],
    topics: ['Activity/Fragment Lifecycle', 'Jetpack Compose State', 'Coroutines & Flow', 'Local Persistence (Room)', 'Dependency Injection (Hilt)', 'App Performance & Memory Leaks'],
    experienceDistribution: { fresher: 25, mid: 50, senior: 25 },
  },
  {
    roleId: 'qa-engineer',
    roleName: 'QA Engineer',
    category: 'Security & Quality Assurance',
    technologies: ['Selenium', 'Playwright', 'Cypress', 'Postman', 'JUnit/TestNG', 'Python/JS'],
    topics: ['Manual Testing Strategies', 'Test Automation Frameworks', 'API Testing & Validation', 'Performance & Load Testing', 'CI/CD Pipeline Test Execution', 'Defect Life Cycle'],
    experienceDistribution: { fresher: 30, mid: 50, senior: 20 },
  },
  {
    roleId: 'cybersecurity-engineer',
    roleName: 'Cybersecurity Engineer',
    category: 'Security & Quality Assurance',
    technologies: ['Wireshark', 'Nmap', 'Burp Suite', 'Linux', 'Cryptography', 'SIEM'],
    topics: ['Network Security & Protocols', 'OWASP Top 10 Web Vulnerabilities', 'Penetration Testing Methodology', 'Symmetric & Asymmetric Encryption', 'Identity & Access Management (IAM)', 'Incident Response'],
    experienceDistribution: { fresher: 15, mid: 50, senior: 35 },
  },
  {
    roleId: 'system-design-engineer',
    roleName: 'System Design Engineer',
    category: 'System Design & Distributed Architecture',
    technologies: ['Distributed Systems', 'Redis', 'Kafka', 'PostgreSQL', 'Cassandra', 'Nginx', 'Load Balancers'],
    topics: ['Horizontal vs Vertical Scaling', 'CAP Theorem & PACELC', 'Database Sharding & Replication', 'Distributed Caching', 'Message Queues & Asynchronous Workflows', 'Rate Limiting & Circuit Breakers'],
    experienceDistribution: { fresher: 5, mid: 35, senior: 60 },
  },
  {
    roleId: 'software-engineer',
    roleName: 'Software Engineer',
    category: 'Data Structures & Algorithms',
    technologies: ['Data Structures', 'Algorithms', 'Java', 'Python', 'C++', 'Operating Systems', 'DBMS'],
    topics: ['Time & Space Complexity', 'Arrays, Strings & Hash Tables', 'Linked Lists, Trees & Graphs', 'Dynamic Programming', 'Operating System Basics', 'Object-Oriented Design (SOLID)'],
    experienceDistribution: { fresher: 30, mid: 45, senior: 25 },
  },
];

export function getRoleTaxonomy(roleId) {
  const normalized = (roleId || '').toLowerCase().trim().replace(/\s+/g, '-');
  return TARGET_ENGINEERING_ROLES.find(
    (r) => r.roleId === normalized || r.roleName.toLowerCase() === (roleId || '').toLowerCase()
  ) || TARGET_ENGINEERING_ROLES[15]; // Default to Software Engineer
}
