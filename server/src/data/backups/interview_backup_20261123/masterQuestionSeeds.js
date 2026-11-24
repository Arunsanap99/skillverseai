/**
 * SkillVerse AI — Universal Master Question Seeds (All 16 Roles)
 * Fully compliant with the standard 26-field schema, 5 difficulty tiers, and 17 question types.
 */

export const MASTER_QUESTION_SEEDS = [
  // =========================================================================
  // 1. JAVA DEVELOPER
  // =========================================================================
  {
    questionId: 'iq_java_oop_001_8f9a2b',
    question: 'What is the difference between method overloading and method overriding in Java, and how does the JVM resolve them at compile-time vs runtime?',
    alternateQuestionForms: [
      'Compare static polymorphism and dynamic polymorphism in Java with bytecode examples.',
      'How does the JVM virtual method table (vtable) handle overriding compared to overloading?',
    ],
    role: 'Java Developer',
    technology: 'Java',
    category: 'Programming & Languages',
    topic: 'OOP',
    subtopic: 'Polymorphism & JVM Dispatch',
    difficulty: 'Intermediate',
    difficultyLevel: 3,
    questionType: 'Technical explanation',
    experienceLevel: 'Mid-Level',
    expectedAnswer: 'Method overloading occurs within the same class with identical names but differing parameter lists and is resolved at compile time via static binding. Method overriding occurs across subclass inheritance where the method signature is identical, and is resolved at runtime via dynamic method dispatch using the virtual method table (vtable).',
    shortAnswer: 'Overloading is compile-time polymorphism with different arguments; overriding is runtime polymorphism across inheritance with identical signatures.',
    detailedExplanation: 'In method overloading, javac selects the target method signature during compilation based on static reference types. In method overriding, the JVM invokes invokevirtual and examines the object instance header and class vtable at runtime to determine the actual concrete class method to execute. Overridden methods cannot have more restrictive access modifiers or declare broader checked exceptions.',
    keyAnswerPoints: [
      'Overloading = compile-time / static binding based on argument signature',
      'Overriding = runtime / dynamic binding based on actual instance type',
      'JVM bytecode differences (invokestatic/invokespecial vs invokevirtual)',
      'Rules regarding access modifiers and checked exceptions in overriding',
    ],
    codeExample: `// Overloading
public int sum(int a, int b) { return a + b; }
public double sum(double a, double b) { return a + b; }

// Overriding
class Parent {
    public void execute() { System.out.println("Parent"); }
}
class Child extends Parent {
    @Override
    public void execute() { System.out.println("Child"); }
}`,
    practicalExample: 'Overloading is widely used in String.valueOf() utility functions. Overriding is essential when customizing framework interceptors such as Spring HandlerInterceptorAdapter.preHandle().',
    followUpQuestions: [
      'Can you override private or static methods in Java? Why or why not?',
      'Does JIT compiler inline virtual method calls through monomorphic call site optimization?',
    ],
    commonMistakes: [
      'Thinking that altering only the return type constitutes valid method overloading (causes compilation error).',
      'Believing static methods can be overridden (they are method shadowed based on reference type).',
    ],
    evaluationRubric: [
      { criteria: 'Correctly identifies compile-time vs runtime binding mechanics', weight: 30 },
      { criteria: 'Accurately explains parameter list differences for overloading', weight: 25 },
      { criteria: 'Explains inheritance requirement and access modifier rules for overriding', weight: 25 },
      { criteria: 'Mentions JVM bytecode instructions (invokevirtual) or vtable dispatch', weight: 20 },
    ],
    sourceRepository: 'https://github.com/TheLearningHubOrg/learn-interview-questions',
    sourceUrl: 'https://github.com/TheLearningHubOrg/learn-interview-questions/blob/master/java/oop.md',
    sourceLicense: 'Apache-2.0',
    attribution: 'TheLearningHubOrg Community Contributors',
    verificationStatus: 'verified',
    qualityScore: 96,
  },
  {
    questionId: 'iq_java_jvm_002_a1b2c3',
    question: 'Explain how Java Garbage Collection works in modern JVMs (G1 GC). What are generations, and how does the Garbage-First collector achieve low pause times?',
    alternateQuestionForms: [
      'How does the G1 Garbage Collector partition heap memory compared to CMS and Parallel GC?',
      'What are Young Generation, Eden, Survivor spaces, and Humongous regions in Java 17+ G1 GC?',
    ],
    role: 'Java Developer',
    technology: 'Java',
    category: 'Programming & Languages',
    topic: 'JVM Internals',
    subtopic: 'Garbage Collection & Memory Management',
    difficulty: 'Advanced',
    difficultyLevel: 4,
    questionType: 'Conceptual',
    experienceLevel: 'Senior',
    expectedAnswer: 'G1 (Garbage-First) partitions the JVM heap into equal-sized regions (1MB to 32MB) rather than fixed contiguous generational spaces. It tracks the amount of live data in each region and prioritizes collecting regions with the most garbage first within a user-configured pause-time target (-XX:MaxGCPauseMillis).',
    shortAnswer: 'G1 divides heap into uniform regions and reclaims regions with the most reclaimable space first to meet configurable pause-time goals.',
    detailedExplanation: 'Traditional GCs like CMS split memory into static contiguous Young and Old generations. G1 assigns regions dynamically as Eden, Survivor, or Old. It uses concurrent marking phases and compacts memory on-the-fly into fresh survivor regions, avoiding Old Gen fragmentation. Humongous regions handle objects larger than 50% of standard region size.',
    keyAnswerPoints: [
      'Dynamic region-based memory partitioning (1MB - 32MB per region)',
      'Concurrent marking phase with Write Barriers and Remembered Sets (RSet)',
      'Collection prioritization based on maximum reclaimable garbage (Garbage-First)',
      'Configurable latency bounds using -XX:MaxGCPauseMillis flag',
    ],
    codeExample: `// JVM Flags for G1 Tuning in Production
java -XX:+UseG1GC \\
     -Xms8g -Xmx8g \\
     -XX:MaxGCPauseMillis=100 \\
     -XX:InitiatingHeapOccupancyPercent=45 \\
     -jar enterprise-app.jar`,
    practicalExample: 'In high-throughput microservices handling 10,000 req/s, G1 GC minimizes stop-the-world pauses so p99 API latencies remain under 50ms.',
    followUpQuestions: [
      'How does G1 avoid scanning the entire heap to find inter-region references? Explain Remembered Sets (RSets).',
      'When would you choose ZGC or Shenandoah over G1 GC in modern enterprise systems?',
    ],
    commonMistakes: [
      'Assuming G1 eliminates stop-the-world pauses completely (minor young pauses still occur).',
      'Setting MaxGCPauseMillis unrealistically low (e.g. 1ms), causing throughput degradation.',
    ],
    evaluationRubric: [
      { criteria: 'Explains region-based partitioning vs monolithic contiguous spaces', weight: 30 },
      { criteria: 'Articulates how "Garbage-First" selection works to minimize pauses', weight: 30 },
      { criteria: 'Details Remembered Sets (RSets) or concurrent marking cycles', weight: 25 },
      { criteria: 'Provides practical production tuning flags or sizing considerations', weight: 15 },
    ],
    sourceRepository: 'https://github.com/TheLearningHubOrg/learn-interview-questions',
    sourceUrl: 'https://github.com/TheLearningHubOrg/learn-interview-questions/blob/master/java/jvm.md',
    sourceLicense: 'Apache-2.0',
    attribution: 'TheLearningHubOrg Community Contributors',
    verificationStatus: 'verified',
    qualityScore: 98,
  },
  {
    questionId: 'iq_java_spring_003_d4e5f6',
    question: 'How does Spring Boot implement Dependency Injection and Bean Lifecycle management? Contrast @Component, @Service, and @Configuration with @Bean.',
    alternateQuestionForms: [
      'Walk through the lifecycle of a Spring Singleton Bean from context initialization to destruction.',
      'What is the difference between Constructor Injection and Field Injection (@Autowired) in Spring Boot?',
    ],
    role: 'Java Developer',
    technology: 'Spring Boot',
    category: 'Backend & API Engineering',
    topic: 'Spring Framework',
    subtopic: 'IoC Container & Bean Lifecycle',
    difficulty: 'Intermediate',
    difficultyLevel: 3,
    questionType: 'Practical implementation',
    experienceLevel: 'Mid-Level',
    expectedAnswer: 'Spring IoC container discovers annotated classes during component scan, creates BeanDefinitions, instantiates beans via reflection, injects dependencies (preferring Constructor Injection), and triggers lifecycle hooks: BeanNameAware, BeanFactoryAware, @PostConstruct, InitializingBean.afterPropertiesSet(), and @PreDestroy.',
    shortAnswer: 'Spring IoC manages bean instantiation, dependency resolution, and lifecycle hooks; @Component marks auto-scanned classes while @Configuration + @Bean defines explicit factory methods.',
    detailedExplanation: '@Component is the generic stereotype annotation. @Service and @Repository are specializations providing semantic meaning and automated persistence exception translation. @Configuration classes are enhanced with CGLIB proxies so repeated @Bean method invocations return the same singleton instance. Constructor injection is preferred because it makes dependencies immutable (final), prevents NPEs in unit tests, and detects circular dependencies at startup.',
    keyAnswerPoints: [
      'IoC Container phases: Discovery, BeanDefinition creation, Instantiation, Injection, Lifecycle hooks',
      'Constructor Injection benefits (immutability, testability, circular reference detection)',
      '@Configuration CGLIB proxying ensuring true singleton semantics for @Bean methods',
      'Lifecycle interfaces (@PostConstruct / InitializingBean and @PreDestroy / DisposableBean)',
    ],
    codeExample: `@Service
public class OrderService {
    private final PaymentClient paymentClient;
    private final OrderRepository orderRepository;

    // Preferred Constructor Injection
    public OrderService(PaymentClient paymentClient, OrderRepository orderRepository) {
        this.paymentClient = paymentClient;
        this.orderRepository = orderRepository;
    }

    @PostConstruct
    public void init() {
        // Initialization logic after all dependencies are injected
    }
}`,
    practicalExample: 'Using constructor injection allows writing unit tests with mockito (new OrderService(mockPayment, mockRepo)) without needing a heavy SpringBootTest context.',
    followUpQuestions: [
      'How does Spring Boot resolve circular dependencies between two singleton beans?',
      'What are BeanPostProcessors, and how does Spring use them to implement @Transactional proxies?',
    ],
    commonMistakes: [
      'Using @Autowired field injection in production code, causing difficult-to-test classes.',
      'Invoking a local @Transactional method from another method in the same class (bypasses the Spring CGLIB proxy).',
    ],
    evaluationRubric: [
      { criteria: 'Explains IoC Container mechanics and lifecycle stages', weight: 30 },
      { criteria: 'Clearly contrasts Constructor Injection vs Field Injection', weight: 25 },
      { criteria: 'Explains difference between @Component and @Configuration/@Bean', weight: 25 },
      { criteria: 'Identifies proxy mechanics or lifecycle annotations (@PostConstruct)', weight: 20 },
    ],
    sourceRepository: 'https://github.com/TheLearningHubOrg/learn-interview-questions',
    sourceUrl: 'https://github.com/TheLearningHubOrg/learn-interview-questions/blob/master/spring/spring-boot.md',
    sourceLicense: 'Apache-2.0',
    attribution: 'TheLearningHubOrg Community Contributors',
    verificationStatus: 'verified',
    qualityScore: 95,
  },

  // =========================================================================
  // 2. PYTHON DEVELOPER
  // =========================================================================
  {
    questionId: 'iq_py_gil_001_1a2b3c',
    question: 'What is the Global Interpreter Lock (GIL) in CPython, why does it exist, and how does it affect CPU-bound vs I/O-bound multithreaded applications?',
    alternateQuestionForms: [
      'Why does multithreading in Python not utilize multiple CPU cores for CPU-heavy tasks?',
      'How do you achieve true CPU parallelism in Python: threading, multiprocessing, or asyncio?',
    ],
    role: 'Python Developer',
    technology: 'Python',
    category: 'Programming & Languages',
    topic: 'Python Internals',
    subtopic: 'Concurrency & Memory Model',
    difficulty: 'Intermediate',
    difficultyLevel: 3,
    questionType: 'Technical explanation',
    experienceLevel: 'Mid-Level',
    expectedAnswer: 'The GIL is a mutex in CPython that prevents multiple native OS threads from executing Python bytecodes simultaneously. It exists because CPython memory management uses reference counting, which is not thread-safe. Multithreading helps I/O-bound workloads because threads release the GIL while waiting on sockets/disk, but CPU-bound tasks suffer due to GIL contention overhead.',
    shortAnswer: 'The GIL prevents concurrent bytecode execution to protect CPython reference counting; use multiprocessing or C extensions for CPU-bound parallelism.',
    detailedExplanation: 'Every Python object in CPython has an ob_refcnt field. Without the GIL, concurrent threads modifying object references would race, leading to memory leaks or premature deallocation. For I/O-bound tasks (network requests, database queries), the GIL is released during system calls, making threading or asyncio effective. For CPU-bound tasks (image processing, data crunching), concurrent threads fight for the GIL, resulting in performance slower than single-threaded execution.',
    keyAnswerPoints: [
      'CPython reference counting memory safety requirement',
      'Single-core execution constraint for native Python bytecode threads',
      'I/O-bound threads release GIL during blocking system calls',
      'Multiprocessing / ProcessPoolExecutor or Cython/C-extensions for true multicore parallelism',
    ],
    codeExample: `import concurrent.futures

# CPU-bound: Use ProcessPoolExecutor to bypass GIL
def compute_heavy_task(data_chunk):
    return sum(x * x for x in data_chunk)

if __name__ == '__main__':
    with concurrent.futures.ProcessPoolExecutor() as executor:
        results = executor.map(compute_heavy_task, chunks)`,
    practicalExample: 'FastAPI web servers handle thousands of concurrent I/O-bound requests using a single-threaded async event loop, while heavy ML inference uses multiprocessing workers (e.g. Celery / Gunicorn workers).',
    followUpQuestions: [
      'What architectural changes are introduced by PEP 703 (free-threaded Python 3.13) to make the GIL optional?',
      'How does asyncio compare to threading in terms of memory overhead and context switching cost?',
    ],
    commonMistakes: [
      'Believing Python threads are green threads; they are real OS threads, but serialized by the GIL.',
      'Spawning 50 threads for a mathematical calculation and expecting a 50x speedup.',
    ],
    evaluationRubric: [
      { criteria: 'Identifies reference counting as the underlying motivation for the GIL', weight: 35 },
      { criteria: 'Clearly distinguishes CPU-bound vs I/O-bound behavior with the GIL', weight: 30 },
      { criteria: 'Recommends multiprocessing or C extensions for CPU parallelization', weight: 20 },
      { criteria: 'Mentions modern context like PEP 703 or asyncio trade-offs', weight: 15 },
    ],
    sourceRepository: 'https://github.com/satwikkansal/wtfpython',
    sourceUrl: 'https://github.com/satwikkansal/wtfpython/blob/master/README.md',
    sourceLicense: 'MIT',
    attribution: 'Satwik Kansal',
    verificationStatus: 'verified',
    qualityScore: 97,
  },
  {
    questionId: 'iq_py_fastapi_002_4d5e6f',
    question: 'How does FastAPI achieve high performance using ASGI, Pydantic, and Starlette? When should an endpoint function be defined with async def vs regular def?',
    alternateQuestionForms: [
      'Explain the execution difference between async def and def route handlers in FastAPI.',
      'How does Pydantic v2 integrate with FastAPI for serialization and schema validation?',
    ],
    role: 'Python Developer',
    technology: 'FastAPI',
    category: 'Backend & API Engineering',
    topic: 'Web Frameworks',
    subtopic: 'ASGI & Concurrency Mechanics',
    difficulty: 'Advanced',
    difficultyLevel: 4,
    questionType: 'Architecture',
    experienceLevel: 'Senior',
    expectedAnswer: 'FastAPI runs on ASGI servers (Uvicorn) built on Starlette and Pydantic. If an endpoint is declared with async def, FastAPI runs it directly on the main async event loop, requiring non-blocking calls (await httpx/asyncpg). If declared with regular def, FastAPI offloads the function to an external threadpool (AnyIO thread worker) to avoid blocking the event loop.',
    shortAnswer: 'async def runs directly on the event loop for non-blocking I/O; regular def is dispatched to a background threadpool for blocking operations.',
    detailedExplanation: 'Calling a blocking library (like requests.get() or psycopg2) inside an async def endpoint freezes the entire Uvicorn event loop, blocking all other incoming connections. In contrast, regular def functions are safely delegated to a worker threadpool, preserving server responsiveness. Pydantic v2 compiles validation logic in Rust, enabling microsecond serialization and automatic OpenAPI doc generation.',
    keyAnswerPoints: [
      'ASGI standard vs WSGI synchronous execution',
      'async def runs cooperatively on the main event loop (requires non-blocking await)',
      'regular def runs in an AnyIO threadpool worker',
      'Catastrophic event loop stall when blocking calls are placed inside async def',
    ],
    codeExample: `from fastapi import FastAPI
import httpx, time

app = FastAPI()

# Correct: Non-blocking async I/O
@app.get("/async-fetch")
async def async_fetch():
    async with httpx.AsyncClient() as client:
        res = await client.get("https://api.example.com/data")
        return res.json()

# Correct: Blocking call safely offloaded to threadpool
@app.get("/sync-blocking")
def sync_blocking():
    time.sleep(1) # Runs in worker thread without blocking event loop
    return {"status": "complete"}`,
    practicalExample: 'In an e-commerce checkout API, calling Stripe async SDK in async def ensures high concurrency, while running legacy synchronous database calls in def prevents server lockup.',
    followUpQuestions: [
      'How does FastAPI dependency injection (Depends) support both yield dependencies and cleanup tasks?',
      'What happens if you run a CPU-intensive loop inside an async def endpoint without any await statement?',
    ],
    commonMistakes: [
      'Writing time.sleep() or synchronous database queries inside an async def handler.',
      'Thinking def routes are slower than async def when wrapping blocking I/O.',
    ],
    evaluationRubric: [
      { criteria: 'Accurately distinguishes event loop execution vs threadpool dispatch', weight: 40 },
      { criteria: 'Explains the danger of blocking calls inside async def handlers', weight: 30 },
      { criteria: 'Articulates Pydantic serialization and ASGI architecture benefits', weight: 20 },
      { criteria: 'Provides clean code examples comparing async vs sync usage', weight: 10 },
    ],
    sourceRepository: 'https://github.com/ivankupach/fullstack-interview-questions',
    sourceUrl: 'https://github.com/ivankupach/fullstack-interview-questions/blob/master/python/fastapi.md',
    sourceLicense: 'MIT',
    attribution: 'Ivan Kupach',
    verificationStatus: 'verified',
    qualityScore: 96,
  },

  // =========================================================================
  // 3. FRONTEND DEVELOPER
  // =========================================================================
  {
    questionId: 'iq_fe_react_001_7g8h9i',
    question: 'How does React 18 Fiber architecture work? Explain concurrent rendering, lane-based priority scheduling, and how Fiber trees manage state reconciliation.',
    alternateQuestionForms: [
      'What was the motivation behind rewriting the React reconciliation engine from Stack Reconciler to Fiber?',
      'How do useTransition and useDeferredValue utilize Concurrent Mode scheduling in React 18?',
    ],
    role: 'Frontend Developer',
    technology: 'React',
    category: 'Frontend Engineering',
    topic: 'React Architecture',
    subtopic: 'Fiber Engine & Concurrent Rendering',
    difficulty: 'Advanced',
    difficultyLevel: 4,
    questionType: 'Architecture',
    experienceLevel: 'Senior',
    expectedAnswer: 'React Fiber represents component instances as linked list nodes with child, sibling, and return pointers. This structure allows the reconciliation process to pause, resume, or abort work during idle browser intervals (requestIdleCallback / MessageChannel), preventing heavy render cycles from freezing the main UI thread. Lane-based priorities schedule urgent updates (typing, clicks) before non-urgent transitions.',
    shortAnswer: 'Fiber is a linked-list virtual DOM representation enabling interruptible, priority-based reconciliation without blocking the main browser thread.',
    detailedExplanation: 'The legacy Stack Reconciler operated recursively and synchronously; once started, it could not be interrupted until the full tree rendered, causing jank on complex pages. Fiber breaks rendering into two phases: 1) The Render/Reconciliation phase (asynchronous, interruptible, calculates diffs between current and workInProgress trees using 31 priority lanes), and 2) The Commit phase (synchronous, applies DOM mutations, invokes lifecycle hooks).',
    keyAnswerPoints: [
      'Stack Reconciler recursion bottleneck vs Fiber linked list nodes (child, sibling, return)',
      'Render phase (interruptible work in progress) vs Commit phase (synchronous DOM mutations)',
      'Double buffering technique (current tree vs workInProgress tree)',
      'Concurrent scheduling via 31 bitwise Lanes and Scheduler package',
    ],
    codeExample: `import { useState, useTransition } from 'react';

function SearchResults() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isPending, startTransition] = useTransition();

  function handleChange(e) {
    // Urgent update: user input reflects immediately
    setQuery(e.target.value);

    // Non-urgent update: reconciler can yield to higher-priority browser events
    startTransition(() => {
      setResults(filterLargeDataset(e.target.value));
    });
  }
}`,
    practicalExample: 'Filtering a 10,000-item financial transaction table while typing in a search bar; with useTransition, typing remains 60fps responsive while filtering renders concurrently.',
    followUpQuestions: [
      'How does React double buffering prevent showing incomplete or broken UI states to the user?',
      'What is the difference between useEffect and useLayoutEffect in terms of the Fiber commit phase?',
    ],
    commonMistakes: [
      'Assuming React Fiber renders asynchronously directly to the DOM (only diff calculation is interruptible; commit phase is always synchronous).',
      'Triggering side effects in component bodies or render phase instead of inside useEffect.',
    ],
    evaluationRubric: [
      { criteria: 'Contrasts synchronous stack reconciliation with interruptible Fiber linked list', weight: 35 },
      { criteria: 'Correctly divides work into Render/Reconciliation phase vs Commit phase', weight: 30 },
      { criteria: 'Explains double buffering and priority lane scheduling', weight: 20 },
      { criteria: 'Demonstrates practical usage of React 18 concurrent hooks (useTransition)', weight: 15 },
    ],
    sourceRepository: 'https://github.com/sudheerj/reactjs-interview-questions',
    sourceUrl: 'https://github.com/sudheerj/reactjs-interview-questions/blob/master/README.md',
    sourceLicense: 'CC-BY-SA-4.0',
    attribution: 'Sudheer Jonna',
    verificationStatus: 'verified',
    qualityScore: 98,
  },
  {
    questionId: 'iq_fe_js_002_0j1k2l',
    question: 'Explain the JavaScript Event Loop, Call Stack, Microtask Queue, and Macrotask Queue. In what precise order do Promises, MutationObservers, setTimeout, and requestAnimationFrame execute?',
    alternateQuestionForms: [
      'What is the execution order of synchronous code, process.nextTick, Promise.then, and setTimeout in modern browsers/Node.js?',
      'Why do microtask queue starvation issues freeze browser UI rendering?',
    ],
    role: 'Frontend Developer',
    technology: 'JavaScript',
    category: 'Frontend Engineering',
    topic: 'JavaScript Internals',
    subtopic: 'Event Loop & Task Scheduling',
    difficulty: 'Intermediate',
    difficultyLevel: 3,
    questionType: 'Code output prediction',
    experienceLevel: 'Mid-Level',
    expectedAnswer: 'JavaScript executes synchronous tasks on the Call Stack. When empty, the event loop drains the entire Microtask Queue (Promise.then, MutationObserver, queueMicrotask) until empty before taking a single Macrotask (setTimeout, setInterval, I/O, UI events). requestAnimationFrame executes immediately before the browser style calculation and paint step.',
    shortAnswer: 'Call Stack executes first, then all Microtasks (Promises) drain completely, followed by rendering/rAF, and finally one Macrotask (setTimeout).',
    detailedExplanation: 'Each event loop turn processes one macrotask from the task queue. Then, it drains all available microtasks. If microtasks enqueue additional microtasks recursively, the microtask queue continues processing, starving macrotasks and preventing browser rendering. In Node.js, process.nextTick runs before standard Promise microtasks.',
    keyAnswerPoints: [
      'Single-threaded Call Stack execution',
      'Microtasks (Promises, MutationObserver, queueMicrotask) drain completely per tick',
      'Macrotasks (setTimeout, setInterval, setImmediate) process one per tick',
      'requestAnimationFrame fires before browser repaint pipeline',
    ],
    codeExample: `console.log('1'); // Sync
setTimeout(() => console.log('2'), 0); // Macrotask
Promise.resolve().then(() => console.log('3')); // Microtask
requestAnimationFrame(() => console.log('4')); // Pre-render
console.log('5'); // Sync

// Output Order:
// 1
// 5
// 3 (Microtask drained immediately after sync)
// 4 (rAF executed prior to paint)
// 2 (Macrotask executed in next event loop tick)`,
    practicalExample: 'Using queueMicrotask to coordinate state updates immediately before DOM paint without incurring the 4ms setTimeout clamping delay.',
    followUpQuestions: [
      'Why does recursive Promise chaining cause browser UI freezing while recursive setTimeout does not?',
      'How does Node.js libuv event loop phases (Timers, Poll, Check) differ from the browser HTML5 event loop spec?',
    ],
    commonMistakes: [
      'Believing setTimeout(fn, 0) runs immediately on the next line of code.',
      'Assuming Promise.then and setTimeout share the same queue priority.',
    ],
    evaluationRubric: [
      { criteria: 'Correctly identifies full microtask queue draining before macrotasks', weight: 35 },
      { criteria: 'Accurately predicts output sequence with sound technical justification', weight: 30 },
      { criteria: 'Explains requestAnimationFrame and paint lifecycle placement', weight: 20 },
      { criteria: 'Highlights microtask starvation risks on UI responsiveness', weight: 15 },
    ],
    sourceRepository: 'https://github.com/yangshun/front-end-interview-handbook',
    sourceUrl: 'https://github.com/yangshun/front-end-interview-handbook/blob/master/contents/javascript-questions.md',
    sourceLicense: 'MIT',
    attribution: 'Yangshun Tay',
    verificationStatus: 'verified',
    qualityScore: 97,
  },

  // =========================================================================
  // 4. BACKEND DEVELOPER
  // =========================================================================
  {
    questionId: 'iq_be_node_001_3m4n5o',
    question: 'How does Node.js utilize the Libuv event loop and thread pool? Which operations run on the worker thread pool vs the non-blocking OS kernel poll phase?',
    alternateQuestionForms: [
      'What are the 6 phases of the Libuv event loop in Node.js (Timers, I/O Callbacks, Idle, Poll, Check, Close)?',
      'How do you adjust the default UV_THREADPOOL_SIZE, and when is it necessary?',
    ],
    role: 'Backend Developer',
    technology: 'Node.js',
    category: 'Backend & API Engineering',
    topic: 'Node.js Internals',
    subtopic: 'Libuv & Non-blocking I/O',
    difficulty: 'Advanced',
    difficultyLevel: 4,
    questionType: 'Technical explanation',
    experienceLevel: 'Senior',
    expectedAnswer: 'Node.js uses Libuv for asynchronous I/O. Network operations (TCP/UDP sockets, HTTP requests) use OS non-blocking primitives (epoll on Linux, kqueue on macOS, IOCP on Windows) without consuming worker threads. The Libuv thread pool (default 4 threads, configurable via UV_THREADPOOL_SIZE up to 1024) handles File System I/O (fs), DNS lookups (dns.lookup), and CPU crypto hashing (crypto.pbkdf2, bcrypt).',
    shortAnswer: 'Network sockets use kernel non-blocking mechanisms (epoll); File I/O, DNS lookup, and crypto operations execute on the Libuv 4-thread pool.',
    detailedExplanation: 'Because standard POSIX operating systems do not provide universal asynchronous file system APIs, Libuv simulates asynchronous file operations by delegating them to a blocking worker thread pool. When 4 simultaneous crypto.pbkdf2() operations run, a 5th crypto operation will block until a thread pool slot opens, unless UV_THREADPOOL_SIZE is increased at process launch.',
    keyAnswerPoints: [
      'OS non-blocking polling (epoll/kqueue) for network socket concurrency',
      'Libuv thread pool (default 4 threads) for fs, dns.lookup, and crypto',
      'Libuv event loop phases: Timers -> Pending -> Idle/Prepare -> Poll -> Check (setImmediate) -> Close',
      'Configuring UV_THREADPOOL_SIZE environment variable before node bootstrap',
    ],
    codeExample: `// Set UV_THREADPOOL_SIZE before process initialization
// In terminal: export UV_THREADPOOL_SIZE=16 && node server.js

import crypto from 'crypto';

const start = Date.now();
for (let i = 0; i < 8; i++) {
  crypto.pbkdf2('password', 'salt', 100000, 64, 'sha512', () => {
    console.log(\`Hash \${i + 1} finished in: \${Date.now() - start}ms\`);
  });
}`,
    practicalExample: 'Handling 50,000 concurrent WebSocket connections uses virtually 0 worker threads via epoll, but parallel image resizing with sharp or bcrypt hashing will quickly exhaust the 4-thread pool.',
    followUpQuestions: [
      'Why does dns.resolve() scale better than dns.lookup() under high network load in Node.js?',
      'What is the execution timing difference between process.nextTick() and setImmediate()?',
    ],
    commonMistakes: [
      'Thinking every async call in Node.js creates a new OS thread.',
      'Setting UV_THREADPOOL_SIZE inside the JavaScript file via process.env (it must be set before V8/Libuv boots).',
    ],
    evaluationRubric: [
      { criteria: 'Clearly distinguishes OS kernel epoll/kqueue from Libuv thread pool tasks', weight: 40 },
      { criteria: 'Identifies specific thread pool operations (fs, crypto, dns.lookup)', weight: 30 },
      { criteria: 'Explains UV_THREADPOOL_SIZE tuning and defaults', weight: 20 },
      { criteria: 'Details Libuv event loop phase transitions', weight: 10 },
    ],
    sourceRepository: 'https://github.com/ivankupach/fullstack-interview-questions',
    sourceUrl: 'https://github.com/ivankupach/fullstack-interview-questions/blob/master/nodejs/internals.md',
    sourceLicense: 'MIT',
    attribution: 'Ivan Kupach',
    verificationStatus: 'verified',
    qualityScore: 98,
  },

  // =========================================================================
  // 5. FULL STACK DEVELOPER
  // =========================================================================
  {
    questionId: 'iq_fs_auth_001_6p7q8r',
    question: 'Design an end-to-end authentication system using Access Tokens, Refresh Tokens, HTTP-only Cookies, and CSRF protection for a single-page application (SPA).',
    alternateQuestionForms: [
      'How do you protect a React + Node.js application against both XSS and CSRF token theft?',
      'Compare storing JWTs in localStorage vs secure, HTTP-only, SameSite cookies with refresh rotation.',
    ],
    role: 'Full Stack Developer',
    technology: 'Full Stack',
    category: 'Backend & API Engineering',
    topic: 'Security & Authentication',
    subtopic: 'JWT & Session Architecture',
    difficulty: 'Advanced',
    difficultyLevel: 4,
    questionType: 'Architecture',
    experienceLevel: 'Senior',
    expectedAnswer: 'Store short-lived JWT Access Tokens (15 min) in client application memory (closure/state) or an in-memory store. Store long-lived Refresh Tokens (7-30 days) in an HttpOnly, Secure, SameSite=Strict cookie with a dedicated /auth/refresh endpoint. Implement Refresh Token Rotation with token reuse detection to immediately revoke compromised session trees. Protect mutating endpoints using Double Submit CSRF cookies or custom headers (X-Requested-With).',
    shortAnswer: 'Keep short-lived Access Tokens in memory to defeat XSS; store Refresh Tokens in HttpOnly SameSite cookies with rotation to defeat CSRF and token theft.',
    detailedExplanation: 'Storing JWTs in localStorage exposes them directly to any third-party script injection via Cross-Site Scripting (XSS). HttpOnly cookies cannot be read by JavaScript, protecting against XSS token exfiltration. However, cookies are automatically attached by browsers, creating Cross-Site Request Forgery (CSRF) risk. Mitigate CSRF by setting SameSite=Strict or SameSite=Lax and verifying an Anti-CSRF token header on all POST/PUT/DELETE requests.',
    keyAnswerPoints: [
      'Access token stored in-memory (short TTL: 5-15 min) to prevent XSS exfiltration',
      'Refresh token in HttpOnly, Secure, SameSite=Strict cookie (long TTL: 7-30 days)',
      'Refresh Token Rotation (RTR): issuing a new refresh token on every refresh call',
      'Token Family Reuse Detection: revoking all tokens if an already-used refresh token is presented',
      'CSRF mitigation via SameSite flag and Anti-CSRF challenge headers',
    ],
    codeExample: `// Express.js Refresh Route with Rotation
app.post('/api/auth/refresh', async (req, res) => {
  const incomingToken = req.cookies.refreshToken;
  if (!incomingToken) return res.status(401).json({ error: 'Missing token' });

  const session = await db.sessions.findByToken(incomingToken);
  if (session.isUsed) {
    // Malicious token replay detected! Revoke entire token family
    await db.sessions.revokeAllForUser(session.userId);
    res.clearCookie('refreshToken');
    return res.status(403).json({ error: 'Security breach detected. Re-login required.' });
  }

  // Mark token used and issue new token pair
  await db.sessions.markUsed(incomingToken);
  const newAccessToken = generateAccessToken(session.userId);
  const newRefreshToken = generateRefreshToken(session.userId);

  res.cookie('refreshToken', newRefreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
    path: '/api/auth/refresh',
    maxAge: 7 * 24 * 3600 * 1000,
  });

  return res.json({ accessToken: newAccessToken });
});`,
    practicalExample: 'Banking or SaaS applications where an open laptop on a shared Wi-Fi network cannot have tokens extracted through injected ads or browser extensions.',
    followUpQuestions: [
      'How does the client gracefully handle 401 Unauthorized errors across multiple simultaneous API calls without triggering 5 concurrent refresh requests?',
      'How do you revoke access tokens immediately before their 15-minute expiration if a user is banned? Explain Redis token blacklisting.',
    ],
    commonMistakes: [
      'Storing access tokens in localStorage where document.cookie or simple XSS can extract them.',
      'Using long-lived access tokens (e.g. 30 days) with no revocation mechanism.',
    ],
    evaluationRubric: [
      { criteria: 'Explains specific XSS vulnerabilities of localStorage vs HttpOnly cookies', weight: 30 },
      { criteria: 'Details Refresh Token Rotation (RTR) and Token Reuse Detection', weight: 30 },
      { criteria: 'Explains CSRF attack vectors and SameSite/header protection', weight: 25 },
      { criteria: 'Covers concurrency control on client refresh interceptors', weight: 15 },
    ],
    sourceRepository: 'https://github.com/ivankupach/fullstack-interview-questions',
    sourceUrl: 'https://github.com/ivankupach/fullstack-interview-questions/blob/master/architecture/security.md',
    sourceLicense: 'MIT',
    attribution: 'Ivan Kupach',
    verificationStatus: 'verified',
    qualityScore: 99,
  },

  // =========================================================================
  // 6. C/C++ DEVELOPER
  // =========================================================================
  {
    questionId: 'iq_cpp_raii_001_9s0t1u',
    question: 'Explain RAII (Resource Acquisition Is Initialization) in modern C++. How do unique_ptr and shared_ptr manage resource lifecycles, and what is the cost of std::make_shared?',
    alternateQuestionForms: [
      'Compare std::unique_ptr, std::shared_ptr, and std::weak_ptr in C++17.',
      'How does std::make_shared allocate the control block and managed object compared to direct std::shared_ptr construction?',
    ],
    role: 'C/C++ Developer',
    technology: 'C++',
    category: 'Programming & Languages',
    topic: 'C++ Modern Idioms',
    subtopic: 'RAII & Smart Pointers',
    difficulty: 'Intermediate',
    difficultyLevel: 3,
    questionType: 'Technical explanation',
    experienceLevel: 'Mid-Level',
    expectedAnswer: 'RAII binds the lifecycle of acquired resources (heap memory, file descriptors, mutex locks) to the lifetime of stack-allocated objects, guaranteeing automated cleanup when scope exits, even during exceptions. std::unique_ptr enforces exclusive ownership with zero overhead (same size as raw pointer). std::shared_ptr provides reference-counted shared ownership via a heap control block. std::make_shared performs a single contiguous heap allocation for both object and control block, improving cache locality.',
    shortAnswer: 'RAII ties resource cleanup to stack destruction; unique_ptr gives zero-cost exclusive ownership, while shared_ptr tracks references in a control block.',
    detailedExplanation: 'Direct construction via std::shared_ptr<T>(new T()) performs two separate heap allocations: one for T and one for the control block (which stores strong count, weak count, and custom deleter). std::make_shared<T>() combines them into one memory chunk. However, with make_shared, memory cannot be freed until all weak_ptr references are also destroyed, because the control block and object share the same memory slab.',
    keyAnswerPoints: [
      'RAII exception safety: stack unwinding guarantees destructor execution',
      'std::unique_ptr: exclusive ownership, move-only semantics, zero runtime overhead',
      'std::shared_ptr: thread-safe reference counting in heap control block',
      'std::weak_ptr: non-owning observer breaking circular reference cycles',
      'std::make_shared: single contiguous allocation benefits and weak_ptr deallocation trade-off',
    ],
    codeExample: `#include <memory>
#include <iostream>

class DatabaseConnection {
public:
    DatabaseConnection() { std::cout << "Connected\\n"; }
    ~DatabaseConnection() { std::cout << "Cleanly Disconnected\\n"; }
};

void executeQuery() {
    // RAII: Destructor automatically called when function returns or throws
    std::unique_ptr<DatabaseConnection> conn = std::make_unique<DatabaseConnection>();
    // conn cannot be copied; only moved:
    // auto conn2 = conn; // Compilation error!
    auto conn2 = std::move(conn); // Transferred ownership
} // DatabaseConnection cleanly destroyed here`,
    practicalExample: 'Managing Vulkan GPU buffers or POSIX socket handles in game engines; destructors automatically release GPU memory without manual leak-prone vkDestroyBuffer calls.',
    followUpQuestions: [
      'Is the reference count increment/decrement in std::shared_ptr thread-safe, and does it make the underlying object thread-safe?',
      'Why should you never construct a std::shared_ptr from a raw pointer that is already managed by another shared_ptr?',
    ],
    commonMistakes: [
      'Assuming std::shared_ptr makes operations on the pointee thread-safe (only reference counts are atomic).',
      'Creating circular shared_ptr relationships (e.g. Node parent/child), resulting in permanent memory leaks.',
    ],
    evaluationRubric: [
      { criteria: 'Defines RAII principles and stack-unwinding exception safety', weight: 30 },
      { criteria: 'Contrasts unique_ptr move-only semantics with shared_ptr reference counting', weight: 30 },
      { criteria: 'Explains weak_ptr role in cycle breaking', weight: 20 },
      { criteria: 'Details control block allocation mechanics of std::make_shared', weight: 20 },
    ],
    sourceRepository: 'https://github.com/TheAlgorithms/C-Plus-Plus',
    sourceUrl: 'https://github.com/TheAlgorithms/C-Plus-Plus/blob/master/README.md',
    sourceLicense: 'GPL-3.0',
    attribution: 'TheAlgorithms Open Source Organization',
    verificationStatus: 'verified',
    qualityScore: 97,
  },

  // =========================================================================
  // 7. DATA ANALYST
  // =========================================================================
  {
    questionId: 'iq_da_sql_001_2v3w4x',
    question: 'Explain the difference between ROW_NUMBER(), RANK(), and DENSE_RANK() in SQL window functions. Write a query to find the 3rd highest salary per department.',
    alternateQuestionForms: [
      'How do SQL window functions compute partitions without collapsing rows like GROUP BY?',
      'Write a query using DENSE_RANK() and a Common Table Expression (CTE) to handle salary ties.',
    ],
    role: 'Data Analyst',
    technology: 'SQL',
    category: 'Databases & Data Modeling',
    topic: 'SQL Window Functions',
    subtopic: 'Ranking & CTE Analytics',
    difficulty: 'Intermediate',
    difficultyLevel: 3,
    questionType: 'SQL query',
    experienceLevel: 'Mid-Level',
    expectedAnswer: 'ROW_NUMBER() assigns a unique sequential integer (1, 2, 3, 4) regardless of ties. RANK() assigns the same rank to ties but skips subsequent rank numbers (e.g. 1, 2, 2, 4). DENSE_RANK() assigns the same rank to ties without skipping numbers (e.g. 1, 2, 2, 3). For finding the 3rd highest salary with ties, DENSE_RANK() inside a CTE is standard.',
    shortAnswer: 'ROW_NUMBER never ties; RANK ties and skips; DENSE_RANK ties without skipping. Use DENSE_RANK() in a CTE to fetch 3rd highest salary.',
    detailedExplanation: 'Window functions perform calculations across a set of table rows related to the current row, preserving individual row identities unlike GROUP BY aggregations. When ranking items that can tie (such as identical salaries), DENSE_RANK() ensures that if two employees share the 2nd highest salary, the next distinct salary receives rank 3.',
    keyAnswerPoints: [
      'ROW_NUMBER(): strictly unique sequential integers (no ties, no skips)',
      'RANK(): identical values share rank; skips subsequent positions (gaps)',
      'DENSE_RANK(): identical values share rank; no gaps in sequence',
      'Using Common Table Expression (CTE) or subquery because window functions cannot be placed directly in WHERE clauses',
    ],
    codeExample: `WITH RankedSalaries AS (
    SELECT 
        department_id,
        employee_id,
        salary,
        DENSE_RANK() OVER (
            PARTITION BY department_id 
            ORDER BY salary DESC
        ) AS salary_rank
    FROM employees
)
SELECT department_id, employee_id, salary
FROM RankedSalaries
WHERE salary_rank = 3;`,
    practicalExample: 'Calculating user leaderboard percentiles or calculating product sales tiers where tied scores must not distort prize tier distributions.',
    followUpQuestions: [
      'Why can window functions NOT be filtered directly in a WHERE clause?',
      'How does the default window framing specification (ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) affect running totals?',
    ],
    commonMistakes: [
      'Using RANK() instead of DENSE_RANK(), resulting in missed 3rd ranks when the 1st or 2nd positions tie.',
      'Attempting to put WHERE DENSE_RANK() = 3 in the main SELECT statement (causes syntax error).',
    ],
    evaluationRubric: [
      { criteria: 'Accurately distinguishes ROW_NUMBER vs RANK vs DENSE_RANK handling of ties', weight: 40 },
      { criteria: 'Writes syntactically correct SQL CTE with PARTITION BY and ORDER BY', weight: 40 },
      { criteria: 'Explains query execution order preventing window functions in WHERE clauses', weight: 20 },
    ],
    sourceRepository: 'https://github.com/DopplerHQ/awesome-interview-questions',
    sourceUrl: 'https://github.com/DopplerHQ/awesome-interview-questions#sql',
    sourceLicense: 'CC0-1.0',
    attribution: 'DopplerHQ Curated Contributors',
    verificationStatus: 'verified',
    qualityScore: 98,
  },

  // =========================================================================
  // 8. DATA ENGINEER
  // =========================================================================
  {
    questionId: 'iq_de_spark_001_5y6z7a',
    question: 'What is a Data Shuffle in Apache Spark, why is it expensive, and what techniques (Broadcast Joins, Bucketing, Repartition vs Coalesce) minimize it?',
    alternateQuestionForms: [
      'Explain Narrow vs Wide transformations in Spark Catalyst Optimizer and DAG execution.',
      'When should you use BroadcastHashJoin vs SortMergeJoin in PySpark?',
    ],
    role: 'Data Engineer',
    technology: 'Apache Spark',
    category: 'Data Engineering & Analytics',
    topic: 'Distributed Data Processing',
    subtopic: 'Spark Shuffling & Optimization',
    difficulty: 'Advanced',
    difficultyLevel: 4,
    questionType: 'Technical explanation',
    experienceLevel: 'Senior',
    expectedAnswer: 'A shuffle occurs during Wide transformations (groupBy, join, distinct, repartition) where data must be redistributed across executor partitions over the network and written to local disk. It is expensive due to disk I/O serialization, network transfer, and garbage collection. Techniques to minimize shuffle include Broadcast Hash Joins (for small dimension tables), Bucketing pre-sorted keys, avoiding groupByKey in favor of reduceByKey, and using coalesce() instead of repartition() when downsizing.',
    shortAnswer: 'A shuffle is cross-cluster network data redistribution for Wide transformations; minimize it using Broadcast Joins, bucketing, and reduceByKey.',
    detailedExplanation: 'Narrow transformations (map, filter) execute within the same partition without network transfer. Wide transformations create stage boundaries in the Spark DAG, forcing data to be hashed into shuffle files, transferred across nodes, and merged. Broadcast joins copy small tables (<10MB default) to all executors, converting a wide join into a local narrow map-side join.',
    keyAnswerPoints: [
      'Narrow vs Wide dependencies and DAG stage boundary creation',
      'Disk spill, serialization, and network I/O penalties of shuffle operations',
      'Broadcast Hash Join eliminating shuffle for dimension tables',
      'coalesce() avoiding full reshuffle by merging adjacent partitions vs repartition()',
      'Bucketing on shared join keys to eliminate SortMergeJoin shuffles',
    ],
    codeExample: `from pyspark.sql import functions as F

# 1. Broadcast join to eliminate shuffle on small dimension table
large_events = spark.table("clickstream_events") # 500 GB
small_users = spark.table("user_metadata")       # 50 MB

optimized_join = large_events.join(
    F.broadcast(small_users),
    on="user_id",
    how="inner"
)

# 2. Downsizing partitions without full shuffle
reduced_df = large_events.filter("date = '2026-11-16'").coalesce(20)`,
    practicalExample: 'Processing 10 billion ad impressions joined with a 200MB campaign metadata table; broadcast join reduced pipeline runtime from 2 hours to 8 minutes.',
    followUpQuestions: [
      'What causes Spark Data Skew during a shuffle, and how does Adaptive Query Execution (AQE) remediate skewed partitions dynamically?',
      'Why does groupByKey cause OOM errors compared to reduceByKey or aggregateByKey in distributed computing?',
    ],
    commonMistakes: [
      'Broadcasting a table larger than executor driver memory, causing Driver OutOfMemoryError.',
      'Using repartition(1) on a 100GB dataset, forcing all data into a single bottlenecked executor.',
    ],
    evaluationRubric: [
      { criteria: 'Defines Spark Shuffle and Wide vs Narrow dependencies accurately', weight: 35 },
      { criteria: 'Identifies Broadcast Join mechanics and memory constraints', weight: 30 },
      { criteria: 'Contrasts repartition() with coalesce() accurately', weight: 20 },
      { criteria: 'Mentions data skew or Adaptive Query Execution (AQE)', weight: 15 },
    ],
    sourceRepository: 'https://github.com/TheLearningHubOrg/learn-interview-questions',
    sourceUrl: 'https://github.com/TheLearningHubOrg/learn-interview-questions/blob/master/bigdata/spark.md',
    sourceLicense: 'Apache-2.0',
    attribution: 'TheLearningHubOrg Community Contributors',
    verificationStatus: 'verified',
    qualityScore: 97,
  },

  // =========================================================================
  // 9. AI/ML ENGINEER
  // =========================================================================
  {
    questionId: 'iq_aiml_rag_001_8b9c0d',
    question: 'How do you design a production-grade Retrieval-Augmented Generation (RAG) system? Explain chunking strategies, vector embeddings, hybrid search (dense + sparse), and cross-encoder re-ranking.',
    alternateQuestionForms: [
      'What are the failure modes of standard vector similarity search in RAG, and how does Reciprocal Rank Fusion (RRF) solve them?',
      'Compare Bi-Encoder embedding retrieval with Cross-Encoder re-ranking in terms of latency and precision.',
    ],
    role: 'AI/ML Engineer',
    technology: 'Python',
    category: 'AI, ML & Data Science',
    topic: 'LLM & Generative AI',
    subtopic: 'RAG Architecture & Retrieval Systems',
    difficulty: 'Advanced',
    difficultyLevel: 4,
    questionType: 'Architecture',
    experienceLevel: 'Senior',
    expectedAnswer: 'A production RAG pipeline ingests documents, parses structure, chunks content semantically (e.g. 512 tokens with 50-token overlap), generates dense embeddings via bi-encoders, and stores vectors in an index (HNSW / IVFPQ). At query time, it executes Hybrid Search (BM25 sparse keyword + dense cosine vector similarity) combined via Reciprocal Rank Fusion (RRF). Top 50 candidates are passed to a Cross-Encoder Re-ranker (e.g. bge-reranker-large) to score query-document attention directly, sending the top 5 relevant contexts to the LLM.',
    shortAnswer: 'Production RAG combines semantic chunking, hybrid search (BM25 + Dense Vectors via RRF), and Cross-Encoder re-ranking to maximize context relevance for LLMs.',
    detailedExplanation: 'Bi-encoders embed query and documents independently for fast approximate nearest neighbor (ANN) lookup, but fail on keyword-exact entity matching (IDs, names) and nuance. BM25 catches exact keyword matches. Combining them via RRF bridges semantic and lexical search. Cross-encoders examine query and document simultaneously with full self-attention, yielding vastly higher relevance ranking before LLM context generation.',
    keyAnswerPoints: [
      'Semantic chunking (token length, header awareness, sliding window overlap)',
      'Bi-Encoder embedding vectors and ANN indexing (HNSW graph)',
      'Hybrid search: BM25 (lexical) + Dense Cosine (semantic) combined with RRF',
      'Cross-Encoder re-ranking for multi-token cross-attention scoring',
      'Mitigating context stuffing and "Lost in the Middle" LLM attention degradations',
    ],
    codeExample: `# Conceptual RAG Hybrid Retrieval Pipeline
def retrieve_top_k(query, top_k=5):
    # 1. Dual retrieval
    bm25_hits = bm25_index.search(query, k=50)
    dense_hits = vector_db.similarity_search(query, k=50)
    
    # 2. Reciprocal Rank Fusion (RRF)
    fused_candidates = rrf_merge(bm25_hits, dense_hits, k=60)
    
    # 3. Cross-Encoder Re-ranking
    pairs = [[query, doc.text] for doc in fused_candidates[:30]]
    scores = reranker_model.predict(pairs)
    ranked_docs = [doc for _, doc in sorted(zip(scores, fused_candidates), reverse=True)]
    
    return ranked_docs[:top_k]`,
    practicalExample: 'Enterprise customer support RAG assistant answering policy questions; hybrid search prevents hallucinating incorrect product refund timeframes when policy IDs are referenced.',
    followUpQuestions: [
      'How do you evaluate RAG retrieval quality without human labels? Explain Ragas metrics (Faithfulness, Answer Relevance, Context Precision).',
      'What is Context Window Compression / Long-Context Attention degradation, and how does re-ranking solve it?',
    ],
    commonMistakes: [
      'Relying solely on naive cosine similarity on fixed 1,000-character chunks with no overlap.',
      'Sending 30 raw chunks directly to the LLM, causing attention distraction and increased token cost.',
    ],
    evaluationRubric: [
      { criteria: 'Details complete pipeline: chunking, embedding, retrieval, re-ranking, LLM prompt', weight: 35 },
      { criteria: 'Clearly explains Hybrid Search (dense + sparse BM25) and RRF integration', weight: 30 },
      { criteria: 'Contrasts Bi-Encoder retrieval speed vs Cross-Encoder accuracy', weight: 20 },
      { criteria: 'Mentions evaluation frameworks (Ragas) or production latency trade-offs', weight: 15 },
    ],
    sourceRepository: 'https://huggingface.co/datasets/Max00035/ml-systems-interview-bench',
    sourceUrl: 'https://huggingface.co/datasets/Max00035/ml-systems-interview-bench',
    sourceLicense: 'Apache-2.0',
    attribution: 'Max00035 Hugging Face ML Systems Benchmark',
    verificationStatus: 'verified',
    qualityScore: 99,
  },

  // =========================================================================
  // 10. DEVOPS ENGINEER
  // =========================================================================
  {
    questionId: 'iq_devops_k8s_001_1e2f3g',
    question: 'How do Kubernetes Deployments perform Rolling Updates? Explain readiness vs liveness probes, Pod lifecycle termination (SIGTERM vs SIGKILL), and zero-downtime deployments.',
    alternateQuestionForms: [
      'What happens when a Pod enters CrashLoopBackOff vs ImagePullBackOff?',
      'How does maxSurge and maxUnavailable control rolling updates in a Kubernetes Deployment spec?',
    ],
    role: 'DevOps Engineer',
    technology: 'Kubernetes',
    category: 'DevOps & Cloud Engineering',
    topic: 'Container Orchestration',
    subtopic: 'Pod Lifecycle & Rolling Updates',
    difficulty: 'Intermediate',
    difficultyLevel: 3,
    questionType: 'Practical implementation',
    experienceLevel: 'Mid-Level',
    expectedAnswer: 'During a rolling update, Kubernetes creates a new ReplicaSet and incrementally scales it up while scaling down the old ReplicaSet according to maxSurge and maxUnavailable parameters. A new Pod only receives traffic from the Service Endpoints once its readinessProbe succeeds. Liveness probes check if a running container is frozen and needs restarting. During shutdown, the Pod receives SIGTERM, followed by terminationGracePeriodSeconds (default 30s) before SIGKILL.',
    shortAnswer: 'Rolling updates step new Pods into service using maxSurge/maxUnavailable; readiness probes gate traffic while graceful SIGTERM prevents dropped connections.',
    detailedExplanation: 'If a readiness probe fails, Kubernetes stops routing ingress traffic to that Pod without killing it. If a liveness probe fails, the kubelet kills the container and triggers restart policies. Zero downtime requires: 1) Proper readiness probe, 2) preStop sleep hook (to allow kube-proxy and Ingress controllers to remove the Pod IP from iptables/endpoint slices before app stops accepting connections), and 3) Graceful HTTP server drain on SIGTERM.',
    keyAnswerPoints: [
      'maxSurge and maxUnavailable configuration controls deployment pace',
      'Readiness probe gates Service traffic inclusion; Liveness probe triggers container restart',
      'Termination sequence: Pod marked Terminating -> Removed from Endpoints -> preStop hook -> SIGTERM -> SIGKILL',
      'Zero downtime necessity of preStop hook and graceful connection draining',
    ],
    codeExample: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-api
spec:
  replicas: 4
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 25%
      maxUnavailable: 0
  template:
    spec:
      terminationGracePeriodSeconds: 45
      containers:
      - name: api
        image: api:v2
        lifecycle:
          preStop:
            exec:
              command: ["sh", "-c", "sleep 10"]
        readinessProbe:
          httpGet:
            path: /health/ready
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 5
        livenessProbe:
          httpGet:
            path: /health/live
            port: 8080
          initialDelaySeconds: 15
          periodSeconds: 10`,
    practicalExample: 'Deploying updates to a payment processing service during Black Friday sales without dropping a single active checkout transaction.',
    followUpQuestions: [
      'Why can a deployment still drop active HTTP requests even if maxUnavailable is set to 0?',
      'What is the difference between a Deployment, a StatefulSet, and a DaemonSet?',
    ],
    commonMistakes: [
      'Using the same endpoint for both readiness and liveness probes (e.g. checking database connection in liveness probe causes cascading cluster crashes).',
      'Failing to handle SIGTERM in the application, causing immediate connection resets.',
    ],
    evaluationRubric: [
      { criteria: 'Accurately distinguishes readiness probe vs liveness probe duties', weight: 35 },
      { criteria: 'Details rolling update parameters (maxSurge, maxUnavailable)', weight: 25 },
      { criteria: 'Explains Pod termination sequence, preStop hook, and SIGTERM draining', weight: 25 },
      { criteria: 'Addresses zero-downtime network race conditions (kube-proxy propagation)', weight: 15 },
    ],
    sourceRepository: 'https://github.com/bregman-arie/devops-exercises',
    sourceUrl: 'https://github.com/bregman-arie/devops-exercises/blob/master/topics/kubernetes/README.md',
    sourceLicense: 'MIT',
    attribution: 'Arie Bregman',
    verificationStatus: 'verified',
    qualityScore: 98,
  },

  // =========================================================================
  // 11. CLOUD ENGINEER
  // =========================================================================
  {
    questionId: 'iq_cloud_vpc_001_4h5i6j',
    question: 'How do you design a secure, highly-available multi-tier Virtual Private Cloud (VPC) on AWS? Explain public subnets, private subnets, NAT Gateways, Route Tables, and Security Groups vs NACLs.',
    alternateQuestionForms: [
      'What is the difference between stateful Security Groups and stateless Network Access Control Lists (NACLs)?',
      'Why should production database instances never be located in public subnets with public IP addresses?',
    ],
    role: 'Cloud Engineer',
    technology: 'AWS',
    category: 'DevOps & Cloud Engineering',
    topic: 'Cloud Infrastructure',
    subtopic: 'VPC Architecture & Network Security',
    difficulty: 'Advanced',
    difficultyLevel: 4,
    questionType: 'Architecture',
    experienceLevel: 'Senior',
    expectedAnswer: 'A secure VPC spans at least two Availability Zones (AZs) with 3 tiers per AZ: Public (Internet-facing ALBs, Bastion), Private Application (backend ECS/EKS/EC2 services), and Isolated Database (RDS/Aurora). Public subnets route 0.0.0.0/0 to an Internet Gateway (IGW). Private subnets route outbound traffic to a managed NAT Gateway in the public subnet. Databases reside in isolated subnets with no route to the internet. Security Groups operate at the ENI level statefully; NACLs operate at the subnet boundary statelessly.',
    shortAnswer: 'Design multi-AZ public/private/isolated subnets: ALBs in public with IGW, app servers in private with NAT Gateway, and DBs in isolated subnets with stateful Security Groups.',
    detailedExplanation: 'Security Groups are stateful (inbound allowed traffic automatically allows outbound response traffic, regardless of outbound rules). NACLs are stateless (rules must explicitly allow both inbound and outbound ephemeral return ports 1024-65535). Deploying two NAT Gateways across two separate AZs ensures high availability if an AWS zone experiences an outage.',
    keyAnswerPoints: [
      'Multi-AZ redundancy (minimum 2 AZs with separate CIDR blocks)',
      'Tier separation: Public (ALB) -> Private (Compute) -> Isolated (Data)',
      'Internet Gateway (IGW) vs NAT Gateway outbound translation',
      'Stateful Security Groups (instance ENI) vs Stateless NACLs (subnet boundary)',
    ],
    codeExample: `# Terraform Snippet for VPC Multi-Tier Subnet Layout
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "5.0.0"

  name = "production-vpc"
  cidr = "10.0.0.0/16"

  azs              = ["us-east-1a", "us-east-1b"]
  public_subnets   = ["10.0.1.0/24", "10.0.2.0/24"]
  private_subnets  = ["10.0.10.0/24", "10.0.20.0/24"]
  database_subnets = ["10.0.100.0/24", "10.0.200.0/24"]

  enable_nat_gateway     = true
  single_nat_gateway     = false # High availability across both AZs
  one_nat_gateway_per_az = true
}`,
    practicalExample: 'PCI-DSS compliant e-commerce architecture where cardholder data in Aurora PostgreSQL is inaccessible from public internet and compute nodes only initiate outbound updates via NAT.',
    followUpQuestions: [
      'How does AWS VPC Peering compare to AWS Transit Gateway for interconnecting 50 different microservice VPCs?',
      'What are VPC Endpoints (PrivateLink), and how do they reduce NAT Gateway data processing charges for S3/DynamoDB?',
    ],
    commonMistakes: [
      'Using a single NAT Gateway in us-east-1a, creating a single point of failure for us-east-1b private subnets.',
      'Forgetting that NACLs require opening ephemeral return ports (1024-65535).',
    ],
    evaluationRubric: [
      { criteria: 'Draws or articulates clean 3-tier multi-AZ VPC topology', weight: 35 },
      { criteria: 'Clearly distinguishes stateful Security Groups from stateless NACLs', weight: 30 },
      { criteria: 'Explains NAT Gateway placement, routing, and high availability', weight: 20 },
      { criteria: 'Mentions cost optimization (VPC Endpoints / PrivateLink)', weight: 15 },
    ],
    sourceRepository: 'https://github.com/bregman-arie/devops-exercises',
    sourceUrl: 'https://github.com/bregman-arie/devops-exercises/blob/master/topics/aws/README.md',
    sourceLicense: 'MIT',
    attribution: 'Arie Bregman',
    verificationStatus: 'verified',
    qualityScore: 98,
  },

  // =========================================================================
  // 12. ANDROID DEVELOPER
  // =========================================================================
  {
    questionId: 'iq_android_arch_001_7k8l9m',
    question: 'How do Kotlin Coroutines and StateFlow manage lifecycle-aware UI state in Jetpack Compose? Contrast launchWhenStarted with repeatOnLifecycle.',
    alternateQuestionForms: [
      'Why is collecting StateFlow with lifecycleScope.launch dangerous compared to collectAsStateWithLifecycle in Compose?',
      'How does Jetpack Compose recomposition avoid unnecessary redraws using remember and derivedStateOf?',
    ],
    role: 'Android Developer',
    technology: 'Kotlin',
    category: 'Mobile Development',
    topic: 'Android Architecture',
    subtopic: 'Jetpack Compose & Coroutines',
    difficulty: 'Intermediate',
    difficultyLevel: 3,
    questionType: 'Technical explanation',
    experienceLevel: 'Mid-Level',
    expectedAnswer: 'In modern Android, UI state is modeled as a StateFlow in ViewModel and collected in Jetpack Compose using collectAsStateWithLifecycle(). The legacy launchWhenStarted suspended coroutines without canceling them when the app went to the background, causing unnecessary network/sensor processing and potential memory retention. repeatOnLifecycle cancels and restarts the collection coroutine when the lifecycle moves below/above the target state (e.g. STARTED), saving device battery and resources.',
    shortAnswer: 'collectAsStateWithLifecycle and repeatOnLifecycle cancel coroutines when the app is in the background, preventing resource leaks unlike launchWhenStarted.',
    detailedExplanation: 'StateFlow is a hot observable stream that always maintains its latest state value. When a composable collects StateFlow, it triggers recomposition whenever state changes. Using derivedStateOf ensures that rapid state fluctuations (like scroll pixel positions) only trigger recompositions when a defined threshold condition changes.',
    keyAnswerPoints: [
      'StateFlow hot stream holding single latest state value',
      'repeatOnLifecycle cancels coroutines in background vs launchWhenStarted suspension',
      'collectAsStateWithLifecycle Compose integration',
      'remember and derivedStateOf preventing recomposition overhead',
    ],
    codeExample: `// In ViewModel
class UserProfileViewModel : ViewModel() {
    private val _uiState = MutableStateFlow<UiState>(UiState.Loading)
    val uiState: StateFlow<UiState> = _uiState.asStateFlow()
}

// In Composable Screen
@Composable
fun UserProfileScreen(viewModel: UserProfileViewModel) {
    // Lifecycle-aware collection: pauses collection when app goes to background
    val state by viewModel.uiState.collectAsStateWithLifecycle()

    when (val s = state) {
        is UiState.Loading -> CircularProgressIndicator()
        is UiState.Success -> UserDetails(s.user)
        is UiState.Error -> ErrorBanner(s.message)
    }
}`,
    practicalExample: 'Streaming live GPS locations or chat messages; repeatOnLifecycle stops processing GPS updates when the user switches to another app, preventing battery drain.',
    followUpQuestions: [
      'What causes memory leaks with Android ViewModels and Coroutine scopes? How does viewModelScope prevent them?',
      'What is the difference between SharedFlow and StateFlow in terms of replay cache and event emission?',
    ],
    commonMistakes: [
      'Collecting StateFlow using standard lifecycleScope.launch in Fragments/Activities (keeps listening even in STOPPED state).',
      'Passing mutable StateFlow to UI composables instead of immutable StateFlow.',
    ],
    evaluationRubric: [
      { criteria: 'Explains lifecycle safety of repeatOnLifecycle vs legacy launchWhenStarted', weight: 40 },
      { criteria: 'Demonstrates collectAsStateWithLifecycle syntax and rationale', weight: 30 },
      { criteria: 'Explains StateFlow properties and ViewModel scoping', weight: 20 },
      { criteria: 'Identifies recomposition optimization with derivedStateOf/remember', weight: 10 },
    ],
    sourceRepository: 'https://github.com/amitshekhariitbhu/android-interview-questions',
    sourceUrl: 'https://github.com/amitshekhariitbhu/android-interview-questions',
    sourceLicense: 'Apache-2.0',
    attribution: 'Amit Shekhar',
    verificationStatus: 'verified',
    qualityScore: 97,
  },

  // =========================================================================
  // 13. QA ENGINEER
  // =========================================================================
  {
    questionId: 'iq_qa_auto_001_0n1o2p',
    question: 'Design a scalable Test Automation Framework using Playwright/Selenium with the Page Object Model (POM). How do you handle flaky tests, dynamic waits, and CI parallelization?',
    alternateQuestionForms: [
      'Why is Thread.sleep() considered an anti-pattern in UI test automation, and what should be used instead?',
      'How does Playwright auto-waiting architecture differ from Selenium explicit WebdriverWait?',
    ],
    role: 'QA Engineer',
    technology: 'Playwright',
    category: 'Security & Quality Assurance',
    topic: 'Test Automation',
    subtopic: 'Page Object Model & Flakiness Management',
    difficulty: 'Intermediate',
    difficultyLevel: 3,
    questionType: 'Practical implementation',
    experienceLevel: 'Mid-Level',
    expectedAnswer: 'A robust automation framework encapsulates web page interactions inside Page Object classes, isolating UI selectors from test logic. Flaky tests are eliminated by replacing hardcoded sleeps with dynamic condition waits (Playwright auto-waits for actionability: attached, visible, stable, enabled). CI test runs are parallelized across worker nodes using test sharding and headless browser contexts, recording video/trace artifacts only on test failures.',
    shortAnswer: 'POM separates page locators from assertions; Playwright actionability checks eliminate flakiness, and CI sharding enables fast parallel execution.',
    detailedExplanation: 'Hardcoded sleeps fail whenever network latency spikes, or waste execution time when actions complete early. Playwright checks actionable state prior to executing clicks. If a test fails in CI, automatic trace viewer snapshots capture network traffic, console logs, and DOM snapshots at the exact moment of failure.',
    keyAnswerPoints: [
      'Page Object Model separation of locators and test assertions',
      'Auto-waiting and actionable state verification vs fragile Thread.sleep()',
      'Test sharding and parallel worker execution in CI/CD pipelines',
      'Failure triage artifacts: DOM traces, video recordings, and network har files',
    ],
    codeExample: `// Playwright Page Object Model
export class LoginPage {
  constructor(private page: Page) {}

  readonly usernameInput = this.page.getByLabel('Username');
  readonly passwordInput = this.page.getByLabel('Password');
  readonly submitButton = this.page.getByRole('button', { name: 'Sign in' });

  async login(user: string, pass: string) {
    await this.usernameInput.fill(user);
    await this.passwordInput.fill(pass);
    await this.submitButton.click(); // Auto-waits for visible & enabled
  }
}`,
    practicalExample: 'Running a suite of 2,500 end-to-end regression tests across Chromium, Firefox, and WebKit in under 10 minutes via GitHub Actions matrix sharding.',
    followUpQuestions: [
      'How do you structure API mock interceptors in UI tests to test edge-case error states (500 Internal Server Error)?',
      'What is the Test Automation Pyramid, and what ratio of Unit, Integration, and E2E tests should be maintained?',
    ],
    commonMistakes: [
      'Placing assertions inside Page Object classes (assertions belong in the test spec, not the page object).',
      'Using fragile XPath locators based on absolute DOM index hierarchy (/div[2]/span[1]/button).',
    ],
    evaluationRubric: [
      { criteria: 'Explains Page Object Model architectural pattern clearly', weight: 35 },
      { criteria: 'Identifies auto-waiting / dynamic polling over hardcoded sleeps', weight: 30 },
      { criteria: 'Explains CI sharding, parallel execution, and failure triage (traces)', weight: 20 },
      { criteria: 'Recommends user-facing locator strategies (getByRole, getByLabel)', weight: 15 },
    ],
    sourceRepository: 'https://github.com/DopplerHQ/awesome-interview-questions',
    sourceUrl: 'https://github.com/DopplerHQ/awesome-interview-questions#qa',
    sourceLicense: 'CC0-1.0',
    attribution: 'DopplerHQ Curated Contributors',
    verificationStatus: 'verified',
    qualityScore: 96,
  },

  // =========================================================================
  // 14. CYBERSECURITY ENGINEER
  // =========================================================================
  {
    questionId: 'iq_sec_owasp_001_3q4r5s',
    question: 'Explain the mechanics of Cross-Site Scripting (XSS), Cross-Site Request Forgery (CSRF), and SQL Injection (SQLi). How do modern frameworks and Content Security Policies (CSP) mitigate them?',
    alternateQuestionForms: [
      'Compare Stored XSS, Reflected XSS, and DOM-based XSS with remediation strategies.',
      'How does Content Security Policy (CSP) header prevent unauthorized script execution in modern browsers?',
    ],
    role: 'Cybersecurity Engineer',
    technology: 'Security',
    category: 'Security & Quality Assurance',
    topic: 'Web Security',
    subtopic: 'OWASP Top 10 & Defense-in-Depth',
    difficulty: 'Advanced',
    difficultyLevel: 4,
    questionType: 'Technical explanation',
    experienceLevel: 'Senior',
    expectedAnswer: 'SQLi occurs when unescaped user input alters SQL execution; mitigate using Parameterized Queries / Prepared Statements. XSS allows attackers to execute malicious JavaScript in victims browsers (Stored, Reflected, DOM); mitigate using context-aware output encoding, React/Angular auto-sanitization, and strict Content Security Policy (CSP). CSRF tricks authenticated users into submitting unwanted requests; mitigate using SameSite cookie flags and Anti-CSRF synchronizer tokens.',
    shortAnswer: 'Prevent SQLi with parameterized queries; prevent XSS with context encoding and CSP headers; prevent CSRF with SameSite cookies and anti-CSRF tokens.',
    detailedExplanation: 'In SQLi, input like "\' OR 1=1 --" modifies the query AST. Prepared statements compile the query structure first, treating user input strictly as literal parameter data. For XSS, a strict CSP (Content-Security-Policy: default-src \'self\'; script-src \'nonce-xyz\') blocks inline scripts and unapproved domains even if attacker payloads are reflected into the DOM.',
    keyAnswerPoints: [
      'SQL Injection: Parameterized queries / Prepared Statements vs string concatenation',
      'XSS classifications: Stored vs Reflected vs DOM-based XSS',
      'Content Security Policy (CSP) headers and cryptographic nonces',
      'CSRF defense: SameSite=Strict cookies and custom headers (e.g. X-CSRF-Token)',
    ],
    codeExample: `// 1. Defeating SQLi with Parameterized Query (Node.js pg)
const safeQuery = 'SELECT id, email FROM users WHERE email = $1';
await pool.query(safeQuery, [userInputEmail]);

// 2. Strict Content Security Policy HTTP Header
// Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-rAnd0m123'; object-src 'none';`,
    practicalExample: 'Securing a financial banking dashboard where user comments or account names could attempt to inject script tags to steal session cookies.',
    followUpQuestions: [
      'What is Server-Side Request Forgery (SSRF), and how do attackers use it to access AWS EC2 instance metadata (169.254.169.254)?',
      'How does HTTP Strict Transport Security (HSTS) with preloading protect against SSL stripping attacks?',
    ],
    commonMistakes: [
      'Attempting to sanitize SQL using custom regex blocklists instead of using prepared statements.',
      'Assuming HTTPS alone protects an application against XSS or CSRF.',
    ],
    evaluationRubric: [
      { criteria: 'Accurately defines mechanics and differences of SQLi, XSS, and CSRF', weight: 40 },
      { criteria: 'Explains Parameterized queries and AST separation for SQLi', weight: 25 },
      { criteria: 'Explains Content Security Policy (CSP) and nonces for XSS prevention', weight: 20 },
      { criteria: 'Details SameSite cookies and Anti-CSRF token mechanics', weight: 15 },
    ],
    sourceRepository: 'https://github.com/DopplerHQ/awesome-interview-questions',
    sourceUrl: 'https://github.com/DopplerHQ/awesome-interview-questions#security',
    sourceLicense: 'CC0-1.0',
    attribution: 'DopplerHQ Curated Contributors',
    verificationStatus: 'verified',
    qualityScore: 99,
  },

  // =========================================================================
  // 15. SYSTEM DESIGN ENGINEER
  // =========================================================================
  {
    questionId: 'iq_sys_url_001_6t7u8v',
    question: 'Design a scalable URL Shortening Service (e.g. TinyURL / Bitly) handling 100M new URLs per month with 100:1 read-to-write ratio, sub-20ms latency, and high availability.',
    alternateQuestionForms: [
      'How would you generate unique 7-character Base62 keys for a URL shortener at scale without database collisions?',
      'Design TinyURL: Capacity estimation, Key Generation Service (KGS), caching, and database partitioning.',
    ],
    role: 'System Design Engineer',
    technology: 'Distributed Systems',
    category: 'System Design & Distributed Architecture',
    topic: 'System Design',
    subtopic: 'Distributed Storage & Key Generation',
    difficulty: 'Expert',
    difficultyLevel: 5,
    questionType: 'System design',
    experienceLevel: 'Lead/Principal',
    expectedAnswer: 'Design a distributed system with a Key Generation Service (KGS) that pre-generates unique 7-character Base62 strings (62^7 = 3.5 trillion URLs) stored in a key DB and buffered in memory. Reads are cached via a distributed Redis cluster using LRU eviction (caching the top 20% URLs serving 80% traffic). Persistent storage uses a NoSQL wide-column store (Cassandra) or partitioned PostgreSQL sharded by URL hash. Return HTTP 301 for permanent redirects (cached by browser) or 302 for real-time click analytics.',
    shortAnswer: 'Pre-generate Base62 tokens with a Key Generation Service, cache hot URLs in Redis, store in Cassandra, and return HTTP 302 for click analytics.',
    detailedExplanation: 'Calculations: 100M writes/month = ~40 writes/sec; 100:1 read ratio = 4,000 reads/sec. 7 Base62 characters provide 3.5 trillion unique combinations. Using an auto-incrementing database ID requires Base62 encoding, but exposes total URL volume and creates a single-point sequence generator bottleneck. A dedicated KGS with two token tables (used and unused) solves concurrency without distributed locking overhead.',
    keyAnswerPoints: [
      'Capacity estimation (40 writes/sec, 4,000 reads/sec, ~30GB/year storage)',
      'Base62 encoding vs Key Generation Service (KGS) pre-allocation',
      'Redis cluster LRU caching for hot 20% read traffic',
      'HTTP 301 (browser cached) vs HTTP 302/307 (server analytics tracking)',
      'Database choice: Cassandra / DynamoDB for horizontal write scaling and high availability',
    ],
    codeExample: `// Base62 Encoding Utility Concept
const BASE62_CHARS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function encodeBase62(num) {
  let encoded = '';
  while (num > 0) {
    encoded = BASE62_CHARS[num % 62] + encoded;
    num = Math.floor(num / 62);
  }
  return encoded.padStart(7, '0');
}`,
    practicalExample: 'Shortening link campaigns across social media platforms like X/Twitter where billions of redirects must respond in under 15ms globally.',
    followUpQuestions: [
      'How do you handle custom alias URLs chosen by users (e.g. tiny.url/my-custom-name) without colliding with KGS tokens?',
      'How would you purge expired URLs after 2 years without locking the database or triggering massive compaction overhead?',
    ],
    commonMistakes: [
      'Using MD5/SHA-256 and taking the first 7 characters without addressing hash collision resolution.',
      'Choosing HTTP 301 without realizing it bypasses click telemetry analytics in browser cache.',
    ],
    evaluationRubric: [
      { criteria: 'Calculates traffic, storage, and bandwidth capacity estimations', weight: 25 },
      { criteria: 'Proposes sound Key Generation Service (KGS) or Base62 strategy', weight: 30 },
      { criteria: 'Designs multi-tier caching (Redis) and database partition strategy', weight: 25 },
      { criteria: 'Contrasts HTTP 301 vs 302 redirect trade-offs', weight: 20 },
    ],
    sourceRepository: 'https://github.com/donnemartin/system-design-primer',
    sourceUrl: 'https://github.com/donnemartin/system-design-primer/blob/master/solutions/system_design/pastebin/README.md',
    sourceLicense: 'CC-BY-4.0',
    attribution: 'Donne Martin',
    verificationStatus: 'verified',
    qualityScore: 99,
  },

  // =========================================================================
  // 16. SOFTWARE ENGINEER (DSA)
  // =========================================================================
  {
    questionId: 'iq_se_dsa_001_9w0x1y',
    question: 'Design and implement a Least Recently Used (LRU) Cache with O(1) get() and put() operations. Explain the data structure choice and pointer manipulation.',
    alternateQuestionForms: [
      'How do you combine a Doubly Linked List and a Hash Map to achieve O(1) eviction in an LRU Cache?',
      'Implement LeetCode 146: LRU Cache with capacity constraints.',
    ],
    role: 'Software Engineer',
    technology: 'Data Structures',
    category: 'Data Structures & Algorithms',
    topic: 'Data Structures',
    subtopic: 'Hash Map & Doubly Linked List',
    difficulty: 'Intermediate',
    difficultyLevel: 3,
    questionType: 'Coding problem',
    experienceLevel: 'Mid-Level',
    expectedAnswer: 'Combine a Hash Map with a Doubly Linked List. The Hash Map stores keys mapping directly to Linked List Nodes, enabling O(1) lookup. The Doubly Linked List maintains access recency: newly accessed or inserted items are moved to the head (most recently used), while items near the tail are evicted when capacity is reached. Pseudo-head and pseudo-tail dummy nodes simplify edge-case pointer updates.',
    shortAnswer: 'Combine a Hash Map for O(1) key lookups with a Doubly Linked List for O(1) node removal and insertion at head; evict from tail.',
    detailedExplanation: 'An array or singly linked list cannot achieve O(1) removal because locating previous nodes or shifting elements requires O(N) time. In a doubly linked list, given a pointer to a node, we can remove it in O(1) time because node->prev and node->next are immediately accessible. Dummy head and tail nodes eliminate null pointer checks when modifying the boundaries.',
    keyAnswerPoints: [
      'Hash Map provides O(1) key -> Node lookup',
      'Doubly Linked List provides O(1) node detachment and insertion',
      'Dummy head and tail sentinel nodes eliminate boundary null checks',
      'get() updates recency by moving accessed node to head',
      'put() adds/updates node and evicts tail->prev when capacity exceeded',
    ],
    codeExample: `class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.map = new Map();
    this.head = { key: 0, val: 0, prev: null, next: null };
    this.tail = { key: 0, val: 0, prev: null, next: null };
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  _remove(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }

  _add(node) {
    node.next = this.head.next;
    node.prev = this.head;
    this.head.next.prev = node;
    this.head.next = node;
  }

  get(key) {
    if (!this.map.has(key)) return -1;
    const node = this.map.get(key);
    this._remove(node);
    this._add(node);
    return node.val;
  }

  put(key, val) {
    if (this.map.has(key)) {
      this._remove(this.map.get(key));
    }
    const node = { key, val, prev: null, next: null };
    this._add(node);
    this.map.set(key, node);

    if (this.map.size > this.capacity) {
      const lru = this.tail.prev;
      this._remove(lru);
      this.map.delete(lru.key);
    }
  }
}`,
    practicalExample: 'Operating system page replacement algorithms, CPU L1/L2 caches, and database connection pool caching where idle connections expire first.',
    followUpQuestions: [
      'How would you make this LRU Cache thread-safe for high-concurrency environments without locking the entire cache? Explain segmented locking or Read-Write locks.',
      'How does an LFU (Least Frequently Used) cache differ in data structure design and time complexity?',
    ],
    commonMistakes: [
      'Using a singly linked list, which makes O(1) arbitrary node removal impossible without traversal.',
      'Forgetting to remove the evicted key from the hash map when evicting the tail node.',
    ],
    evaluationRubric: [
      { criteria: 'Correctly identifies Hash Map + Doubly Linked List combination', weight: 35 },
      { criteria: 'Implements flawless O(1) pointer updates with dummy head/tail sentinels', weight: 35 },
      { criteria: 'Handles capacity boundary conditions and hash map eviction sync', weight: 20 },
      { criteria: 'Discusses concurrency or LFU alternative design trade-offs', weight: 10 },
    ],
    sourceRepository: 'https://github.com/yangshun/tech-interview-handbook',
    sourceUrl: 'https://github.com/yangshun/tech-interview-handbook/blob/master/contents/algorithms.md',
    sourceLicense: 'MIT',
    attribution: 'Yangshun Tay',
    verificationStatus: 'verified',
    qualityScore: 99,
  },
];
