/**
 * SkillVerse AI — Curated Interview Knowledge Base & Company Blueprints
 * 
 * Sourced and synthesized from open-source interview repositories:
 * - Tech Interview Handbook (yangshun/tech-interview-handbook - MIT)
 * - Front-end Developer Interview Questions (h5bp - CC-BY 3.0)
 * - ReactJS Interview Questions (sudheerj/reactjs-interview-questions - CC-BY-SA 4.0)
 * - System Design 101 & Awesome Scalability (ByteByteGo / binhnguyennus)
 * - Complete FAANG Preparation & LeetCode Company-wise Questions
 * - DevOps Exercises (bregman-arie/devops-exercises - MIT)
 * - Behavioral & STAR Method Guides (armankhondker/best-behavioral-interview-resources)
 */

import { GLOBAL_COMPANY_REGISTRY } from './companyRegistry.js';

const BASE_BLUEPRINTS = {
  google: {
    id: 'google',
    name: 'Google',
    badge: 'Tier-1 Tech',
    accentColor: '#4285F4',
    description: 'Focuses deeply on algorithmic efficiency, clean data structure usage, scalable architecture, and "Googlyness" culture alignment.',
    rounds: [
      { name: 'Round 1: Recruiter & Technical Screen', duration: '45 mins', focus: 'DSA, Big-O complexities, coding proficiency' },
      { name: 'Round 2: Coding & Problem Solving (Round A)', duration: '45 mins', focus: 'Graphs, Trees, DP, recursion, space-time optimization' },
      { name: 'Round 3: Coding & Problem Solving (Round B)', duration: '45 mins', focus: 'Complex data structures, edge-case resilience' },
      { name: 'Round 4: System Design & Architecture', duration: '45-60 mins', focus: 'Distributed caching, sharding, fault tolerance, Google-scale design' },
      { name: 'Round 5: Googlyness & Leadership', duration: '45 mins', focus: 'Humility, intellectual curiosity, ethics, teamwork under ambiguity' },
    ],
    competencies: [
      'Algorithmic Complexity & Big-O Rigor',
      'Clean Modular Code without IDE autocomplete',
      'Scalable Systems & Distributed State',
      'Googlyness: Inclusive Teamwork & Intellectual Honesty',
      'Constructive Handling of Ambiguous Problem Statements',
    ],
    dsaPatterns: ['Dynamic Programming', 'Graph BFS/DFS & Dijkstra', 'Trie / Prefix Trees', 'Sliding Window', 'Topological Sort'],
    systemDesignFocus: ['Global Rate Limiting', 'YouTube/Video Ingestion Pipelines', 'Google Drive Sync Architecture', 'Distributed Search Indexing'],
    behavioralFocus: ['Handling divergent engineering opinions', 'Overcoming project ambiguity', 'Constructive failure debriefs'],
    difficultyDistribution: { easy: 15, medium: 55, hard: 30 },
    typicalDuration: '45 mins per round',
  },

  amazon: {
    id: 'amazon',
    name: 'Amazon',
    badge: 'Tier-1 Tech',
    accentColor: '#FF9900',
    description: 'Renowned for rigorous evaluation on Amazon Leadership Principles (LP) integrated directly with high-scale technical problem solving.',
    rounds: [
      { name: 'Round 1: Online Assessment (OA)', duration: '90 mins', focus: '2 Coding questions, work simulation, LP survey' },
      { name: 'Round 2: Technical & LP Interview 1', duration: '60 mins', focus: 'Data structures, Customer Obsession & Bias for Action' },
      { name: 'Round 3: Technical & LP Interview 2', duration: '60 mins', focus: 'Object-Oriented Design, Ownership & Deliver Results' },
      { name: 'Round 4: System Design / Low-Level Design', duration: '60 mins', focus: 'AWS services, high throughput, loose coupling, Invent & Simplify' },
      { name: 'Round 5: The Bar Raiser Round', duration: '60 mins', focus: 'External Amazon interviewer evaluating long-term talent bar & cultural excellence' },
    ],
    competencies: [
      '16 Leadership Principles (Customer Obsession, Ownership, Bias for Action)',
      'STAR Method (Situation, Task, Action, Result) Behavioral Answers',
      'Microservices Architecture & Event-Driven Systems',
      'Trade-off Analysis (Latency vs Consistency vs Cost)',
      'Clean Code & Boundary Condition Testing',
    ],
    dsaPatterns: ['Binary Trees & BFS/DFS', 'Heap / Priority Queue', 'Two Pointers & Intervals', 'LRU Cache Design', 'Graph Traversal'],
    systemDesignFocus: ['Amazon E-commerce Cart & Checkout', 'Flash Sale Inventory Lock Mechanism', 'Scalable Notification Dispatcher', 'S3-like Blob Storage'],
    behavioralFocus: ['Customer Obsession story', 'Disagree and Commit experience', 'Frugality & Dive Deep scenario'],
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 },
    typicalDuration: '60 mins per round',
  },

  microsoft: {
    id: 'microsoft',
    name: 'Microsoft',
    badge: 'Tier-1 Tech',
    accentColor: '#00A4EF',
    description: 'Emphasizes practical problem solving, robust maintainable code, collaborative communication, and growth mindset.',
    rounds: [
      { name: 'Round 1: Screening Round', duration: '45 mins', focus: 'Data structures, strings, linked lists, basic trees' },
      { name: 'Round 2: Core Engineering & Coding', duration: '60 mins', focus: 'Array manipulations, recursion, modular functions' },
      { name: 'Round 3: Low-Level / High-Level Design', duration: '60 mins', focus: 'OOD design patterns, SOLID principles, cloud architecture' },
      { name: 'Round 4: Director / As-Appropriate (AA) Round', duration: '60 mins', focus: 'Strategic thinking, culture fit, past engineering impact' },
    ],
    competencies: [
      'SOLID Design Principles & OOD',
      'Robust Edge Case Handling & Unit Testability',
      'Growth Mindset & Curiosity',
      'Distributed Services & Azure-Friendly Architecture',
      'Clear Engineering Trade-off Communication',
    ],
    dsaPatterns: ['Linked Lists & Arrays', 'Binary Search Variants', 'Tree In-order/Level-order', 'Hash Map Memoization', 'Graph Cycles'],
    systemDesignFocus: ['Microsoft Teams Real-Time Chat', 'OneDrive File Versioning & Sync', 'Collaborative Document Editing (OT/CRDT)', 'Scalable Metrics Monitoring'],
    behavioralFocus: ['Collaboration across teams', 'Learning from technical failures', 'Mentoring junior developers'],
    difficultyDistribution: { easy: 25, medium: 55, hard: 20 },
    typicalDuration: '45-60 mins per round',
  },

  meta: {
    id: 'meta',
    name: 'Meta',
    badge: 'Tier-1 Tech',
    accentColor: '#0081FB',
    description: 'Fast-paced coding rounds emphasizing quick problem comprehension, optimal Big-O solutions in 20 minutes per problem, and massive scale system design.',
    rounds: [
      { name: 'Round 1: Technical Phone Screen', duration: '45 mins', focus: '2 Coding questions in 40 minutes' },
      { name: 'Round 2: Onsite Coding Round 1', duration: '45 mins', focus: '2 LeetCode Medium/Hard algorithmic challenges' },
      { name: 'Round 3: Onsite Coding Round 2', duration: '45 mins', focus: 'Dynamic programming, graphs, binary trees' },
      { name: 'Round 4: System Design at Meta Scale', duration: '45 mins', focus: 'Handling billions of daily active users, caching layers, write-heavy databases' },
      { name: 'Round 5: Behavioral (Jedi) Round', duration: '45 mins', focus: 'Focus on Impact, Move Fast, Direct Feedback' },
    ],
    competencies: [
      'Rapid Algorithmic Problem Solving (2 questions per 40 min)',
      'Sub-Second Big-O Analysis & Optimization',
      'Billion-User System Architecture & Feed Algorithms',
      'Focus on Impact & Prioritization',
      'Continuous Feedback & Transparent Collaboration',
    ],
    dsaPatterns: ['Tree Traversals & Lowest Common Ancestor', 'Graph Connected Components', 'Monotonic Stack', 'Sliding Window Strings', 'Top K Elements'],
    systemDesignFocus: ['Facebook News Feed Generation & Ranking', 'Instagram Stories Ephemeral Storage', 'Messenger Peer-to-Peer & Group Messaging', 'Distributed Key-Value Store with TAO'],
    behavioralFocus: ['Resolving team conflict efficiently', 'Moving fast while maintaining code quality', 'Pushing through ambiguous roadmaps'],
    difficultyDistribution: { easy: 15, medium: 65, hard: 20 },
    typicalDuration: '45 mins per round',
  },

  apple: {
    id: 'apple',
    name: 'Apple',
    badge: 'Tier-1 Tech',
    accentColor: '#A2AAAD',
    description: 'Deeply team-specific with high scrutiny on code craft, memory management, low-level efficiency, security, and pride of craftsmanship.',
    rounds: [
      { name: 'Round 1: Technical Recruiter Screen', duration: '30 mins', focus: 'Project background and core technical foundations' },
      { name: 'Round 2: Technical Phone Screen', duration: '60 mins', focus: 'Coding, data structures, concurrency, domain-specific deep dive' },
      { name: 'Round 3: Onsite Panel (4-5 sessions)', duration: '60 mins each', focus: 'Coding, system architecture, performance profiling, team alignment' },
    ],
    competencies: [
      'Memory Efficiency & CPU Optimization',
      'Attention to Detail & Software Craftsmanship',
      'Security, Privacy, and Local Execution Constraints',
      'Cross-functional Hardware/Software Co-design awareness',
    ],
    dsaPatterns: ['Bit Manipulation', 'LRU Cache & Memory Pools', 'Binary Trees', 'Priority Queues', 'Graph Shortest Paths'],
    systemDesignFocus: ['iCloud Sync Engine', 'Push Notification Service for 1B+ Devices', 'App Store Search & Recommendation Engine', 'End-to-End Encrypted Message Delivery'],
    behavioralFocus: ['Attention to detail examples', 'Dedication to customer privacy', 'Overcoming hardware/software integration roadblocks'],
    difficultyDistribution: { easy: 20, medium: 60, hard: 20 },
    typicalDuration: '60 mins per round',
  },

  netflix: {
    id: 'netflix',
    name: 'Netflix',
    badge: 'Tier-1 Tech',
    accentColor: '#E50914',
    description: 'Prioritizes senior judgment, freedom and responsibility, resilient cloud microservices, and deep distributed systems architecture.',
    rounds: [
      { name: 'Round 1: Technical Screen', duration: '45 mins', focus: 'System design, high concurrency, asynchronous design' },
      { name: 'Round 2: Deep Technical & Architecture', duration: '60 mins', focus: 'Distributed state, chaos engineering, latency budgets' },
      { name: 'Round 3: Culture & Senior Judgment', duration: '60 mins', focus: 'Freedom & Responsibility culture memo, stunning colleagues ethos' },
    ],
    competencies: [
      'Senior Independent Judgment',
      'Chaos Engineering & Fault Isolation',
      'High Throughput Streaming & Microservices',
      'Freedom and Responsibility Alignment',
    ],
    dsaPatterns: ['Interval Scheduling', 'Sliding Window Rate Limiter', 'Topological Sort', 'Trie / Autocomplete'],
    systemDesignFocus: ['Adaptive Video Streaming CDN Architecture', 'Chaos Monkey Failure Simulation Engine', 'Global Microservice Discovery & Routing', 'Real-Time User Watch Telemetry'],
    behavioralFocus: ['Handling autonomy responsibly', 'Giving tough candor constructively', 'Taking calculated technical risks'],
    difficultyDistribution: { easy: 10, medium: 50, hard: 40 },
    typicalDuration: '60 mins per round',
  },

  adobe: {
    id: 'adobe',
    name: 'Adobe',
    badge: 'Tier-1 Tech',
    accentColor: '#FF0000',
    description: 'Values strong data structure fundamentals, object-oriented design, graphics/performance engineering, and cloud microservices.',
    rounds: [
      { name: 'Round 1: Online Assessment', duration: '90 mins', focus: 'DSA, Aptitude, CS fundamentals' },
      { name: 'Round 2: Technical Interview 1', duration: '60 mins', focus: 'Trees, Graphs, DP, Linked Lists' },
      { name: 'Round 3: Technical Interview 2', duration: '60 mins', focus: 'System Design, OOD, multithreading, database schema' },
      { name: 'Round 4: Director / HR Round', duration: '45 mins', focus: 'Creativity, culture alignment, leadership' },
    ],
    competencies: [
      'OOP Design Patterns & Clean Code',
      'Algorithmic Efficiency & Tree Algorithms',
      'Document Rendering & Image Processing Awareness',
      'RESTful & Cloud Infrastructure',
    ],
    dsaPatterns: ['Binary Search Trees', 'Dynamic Programming on Grids', 'String Matching & Regex', 'Backtracking'],
    systemDesignFocus: ['Cloud Document Collaboration Engine', 'Asset Rendition & Image Transformation Pipeline', 'Creative Cloud License Validation'],
    behavioralFocus: ['Innovation and creativity showcase', 'Managing deadlines with high visual quality', 'Team collaboration'],
    difficultyDistribution: { easy: 25, medium: 55, hard: 20 },
    typicalDuration: '60 mins per round',
  },

  atlassian: {
    id: 'atlassian',
    name: 'Atlassian',
    badge: 'Global Tech',
    accentColor: '#0052CC',
    description: 'Renowned for interactive pair programming interviews, clean readable code, collaborative system design, and strong core values ("Open company, no bullshit").',
    rounds: [
      { name: 'Round 1: Coding & Pair Programming', duration: '60 mins', focus: 'Data modeling, class design, unit testing, writing clean code' },
      { name: 'Round 2: System Design', duration: '60 mins', focus: 'Microservices, rate limiting, message queues, relational vs NoSQL' },
      { name: 'Round 3: Values & Culture Interview', duration: '45 mins', focus: 'Atlassian values: Open company, Build with heart and balance, Don\'t #@!% the customer' },
    ],
    competencies: [
      'Pair Programming & Collaborative Verbalization',
      'Clean Code & Test-Driven Development (TDD)',
      'Realistic Pragmatic System Architecture',
      'Atlassian Company Values Empathy',
    ],
    dsaPatterns: ['HashMap / Custom Data Structures', 'Interval Overlaps (Calendar/Timeline)', 'Rate Limiting Algorithms', 'Graph Dependency Resolution'],
    systemDesignFocus: ['Jira Issue Kanban Board Real-Time Synchronization', 'Confluence Collaborative Rich-Text Editing', 'Bitbucket Webhook & CI Pipeline Trigger Engine'],
    behavioralFocus: ['Open and transparent communication', 'Balancing speed with code sustainability', 'Customer-first engineering'],
    difficultyDistribution: { easy: 20, medium: 65, hard: 15 },
    typicalDuration: '60 mins per round',
  },

  tcs: {
    id: 'tcs',
    name: 'TCS (Tata Consultancy Services)',
    badge: 'Enterprise IT / NQT',
    accentColor: '#1B365D',
    description: 'Focuses on Core CS fundamentals (OS, DBMS, OOP, CN), quantitative aptitude, logical reasoning, and communication clarity through TCS NQT / Digital / Prime tracks.',
    rounds: [
      { name: 'Round 1: TCS NQT (National Qualifier Test)', duration: '120 mins', focus: 'Numerical ability, reasoning, verbal skills, coding (Ninja/Digital/Prime)' },
      { name: 'Round 2: Technical Interview (TR)', duration: '30-45 mins', focus: 'OOPs concepts, SQL queries & normalization, Data structures basics, Final year project' },
      { name: 'Round 3: Managerial Interview (MR)', duration: '20 mins', focus: 'Scenario-based questions, problem solving, adaptability to technologies' },
      { name: 'Round 4: HR Interview', duration: '15-20 mins', focus: 'Relocation flexibility, shift willingness, career aspirations, background check' },
    ],
    competencies: [
      'Core OOPs: Inheritance, Polymorphism, Abstraction, Encapsulation',
      'RDBMS & SQL: Joins, Group By, Indexes, ACID properties, Normalization',
      'Basic DSA: Arrays, Strings, Sorting, Searching, Stacks, Queues',
      'Clear English Communication & Professional Grooming',
      'Understanding of Final Year Academic Project Architecture',
    ],
    dsaPatterns: ['String Palindromes & Anagrams', 'Array Second Largest / Duplicates', 'Fibonacci & Prime Numbers', 'Basic Linked List Reversal'],
    systemDesignFocus: ['Student Management Database Schema', 'ATM Transaction Workflow', 'Library Management OOD Model'],
    behavioralFocus: ['Willingness to work across technologies & shifts', 'Handling tight deadlines', 'Teamwork in college projects'],
    difficultyDistribution: { easy: 50, medium: 45, hard: 5 },
    typicalDuration: '30-45 mins per round',
  },

  infosys: {
    id: 'infosys',
    name: 'Infosys',
    badge: 'Enterprise IT / InfyTQ / DSE',
    accentColor: '#007CC3',
    description: 'Hiring through HackWithInfy, InfyTQ, and on-campus drives for System Engineer (SE), Digital Specialist Engineer (DSE), and Specialist Programmer (SP).',
    rounds: [
      { name: 'Round 1: Online Assessment / HackWithInfy', duration: '100 mins', focus: 'Reasoning, technical MCQ, hands-on competitive coding' },
      { name: 'Round 2: Technical Interview', duration: '30-45 mins', focus: 'Data structures, Algorithms, Java/Python, DBMS, Web development basics' },
      { name: 'Round 3: HR Interview', duration: '15-20 mins', focus: 'Communication, willingness to relocate, cultural adaptability, situational ethics' },
    ],
    competencies: [
      'Language Proficiency (Java / Python / C++)',
      'Relational Database Queries & Normalization',
      'Core Computer Science: OS, Memory, Threading, Pointers',
      'System Engineer vs Specialist Programmer Coding Standards',
      'Problem Decomposition and Structured Logic',
    ],
    dsaPatterns: ['Matrix Traversals', 'String Manipulation & Regex', 'Recursion & Backtracking', 'Sorting Algorithms Complexity'],
    systemDesignFocus: ['Hospital Management DB Model', 'Banking Balance Update Concurrency', 'E-commerce Order Table Design'],
    behavioralFocus: ['Adaptability to new programming languages', 'Project role contributions', 'Why Infosys choice'],
    difficultyDistribution: { easy: 45, medium: 45, hard: 10 },
    typicalDuration: '35-45 mins per round',
  },

  wipro: {
    id: 'wipro',
    name: 'Wipro',
    badge: 'Enterprise IT / Elite / Turbo',
    accentColor: '#4A154B',
    description: 'Elite National Talent Hunt (NLTH) and Turbo hiring tracks with rigorous checks on quantitative aptitude, written communication, and structured programming.',
    rounds: [
      { name: 'Round 1: Online Assessment', duration: '128 mins', focus: 'Aptitude, logical, essay writing, 2 coding problems' },
      { name: 'Round 2: Technical Interview', duration: '30 mins', focus: 'C/C++/Java fundamentals, data structures, database questions, project review' },
      { name: 'Round 3: HR Round', duration: '15 mins', focus: 'Personality, communication, willingness to travel/relocate' },
    ],
    competencies: [
      'Fundamental Programming Syntax & Clean Control Flow',
      'SQL Query Writing & Joins',
      'Object Oriented Programming Principles',
      'Clear Written & Spoken English Expression',
    ],
    dsaPatterns: ['Array Rotation', 'String Word Reversal', 'Linear & Binary Search', 'Bubble/Merge Sort'],
    systemDesignFocus: ['Student Attendance System Flow', 'Inventory Tracking Database Structure'],
    behavioralFocus: ['Handling conflict during team presentations', 'Adaptability to changing client requirements'],
    difficultyDistribution: { easy: 55, medium: 40, hard: 5 },
    typicalDuration: '30 mins per round',
  },

  capgemini: {
    id: 'capgemini',
    name: 'Capgemini',
    badge: 'Global IT Services',
    accentColor: '#0070AD',
    description: 'Assesses behavioral adaptability, game-based aptitude, pseudo-code analysis, and practical coding with structured technical interviews.',
    rounds: [
      { name: 'Round 1: Pseudo-code & Game-Based Aptitude', duration: '60 mins', focus: 'Data types, loops, logic output prediction, cognitive games' },
      { name: 'Round 2: English Communication & Coding', duration: '45 mins', focus: 'Verbal ability assessment, 1-2 coding problems' },
      { name: 'Round 3: Technical Interview', duration: '30 mins', focus: 'Programming languages, project tech stack, DBMS queries, basic algorithms' },
      { name: 'Round 4: HR Interview', duration: '15 mins', focus: 'Background, cultural fit, soft skills, shift flexibility' },
    ],
    competencies: [
      'Pseudocode Tracing & Logic Precision',
      'DBMS & Basic Backend Development Awareness',
      'Professional Communication & Client-Centric Demeanor',
      'Academic Project Architecture & Personal Role',
    ],
    dsaPatterns: ['Array Filtering & Counting', 'String Character Frequency', 'Pattern Printing & Number Theory'],
    systemDesignFocus: ['Car Rental Reservation Schema', 'Online Course Enrollment ER Diagram'],
    behavioralFocus: ['Client empathy', 'Conflict resolution in team tasks', 'Continuous learning motivation'],
    difficultyDistribution: { easy: 50, medium: 45, hard: 5 },
    typicalDuration: '30-40 mins per round',
  },

  cognizant: {
    id: 'cognizant',
    name: 'Cognizant (CTS)',
    badge: 'Global IT Services',
    accentColor: '#0033A0',
    description: 'Hiring through GenC, GenC Elevate, and GenC Next tracks with focus on foundational programming, full-stack technologies, and analytical reasoning.',
    rounds: [
      { name: 'Round 1: GenC / GenC Next Assessment', duration: '100 mins', focus: 'Aptitude, domain-specific MCQ, algorithmic coding' },
      { name: 'Round 2: Technical Interview', duration: '35 mins', focus: 'Web technologies (HTML/CSS/JS or Java/Spring or Python), SQL, Git, OS' },
      { name: 'Round 3: HR Interview', duration: '15 mins', focus: 'Communication, behavioral strengths, long-term goals' },
    ],
    competencies: [
      'Full-Stack Foundations (HTML/CSS/JS or Java)',
      'Database Design & Basic Indexing',
      'Version Control (Git) and Development Lifecycle (SDLC)',
      'Confident Spoken Communication and Curiosity',
    ],
    dsaPatterns: ['Array Subarrays', 'String Vowels/Consonants Processing', 'Matrix Diagonal Sums', 'Linked List Creation'],
    systemDesignFocus: ['Online Bookstore Schema Design', 'Ticket Reservation State Machine'],
    behavioralFocus: ['Handling difficult project teammates', 'Delivering under semester exam pressure'],
    difficultyDistribution: { easy: 45, medium: 50, hard: 5 },
    typicalDuration: '30-40 mins per round',
  },

  accenture: {
    id: 'accenture',
    name: 'Accenture',
    badge: 'Global Consulting & IT',
    accentColor: '#A100FF',
    description: 'Evaluates cognitive ability, technical assessment (networking, security, cloud, pseudocode), coding, communication round, and interview for ASE / FSE roles.',
    rounds: [
      { name: 'Round 1: Cognitive & Technical Assessment', duration: '90 mins', focus: 'Analytical reasoning, numerical ability, pseudo-code, cloud & security basics' },
      { name: 'Round 2: Coding Assessment', duration: '45 mins', focus: '2 Programming challenges (Language of choice)' },
      { name: 'Round 3: Communication Assessment', duration: '20 mins', focus: 'Automated verbal test: reading, repetition, vocabulary, storytelling' },
      { name: 'Round 4: Technical & HR Interview', duration: '30 mins', focus: 'Project discussion, strengths, real-world case scenarios, corporate values' },
    ],
    competencies: [
      'Problem Decomposition & Structured Thinking',
      'Fundamental Cloud, Security & Network Concepts',
      'Fluent Spoken English & Storytelling',
      'Collaborative Team Spirit & Value Delivery',
    ],
    dsaPatterns: ['Array Max Differences', 'String Character Replacements', 'Basic Recursion', 'Hash Set Deduplication'],
    systemDesignFocus: ['Supply Chain Item Status Tracker', 'Customer Feedback Aggregator Schema'],
    behavioralFocus: ['Demonstrating innovation in academic projects', 'Handling conflicting feedback', 'Commitment to inclusion and diversity'],
    difficultyDistribution: { easy: 45, medium: 50, hard: 5 },
    typicalDuration: '30 mins per round',
  },
};

export const COMPANY_BLUEPRINTS = {
  ...GLOBAL_COMPANY_REGISTRY,
  ...BASE_BLUEPRINTS,
};

export const INTERVIEW_QUESTIONS_BANK = [
  // ==================== DSA & ALGORITHMS ====================
  {
    id: 'q_dsa_01',
    category: 'DSA',
    topic: 'Arrays & Two Pointers',
    difficulty: 'Easy',
    question: 'Given an integer array nums and an integer target, how would you find two numbers such that they add up to target? What is the optimal time and space complexity?',
    modelAnswer: 'A brute force approach checks all pairs in O(n^2) time. The optimal approach uses a Hash Map to store each number and its index as we iterate. For each element x, we check if target - x is already in the map. This achieves O(n) time complexity and O(n) auxiliary space.',
    expectedPoints: [
      'Brute force comparison (O(n^2))',
      'Optimal Hash Map one-pass lookup (O(n) time, O(n) space)',
      'Two-pointer approach if array is sorted (O(n log n) or O(n) with O(1) space)',
      'Edge cases: duplicate values, negative numbers, no valid pair',
    ],
    companies: ['google', 'amazon', 'meta', 'microsoft', 'apple', 'adobe', 'tcs', 'infosys'],
    roles: ['frontend', 'backend', 'fullstack', 'sde'],
    source: 'LeetCode #1 / Tech Interview Handbook (yangshun)',
    license: 'MIT',
  },
  {
    id: 'q_dsa_02',
    category: 'DSA',
    topic: 'Trees & BFS/DFS',
    difficulty: 'Medium',
    question: 'How do you determine if a binary tree is a valid Binary Search Tree (BST)? Why is simple local checking of left < root < right insufficient?',
    modelAnswer: 'Checking only root.left < root < root.right is insufficient because a value in the right subtree could be smaller than an ancestor node higher up. The correct approach uses valid min and max boundaries passed recursively (range validation), or an in-order traversal which must yield a strictly increasing sequence. Time complexity is O(n), and space complexity is O(h) where h is the tree height.',
    expectedPoints: [
      'Explanation of why local check fails for subtrees',
      'Recursive range constraint approach (-infinity to +infinity)',
      'In-order traversal property (strictly monotonic increasing)',
      'Time complexity O(n), space complexity O(h) call stack',
    ],
    companies: ['google', 'amazon', 'microsoft', 'meta', 'adobe'],
    roles: ['backend', 'fullstack', 'sde'],
    source: 'Tech Interview Handbook / LeetCode #98',
    license: 'MIT',
  },
  {
    id: 'q_dsa_03',
    category: 'DSA',
    topic: 'Dynamic Programming',
    difficulty: 'Hard',
    question: 'Explain how you would solve the Longest Increasing Subsequence (LIS) problem. Compare the O(n^2) dynamic programming solution with the O(n log n) binary search patience sorting approach.',
    modelAnswer: 'The standard DP approach defines dp[i] as the length of the LIS ending at index i. For every j < i where nums[j] < nums[i], dp[i] = max(dp[i], dp[j] + 1). This is O(n^2) time and O(n) space. The optimal O(n log n) solution maintains an array `tails` where tails[k] stores the smallest tail of all increasing subsequences of length k+1. Using binary search (bisect_left) on `tails`, we either update an existing element or append a new tail.',
    expectedPoints: [
      'Subproblem definition for standard DP (O(n^2))',
      'Patience sorting / tails array concept',
      'Binary search insertion for O(n log n) optimization',
      'Difference between subsequence and substring',
    ],
    companies: ['google', 'meta', 'amazon', 'netflix'],
    roles: ['sde', 'backend'],
    source: 'The Complete FAANG Preparation / LeetCode #300',
    license: 'MIT',
  },

  // ==================== SYSTEM DESIGN & ARCHITECTURE ====================
  {
    id: 'q_sys_01',
    category: 'System Design',
    topic: 'Distributed Systems & Scaling',
    difficulty: 'Medium',
    question: 'How would you design a distributed rate limiter that handles 100,000 requests per second across multiple data centers? Compare Token Bucket with Sliding Window Log.',
    modelAnswer: 'A high-throughput distributed rate limiter can be implemented using Redis with Lua scripts to ensure atomicity. The Token Bucket algorithm refills tokens at a fixed rate and allows burst traffic while consuming minimal memory (storing last refill timestamp and token count). Sliding Window Log records timestamps in a sorted set (ZSET) offering strict precision but higher memory. For multi-datacenter operation, we use local rate limiting caches with periodic synchronization or centralized Redis clusters with consistent hashing.',
    expectedPoints: [
      'Token Bucket vs Leaky Bucket vs Sliding Window Counter trade-offs',
      'Centralized vs Local distributed caching (Redis / Memcached)',
      'Concurrency handling (Redis Lua scripts to prevent race conditions)',
      'Multi-region replication and latency mitigation',
      'HTTP status codes (429 Too Many Requests, Retry-After header)',
    ],
    companies: ['google', 'amazon', 'netflix', 'meta', 'atlassian'],
    roles: ['backend', 'fullstack', 'sde', 'devops'],
    source: 'ByteByteGo System Design 101 / Awesome Scalability',
    license: 'CC-BY-4.0',
  },
  {
    id: 'q_sys_02',
    category: 'System Design',
    topic: 'Databases & Sharding',
    difficulty: 'Hard',
    question: 'When designing a URL shortening service like TinyURL, how would you generate unique short URLs, handle horizontal database sharding, and prevent hot-spot read partitions?',
    modelAnswer: 'Short URLs can be generated by Base62 encoding a 64-bit distributed unique ID generator (like Snowflake) or pre-generating random 7-character strings stored in an available key pool. For database sharding, hash-based sharding on the short_key ensures uniform data distribution. Read hotspots are mitigated by a multi-tier caching architecture (CDN edge nodes + Redis LRU cache) and database read replicas.',
    expectedPoints: [
      'Hash collision resolution vs Distributed ID generation (Base62 + Snowflake)',
      'Capacity estimation (100:1 read-to-write ratio, storage over 5 years)',
      'Sharding strategy using consistent hashing',
      'Caching layers (Redis LRU cache for 80/20 rule)',
    ],
    companies: ['amazon', 'google', 'microsoft', 'adobe'],
    roles: ['backend', 'fullstack', 'sde'],
    source: 'System Design Primer (donnemartin) / ByteByteGo',
    license: 'MIT',
  },

  // ==================== FRONTEND & REACT ====================
  {
    id: 'q_fe_01',
    category: 'Frontend',
    topic: 'React Internals & Performance',
    difficulty: 'Medium',
    question: 'How does React\'s reconciliation algorithm (Fiber architecture) work, and how does it prevent blocking the main browser thread during massive UI updates?',
    modelAnswer: 'Prior to React 16, the stack reconciler worked synchronously and recursively, which could freeze the main thread during heavy updates. The Fiber architecture breaks rendering into granular units of work called "fibers". It separates the reconciliation phase (render phase, which is interruptible and asynchronous) from the commit phase (which synchronously applies DOM mutations). Using requestIdleCallback/scheduler, React can pause, resume, or abort low-priority rendering when user interactions like clicks or typing occur.',
    expectedPoints: [
      'Stack Reconciler vs Fiber Reconciler comparison',
      'Two phases: Render/Reconciliation (interruptible) vs Commit (synchronous)',
      'Time-slicing and prioritization (User-blocking vs Concurrent transitions)',
      'Key prop importance in reconciliation diffing algorithm',
    ],
    companies: ['meta', 'google', 'atlassian', 'adobe', 'apple'],
    roles: ['frontend', 'fullstack'],
    source: 'reactjs-interview-questions (sudheerj) / front-end-interview-handbook (yangshun)',
    license: 'MIT',
  },
  {
    id: 'q_fe_02',
    category: 'Frontend',
    topic: 'Web Performance & Core Web Vitals',
    difficulty: 'Medium',
    question: 'What are Core Web Vitals (LCP, INP, CLS)? Explain practical engineering strategies to optimize each metric in a modern web application.',
    modelAnswer: 'Largest Contentful Paint (LCP) measures perceived loading speed; optimize by preloading hero assets, CDN caching, image compression, and server-side rendering. Interaction to Next Paint (INP) measures responsiveness to user actions; optimize by breaking up long JavaScript tasks (>50ms), using Web Workers, and debounce/throttle event handlers. Cumulative Layout Shift (CLS) measures visual stability; optimize by setting explicit width/height on images and videos, reserving space for ads/dynamic banners, and avoiding inserting DOM elements above existing content without user initiation.',
    expectedPoints: [
      'Definition of LCP (<2.5s), INP (<200ms), CLS (<0.1)',
      'Asset optimization: WebP/AVIF, CDN, HTTP/2 or 3, font-display: swap',
      'Long task avoidance: requestAnimationFrame, web workers, scheduler.yield',
      'Layout stability rules (dimensions on images, CSS content-visibility)',
    ],
    companies: ['google', 'meta', 'atlassian', 'amazon', 'adobe'],
    roles: ['frontend', 'fullstack'],
    source: 'Front-end Developer Interview Questions (h5bp)',
    license: 'CC-BY-3.0',
  },

  // ==================== BACKEND & ARCHITECTURE ====================
  {
    id: 'q_be_01',
    category: 'Backend',
    topic: 'Node.js Event Loop & Concurrency',
    difficulty: 'Medium',
    question: 'Explain the phases of the Node.js Event Loop. How does libuv handle asynchronous I/O versus CPU-intensive workloads?',
    modelAnswer: 'Node.js executes single-threaded JavaScript code on the V8 engine and offloads asynchronous I/O to libuv. The Event Loop consists of phases: Timers (setTimeout, setInterval), Pending Callbacks (I/O callbacks deferred), Idle/Prepare, Poll (retrieves new I/O events and executes their callbacks), Check (setImmediate), and Close Callbacks. Process.nextTick and microtask promises run immediately after the current operation finishes before the next phase. For CPU-bound tasks, the event loop would be blocked, so we use worker_threads, child processes, or cluster module.',
    expectedPoints: [
      'Event loop phases: Timers, Poll, Check, Close',
      'Microtask queue priority (process.nextTick, Promise.then)',
      'Libuv thread pool (default 4 threads for crypto, fs, dns)',
      'Solutions for CPU-heavy tasks (worker_threads, cluster, message queues)',
    ],
    companies: ['amazon', 'netflix', 'atlassian', 'microsoft', 'capgemini'],
    roles: ['backend', 'fullstack'],
    source: 'DopplerHQ awesome-interview-questions / Node.js documentation',
    license: 'MIT',
  },
  {
    id: 'q_be_02',
    category: 'Backend',
    topic: 'Database Transactions & ACID',
    difficulty: 'Medium',
    question: 'Explain ACID properties in relational databases. What are the four transaction isolation levels, and what anomalies does each prevent?',
    modelAnswer: 'ACID stands for Atomicity (all or nothing), Consistency (preserves invariants), Isolation (concurrent transactions don\'t interfere), and Durability (committed changes persist). The four ANSI SQL isolation levels are: 1. Read Uncommitted (allows dirty reads, non-repeatable reads, phantom reads), 2. Read Committed (prevents dirty reads), 3. Repeatable Read (prevents dirty reads and non-repeatable reads; default in MySQL InnoDB), and 4. Serializable (prevents all anomalies using two-phase locking or strict serializable snapshot isolation).',
    expectedPoints: [
      'Definition of Atomicity, Consistency, Isolation, Durability',
      'Four isolation levels and trade-off with throughput',
      'Definition of Dirty Read, Non-repeatable Read, and Phantom Read',
      'Optimistic vs Pessimistic locking strategies',
    ],
    companies: ['google', 'microsoft', 'amazon', 'tcs', 'infosys', 'accenture'],
    roles: ['backend', 'fullstack', 'sde'],
    source: 'Awesome Scalability / Tech Interview Handbook',
    license: 'MIT',
  },

  // ==================== HR & BEHAVIORAL (STAR METHOD) ====================
  {
    id: 'q_hr_01',
    category: 'Behavioral',
    topic: 'Conflict Resolution & Teamwork',
    difficulty: 'Medium',
    question: 'Tell me about a time when you strongly disagreed with a teammate or technical lead regarding an architectural choice or implementation approach. How did you handle the situation?',
    modelAnswer: 'Candidates should format their answer using the STAR method (Situation, Task, Action, Result). A strong candidate explains the objective context without disparaging anyone, demonstrates focus on data and customer outcomes rather than ego, explains how they benchmarked or prototyped both alternatives, and shows their ability to either persuade through metrics or "disagree and commit" constructively once a decision is made.',
    expectedPoints: [
      'Structured STAR format (Situation, Task, Action, Result)',
      'Data-driven evaluation instead of emotional confrontation',
      'Prototypes, benchmarks, or trade-off matrices used to compare ideas',
      'Commitment to team harmony and successful delivery regardless of whose idea won',
    ],
    companies: ['amazon', 'google', 'meta', 'microsoft', 'apple', 'atlassian', 'tcs', 'infosys', 'wipro', 'capgemini', 'accenture', 'cognizant'],
    roles: ['frontend', 'backend', 'fullstack', 'sde', 'devops', 'datascience'],
    source: 'Amazon Leadership Principles / best-behavioral-interview-resources',
    license: 'MIT',
  },
  {
    id: 'q_hr_02',
    category: 'Behavioral',
    topic: 'Failure & Resilience',
    difficulty: 'Medium',
    question: 'Describe a significant mistake or failure in a past project or academic deliverable. What went wrong, what actions did you immediately take to mitigate it, and what systems did you implement so it never happens again?',
    modelAnswer: 'A mature answer acknowledges direct personal responsibility without shifting blame. The candidate explains the root cause, immediate mitigation steps taken under pressure, open communication with stakeholders, and preventive measures implemented (e.g., automated test suites, linting rules, pre-commit hooks, CI/CD smoke tests, or blameless post-mortem documentation).',
    expectedPoints: [
      'Transparent accountability without defensiveness',
      'Fast triage and proactive stakeholder communication',
      'Blameless root cause analysis (5 Whys methodology)',
      'Concrete preventive engineering safeguards implemented',
    ],
    companies: ['google', 'amazon', 'microsoft', 'netflix', 'atlassian', 'tcs', 'accenture'],
    roles: ['frontend', 'backend', 'fullstack', 'sde'],
    source: 'Tech Interview Handbook / Career Ops',
    license: 'MIT',
  },
];

export const CODING_PROBLEMS_BANK = [
  {
    id: 'code_01',
    title: 'Two Sum',
    difficulty: 'Easy',
    category: 'Arrays & Hashing',
    companies: ['google', 'amazon', 'meta', 'microsoft', 'apple', 'adobe', 'tcs', 'infosys'],
    description: `Given an array of integers \`nums\` and an integer \`target\`, return indices of the two numbers such that they add up to \`target\`.

You may assume that each input would have exactly one solution, and you may not use the same element twice. You can return the answer in any order.`,
    examples: [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].' },
      { input: 'nums = [3,2,4], target = 6', output: '[1,2]', explanation: 'Because nums[1] + nums[2] == 6, we return [1, 2].' },
    ],
    starterCode: {
      javascript: `function twoSum(nums, target) {
  // Write your code here
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i];
    if (map.has(diff)) {
      return [map.get(diff), i];
    }
    map.set(nums[i], i);
  }
  return [];
}`,
      python: `def two_sum(nums: list[int], target: int) -> list[int]:
    # Write your code here
    seen = {}
    for i, num in enumerate(nums):
        diff = target - num
        if diff in seen:
            return [seen[diff], i]
        seen[num] = i
    return []`,
      cpp: `#include <vector>
#include <unordered_map>
using namespace std;

vector<int> twoSum(vector<int>& nums, int target) {
    unordered_map<int, int> map;
    for (int i = 0; i < nums.size(); ++i) {
        int diff = target - nums[i];
        if (map.find(diff) != map.end()) {
            return {map[diff], i};
        }
        map[nums[i]] = i;
    }
    return {};
}`,
      java: `import java.util.HashMap;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        HashMap<Integer, Integer> map = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int complement = target - nums[i];
            if (map.containsKey(complement)) {
                return new int[] { map.get(complement), i };
            }
            map.put(nums[i], i);
        }
        return new int[] {};
    }
}`,
    },
    testCases: [
      { input: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { input: [[3, 2, 4], 6], expected: [1, 2] },
      { input: [[3, 3], 6], expected: [0, 1] },
    ],
    expectedComplexity: { time: 'O(n)', space: 'O(n)' },
    hints: [
      'Think about using extra memory to trade space for time.',
      'Can a Hash Map help you look up complements in O(1) time?',
      'Store each visited number and its index as you iterate.',
    ],
  },
  {
    id: 'code_02',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    category: 'Stack',
    companies: ['amazon', 'microsoft', 'meta', 'google', 'apple', 'atlassian', 'wipro', 'capgemini'],
    description: `Given a string \`s\` containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.`,
    examples: [
      { input: 's = "()"', output: 'true' },
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "(]"', output: 'false' },
    ],
    starterCode: {
      javascript: `function isValid(s) {
  // Write your code here
  const stack = [];
  const map = { ')': '(', '}': '{', ']': '[' };
  for (const char of s) {
    if (char in map) {
      if (stack.pop() !== map[char]) return false;
    } else {
      stack.push(char);
    }
  }
  return stack.length === 0;
}`,
      python: `def is_valid(s: str) -> bool:
    stack = []
    mapping = {")": "(", "}": "{", "]": "["}
    for char in s:
        if char in mapping:
            top = stack.pop() if stack else '#'
            if mapping[char] != top:
                return False
        else:
            stack.append(char)
    return not stack`,
      cpp: `#include <string>
#include <stack>
#include <unordered_map>
using namespace std;

bool isValid(string s) {
    stack<char> st;
    unordered_map<char, char> mp = {{')', '('}, {'}', '{'}, {']', '['}};
    for (char c : s) {
        if (mp.count(c)) {
            if (st.empty() || st.top() != mp[c]) return false;
            st.pop();
        } else {
            st.push(c);
        }
    }
    return st.empty();
}`,
      java: `import java.util.Stack;

class Solution {
    public boolean isValid(String s) {
        Stack<Character> stack = new Stack<>();
        for (char c : s.toCharArray()) {
            if (c == '(') stack.push(')');
            else if (c == '{') stack.push('}');
            else if (c == '[') stack.push(']');
            else if (stack.isEmpty() || stack.pop() != c) return false;
        }
        return stack.isEmpty();
    }
}`,
    },
    testCases: [
      { input: ['()'], expected: true },
      { input: ['()[]{}'], expected: true },
      { input: ['(]'], expected: false },
      { input: ['([)]'], expected: false },
      { input: ['{[]}'], expected: true },
    ],
    expectedComplexity: { time: 'O(n)', space: 'O(n)' },
    hints: [
      'A Stack data structure works naturally with LIFO (Last-In-First-Out) bracket pairs.',
      'Whenever you encounter a closing bracket, check if it matches the most recent opening bracket on top of your stack.',
    ],
  },
  {
    id: 'code_03',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    category: 'Sliding Window',
    companies: ['amazon', 'google', 'meta', 'microsoft', 'netflix', 'adobe'],
    description: `Given a string \`s\`, find the length of the longest substring without duplicate characters.`,
    examples: [
      { input: 's = "abcabcbb"', output: '3', explanation: 'The answer is "abc", with the length of 3.' },
      { input: 's = "bbbbb"', output: '1', explanation: 'The answer is "b", with the length of 1.' },
      { input: 's = "pwwkew"', output: '3', explanation: 'The answer is "wke", with the length of 3.' },
    ],
    starterCode: {
      javascript: `function lengthOfLongestSubstring(s) {
  // Write your code here
  const seen = new Map();
  let maxLen = 0;
  let left = 0;
  for (let right = 0; right < s.length; right++) {
    if (seen.has(s[right]) && seen.get(s[right]) >= left) {
      left = seen.get(s[right]) + 1;
    }
    seen.set(s[right], right);
    maxLen = Math.max(maxLen, right - left + 1);
  }
  return maxLen;
}`,
      python: `def length_of_longest_substring(s: str) -> int:
    char_map = {}
    max_len = 0
    left = 0
    for right, char in enumerate(s):
        if char in char_map and char_map[char] >= left:
            left = char_map[char] + 1
        char_map[char] = right
        max_len = max(max_len, right - left + 1)
    return max_len`,
      cpp: `#include <string>
#include <unordered_map>
#include <algorithm>
using namespace std;

int lengthOfLongestSubstring(string s) {
    unordered_map<char, int> seen;
    int maxLen = 0, left = 0;
    for (int right = 0; right < s.length(); ++right) {
        if (seen.find(s[right]) != seen.end() && seen[s[right]] >= left) {
            left = seen[s[right]] + 1;
        }
        seen[s[right]] = right;
        maxLen = max(maxLen, right - left + 1);
    }
    return maxLen;
}`,
      java: `import java.util.HashMap;

class Solution {
    public int lengthOfLongestSubstring(String s) {
        HashMap<Character, Integer> map = new HashMap<>();
        int maxLen = 0;
        int left = 0;
        for (int right = 0; right < s.length(); right++) {
            char c = s.charAt(right);
            if (map.containsKey(c) && map.get(c) >= left) {
                left = map.get(c) + 1;
            }
            map.put(c, right);
            maxLen = Math.max(maxLen, right - left + 1);
        }
        return maxLen;
    }
}`,
    },
    testCases: [
      { input: ['abcabcbb'], expected: 3 },
      { input: ['bbbbb'], expected: 1 },
      { input: ['pwwkew'], expected: 3 },
      { input: [''], expected: 0 },
    ],
    expectedComplexity: { time: 'O(n)', space: 'O(min(n, m))' },
    hints: [
      'Use a sliding window defined by two pointers [left, right].',
      'Keep track of the last seen index of each character with a hash map.',
      'When you see a duplicate, advance the left pointer past the previous occurrence.',
    ],
  },
];

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UNIFIED_DATASET_FILE = path.resolve(__dirname, './unified_interview_dataset.json');
const DATASET_FILE = path.resolve(__dirname, './interview_dataset.json');

export const getMasterQuestionsBank = () => {
  try {
    const activePath = fs.existsSync(UNIFIED_DATASET_FILE) ? UNIFIED_DATASET_FILE : DATASET_FILE;
    if (fs.existsSync(activePath)) {
      const content = fs.readFileSync(activePath, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed.questions && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        return parsed.questions;
      }
    }
  } catch (e) {
    // Fall back to static bank
  }
  return INTERVIEW_QUESTIONS_BANK;
};

