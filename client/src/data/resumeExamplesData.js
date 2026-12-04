/**
 * SkillVerse AI - Pre-filled Real-World Technical Resume Examples
 * Inspired by Resume.io's Industry Examples, tailored for tech roles.
 */

export const RESUME_EXAMPLES_DATA = [
  {
    id: 'ex_fullstack',
    title: 'Full-Stack Software Engineer',
    cardTitle: 'Full-Stack Engineer',
    category: 'Engineering',
    level: 'Mid-Senior',
    fontFamily: 'Inter',
    fontLabel: 'Inter Sans',
    templateId: 'ats',
    accentColor: '#5064F5',
    metricsHighlight: '45k req/s throughput • 38% API latency cut',
    targetBadge: 'FAANG & Scaleups',
    roleHeadline: 'Full-Stack Engineer • Distributed Systems & Cloud Platforms',
    shortDescription:
      'Distributed backend APIs, cloud-native web apps, and latency optimization.',
    personal: {
      fullName: 'Arjun Mehta',
      headline: 'Full-Stack Engineer • Distributed Systems & Cloud Platforms',
      email: 'arjun.mehta@devmail.in',
      phone: '+91 98204 11420',
      location: 'Bengaluru, India',
      linkedin: 'linkedin.com/in/arjun-mehta-dev',
      github: 'github.com/arjunmehta-dev',
      portfolio: 'arjunmehta.dev',
    },
    summary: 'Proactive Full-Stack Software Engineer with 3+ years of experience designing fault-tolerant distributed web applications, optimizing high-throughput REST/GraphQL APIs, and fine-tuning reactive frontends. Proven track record reducing API latency by 38% and mentoring junior engineers in test-driven development.',
    skills: [
      {
        category: 'Frontend & UI',
        skills: ['React.js', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Redux Toolkit', 'Zustand', 'WebSockets'],
      },
      {
        category: 'Backend & Core',
        skills: ['Node.js', 'Express.js', 'PostgreSQL', 'Redis', 'Docker', 'REST APIs', 'GraphQL', 'Kafka'],
      },
      {
        category: 'Cloud & DevOps',
        skills: ['AWS (S3, EC2, Lambda)', 'GitHub Actions', 'Docker', 'Kubernetes', 'CI/CD Pipelines', 'Linux'],
      },
    ],
    experience: [
      {
        position: 'Software Engineer II',
        company: 'HyperScale Cloud Labs',
        location: 'Bengaluru, India (Hybrid)',
        employmentType: 'Full-time',
        startDate: 'Jan 2024',
        endDate: 'Present',
        currentlyWorking: true,
        responsibilities: [
          'Architected and deployed event-driven ingestion microservices handling 45,000+ daily telemetry requests.',
          'Decoupled monolithic billing pipeline into idempotent asynchronous workers, reducing worker timeout rate by 42%.',
          'Spearheaded automated end-to-end integration test suites across 14 microservices using Playwright and Jest.',
        ],
        technologies: ['TypeScript', 'Node.js', 'PostgreSQL', 'Redis', 'Docker', 'AWS'],
      },
      {
        position: 'Frontend Engineer',
        company: 'Nova Digital Systems',
        location: 'Remote',
        employmentType: 'Full-time',
        startDate: 'Aug 2022',
        endDate: 'Dec 2023',
        currentlyWorking: false,
        responsibilities: [
          'Engineered real-time collaboration canvas with multi-cursor state synchronization using WebSockets and Zustand.',
          'Reduced initial client bundle size by 35% through dynamic code-splitting and responsive image CDN caching.',
          'Implemented WCAG 2.1 AA accessible component library used across 3 public enterprise web applications.',
        ],
        technologies: ['React.js', 'TypeScript', 'Tailwind CSS', 'Vite', 'Storybook'],
      },
    ],
    education: [
      {
        institution: 'National Institute of Technology (NIT)',
        degree: 'Bachelor of Technology (B.Tech)',
        fieldOfStudy: 'Computer Science and Engineering',
        location: 'Bengaluru, India',
        startDate: 'Aug 2018',
        endDate: 'May 2022',
        score: '8.92 / 10.0 CGPA',
        description: 'Dean’s Honor List (6 Semesters). Led Student Chapter for Association for Computing Machinery (ACM).',
      },
    ],
    projects: [
      {
        title: 'DistriCache — Low-Latency In-Memory Key-Value Store',
        description: 'Engineered a concurrent in-memory caching engine utilizing consistent hashing and write-ahead logging (WAL) achieving sub-millisecond p99 latency under 20k concurrent connections.',
        technologies: ['Go', 'Redis Protocol', 'Docker', 'GitHub Actions'],
        github: 'https://github.com/alexchen/districache',
        liveDemo: 'https://districache.cloud',
        duration: '2024',
      },
    ],
    certifications: [
      {
        name: 'AWS Certified Solutions Architect – Associate',
        issuer: 'Amazon Web Services',
        issueDate: 'May 2024',
        credentialId: 'AWS-SAA-839210',
        credentialUrl: 'https://aws.amazon.com/verification',
      },
    ],
    achievements: [
      {
        title: '1st Place – National HackIndia FinTech Challenge',
        issuer: 'Ministry of Electronics & IT (MeitY)',
        date: '2023',
        description: 'Built zero-knowledge proof identity verification microservice out of 450+ competing engineering teams.',
      },
    ],
  },
  {
    id: 'ex_ai_ml',
    title: 'AI / Machine Learning Engineer',
    cardTitle: 'AI/ML Engineer',
    category: 'AI & Data Science',
    level: 'Specialist',
    fontFamily: 'JetBrains Mono',
    fontLabel: 'JetBrains Mono',
    templateId: 'matrix-terminal',
    accentColor: '#8B5CF6',
    metricsHighlight: '4-Bit AWQ quantization • 52% GPU compute saved',
    targetBadge: 'AI Labs & DeepTech',
    roleHeadline: 'AI Engineer • LLM Fine-Tuning, RAG Architectures & Vector Search',
    shortDescription:
      'LLM fine-tuning, retrieval pipelines (RAG), and low-latency GPU inference.',
    personal: {
      fullName: 'Priya Nair',
      headline: 'AI/ML Engineer • LLM Systems, RAG & Vector Search',
      email: 'priya.nair@aimail.in',
      phone: '+91 97410 58320',
      location: 'Hyderabad, India',
      linkedin: 'linkedin.com/in/priya-nair-ml',
      github: 'github.com/priyanair-ai',
      portfolio: 'priyanair.ai',
    },
    summary: 'Results-driven Machine Learning Engineer with deep specialization in retrieval-augmented generation (RAG), vector indexing, and quantized LLM inference on edge servers. Experienced bridging theoretical neural network research with low-latency production microservice deployments.',
    skills: [
      {
        category: 'Machine Learning & AI',
        skills: ['PyTorch', 'Hugging Face', 'LangChain', 'LlamaIndex', 'Quantization (LoRA, QLoRA)', 'Vector DBs (Qdrant, Pinecone)'],
      },
      {
        category: 'Languages & Backend',
        skills: ['Python', 'FastAPI', 'C++', 'CUDA', 'PostgreSQL (pgvector)', 'Redis', 'Docker'],
      },
      {
        category: 'MLOps & Infrastructure',
        skills: ['vLLM', 'Triton Inference Server', 'Docker', 'Kubernetes', 'Weights & Biases', 'GCP Vertex AI'],
      },
    ],
    experience: [
      {
        position: 'Applied AI Engineer',
        company: 'Cognitive Matrix Labs',
        location: 'Hyderabad, India (Hybrid)',
        employmentType: 'Full-time',
        startDate: 'Mar 2024',
        endDate: 'Present',
        currentlyWorking: true,
        responsibilities: [
          'Engineered hybrid reciprocal rank fusion (RRF) search pipeline combining dense vector embeddings with BM25 sparse retrieval.',
          'Quantized 70B parameter open-weights model to 4-bit AWQ, cutting GPU infrastructure deployment costs by 52%.',
          'Built evaluation harness measuring hallucination rates across 10,000+ technical domain queries using LLM-as-a-judge.',
        ],
        technologies: ['Python', 'PyTorch', 'vLLM', 'FastAPI', 'Qdrant', 'Docker'],
      },
    ],
    education: [
      {
        institution: 'Indian Institute of Technology (IIT)',
        degree: 'Master of Technology (M.Tech)',
        fieldOfStudy: 'Artificial Intelligence & Data Systems',
        location: 'Delhi, India',
        startDate: '2022',
        endDate: '2024',
        score: '9.2 / 10.0 CGPA',
        description: 'Published research on reciprocal rank vector retrieval at IEEE Educational Technologies 2024.',
      },
    ],
    projects: [
      {
        title: 'VeriRAG — Hallucination Guardrails for LLM Pipelines',
        description: 'Open-source Python framework providing real-time citation ground truth verification and confidence scoring before delivering model outputs to end users.',
        technologies: ['Python', 'HuggingFace', 'FastAPI', 'ChromaDB'],
        github: 'https://github.com/username/verirag',
        liveDemo: '',
        duration: '2024',
      },
    ],
    certifications: [
      {
        name: 'DeepLearning.AI Deep Learning Specialization',
        issuer: 'DeepLearning.AI / Andrew Ng',
        issueDate: '2023',
        credentialId: 'DLAI-74892',
        credentialUrl: 'https://coursera.org/verify',
      },
    ],
    achievements: [
      {
        title: 'Kaggle Competition Expert',
        issuer: 'Kaggle / Google',
        date: '2024',
        description: 'Ranked in global top 1.5% across text embeddings and NLP retrieval benchmarks.',
      },
    ],
  },
  {
    id: 'ex_fresher',
    title: 'Computer Science Graduate / Fresher',
    cardTitle: 'CS Graduate',
    category: 'Student / Fresher',
    level: 'Entry Level',
    fontFamily: 'Merriweather',
    fontLabel: 'Merriweather Serif',
    templateId: 'harvard-executive',
    accentColor: '#10B981',
    metricsHighlight: '350+ DSA problems solved • 8.85 CGPA & Internship',
    targetBadge: 'Campus & Off-Campus',
    roleHeadline: 'Computer Science Graduate • Algorithmic Problem Solving & Web Development',
    shortDescription:
      'Strong DSA fundamentals, software internship experience, and full-stack builds.',
    personal: {
      fullName: 'Rohan Kulkarni',
      headline: 'Computer Science Graduate • Software Engineering & DSA',
      email: 'rohan.kulkarni@campusmail.in',
      phone: '+91 96112 74930',
      location: 'Pune, India',
      linkedin: 'linkedin.com/in/rohan-kulkarni-cs',
      github: 'github.com/rohankulkarni-dev',
      portfolio: 'rohankulkarni.dev',
    },
    summary: 'Driven Computer Science graduate with strong foundations in Data Structures, Algorithms, and modern web application development. Solved 350+ algorithmic problems across LeetCode and Codeforces with verifiable experience building responsive full-stack applications.',
    skills: [
      {
        category: 'Core Computer Science',
        skills: ['Data Structures & Algorithms', 'Object-Oriented Programming (OOP)', 'Database Management Systems (DBMS)', 'Operating Systems', 'Computer Networks'],
      },
      {
        category: 'Languages & Web Stack',
        skills: ['Java', 'C++', 'JavaScript', 'TypeScript', 'React.js', 'Node.js', 'Express.js', 'SQL', 'MongoDB'],
      },
      {
        category: 'Developer Tools',
        skills: ['Git', 'GitHub', 'Postman', 'VS Code', 'Linux Terminal', 'Docker Basics'],
      },
    ],
    experience: [
      {
        position: 'Software Engineering Intern',
        company: 'Apex CodeWorks',
        location: 'Pune, India',
        employmentType: 'Internship',
        startDate: 'Jan 2025',
        endDate: 'Apr 2025',
        currentlyWorking: false,
        responsibilities: [
          'Assisted senior developers in building RESTful API endpoints for candidate assessment tracking.',
          'Migrated legacy UI components to Tailwind CSS, improving render performance and mobile responsiveness.',
          'Authored unit tests using Jest covering 85%+ branch paths across core authentication controllers.',
        ],
        technologies: ['React.js', 'Node.js', 'PostgreSQL', 'Tailwind CSS'],
      },
    ],
    education: [
      {
        institution: 'Vellore Institute of Technology (VIT)',
        degree: 'Bachelor of Technology (B.Tech)',
        fieldOfStudy: 'Computer Science & Engineering',
        location: 'Vellore, India',
        startDate: 'Aug 2022',
        endDate: 'May 2026',
        score: '8.85 / 10.0 CGPA',
        description: 'Relevant Coursework: Advanced Data Structures, Cloud Computing, Database Engineering, Compiler Design.',
      },
    ],
    projects: [
      {
        title: 'SkillVerse Algo — Interactive DSA Visualizer',
        description: 'Web-based interactive algorithm visualizer animating graph traversals (Dijkstra, A*), sorting algorithms, and binary tree balance states in real-time with step-by-step memory tracking.',
        technologies: ['React.js', 'Canvas API', 'Tailwind CSS', 'Vite'],
        github: 'https://github.com/student/algo-visualizer',
        liveDemo: 'https://algoviz-demo.vercel.app',
        duration: '2024',
      },
      {
        title: 'PeerDev — Real-time Collaborative Code Editor',
        description: 'Multi-room coding environment featuring syntax highlighting, operational transformation for concurrent text editing, and integrated code compiler API supporting 5+ languages.',
        technologies: ['React.js', 'Node.js', 'Socket.io', 'Monaco Editor'],
        github: 'https://github.com/student/peerdev',
        liveDemo: '',
        duration: '2024',
      },
    ],
    certifications: [
      {
        name: 'Meta Front-End Developer Professional Certificate',
        issuer: 'Meta / Coursera',
        issueDate: '2024',
        credentialId: 'META-FE-98421',
        credentialUrl: 'https://coursera.org/verify',
      },
    ],
    achievements: [
      {
        title: 'LeetCode Knight (1890+ Rating)',
        issuer: 'LeetCode',
        date: '2024',
        description: 'Solved 350+ verified problems with top 5% rank in weekly global programming contests.',
      },
    ],
  },
];

