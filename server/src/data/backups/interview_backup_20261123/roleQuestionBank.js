/**
 * SkillVerse AI — Production Role Question Bank
 * Comprehensive, authentic, company-independent technical interview questions
 * for all 40+ technology roles across the 5 sectors.
 * 
 * Each question provides:
 * - Specific technical problem statement
 * - 4-5 rigorous rubric points
 * - In-depth model answer & architectural explanation
 * - Topic and subtopic classification
 * - Difficulty tier (Easy, Medium, Hard)
 */

export const ROLE_QUESTION_BANK = {
  // =========================================================================
  // 1. SOFTWARE DEVELOPMENT
  // =========================================================================
  'software-engineer': [
    {
      topic: 'Distributed Systems & Caching',
      subtopic: 'Eventual Consistency',
      difficulty: 'Hard',
      category: 'System Design',
      question: 'How would you design a distributed cache invalidation pipeline that guarantees eventual consistency under high write throughput without introducing cascading thundering-herd failures?',
      expectedPoints: [
        'Decoupling write amplification using a write-behind buffer or Kafka change data capture (CDC)',
        'Use of partition key hashing to guarantee strict per-key ordering of invalidation events',
        'Cache-aside pattern with lease tokens or mutex locks to mitigate cache stampedes',
        'Idempotent tombstone markers with monotonic version timestamps for conflict resolution'
      ],
      modelAnswer: 'A robust cache invalidation architecture decouples database writes from cache eviction using change data capture (such as Debezium on database WAL logs). Changes are published to an event stream partitioned by cache key. Cache workers consume events idempotently using version check vectors. To prevent thundering herd on eviction, readers use probabilistic early expiration (XFetch) or distributed leases.'
    },
    {
      topic: 'Concurrency & Memory',
      subtopic: 'Deadlock Avoidance',
      difficulty: 'Medium',
      category: 'Technical',
      question: 'In a multi-threaded system processing concurrent financial transactions between accounts, how do you prevent deadlocks when transferring balances between account pairs?',
      expectedPoints: [
        'Identification of circular wait condition in lock acquisition',
        'Global lock ordering (e.g., sorting account IDs and acquiring locks in strict order)',
        'Use of non-blocking lock acquisition with timeouts (tryLock) to recover from contention',
        'Optimistic concurrency control with version checks or compare-and-swap (CAS) primitives'
      ],
      modelAnswer: 'The primary cause of deadlock in account transfers is circular lock acquisition. By enforcing a strict global lock order (e.g. always acquiring the lock on the account with the smaller account ID first), the circular wait condition is eliminated mathematically. Alternatively, optimistic concurrency control with atomic CAS operations on account version balances avoids explicit locking altogether.'
    },
    {
      topic: 'Data Structures & Algorithms',
      subtopic: 'Sliding Window & Deque',
      difficulty: 'Hard',
      category: 'DSA',
      question: 'Explain how you would design an algorithm to find the maximum value in every sliding window of size k across an array of n integers in strict O(n) total runtime.',
      expectedPoints: [
        'Monotonic decreasing double-ended queue (deque) storing array indices',
        'Removal of elements falling outside the current sliding window index range',
        'Maintaining decreasing order by popping smaller elements from the back of the deque before insertion',
        'Amortized O(1) time per element since each index is pushed and popped at most once'
      ],
      modelAnswer: 'We maintain a monotonic deque storing array indices in descending order of their corresponding values. For each index i, we first evict indices from the front that are <= i - k. Next, we remove elements from the back of the deque that are less than or equal to the current element nums[i]. We append i to the back. The front of the deque always represents the maximum value for the window, yielding O(n) overall time.'
    },
    {
      topic: 'Object-Oriented Design',
      subtopic: 'SOLID & Extensibility',
      difficulty: 'Medium',
      category: 'Technical',
      question: 'How do you structure an extensible payment processing engine that supports Credit Cards, UPI, and Crypto while strictly adhering to the Open-Closed Principle and Dependency Inversion?',
      expectedPoints: [
        'Abstract PaymentGateway interface with standard authorize, capture, and refund contracts',
        'Factory pattern or dependency injection container to instantiate concrete gateway drivers',
        'Strategy pattern enabling dynamic runtime switching of payment processors based on cost or availability',
        'Decoupling business invoice logic from third-party vendor SDK signatures'
      ],
      modelAnswer: 'Define a core PaymentProcessor interface specifying authorize, capture, and refund methods. Concrete implementations (StripeProcessor, UpiProcessor) encapsulate vendor-specific payloads. A PaymentFactory resolves the appropriate processor based on request metadata. Adding a new payment rail requires creating a new class implementing the interface without modifying existing checkout pipelines.'
    },
    {
      topic: 'System Architecture',
      subtopic: 'Rate Limiting',
      difficulty: 'Hard',
      category: 'System Design',
      question: 'Compare Token Bucket and Sliding Window Counter algorithms for API gateway rate limiting. How would you implement distributed rate limiting across a cluster of 50 gateway nodes?',
      expectedPoints: [
        'Trade-offs: Token bucket accommodates bursts; Sliding window counter prevents boundary spikes',
        'Centralized state store (Redis cluster) using atomic Lua scripts or Redis Cell',
        'Handling race conditions and network round-trip overhead using local token batching',
        'Graceful degradation strategy if the centralized cache cluster experiences latency spikes'
      ],
      modelAnswer: 'Token Bucket allows controlled traffic bursts while enforcing an average rate, whereas Sliding Window Counter calculates weighted requests from the current and previous time windows to eliminate boundary exploitation. In a 50-node cluster, nodes batch token reservations from Redis via atomic Lua scripts to minimize network overhead, falling back to local heuristic limits during Redis partition events.'
    }
  ],

  'java-developer': [
    {
      topic: 'JVM Internals & Memory',
      subtopic: 'Garbage Collection & Memory Leaks',
      difficulty: 'Hard',
      category: 'Technical',
      question: 'How does the G1 Garbage Collector divide the Java heap, and what causes a "Humongous Allocation" to trigger full GC pauses?',
      expectedPoints: [
        'Division of heap into uniform non-contiguous memory regions (1MB to 32MB)',
        'Eden, Survivor, and Tenured regions assigned dynamically',
        'Humongous regions defined as objects exceeding 50% of the standard region size',
        'Remediation: Tuning -XX:G1HeapRegionSize or refactoring large byte buffers and byte arrays'
      ],
      modelAnswer: 'G1 divides the Java heap into equal-sized regions (1MB to 32MB). Regions are logically categorized as Eden, Survivor, or Old. Any object exceeding 50% of a region is treated as a Humongous Object and allocated directly into contiguous Humongous Regions within the Old generation. Frequent allocations of these objects cause heap fragmentation and force concurrent marking cycles or Full GC pauses.'
    },
    {
      topic: 'Concurrency in Java',
      subtopic: 'ConcurrentHashMap Internals',
      difficulty: 'Hard',
      category: 'Technical',
      question: 'Explain the internal architecture of ConcurrentHashMap in Java 8+. How does it achieve thread safety without locking the entire table?',
      expectedPoints: [
        'Transition from segment-level locking (Java 7) to bucket-level CAS and synchronized blocks on node heads',
        'Treeification of hash buckets into Red-Black trees when bucket length exceeds 8 (and table capacity >= 64)',
        'Concurrent resizing mechanism using transfer coordination and ForwardingNode markers',
        'Volatile read visibility of table entries without lock overhead'
      ],
      modelAnswer: 'Java 8 ConcurrentHashMap eliminates ReentrantLock segment partitioning. Inserting into an empty bucket uses atomic Compare-And-Swap (CAS). If a collision occurs, synchronization is acquired strictly on the head node of that specific bucket bin. If a linked list reaches 8 nodes, it treeifies into a Red-Black Tree. During resizing, helper threads copy bins collaboratively using ForwardingNodes.'
    },
    {
      topic: 'Spring Boot & Microservices',
      subtopic: 'Bean Lifecycle & Circular Dependencies',
      difficulty: 'Medium',
      category: 'Technical',
      question: 'Walk through the Spring Bean Lifecycle from BeanDefinition to destruction. How does Spring resolve or reject circular dependencies between singleton beans?',
      expectedPoints: [
        'Instantiation -> Population of properties -> Aware interfaces -> BeanPostProcessor preInitialization -> init-method -> postInitialization',
        'Use of three-level cache in DefaultSingletonBeanRegistry (singletonObjects, earlySingletonObjects, singletonFactories)',
        'Early exposure of ObjectFactory for beans requiring AOP proxying',
        'Constructor injection circular dependencies cannot be resolved automatically without @Lazy'
      ],
      modelAnswer: 'Spring initializes beans through a lifecycle pipeline: BeanDefinition loading, instantiation via reflection, property injection, BeanPostProcessor execution, and initialization callbacks. For setter-based circular dependencies, Spring leverages a 3-level cache: singletonObjects, earlySingletonObjects, and singletonFactories. An unpopulated early singleton reference is exposed to break the cycle.'
    },
    {
      topic: 'Java Concurrency',
      subtopic: 'Virtual Threads (Project Loom)',
      difficulty: 'Medium',
      category: 'Technical',
      question: 'What are Virtual Threads in Java 21, and how do they differ fundamentally from traditional OS-backed platform threads under blocking I/O workloads?',
      expectedPoints: [
        'Platform threads map 1:1 to OS kernel threads with fixed ~1MB stack sizes',
        'Virtual threads are lightweight user-mode threads managed by the JVM, unmounted upon blocking I/O',
        'Carrier threads (ForkJoinPool) execute thousands of virtual threads concurrently',
        'Pinning caveats: synchronized blocks and native code preventing unmounting'
      ],
      modelAnswer: 'Platform threads are 1:1 mappings to OS threads with substantial memory overhead (~1MB) and high context-switching costs. Virtual threads (Java 21) are lightweight user-space threads managed by the JVM runtime. When a virtual thread performs blocking I/O (e.g. socket read, database query), the JVM unmounts it from its carrier thread in the ForkJoinPool, allowing millions of concurrent connections.'
    }
  ],

  'frontend-developer': [
    {
      topic: 'Browser Performance & Rendering',
      subtopic: 'Critical Rendering Path & Layout Thrashing',
      difficulty: 'Hard',
      category: 'Technical',
      question: 'Explain what causes "Layout Thrashing" in modern web browsers and how you would diagnose and eliminate it in a data-dense web application.',
      expectedPoints: [
        'Interleaving DOM writes followed immediately by read operations on geometric properties (offsetWidth, clientHeight, getBoundingClientRect)',
        'Forcing the browser rendering engine to recalculate layout synchronously instead of batching',
        'Diagnosis using Chrome DevTools Performance panel (Recalculate Style & Layout warnings)',
        'Mitigation: Batching DOM reads and writes via requestAnimationFrame or virtual DOM diffing'
      ],
      modelAnswer: 'Layout Thrashing occurs when JavaScript repeatedly alternates between reading and writing geometric properties (such as offsetTop or clientWidth). Each read forces the browser engine to halt and recalculate the layout tree synchronously. To eliminate it, we batch all DOM measurements first, then execute all style mutations together, or offload visual transitions to GPU-accelerated CSS properties (transform and opacity).'
    },
    {
      topic: 'React Architecture',
      subtopic: 'Fiber Architecture & Concurrent Mode',
      difficulty: 'Hard',
      category: 'Technical',
      question: 'How does React Fiber enable interruptible rendering, and what is the difference between the Reconciliation phase and the Commit phase?',
      expectedPoints: [
        'Fiber nodes represent virtual stack frames with child, sibling, and return pointers',
        'Reconciliation phase is asynchronous, interruptible, and calculates the difference tree (workInProgress)',
        'Commit phase is synchronous and applies mutations (DOM insertions/updates/deletions) in a single pass',
        'Time-slicing using MessageChannel or requestIdleCallback under Concurrent Features'
      ],
      modelAnswer: 'React Fiber restructured reconciliation from a recursive stack call to a linked list traversal of Fiber nodes. Because work is split into small units of work, React can pause rendering if higher-priority user input arrives. The reconciliation phase builds the workInProgress tree asynchronously. Once complete, the commit phase executes synchronously to mutate the actual DOM.'
    },
    {
      topic: 'JavaScript Engine & V8',
      subtopic: 'Event Loop & Microtask Queues',
      difficulty: 'Medium',
      category: 'Technical',
      question: 'How does the JavaScript Event Loop prioritize Microtasks versus Macrotasks? What happens if a microtask recursively enqueues another microtask?',
      expectedPoints: [
        'Microtask queue (Promise callbacks, queueMicrotask, MutationObserver) vs Macrotask queue (setTimeout, setInterval, I/O)',
        'The microtask queue is drained completely to exhaustion after the current task and before the browser renders',
        'Recursive microtask scheduling starves the macrotask queue and freezes browser UI rendering',
        'requestAnimationFrame runs before style recalculation and composite painting'
      ],
      modelAnswer: 'The event loop processes one macrotask from the task queue, then immediately executes every microtask in the microtask queue until it is completely empty. If a microtask schedules another microtask, the newly added microtask is executed in the same tick. If done recursively, this starves the event loop, blocking subsequent macrotasks and freezing the UI thread.'
    }
  ],

  'backend-developer': [
    {
      topic: 'API Design & Microservices',
      subtopic: 'Distributed Transactions (Saga Pattern)',
      difficulty: 'Hard',
      category: 'System Design',
      question: 'How do you maintain data consistency across distributed microservices during a multi-step checkout workflow without using Two-Phase Commit (2PC)?',
      expectedPoints: [
        'Comparison of Choreography vs Orchestration in the Saga pattern',
        'Design of compensating transactions to revert intermediate state upon downstream failures',
        'Use of transactional outbox pattern to guarantee at-least-once message delivery to the message broker',
        'Handling idempotency using unique idempotency keys in payment and inventory services'
      ],
      modelAnswer: 'We apply the Saga pattern instead of blocking 2PC. In an orchestrated Saga, a central coordinator sends commands to participating services (Inventory, Payment, Shipping). Each service publishes a success or failure event. If a step fails, the orchestrator triggers backward compensating transactions. We pair this with the Transactional Outbox pattern to atomically commit database changes and queue messages.'
    },
    {
      topic: 'Database Optimization',
      subtopic: 'Indexing & B+ Trees',
      difficulty: 'Medium',
      category: 'Technical',
      question: 'Why do relational databases use B+ Trees instead of Binary Search Trees or Hash Indexes for secondary indexes? How does composite index column order impact query planning?',
      expectedPoints: [
        'High fan-out of B+ trees minimizes disk I/O operations by storing multiple keys per block/page',
        'All data records stored at leaf nodes linked sequentially for optimal range scans',
        'Leftmost prefix rule: Composite index (A, B, C) can satisfy queries filtering on (A) or (A, B) but not (B, C)',
        'Covering index optimization eliminating table lookup (index-only scan)'
      ],
      modelAnswer: 'B+ Trees have high fan-out (hundreds of keys per node), minimizing disk block seek operations compared to deep BSTs. Furthermore, leaf nodes are linked sequentially, enabling fast range scans which Hash Indexes cannot satisfy. For composite indexes on (A, B), the query engine strictly respects the leftmost prefix rule; filtering on B alone cannot utilize the index without a leading filter on A.'
    }
  ],

  'python-developer': [
    {
      topic: 'CPython & Concurrency',
      subtopic: 'Global Interpreter Lock (GIL)',
      difficulty: 'Medium',
      category: 'Technical',
      question: 'What is the Global Interpreter Lock (GIL) in CPython, why does it exist, and how do you achieve true CPU parallelism in Python?',
      expectedPoints: [
        'GIL is a mutual-exclusion lock preventing multiple native threads from executing Python bytecode simultaneously',
        'Protects CPython memory management and reference counting from race conditions',
        'CPU-bound workloads require multiprocessing (ProcessPoolExecutor) or C-extensions releasing the GIL',
        'I/O-bound workloads utilize asyncio or threading since the GIL is released during socket/file I/O'
      ],
      modelAnswer: 'The GIL is a mutex in CPython that ensures only one thread executes Python bytecode at a time, preventing race conditions in CPython reference-counted memory management. For I/O-bound tasks, threading and asyncio work efficiently because the GIL is released during I/O waits. For CPU-bound tasks, we achieve true parallelism using the multiprocessing module or compiled C/Rust extensions.'
    },
    {
      topic: 'Python Memory & Metaprogramming',
      subtopic: 'Generators & Memory Optimization',
      difficulty: 'Medium',
      category: 'Technical',
      question: 'Explain how Python generators implement lazy evaluation using the iterator protocol, and how __slots__ optimizes memory consumption in large-scale object pools.',
      expectedPoints: [
        'Generators yield values and suspend execution state (frame object, instruction pointer, variables) on the heap',
        'Constant O(1) memory footprint regardless of dataset size compared to list comprehension',
        'Default Python objects store attributes in a dynamic __dict__, incurring substantial memory overhead',
        '__slots__ replaces dynamic dictionaries with fixed-size descriptor arrays, cutting memory by ~60%'
      ],
      modelAnswer: 'Generators adhere to the iterator protocol by yielding values lazily. When yield is encountered, the execution frame and local variables are preserved on the heap, allowing iteration over massive streams with O(1) memory overhead. Default Python class instances store attributes in a __dict__. By defining __slots__, we allocate a compact fixed-size array for attributes, eliminating per-instance dictionaries.'
    }
  ],

  'devops-engineer': [
    {
      topic: 'Container Orchestration & Kubernetes',
      subtopic: 'Pod Lifecycle & Zero-Downtime Deployments',
      difficulty: 'Hard',
      category: 'Technical',
      question: 'Explain how Kubernetes handles a Rolling Update deployment without dropping in-flight HTTP requests, focusing on Readiness probes and the preStop hook.',
      expectedPoints: [
        'Difference between Liveness and Readiness probes in pod scheduling',
        'When a pod is terminating, it is removed from Service Endpoints asynchronously while SIGTERM is sent',
        'Race condition: In-flight requests sent to terminating pods if iptables/IPVS rules update with delay',
        'Using preStop sleep hooks (e.g. sleep 10) to allow ingress proxies to complete existing requests gracefully'
      ],
      modelAnswer: 'During a rolling update, Kubernetes starts new pods and waits for Readiness probes to pass before updating the Service endpoints. Concurrently, terminating pods receive a SIGTERM. However, because endpoint deregistration in kube-proxy occurs asynchronously, ingress routers may still route requests to the terminating pod. A preStop hook with a sleep buffer prevents dropped connections.'
    },
    {
      topic: 'Infrastructure as Code & CI/CD',
      subtopic: 'Terraform State & Drift Management',
      difficulty: 'Medium',
      category: 'Technical',
      question: 'How do you manage Terraform state in an enterprise team to prevent race conditions and detect configuration drift in production environments?',
      expectedPoints: [
        'Remote backend configuration using Amazon S3 with DynamoDB state locking (or Terraform Cloud)',
        'State encryption at rest and in transit with strict IAM principle-of-least-privilege access',
        'Automated drift detection via scheduled terraform plan pipelines in CI/CD',
        'Module version pinning and immutable release tags'
      ],
      modelAnswer: 'Enterprise Terraform state is stored in an encrypted remote backend (such as S3 with SSE-KMS) paired with DynamoDB for state locking to prevent concurrent apply race conditions. State is partitioned across workspaces and environments. We run automated scheduled CI/CD pipelines executing terraform plan with alert notifications to detect manual out-of-band configuration drift.'
    }
  ],

  'ai-engineer': [
    {
      topic: 'Deep Learning & Transformers',
      subtopic: 'Attention Mechanisms & KV Cache',
      difficulty: 'Hard',
      category: 'Technical',
      question: 'How does the Scaled Dot-Product Attention mechanism work in Transformer models, and why is the Key-Value (KV) Cache essential during autoregressive generation?',
      expectedPoints: [
        'Mathematical formula: Attention(Q, K, V) = softmax(Q * K^T / sqrt(d_k)) * V',
        'Scaling factor sqrt(d_k) prevents dot products from growing excessively large and vanishing softmax gradients',
        'In autoregressive decoding, past tokens are fixed; recomputing K and V every step causes O(n^2) compute overhead',
        'KV Cache stores previous keys and values in GPU VRAM, reducing next-token generation complexity to O(n)'
      ],
      modelAnswer: 'Scaled Dot-Product Attention computes compatibility scores between Query and Key matrices, scaled by sqrt(d_k) to prevent softmax saturation, and multiplies with Value vectors. During autoregressive token generation, previous tokens do not change. By caching the Key and Value matrices in GPU memory (KV Cache), we avoid recomputing attention representations for historical tokens.'
    },
    {
      topic: 'RAG & Vector Search',
      subtopic: 'Vector Indexing & Hallucination Mitigation',
      difficulty: 'Hard',
      category: 'Technical',
      question: 'In a production Retrieval-Augmented Generation (RAG) system, how do you solve the "Lost in the Middle" phenomenon and reduce retrieval hallucination?',
      expectedPoints: [
        'Re-ranking retrieved chunks using Cross-Encoder models (e.g. Cohere Rerank, BGE Reranker)',
        'Hierarchical chunking (parent-document retriever) storing small chunks for vector search and feeding full context to LLM',
        'Self-reflective RAG (verifying factual consistency between retrieved context and generated output)',
        'Context window positioning: placing highest-relevance evidence at the beginning and end of the prompt'
      ],
      modelAnswer: 'LLMs attend best to information placed at the immediate start and end of their context window. To solve "Lost in the Middle", we use hybrid search (Dense Vectors + BM25) followed by a Cross-Encoder Re-ranker to sort the top-k chunks. We also use Parent Document Retrieval, where small chunks are matched by vector similarity, but the parent section is provided to the LLM.'
    }
  ]
};

/**
 * Retrieve authentic domain questions for a role
 */
export const getDomainQuestionsForRole = (roleSpec, technology = '', experienceLevel = '3-5 years', difficulty = 'Medium') => {
  const roleId = roleSpec.id;
  const sector = roleSpec.sector || 'Software Development';

  // 1. Direct role match
  if (ROLE_QUESTION_BANK[roleId] && ROLE_QUESTION_BANK[roleId].length > 0) {
    return ROLE_QUESTION_BANK[roleId];
  }

  // 2. Sector match
  if (sector.includes('Web') && ROLE_QUESTION_BANK['frontend-developer']) {
    return ROLE_QUESTION_BANK['frontend-developer'];
  }
  if (sector.includes('Data') || sector.includes('AI')) {
    return ROLE_QUESTION_BANK['ai-engineer'];
  }
  if (sector.includes('Infrastructure') || sector.includes('Cloud')) {
    return ROLE_QUESTION_BANK['devops-engineer'];
  }

  // 3. General SDE
  return ROLE_QUESTION_BANK['software-engineer'];
};
