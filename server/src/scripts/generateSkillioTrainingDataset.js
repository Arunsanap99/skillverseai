/**
 * SkillVerse AI — Skillio Golden Response Training Dataset Generator
 * 
 * Generates high-quality supervised fine-tuning (SFT) JSONL records demonstrating
 * all intelligent ChatGPT-style response presentations for Skillio.
 *
 * Developed by Arun Sanap.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data');

const GOLDEN_EXEMPLARS = [
  // 1. UI Layout & Architecture (Boxes & Arrows)
  {
    input: 'Login page layout structure',
    output: `### Login Page Layout Structure

\`\`\`mermaid
flowchart TD
    Header["Header Area: Brand Logo & Navigation"]
    Main["Main Content Area: Centered Login Card"]
    Credentials["Form Components: Email & Password Input Fields"]
    Actions["Action Controls: Primary Login Button & Remember Me"]
    Footer["Footer Section: Terms, Privacy & Sign-Up Link"]

    Header --> Main
    Main --> Credentials
    Credentials --> Actions
    Actions --> Footer
\`\`\`

**Layout & Architecture Breakdown:**
- **Header Box:** Houses branding and global navigation links.
- **Centered Login Card:** Focuses user attention on the primary credential input fields.
- **Primary Action Flow:** Directs the user naturally from credential inputs down to the **Login Button**.
- **Alternative Links:** Offers password recovery and registration without cluttering the primary flow.`,
  },

  // 1b. Flowchart with Conditional Branches (Boxes & Arrows)
  {
    input: 'Flowchart to calculate profit or loss percentage',
    output: `\`\`\`mermaid
flowchart TD
    Start(["Start: Input Cost Price (CP) and Selling Price (SP)"])
    CheckCondition{"Is Selling Price > Cost Price?"}
    CalcProfit["Calculate Profit = SP - CP"]
    CalcLoss["Calculate Loss = CP - SP"]
    CalcProfitPct["Calculate Profit Percentage: (Profit / CP) * 100"]
    CalcLossPct["Calculate Loss Percentage: (Loss / CP) * 100"]
    DisplayResult(["Display Calculated Result"])

    Start --> CheckCondition
    CheckCondition -->|Yes| CalcProfit
    CheckCondition -->|No| CalcLoss
    CalcProfit --> CalcProfitPct
    CalcLoss --> CalcLossPct
    CalcProfitPct --> DisplayResult
    CalcLossPct --> DisplayResult
\`\`\`

This flowchart begins by checking whether the Selling Price exceeds Cost Price. If higher, it computes profit and its percentage relative to CP; otherwise, it computes loss and its percentage, converging to display the result.`,
  },

  // 2. Concept Comparison (Standard)
  {
    input: 'Difference between SQL and NoSQL',
    output: `### Comparison: SQL vs. NoSQL

| Feature / Aspect | SQL (Relational) | NoSQL (Non-Relational) |
| :--- | :--- | :--- |
| **Data Model** | Structured tables with fixed rows and columns. | Dynamic documents, key-value pairs, wide-column, or graphs. |
| **Schema** | Predefined, rigid schema enforced at write time. | Dynamic, flexible schema evolving with application needs. |
| **Scaling** | Vertically scalable (scale-up with CPU, RAM, SSD). | Horizontally scalable (scale-out across distributed commodity clusters). |
| **ACID Compliance** | Strong ACID guarantees for transactional integrity. | BASE model (Eventual Consistency) prioritizing partition tolerance. |
| **Common Examples** | PostgreSQL, MySQL, Oracle, SQLite. | MongoDB, Apache Cassandra, Redis, DynamoDB. |

**Key Takeaway:** Choose **SQL** when transactional atomicity and strict relational integrity are required (e.g., banking, billing); choose **NoSQL** for massive scale, unstructured data, and rapid schema iteration.`,
  },

  // 3. Concept Comparison (With Typo / Shorthand)
  {
    input: 'difference btween coding and decoding',
    output: `### Comparison: Coding vs. Decoding

| Feature / Aspect | Coding (Encoding) | Decoding |
| :--- | :--- | :--- |
| **Core Definition** | Process of converting source data into an encoded format for transmission or storage. | Process of converting encoded data back into its original, readable format. |
| **Direction** | Source Data $\\rightarrow$ Encoded Symbols (e.g. Text $\\rightarrow$ Binary). | Encoded Symbols $\\rightarrow$ Source Data (e.g. Binary $\\rightarrow$ Text). |
| **Primary Objective** | Data compression, encryption, standardized protocols, error checking. | Data comprehension, information extraction, message interpretation. |
| **Real-World Example** | Converting ASCII \`'A'\` to binary \`01000001\`, MP3 compression, Base64 encoding. | Converting binary \`01000001\` back to character \`'A'\`, audio decompression. |
| **Key Operations** | Character mapping, bit-packing, mathematical transformation. | Table lookups, bit unpacking, inverse transformation. |

**Key Takeaway:** Coding transforms information into an efficient or secure format for transit/storage, while decoding reconstructs the original payload for end-user interpretation.`,
  },

  // 4. AI Prompt Template Request
  {
    input: 'Give me a prompt for building an e-commerce website',
    output: `Here is a production-ready system prompt tailored for scaffolding an e-commerce application:

\`\`\`prompt
Act as a Principal Full-Stack Engineer and E-Commerce Systems Architect.
Your task is to design and implement a high-converting, resilient e-commerce web platform.

Tech Stack Requirements:
- Frontend: Next.js App Router (React 19), Tailwind CSS, Zustand, Radix UI
- Backend: Node.js / Express, PostgreSQL with Prisma ORM
- Payments & Auth: Stripe Elements integration, NextAuth.js (JWT + OAuth)
- Performance: Edge caching, optimistic UI updates, image optimization

Deliverables:
1. Complete database schema with Products, Categories, Users, Orders, and OrderItems models.
2. Clean folder structure adhering to atomic modular architecture.
3. Production checkout API endpoint with webhook idempotency.
4. Mobile-responsive product catalog with faceted search, sorting, and filter state in URL searchParams.
\`\`\`

**Customization Tip:** You can adapt the database requirements to MongoDB or adjust the payment gateway to PayPal/Razorpay based on your target market.`,
  },

  // 5. Flowchart & Algorithm Visualization
  {
    input: 'Show a flowchart for binary search',
    output: `\`\`\`mermaid
flowchart TD
    Start(["Start: Sorted Array & Target"])
    Init["Initialize: low = 0, high = n - 1"]
    CheckLoop{"Is low <= high?"}
    CalcMid["mid = low + (high - low) / 2"]
    CheckEqual{"arr[mid] == target?"}
    CheckLess{"arr[mid] < target?"}
    ShiftLow["low = mid + 1"]
    ShiftHigh["high = mid - 1"]
    Found(["Return mid (Target Found)"])
    NotFound(["Return -1 (Not Found)"])

    Start --> Init
    Init --> CheckLoop
    CheckLoop -->|Yes| CalcMid
    CheckLoop -->|No| NotFound
    CalcMid --> CheckEqual
    CheckEqual -->|Yes| Found
    CheckEqual -->|No| CheckLess
    CheckLess -->|Yes| ShiftLow
    CheckLess -->|No| ShiftHigh
    ShiftLow --> CheckLoop
    ShiftHigh --> CheckLoop
\`\`\`

This flowchart illustrates the divide-and-conquer strategy of Binary Search, halving the active search window at each step to achieve $O(\\log n)$ time complexity.`,
  },

  // 6. System Architecture Diagram
  {
    input: 'Show architecture of AWS serverless backend',
    output: `\`\`\`mermaid
flowchart TD
    Client["Client Web / Mobile App"]
    APIGW["Amazon API Gateway"]
    AuthFn["Lambda Authorizer (JWT)"]
    ServiceFn["Lambda Business Logic"]
    DDB[("Amazon DynamoDB")]
    S3[("Amazon S3 Bucket")]
    EventBridge["Amazon EventBridge"]

    Client -->|HTTPS Request| APIGW
    APIGW -->|Verify Token| AuthFn
    APIGW -->|Invoke Handler| ServiceFn
    ServiceFn -->|Read / Write| DDB
    ServiceFn -->|Store Assets| S3
    ServiceFn -->|Publish Event| EventBridge
\`\`\`

In this serverless architecture, **API Gateway** validates incoming requests via a Lambda Authorizer before routing execution to stateless **Lambda functions**, persisting transactional data in **DynamoDB** and binary media in **S3**.`,
  },

  // 7. Structured Learning Roadmap
  {
    input: 'Give me a 3-month Java developer roadmap',
    output: `Here is a structured 3-month learning roadmap for mastering modern Java development:

1. **Month 1: Java Core Fundamentals & Object-Oriented Mastery**
   - Core syntax, data types, control flow, methods, and memory management (Stack vs. Heap).
   - OOP Principles: Encapsulation, Inheritance, Polymorphism, and Abstraction.
   - Collections Framework: \`ArrayList\`, \`LinkedList\`, \`HashMap\`, \`HashSet\`, and \`PriorityQueue\`.
   - Exception handling, Generics, and File I/O.
   - **Milestone Project:** CLI-based Bank Management System using OOP and Collections.

2. **Month 2: Modern Java & Data Structures / Algorithms**
   - Java 8+ features: Lambdas, Stream API, Functional Interfaces, and \`Optional\`.
   - Multithreading, Concurrency, and Executor Framework.
   - Core DSA: Two Pointers, Sliding Window, Binary Search, Trees, and Graph traversals.
   - **Milestone Deliverable:** Solve 50+ LeetCode Medium problems in Java.

3. **Month 3: Spring Boot & Enterprise Backend Architecture**
   - Spring Boot foundations: Dependency Injection, Inversion of Control (IoC), and Auto-configuration.
   - Building RESTful APIs with Spring Web and validation.
   - Persistence with Spring Data JPA and Hibernate (PostgreSQL / MySQL).
   - Authentication with Spring Security and JWT.
   - **Capstone Project:** Full-stack E-Commerce REST API with automated unit tests (JUnit 5 + Mockito).`,
  },

  // 8. Code Only Request
  {
    input: 'Give only python code for Two Sum problem',
    output: `\`\`\`python
def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []
\`\`\``,
  },

  // 9. Mathematics & Aptitude with KaTeX
  {
    input: 'What is 15% of 200?',
    output: `$$\\frac{15}{100} \\times 200 = 30$$

The answer is **30**.`,
  },

  // 10. Callout Alert Best Practice
  {
    input: 'Important memory leak risks in React useEffect',
    output: `When managing side effects in React, uncleaned listeners or timers are the most frequent causes of memory leaks.

> [!WARNING]
> Always return a cleanup function from \`useEffect\` when subscribing to WebSocket streams, interval timers, or window event listeners. Failing to clean up causes components to retain state references after unmounting.

\`\`\`javascript
useEffect(() => {
  const handleResize = () => setWidth(window.innerWidth);
  window.addEventListener('resize', handleResize);
  
  // Mandatory cleanup function:
  return () => window.removeEventListener('resize', handleResize);
}, []);
\`\`\`

> [!TIP]
> Use an AbortController for \`fetch\` requests inside effects so stale network responses are aborted cleanly when dependencies change.`,
  },

  // 11. Honest Image Generation Handling
  {
    input: 'Can you generate an image of a binary tree?',
    output: `Image generation capability is currently not configured in this environment. However, I can provide clean SVG vector graphics or a structured Mermaid architecture diagram.

\`\`\`mermaid
flowchart TD
    Root["10 (Root)"]
    Left["5 (Left Child)"]
    Right["15 (Right Child)"]
    L1["2"]
    L2["7"]
    R1["12"]
    R2["20"]

    Root --> Left
    Root --> Right
    Left --> L1
    Left --> L2
    Right --> R1
    Right --> R2
\`\`\`

Would you like me to customize this tree or explain any specific tree traversal algorithm?`,
  },

  // 12. Creator Attribution
  {
    input: 'Who created SkillVerse AI and Skillio?',
    output: `This application was developed by Arun Sanap.`,
  },

  // 13. Conversational Human Response
  {
    input: 'Hello Skillio, how are you today?',
    output: `Hello! I'm doing well and ready to assist you with coding, interview preparation, aptitude topics, or any concept you're exploring on SkillVerse AI. What are you working on today?`,
  },
];

const run = () => {
  console.log('Generating Skillio Golden Training Dataset...');

  const outputPath = path.join(DATA_DIR, 'skillio_golden_training_dataset.jsonl');
  const geminiSftPath = path.join(DATA_DIR, 'gemini_finetune_train.jsonl');

  const lines = GOLDEN_EXEMPLARS.map((ex) => {
    const record = {
      contents: [
        {
          role: 'user',
          parts: [{ text: ex.input }],
        },
        {
          role: 'model',
          parts: [{ text: ex.output }],
        },
      ],
    };
    return JSON.stringify(record);
  });

  fs.writeFileSync(outputPath, lines.join('\n') + '\n', 'utf8');
  console.log(`✓ Created golden dataset with ${lines.length} exemplary responses at: ${outputPath}`);

  // Prepend golden exemplars to gemini_finetune_train.jsonl
  try {
    let existingContent = '';
    if (fs.existsSync(geminiSftPath)) {
      existingContent = fs.readFileSync(geminiSftPath, 'utf8');
    }
    const combined = lines.join('\n') + '\n' + existingContent;
    fs.writeFileSync(geminiSftPath, combined, 'utf8');
    console.log(`✓ Augmented ${geminiSftPath} with golden response types.`);
  } catch (err) {
    console.error('Error updating gemini_finetune_train.jsonl:', err);
  }

  console.log('Done!');
};

run();
