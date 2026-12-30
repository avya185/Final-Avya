import type { RubricCriterion } from './src/components/lms/LmsTypes';

export interface ServerQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

export interface ServerExamQuestion {
  id: string;
  kind: 'mcq' | 'short' | 'technical' | 'coding' | 'architecture';
  section: string;
  marks: number;
  prompt: string;
  codeSnippet?: string;
  options?: string[];
  correctIndex?: number;
  topic: string;
}

export const DEFAULT_RUBRIC: RubricCriterion[] = [
  { key: 'technical_correctness', label: 'Technical correctness', maxMarks: 25 },
  { key: 'code_quality', label: 'Code quality & structure', maxMarks: 20 },
  { key: 'completeness', label: 'Implementation completeness', maxMarks: 20 },
  { key: 'problem_solving', label: 'Problem-solving ability', maxMarks: 15 },
  { key: 'documentation', label: 'Documentation', maxMarks: 10 },
  { key: 'demonstration', label: 'Demonstration quality', maxMarks: 10 },
];

export const WEEKLY_QUIZZES: Record<number, ServerQuizQuestion[]> = {
  1: [
    {
      id: 'q1-1',
      prompt: 'Which layer should NEVER hold your LLM provider API key in a production web application?',
      options: ['FastAPI backend', 'Frontend React bundle', 'Server environment variables', 'Secret manager'],
      correctIndex: 1,
      explanation: 'Frontend JavaScript is publicly visible in the browser; API keys must stay strictly on the server.',
      topic: 'AI Application Architecture',
    },
    {
      id: 'q1-2',
      prompt: 'Which temperature range is best for deterministic JSON extraction tasks?',
      options: ['0.0 – 0.3', '0.8 – 1.0', '1.2 – 1.5', 'Temperature does not affect determinism'],
      correctIndex: 0,
      explanation: 'Lower temperature reduces randomness and yields consistent structured outputs.',
      topic: 'LLM Fundamentals',
    },
    {
      id: 'q1-3',
      prompt: 'Which part of an intelligent application is best kept in deterministic traditional code?',
      options: ['Summarizing emails', 'Billing, auth & schema validation', 'Semantic search', 'Drafting replies'],
      correctIndex: 1,
      explanation: 'Authentication, billing, and state validation demand guaranteed exact behavior.',
      topic: 'Traditional vs Intelligent Apps',
    },
    {
      id: 'q1-4',
      prompt: 'What is the typical role of a vector store in an AI architecture?',
      options: ['Storing hashed passwords', 'Serving CSS bundles', 'Indexing embeddings for semantic retrieval', 'Replacing HTTPS'],
      correctIndex: 2,
      explanation: 'Vector stores index numeric embeddings so relevant document passages can be retrieved by meaning.',
      topic: 'AI Architecture',
    },
  ],
  2: [
    {
      id: 'q2-1',
      prompt: 'Which Python data structure gives O(1) average lookup by key?',
      options: ['list', 'tuple', 'dict', 'str'],
      correctIndex: 2,
      explanation: 'Dictionaries use hash tables for constant-time key lookup.',
      topic: 'Python Data Structures',
    },
    {
      id: 'q2-2',
      prompt: 'Why should Python projects use a dedicated virtual environment (venv)?',
      options: ['To speed up CPU clock speed', 'To isolate dependencies and avoid version conflicts', 'To remove the need for imports', 'To bypass Python syntax checks'],
      correctIndex: 1,
      explanation: 'Virtual environments isolate per-project packages cleanly.',
      topic: 'Python Fundamentals',
    },
    {
      id: 'q2-3',
      prompt: 'Which structure removes duplicate values automatically?',
      options: ['list', 'set', 'tuple', 'int'],
      correctIndex: 1,
      explanation: 'Sets store unique hashable elements.',
      topic: 'Python Data Structures',
    },
    {
      id: 'q2-4',
      prompt: 'What is the best way to validate invalid user inputs early in a function?',
      options: ['Ignore errors silently', 'Use guard clauses and raise clear ValueError messages', 'Catch BaseException everywhere', 'Restart the server'],
      correctIndex: 1,
      explanation: 'Guard clauses make failures explicit and prevent bad data from propagating.',
      topic: 'Control Flow',
    },
  ],
  3: [
    {
      id: 'q3-1',
      prompt: 'Which file should hold your API keys locally while NEVER being committed to Git?',
      options: ['README.md', '.env', 'package.json', 'main.py'],
      correctIndex: 1,
      explanation: 'Secrets belong in `.env` (listed in `.gitignore`), with placeholder names in `.env.example`.',
      topic: 'API Key Management',
    },
    {
      id: 'q3-2',
      prompt: 'Which HTTP status codes commonly signal transient throttling or outages worth retrying with backoff?',
      options: ['400 and 401', '404 and 405', '429 and 503', '200 and 201'],
      correctIndex: 2,
      explanation: '429 (rate limit) and 503 (service unavailable) are standard retryable errors.',
      topic: 'AI API Integration',
    },
    {
      id: 'q3-3',
      prompt: 'What ensures a Python file handle is safely closed even when an exception occurs?',
      options: ['Using `with open(...) as f:`', 'Calling `open()` twice', 'Global variables', 'Deleting the file'],
      correctIndex: 0,
      explanation: 'Context managers automatically invoke `__exit__` to close resources cleanly.',
      topic: 'File & Exception Handling',
    },
    {
      id: 'q3-4',
      prompt: 'Why wrap OpenAI/Gemini calls inside an adapter class like `LLMClient`?',
      options: ['To expose secrets to browsers', 'To decouple prompts from a single vendor and simplify testing', 'To avoid JSON parsing', 'To disable timeouts'],
      correctIndex: 1,
      explanation: 'An adapter lets you swap providers, add retries, and mock calls in tests.',
      topic: 'OOP & AI APIs',
    },
  ],
  4: [
    {
      id: 'q4-1',
      prompt: 'What does Pydantic primarily do inside a FastAPI application?',
      options: ['Compile CSS stylesheets', 'Validate and type-check request/response schemas', 'Generate embeddings', 'Host Docker images'],
      correctIndex: 1,
      explanation: 'Pydantic enforces field types, constraints, and clean 422 validation errors.',
      topic: 'FastAPI & Pydantic',
    },
    {
      id: 'q4-2',
      prompt: 'Which HTTP status code indicates an unauthenticated request missing a valid session/token?',
      options: ['200', '302', '401', '500'],
      correctIndex: 2,
      explanation: '401 Unauthorized indicates missing or invalid authentication credentials.',
      topic: 'REST API Fundamentals',
    },
    {
      id: 'q4-3',
      prompt: 'Why use `async`/`await` with non-blocking HTTP clients in FastAPI?',
      options: ['To block every other user request', 'To handle concurrent LLM I/O without freezing the event loop', 'To skip validation', 'To remove CORS'],
      correctIndex: 1,
      explanation: 'Non-blocking awaits free the event loop while waiting on external LLM APIs.',
      topic: 'Async Programming',
    },
    {
      id: 'q4-4',
      prompt: 'Which URL path serves interactive Swagger UI docs automatically in FastAPI?',
      options: ['/swagger.html', '/docs', '/api/admin', '/debug'],
      correctIndex: 1,
      explanation: 'FastAPI automatically exposes OpenAPI Swagger UI at `/docs`.',
      topic: 'FastAPI Fundamentals',
    },
  ],
  5: [
    {
      id: 'q5-1',
      prompt: 'Which browser Web API lets React consume streamed AI tokens incrementally?',
      options: ['localStorage', 'ReadableStream / Fetch body reader', 'window.alert', 'history.pushState'],
      correctIndex: 1,
      explanation: '`response.body.getReader()` streams chunks incrementally for low perceived latency.',
      topic: 'Streaming AI UX',
    },
    {
      id: 'q5-2',
      prompt: 'Why should React disable or guard the Send button while a chat response is in flight?',
      options: ['To save CSS memory', 'To prevent duplicate LLM requests and race conditions', 'To break Enter key behavior', 'To clear history'],
      correctIndex: 1,
      explanation: 'Guarding in-flight submits prevents double billing and out-of-order replies.',
      topic: 'React State Management',
    },
    {
      id: 'q5-3',
      prompt: 'Why attach `AbortController` to async chat `fetch` requests?',
      options: ['To compress JSON', 'To cancel stale requests cleanly on unmount or user stop', 'To bypass CORS', 'To encrypt cookies'],
      correctIndex: 1,
      explanation: 'Aborting prevents memory leaks and stale UI updates.',
      topic: 'Frontend Integration',
    },
    {
      id: 'q5-4',
      prompt: 'Which keyboard shortcut pattern is standard inside AI chat inputs?',
      options: ['Escape sends message', 'Enter sends, Shift+Enter inserts newline', 'Space submits form', 'Tab clears input'],
      correctIndex: 1,
      explanation: 'Enter-to-send with Shift+Enter for multiline prompts is expected chat UX.',
      topic: 'Chat Interface Design',
    },
  ],
  6: [
    {
      id: 'q6-1',
      prompt: 'Where should permanent persona, safety rules, and output schemas live?',
      options: ['Inside untrusted user text', 'In the system instruction message', 'In a URL query string', 'Inside browser cookies'],
      correctIndex: 1,
      explanation: 'System instructions separate developer rules from untrusted user turns.',
      topic: 'Prompt Engineering',
    },
    {
      id: 'q6-2',
      prompt: 'What is the purpose of few-shot prompting?',
      options: ['Lowering API key length', 'Demonstrating exact input/output patterns with 2–4 examples', 'Disabling JSON validation', 'Skipping testing'],
      correctIndex: 1,
      explanation: 'Representative examples stabilize formatting, classification, and tone.',
      topic: 'Few-Shot Prompting',
    },
    {
      id: 'q6-3',
      prompt: 'After receiving JSON from an LLM, what MUST the backend do before saving it to the DB?',
      options: ['Trust it blindly', 'Parse and validate strictly against a schema like Pydantic', 'Convert to PNG', 'Send it to Google Analytics'],
      correctIndex: 1,
      explanation: 'Models can still emit unexpected fields or types; always validate server-side.',
      topic: 'Structured Outputs',
    },
    {
      id: 'q6-4',
      prompt: 'What is a key safety rule for LLM function calling / tool execution?',
      options: ['Let the model run arbitrary shell commands', 'Whitelist tool names and validate all arguments strictly on the server', 'Skip authorization checks', 'Trust model-generated SQL blindly'],
      correctIndex: 1,
      explanation: 'Tool calls must be strictly allowlisted, typed, and authorized server-side.',
      topic: 'Function Calling',
    },
  ],
  7: [
    {
      id: 'q7-1',
      prompt: 'What metric commonly measures similarity between two normalized text embeddings?',
      options: ['Pixel width', 'Cosine similarity', 'File extension', 'HTTP status'],
      correctIndex: 1,
      explanation: 'Cosine similarity measures directional alignment between embedding vectors.',
      topic: 'Embeddings',
    },
    {
      id: 'q7-2',
      prompt: 'Why include a 10–15% overlap when chunking documents for RAG?',
      options: ['To double server cost', 'To avoid splitting key sentences/context cleanly across boundaries', 'To hide PDF metadata', 'To skip indexing'],
      correctIndex: 1,
      explanation: 'Overlap preserves context spanning chunk edges.',
      topic: 'Chunking',
    },
    {
      id: 'q7-3',
      prompt: 'What happens if you index documents with one embedding model and query with a different one?',
      options: ['Accuracy improves automatically', 'Vector spaces mismatch and retrieval fails silently', 'Files compress smaller', 'Tokens become free'],
      correctIndex: 1,
      explanation: 'Query and index vectors must share the exact same embedding model and dimensions.',
      topic: 'Vector Databases',
    },
    {
      id: 'q7-4',
      prompt: 'Which advantage does RAG hold over fine-tuning for fast-changing business docs?',
      options: ['Updates take days', 'New documents are searchable immediately without retraining weights', 'Eliminates citations', 'Never uses context windows'],
      correctIndex: 1,
      explanation: 'RAG lets you add/update/delete documents immediately in the vector store.',
      topic: 'RAG Foundations',
    },
  ],
  8: [
    {
      id: 'q8-1',
      prompt: 'Why fuse vector similarity with keyword search (hybrid search)?',
      options: ['To disable semantic search', 'To catch both paraphrased meaning and exact IDs/SKUs/acronyms', 'To avoid metadata', 'To increase hallucinations'],
      correctIndex: 1,
      explanation: 'Hybrid search pairs BM25 exact recall with dense semantic matching.',
      topic: 'Hybrid Search',
    },
    {
      id: 'q8-2',
      prompt: 'When a RAG answer is wrong, what should you inspect FIRST?',
      options: ['Button border radius', 'Whether the right source chunks were retrieved', 'DNS propagation', 'Font weight'],
      correctIndex: 1,
      explanation: 'Most RAG failures stem from missing or noisy retrieved context.',
      topic: 'RAG Evaluation',
    },
    {
      id: 'q8-3',
      prompt: 'Why display clickable source references alongside RAG answers?',
      options: ['To slow down rendering', 'So users can verify facts and build trust against hallucinations', 'To remove prompts', 'To leak private docs'],
      correctIndex: 1,
      explanation: 'Source grounding makes answers auditable and trustworthy.',
      topic: 'Grounding & Citations',
    },
    {
      id: 'q8-4',
      prompt: 'How do you enforce multi-tenant security in a shared vector database?',
      options: ['Store all customers unlabelled together', 'Attach tenant/user metadata and enforce filters server-side on every query', 'Hide the URL', 'Ask the LLM politely not to leak data'],
      correctIndex: 1,
      explanation: 'Authorization must be enforced deterministically via metadata filters before LLM prompting.',
      topic: 'Vector DB Security',
    },
  ],
  9: [
    {
      id: 'q9-1',
      prompt: 'Why validate MIME type and file size before passing uploads to a vision API?',
      options: ['To make images blurrier', 'To prevent abuse, oversized token bills, and unsupported crashes', 'To disable mobile uploads', 'To skip HTTPS'],
      correctIndex: 1,
      explanation: 'Strict upload checks protect cost, security, and reliability.',
      topic: 'Vision Integration',
    },
    {
      id: 'q9-2',
      prompt: 'In AI-powered data analysis, how should LLMs query relational business databases?',
      options: ['Direct root write access', 'Parameterized read-only queries or pre-aggregated stats', 'Raw DELETE commands', 'Unfiltered client SQL'],
      correctIndex: 1,
      explanation: 'Never grant generative models unrestricted write/destructive DB access.',
      topic: 'AI Data Analysis',
    },
    {
      id: 'q9-3',
      prompt: 'What prevents webhook-driven automation pipelines from creating duplicate records on retry?',
      options: ['Turning off error handling', 'Idempotency keys', 'Longer passwords', 'Bigger fonts'],
      correctIndex: 1,
      explanation: 'Idempotency keys ensure repeated deliveries execute safely at most once.',
      topic: 'Business Automation',
    },
    {
      id: 'q9-4',
      prompt: 'In AI document processing (e.g., invoices), when should an item go to a human review queue?',
      options: ['Never', 'When schema validation fails or confidence is low', 'Only on weekends', 'When dark mode is on'],
      correctIndex: 1,
      explanation: 'Human-in-the-loop review ensures high-stakes business accuracy.',
      topic: 'Document Processing',
    },
  ],
  10: [
    {
      id: 'q10-1',
      prompt: 'Why mock external LLM API calls inside unit tests?',
      options: ['To avoid deterministic assertions', 'To keep suites fast, repeatable, and zero-cost', 'To hide bugs in production', 'To bypass CI'],
      correctIndex: 1,
      explanation: 'Mocking keeps unit tests deterministic, free, and runnable offline.',
      topic: 'Testing AI Apps',
    },
    {
      id: 'q10-2',
      prompt: 'What is indirect prompt injection?',
      options: ['A CSS typo', 'Malicious instructions hidden inside retrieved docs/emails/web pages that try to hijack the LLM', 'A database backup', 'A Docker port conflict'],
      correctIndex: 1,
      explanation: 'External content must always be treated as untrusted data, never executable instructions.',
      topic: 'AI Security',
    },
    {
      id: 'q10-3',
      prompt: 'What should you strip or mask before logging prompts to server diagnostics?',
      options: ['HTTP method', 'PII such as emails, phone numbers, tokens, and secrets', 'Timestamp', 'Latency ms'],
      correctIndex: 1,
      explanation: 'Logs should never retain sensitive personal data or credentials.',
      topic: 'Data Privacy',
    },
    {
      id: 'q10-4',
      prompt: 'What protects public AI chat endpoints against sudden bot cost spikes?',
      options: ['Removing validation', 'Per-IP/session rate limiting and request length caps', 'Larger prompts', 'Turning off TLS'],
      correctIndex: 1,
      explanation: 'Rate limits and max input bounds cap both abuse and token spend.',
      topic: 'API Reliability',
    },
  ],
  11: [
    {
      id: 'q11-1',
      prompt: 'Which file MUST be excluded from Docker build contexts via `.dockerignore`?',
      options: ['src/', 'Dockerfile', '.env and .git', 'requirements.txt'],
      correctIndex: 2,
      explanation: 'Copying `.env` or `.git` leaks secrets and bloats container images.',
      topic: 'Docker & Containers',
    },
    {
      id: 'q11-2',
      prompt: 'Why expose a lightweight `/health` endpoint in deployed AI services?',
      options: ['To run heavy LLM prompts continuously', 'So cloud platforms can verify liveness and restart unhealthy instances', 'To replace login', 'To store backups'],
      correctIndex: 1,
      explanation: 'Health checks verify readiness cheaply without calling paid LLM APIs.',
      topic: 'Cloud Deployment',
    },
    {
      id: 'q11-3',
      prompt: 'What is the benefit of multi-stage Docker builds?',
      options: ['Exposing build secrets', 'Smaller, safer production images without dev compilers', 'Slower cold starts', 'Skipping HTTPS'],
      correctIndex: 1,
      explanation: 'Multi-stage builds discard build-time tooling from the final runtime image.',
      topic: 'Docker & Containers',
    },
    {
      id: 'q11-4',
      prompt: 'Why attach a correlation/request ID to backend structured logs?',
      options: ['To disable debugging', 'To trace one user request across frontend, backend, and AI calls', 'To encrypt HTML', 'To hide 500 errors'],
      correctIndex: 1,
      explanation: 'Request IDs make diagnosing latency spikes and errors straightforward.',
      topic: 'Monitoring & Logging',
    },
  ],
  12: [
    {
      id: 'q12-1',
      prompt: 'What must be approved before a learner receives the official course certificate?',
      options: ['Only opening Week 1', 'All required work, Mid-Term >= 70%, Final Exam >= 70%, Capstone approved, and overall >= 70%', 'Just updating profile photo', 'Only watching lessons'],
      correctIndex: 1,
      explanation: 'MaVionix India Private Limited certification requires demonstrated practical mastery and instructor approval.',
      topic: 'Capstone & Certification',
    },
    {
      id: 'q12-2',
      prompt: 'What should a strong capstone README always include?',
      options: ['Live API secret keys', 'Problem statement, architecture, setup steps, env variable names, and test instructions', 'Empty template text', 'Only emojis'],
      correctIndex: 1,
      explanation: 'Clear documentation lets reviewers reproduce, evaluate, and run the project smoothly.',
      topic: 'Project Documentation',
    },
    {
      id: 'q12-3',
      prompt: 'During a live capstone demo, what shows genuine production readiness?',
      options: ['Hiding error cases', 'Showing both a real end-to-end flow and graceful handling of an invalid/error case', 'Hardcoding fake replies', 'Reading raw CSS'],
      correctIndex: 1,
      explanation: 'Demonstrating resilience and real data persistence proves engineering quality.',
      topic: 'Final Demonstration',
    },
    {
      id: 'q12-4',
      prompt: 'Which final step ensures fresh deployments start cleanly on a new database?',
      options: ['Deleting schema migrations', 'Testing automated idempotent schema init against a blank DB', 'Committing temp passwords', 'Turning off foreign keys'],
      correctIndex: 1,
      explanation: 'Fresh-DB smoke tests prevent surprises during grading and production launch.',
      topic: 'Production Integration',
    },
  ],
};

// Mid-Term Question Bank (Weeks 1–4) — exact 100-mark pattern
export const MIDTERM_MCQ_POOL: ServerExamQuestion[] = [
  { id: 'mt-m1', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'Where must LLM API keys be stored in a web application?', options: ['Browser localStorage', 'Server environment variables', 'React component props', 'Public Git repo'], correctIndex: 1, topic: 'AI Application Architecture' },
  { id: 'mt-m2', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'Which term describes text units processed by an LLM context window?', options: ['Pixels', 'Tokens', 'Frames', 'Bytes only'], correctIndex: 1, topic: 'LLM Fundamentals' },
  { id: 'mt-m3', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'What is the effect of setting LLM temperature to 0.0?', options: ['Random creative output', 'More deterministic, repeatable output', 'Larger context window', 'Zero token cost'], correctIndex: 1, topic: 'LLM Fundamentals' },
  { id: 'mt-m4', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'Which Python collection guarantees unique items?', options: ['list', 'tuple', 'set', 'dict values'], correctIndex: 2, topic: 'Python Data Structures' },
  { id: 'mt-m5', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'What does `json.dumps(data)` return in Python?', options: ['A JSON-formatted string', 'A binary PNG', 'A SQL table', 'An HTTP response'], correctIndex: 0, topic: 'JSON Handling' },
  { id: 'mt-m6', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'Which HTTP status code represents a validation error in FastAPI?', options: ['200', '301', '422', '503'], correctIndex: 2, topic: 'FastAPI & Pydantic' },
  { id: 'mt-m7', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'Which Python keyword defines a coroutine for non-blocking I/O?', options: ['def', 'async def', 'class', 'lambda'], correctIndex: 1, topic: 'Async Programming' },
  { id: 'mt-m8', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'Which approach best prevents committing secrets to Git?', options: ['Store keys in `.env` listed in `.gitignore`', 'Rename keys in JS', 'Hide them in comments', 'Put them in README'], correctIndex: 0, topic: 'API Key Security' },
  { id: 'mt-m9', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'What is the primary purpose of REST status code `429`?', options: ['Success', 'Resource moved', 'Too Many Requests (rate limit)', 'Not Found'], correctIndex: 2, topic: 'REST APIs' },
  { id: 'mt-m10', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'Which relationship is accurate?', options: ['Deep Learning contains AI', 'AI ⊃ ML ⊃ Deep Learning (and Generative AI builds on DL)', 'GenAI replaces Python', 'LLMs require no APIs'], correctIndex: 1, topic: 'AI, ML & GenAI' },
  { id: 'mt-m11', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'Which Python clause ALWAYS executes whether an exception occurred or not?', options: ['except', 'else', 'finally', 'pass'], correctIndex: 2, topic: 'Exception Handling' },
  { id: 'mt-m12', kind: 'mcq', section: 'Multiple-Choice (20 marks)', marks: 2, prompt: 'Which Pydantic helper enforces `min_length` / `max_length` constraints?', options: ['Field(...)', 'print(...)', 'open(...)', 'range(...)'], correctIndex: 0, topic: 'Pydantic Validation' },
];

export const MIDTERM_SHORT_POOL: ServerExamQuestion[] = [
  { id: 'mt-s1', kind: 'short', section: 'Short-Answer (15 marks)', marks: 5, prompt: 'Explain the difference between traditional deterministic software and AI-powered intelligent applications with one concrete example.', topic: 'Traditional vs Intelligent Apps' },
  { id: 'mt-s2', kind: 'short', section: 'Short-Answer (15 marks)', marks: 5, prompt: 'Describe how context window size and token count affect both accuracy and API cost.', topic: 'LLM Fundamentals' },
  { id: 'mt-s3', kind: 'short', section: 'Short-Answer (15 marks)', marks: 5, prompt: 'List three best practices for managing API keys and retrying failed LLM API requests in Python.', topic: 'AI API Integration' },
  { id: 'mt-s4', kind: 'short', section: 'Short-Answer (15 marks)', marks: 5, prompt: 'Explain why Pydantic models improve safety and maintainability in FastAPI backends.', topic: 'FastAPI & Pydantic' },
];

export const MIDTERM_TECH_POOL: ServerExamQuestion[] = [
  { id: 'mt-t1', kind: 'technical', section: 'Technical & Programming (25 marks)', marks: 12.5, prompt: 'Write a Python function `safe_parse_lead(raw_json: str) -> dict` that parses JSON, checks required keys (`name`, `email`, `budget`), handles invalid JSON/missing fields cleanly, and returns a normalized dictionary.', topic: 'Python & JSON Handling' },
  { id: 'mt-t2', kind: 'technical', section: 'Technical & Programming (25 marks)', marks: 12.5, prompt: 'Design the REST API contract (routes, HTTP verbs, request/response JSON schemas, and error status codes) for a multi-session AI chatbot backend built with FastAPI.', topic: 'REST & FastAPI Design' },
];

export const MIDTERM_CODING_POOL: ServerExamQuestion[] = [
  { id: 'mt-c1', kind: 'coding', section: 'Practical Coding Examination (30 marks)', marks: 30, prompt: 'Implement a complete FastAPI endpoint `POST /api/chat` with a Pydantic request model (`session_id`, `message`), environment-based LLM client call (mock or live interface), timeout/error handling returning safe HTTP error messages, and persistence of user/assistant messages in a conversation store.', topic: 'FastAPI Chatbot Backend' },
];

export const MIDTERM_ARCH_POOL: ServerExamQuestion[] = [
  { id: 'mt-a1', kind: 'architecture', section: 'Application Architecture Case Study (10 marks)', marks: 10, prompt: 'A clinic wants an AI assistant to answer patient FAQ questions and collect appointment requests 24/7. Outline the frontend, backend, database, AI provider, authentication, and failure-handling architecture clearly.', topic: 'AI Application Architecture' },
];

// Final Examination Question Bank (Weeks 1–12) — exact 100-mark pattern
export const FINAL_SECTIONS: Record<string, ServerExamQuestion[]> = {
  fundamentals: [
    { id: 'fn-f1', kind: 'mcq', section: 'AI & App Fundamentals (15 marks)', marks: 3, prompt: 'Which architecture pattern cleanly isolates LLM secrets and validation from browser clients?', options: ['Client-side SDK with public key', 'Backend API proxy/service layer', 'Inline script tag', 'Static HTML'], correctIndex: 1, topic: 'AI Architecture' },
    { id: 'fn-f2', kind: 'mcq', section: 'AI & App Fundamentals (15 marks)', marks: 3, prompt: 'What causes LLM hallucinations?', options: ['Strictly deterministic math', 'Probabilistic token prediction without grounded evidence', 'CSS transitions', 'HTTPS certificates'], correctIndex: 1, topic: 'LLM Fundamentals' },
    { id: 'fn-f3', kind: 'mcq', section: 'AI & App Fundamentals (15 marks)', marks: 3, prompt: 'When should traditional deterministic logic be used instead of an LLM?', options: ['Exact pricing totals & auth checks', 'Summarizing freeform reviews', 'Drafting welcome emails', 'Semantic FAQ search'], correctIndex: 0, topic: 'Architecture Decisions' },
    { id: 'fn-f4', kind: 'mcq', section: 'AI & App Fundamentals (15 marks)', marks: 3, prompt: 'Which factor directly scales input token billing on LLM calls?', options: ['Monitor DPI', 'Prompt + context + history length', 'Button color', 'Mouse speed'], correctIndex: 1, topic: 'Cost & Tokens' },
    { id: 'fn-f5', kind: 'mcq', section: 'AI & App Fundamentals (15 marks)', marks: 3, prompt: 'Which practice keeps LLM prompts testable over time?', options: ['Random manual edits in prod', 'Versioned prompts + golden regression suite', 'Deleting logs', 'No schemas'], correctIndex: 1, topic: 'AI Engineering' },
  ],
  programming: [
    { id: 'fn-p1', kind: 'mcq', section: 'Programming & API Integration (20 marks)', marks: 5, prompt: 'What does this Python snippet return?', codeSnippet: 'nums = [1, 2, 2, 3]\nprint(len(set(nums)))', options: ['4', '3', '2', 'Error'], correctIndex: 1, topic: 'Python Data Structures' },
    { id: 'fn-p2', kind: 'mcq', section: 'Programming & API Integration (20 marks)', marks: 5, prompt: 'What happens if an async FastAPI route calls blocking `time.sleep(10)`?', options: ['Runs in parallel automatically', 'Blocks the event loop and stalls concurrent requests', 'Speeds up DB queries', 'Improves latency'], correctIndex: 1, topic: 'Async Python' },
    { id: 'fn-p3', kind: 'mcq', section: 'Programming & API Integration (20 marks)', marks: 5, prompt: 'Which retry strategy handles `429 Rate Limit` safely?', options: ['Infinite immediate loop', 'Bounded exponential backoff with jitter', 'Disable auth', 'Return HTTP 200 with blank text'], correctIndex: 1, topic: 'API Resilience' },
    { id: 'fn-p4', kind: 'mcq', section: 'Programming & API Integration (20 marks)', marks: 5, prompt: 'Why validate LLM output JSON using Pydantic?', options: ['To ignore typos', 'To enforce required fields, types, and safe failure before DB writes', 'To slow frontend CSS', 'To skip testing'], correctIndex: 1, topic: 'Pydantic Validation' },
  ],
  fullstack: [
    { id: 'fn-fs1', kind: 'mcq', section: 'Frontend & Backend Development (20 marks)', marks: 5, prompt: 'Which cookie attributes best harden session tokens in production?', options: ['Plain JS-accessible cookie', 'HttpOnly; SameSite=Lax; Secure', 'Query parameter token', 'Local HTML attribute'], correctIndex: 1, topic: 'Backend Security' },
    { id: 'fn-fs2', kind: 'mcq', section: 'Frontend & Backend Development (20 marks)', marks: 5, prompt: 'Which browser mechanism enables live token-by-token streaming UX in React?', options: ['ReadableStream from `fetch` response.body', 'document.write', 'window.print', 'alert()'], correctIndex: 0, topic: 'Streaming UX' },
    { id: 'fn-fs3', kind: 'mcq', section: 'Frontend & Backend Development (20 marks)', marks: 5, prompt: 'Which HTTP status code should a backend return when a logged-in student tries calling an instructor-only endpoint?', options: ['200 OK', '403 Forbidden', '404 Not Found only', '304 Not Modified'], correctIndex: 1, topic: 'Authorization' },
    { id: 'fn-fs4', kind: 'mcq', section: 'Frontend & Backend Development (20 marks)', marks: 5, prompt: 'Why use `AbortController` on async React requests?', options: ['To bypass CORS', 'To cancel stale requests cleanly on unmount or stop click', 'To compress PNGs', 'To rename routes'], correctIndex: 1, topic: 'React Integration' },
  ],
  promptRag: [
    { id: 'fn-r1', kind: 'mcq', section: 'Prompt Engineering & RAG (20 marks)', marks: 5, prompt: 'What is the main advantage of hybrid search (BM25 + dense vectors)?', options: ['Higher hallucination', 'Combines exact keyword/SKU precision with semantic understanding', 'Removes embeddings', 'Eliminates metadata'], correctIndex: 1, topic: 'Hybrid Search' },
    { id: 'fn-r2', kind: 'mcq', section: 'Prompt Engineering & RAG (20 marks)', marks: 5, prompt: 'What should you debug FIRST when a RAG chatbot cites irrelevant facts?', options: ['Navbar padding', 'Chunking and retrieval quality before prompt tweaks', 'Theme toggle', 'Logo resolution'], correctIndex: 1, topic: 'RAG Debugging' },
    { id: 'fn-r3', kind: 'mcq', section: 'Prompt Engineering & RAG (20 marks)', marks: 5, prompt: 'Which rule protects function calling / tool integration?', options: ['Allow arbitrary model-generated shell commands', 'Whitelist tools and validate arguments strictly server-side', 'Trust model SQL writes', 'Skip user permissions'], correctIndex: 1, topic: 'Function Calling' },
    { id: 'fn-r4', kind: 'mcq', section: 'Prompt Engineering & RAG (20 marks)', marks: 5, prompt: 'Why delimit retrieved documents clearly from system instructions?', options: ['For visual styling', 'To mitigate indirect prompt injection attacks', 'To compress tokens', 'To avoid embeddings'], correctIndex: 1, topic: 'Prompt Injection Defense' },
  ],
  securityDeploy: [
    { id: 'fn-s1', kind: 'mcq', section: 'Testing, Security & Deployment (15 marks)', marks: 5, prompt: 'Which file should NEVER be copied into a Docker production image?', options: ['.env containing API keys', 'requirements.txt', 'app source files', 'pyproject.toml'], correctIndex: 0, topic: 'Docker Security' },
    { id: 'fn-s2', kind: 'mcq', section: 'Testing, Security & Deployment (15 marks)', marks: 5, prompt: 'Why mock LLM APIs in automated unit tests?', options: ['To hide regressions', 'For deterministic, fast, zero-cost test execution', 'To skip assertions', 'To disable CI'], correctIndex: 1, topic: 'Automated Testing' },
    { id: 'fn-s3', kind: 'mcq', section: 'Testing, Security & Deployment (15 marks)', marks: 5, prompt: 'What must be sanitized or redacted from production application logs?', options: ['HTTP status codes', 'PII (emails, phones) and API secrets', 'Request durations', 'Route paths'], correctIndex: 1, topic: 'Privacy & Logging' },
  ],
  practical: [
    {
      id: 'fn-pr1',
      kind: 'coding',
      section: 'Practical Problem-Solving (10 marks)',
      marks: 10,
      prompt: 'Design an end-to-end debugging & security remediation plan for a deployed RAG chatbot that occasionally leaks another tenant’s PDFs, returns malformed JSON, and suffers 503 spikes under traffic.',
      topic: 'Production RAG Reliability & Security',
    },
  ],
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function drawRandomizedExam(examType: 'midterm' | 'final'): ServerExamQuestion[] {
  if (examType === 'midterm') {
    return [
      ...shuffle(MIDTERM_MCQ_POOL).slice(0, 10), // 20 marks
      ...shuffle(MIDTERM_SHORT_POOL).slice(0, 3), // 15 marks
      ...MIDTERM_TECH_POOL, // 25 marks
      ...MIDTERM_CODING_POOL, // 30 marks
      ...MIDTERM_ARCH_POOL, // 10 marks
    ];
  }

  return [
    ...shuffle(FINAL_SECTIONS.fundamentals), // 15
    ...shuffle(FINAL_SECTIONS.programming), // 20
    ...shuffle(FINAL_SECTIONS.fullstack), // 20
    ...shuffle(FINAL_SECTIONS.promptRag), // 20
    ...shuffle(FINAL_SECTIONS.securityDeploy), // 15
    ...FINAL_SECTIONS.practical, // 10
  ];
}

export function findServerExamQuestion(examType: 'midterm' | 'final', id: string): ServerExamQuestion | undefined {
  if (examType === 'midterm') {
    return [
      ...MIDTERM_MCQ_POOL,
      ...MIDTERM_SHORT_POOL,
      ...MIDTERM_TECH_POOL,
      ...MIDTERM_CODING_POOL,
      ...MIDTERM_ARCH_POOL,
    ].find((q) => q.id === id);
  }
  return Object.values(FINAL_SECTIONS)
    .flat()
    .find((q) => q.id === id);
}
