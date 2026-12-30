export interface ProjectRubricItem {
  key: string;
  label: string;
  maxMarks: number;
}

export interface MajorProjectSpec {
  id: number; // 1..6
  code: string; // P1..P6
  title: string;
  weeksLabel: string;
  startWeek: number;
  endWeek: number;
  maxMarks: number;
  summary: string;
  objectives: string[];
  problemStatement: string;
  useCase: string;
  prerequisites: string[];
  technicalSpecs: string[];
  functionalRequirements: string[];
  nonFunctionalRequirements: string[];
  architectureRequirements: string[];
  milestones: Array<{ week: number; deliverable: string }>;
  technologies: string[];
  testCases: string[];
  submissionRequirements: string[];
  rubric: ProjectRubricItem[];
  isFinalCapstone?: boolean;
}

export const DEFAULT_PROJECT_RUBRIC: ProjectRubricItem[] = [
  { key: 'technical_correctness', label: 'Technical correctness & accuracy', maxMarks: 25 },
  { key: 'architecture', label: 'System architecture & design', maxMarks: 20 },
  { key: 'implementation', label: 'Implementation & code quality', maxMarks: 20 },
  { key: 'testing_security', label: 'Testing, validation & security', maxMarks: 15 },
  { key: 'documentation', label: 'Technical documentation', maxMarks: 10 },
  { key: 'practical_demo', label: 'Practical functionality & demo', maxMarks: 10 },
];

export const MAJOR_PROJECTS: MajorProjectSpec[] = [
  {
    id: 1,
    code: 'P1',
    title: 'AI Application Architecture and Engineering',
    weeksLabel: 'Weeks 1–2',
    startWeek: 1,
    endWeek: 2,
    maxMarks: 100,
    summary:
      'Design a complete, production-minded AI application architecture and deliver a clean, tested Python data-processing prototype.',
    objectives: [
      'Separate deterministic business rules from probabilistic LLM workflows.',
      'Produce a formal system architecture diagram covering client, API, storage, and model gateway.',
      'Build a modular, type-annotated Python prototype with schema validation and error handling.',
    ],
    problemStatement:
      'Manual triage and unstructured intake requests slow down operations teams. Architect an AI-powered intake system and build its deterministic Python ingestion and preprocessing engine.',
    useCase:
      'Operations & support teams converting free-form tickets, emails, or forms into structured, prioritized records.',
    prerequisites: ['Python 3.11+ fundamentals', 'JSON & HTTP concepts', 'Git version control'],
    technicalSpecs: [
      'Modular Python package layout (`src/`, `tests/`, `README.md`).',
      'Strict dataclass or Pydantic models for input and normalized output records.',
      'Structured JSON logging and deterministic exception hierarchy.',
      'Token-budget estimator helper supporting configurable max context limits.',
    ],
    functionalRequirements: [
      'Accept batch or CLI/file JSON/CSV intake items.',
      'Validate, sanitize, deduplicate, and classify metadata deterministically.',
      'Emit structured JSON output adhering to a documented schema.',
      'Generate a summary report of processed, rejected, and flagged records.',
    ],
    nonFunctionalRequirements: [
      'Process 1,000 intake records in under 2 seconds locally.',
      'Zero uncaught tracebacks on malformed input files.',
      'PEP 8 compliant code with full type annotations.',
    ],
    architectureRequirements: [
      'Diagram showing Client UI, Backend API, SQL/Vector Storage, Auth, and LLM Gateway boundaries.',
      'Explicit secret-management boundary ensuring provider API keys never touch clients.',
      'Fallback strategy for model timeout, rate limiting, and invalid JSON responses.',
    ],
    milestones: [
      { week: 1, deliverable: 'Problem statement, architecture diagram, and technical specification.' },
      { week: 2, deliverable: 'Python prototype, unit tests, GitHub repository, and technical report.' },
    ],
    technologies: ['Python 3.11+', 'Pydantic / dataclasses', 'pytest', 'JSON / CSV', 'Git & GitHub'],
    testCases: [
      'Valid batch input produces schema-compliant normalized JSON.',
      'Malformed rows and missing required keys are quarantined with clear error codes.',
      'Duplicate records are detected deterministically via content hash.',
      'Token estimator matches expected ceiling on edge-case Unicode text.',
    ],
    submissionRequirements: [
      'Problem statement',
      'Architecture diagram (PDF/PNG)',
      'Technical specification',
      'Python implementation source code',
      'Automated test cases & results',
      'GitHub repository URL',
      'Technical report (PDF/DOCX)',
    ],
    rubric: DEFAULT_PROJECT_RUBRIC,
  },
  {
    id: 2,
    code: 'P2',
    title: 'LLM API and Backend Engineering',
    weeksLabel: 'Weeks 3–4',
    startWeek: 3,
    endWeek: 4,
    maxMarks: 100,
    summary:
      'Build an authenticated, validated, resilient FastAPI backend integrating an external LLM provider with persistent conversation history.',
    objectives: [
      'Integrate OpenAI or Gemini APIs securely via environment-based configuration.',
      'Design versioned REST endpoints using FastAPI, Pydantic v2, and async I/O.',
      'Implement retries with exponential backoff, rate limiting, and auth middleware.',
    ],
    problemStatement:
      'Calling LLMs directly from clients exposes secrets and breaks under throttling. Deliver a production-structured API gateway managing sessions, quotas, retries, and conversation persistence.',
    useCase:
      'Multi-user enterprise assistant API serving web, mobile, and internal automation clients safely.',
    prerequisites: ['Project 1 completed', 'Async Python basics', 'REST API principles'],
    technicalSpecs: [
      'FastAPI service with `/api/v1/auth`, `/api/v1/chat`, `/api/v1/conversations`, and `/health`.',
      'SQLite or PostgreSQL persistence for users, conversations, messages, and token usage.',
      'Pydantic v2 request/response schemas rejecting oversized or invalid payloads.',
      'OpenAPI/Swagger documentation with example payloads.',
    ],
    functionalRequirements: [
      'Authenticate callers with signed bearer tokens or secure HTTP-only cookies.',
      'Create, list, fetch, and delete multi-turn conversations scoped strictly to owner.',
      'Call external LLM API with configurable timeout, model tier, and temperature.',
      'Track prompt tokens, completion tokens, latency, and estimated request cost.',
    ],
    nonFunctionalRequirements: [
      'Retry transient HTTP 429/503 responses with bounded exponential backoff + jitter.',
      'Enforce per-user sliding-window rate limits.',
      'Mask secrets and PII in structured request logs.',
    ],
    architectureRequirements: [
      'Clean separation of routes, services, LLM provider adapter, and repository layer.',
      'Dependency-injected config loaded strictly from environment variables.',
    ],
    milestones: [
      { week: 3, deliverable: 'Provider adapter with secure env config, retry logic, and cost tracking.' },
      { week: 4, deliverable: 'Complete FastAPI backend with auth, docs, test results, and repo.' },
    ],
    technologies: ['Python', 'FastAPI', 'Pydantic v2', 'httpx (async)', 'SQLite / Postgres', 'OpenAI / Gemini API', 'pytest'],
    testCases: [
      'Unauthenticated requests return HTTP 401; cross-user reads return HTTP 403/404.',
      'Oversized prompt payloads return HTTP 422 with structured validation detail.',
      'Simulated 429/503 provider response triggers retry and succeeds or returns clean 502.',
      'Swagger UI executes end-to-end conversation creation and retrieval.',
    ],
    submissionRequirements: [
      'Working FastAPI backend source code',
      'REST API endpoint specification',
      'API documentation (OpenAPI/Swagger export)',
      'Request validation & error-handling evidence',
      'Authentication implementation',
      'Automated test results',
      'GitHub repository URL',
    ],
    rubric: DEFAULT_PROJECT_RUBRIC,
  },
  {
    id: 3,
    code: 'P3',
    title: 'Full-Stack AI Application',
    weeksLabel: 'Weeks 5–6',
    startWeek: 5,
    endWeek: 6,
    maxMarks: 100,
    summary:
      'Build a responsive, full-stack React + FastAPI AI web application featuring streaming responses, database persistence, and polished UX.',
    objectives: [
      'Architect clean React component trees with predictable state and error boundaries.',
      'Connect React seamlessly to an authenticated FastAPI AI backend with SSE streaming.',
      'Deliver accessible, responsive layouts across desktop and mobile viewports.',
    ],
    problemStatement:
      'Blocking spinners degrade AI product trust. Deliver a streaming, database-backed chat workspace supporting history switching, cancellations, retry recovery, and mobile usability.',
    useCase:
      'Customer-facing AI research copilot or internal knowledge chat interface.',
    prerequisites: ['Project 2 completed', 'React 18/19 & TypeScript basics'],
    technicalSpecs: [
      'React + TypeScript SPA consuming Project 2 REST & SSE streaming endpoints.',
      'AbortController cancellation for in-flight token streams.',
      'Optimistic message rendering with explicit loading, empty, and error states.',
      'Keyboard accessibility, copy-code controls, and clean light/dark themes.',
    ],
    functionalRequirements: [
      'Sign in, create new conversation threads, rename, and delete threads.',
      'Stream assistant tokens progressively as they arrive from the backend.',
      'Persist complete chat history in the database across page refreshes.',
      'Allow retrying a failed prompt without losing user input.',
    ],
    nonFunctionalRequirements: [
      'Zero horizontal overflow at 390px mobile and 1280px laptop widths.',
      'Time-to-first-token rendered immediately without blocking main thread.',
      'No raw `dangerouslySetInnerHTML` XSS sinks when rendering Markdown/code.',
    ],
    architectureRequirements: [
      'API client module isolating auth headers, error normalization, and stream parsing.',
      'Decoupled UI presentation components and stateful hooks.',
    ],
    milestones: [
      { week: 5, deliverable: 'Core React app shell, auth flow, thread list, and API integration.' },
      { week: 6, deliverable: 'Streaming UX, Markdown/code rendering, screenshots, and demo.' },
    ],
    technologies: ['React 19', 'TypeScript', 'Tailwind CSS', 'FastAPI', 'SSE Streaming', 'SQLite / Postgres'],
    testCases: [
      'Reloading the browser restores all persisted conversation threads accurately.',
      'Clicking Stop aborts the SSE stream cleanly with zero unhandled promise rejections.',
      'Network failure displays an inline retry button preserving the draft message.',
      'Mobile viewport 390×844 renders with zero horizontal scroll.',
    ],
    submissionRequirements: [
      'Working React frontend source code',
      'Backend integration source code',
      'Database connectivity & migrations',
      'AI streaming integration',
      'Application screenshots (desktop + mobile)',
      'GitHub repository URL',
      'Functional demonstration link/notes',
    ],
    rubric: DEFAULT_PROJECT_RUBRIC,
  },
  {
    id: 4,
    code: 'P4',
    title: 'Intelligent AI Workflows and Tool Integration',
    weeksLabel: 'Weeks 7–8',
    startWeek: 7,
    endWeek: 8,
    maxMarks: 100,
    summary:
      'Engineer deterministic, schema-validated AI workflows with reusable prompt templates, structured JSON extraction, and safe external tool calling.',
    objectives: [
      'Design versioned system instructions, role prompts, and few-shot templates.',
      'Enforce strict JSON schema / Pydantic validation with bounded self-repair retries.',
      'Implement safe, allowlisted function calling / tool execution with audit logging.',
    ],
    problemStatement:
      'Unconstrained text responses break downstream automation. Build an AI workflow engine that extracts validated business objects and invokes external tools safely under human-readable guardrails.',
    useCase:
      'Automated invoice triage, lead qualification, scheduling assistant, or support ticket routing.',
    prerequisites: ['Project 3 completed', 'JSON Schema & Pydantic validation'],
    technicalSpecs: [
      'Versioned prompt registry separating system policy, task template, and user data.',
      'Strict output validation layer verifying enums, numeric bounds, and required fields.',
      'Tool dispatcher mapping allowlisted tool names to typed server-side handlers.',
      'Bounded loop limit preventing runaway multi-step tool recursion.',
    ],
    functionalRequirements: [
      'Extract structured JSON entities from unstructured text with confidence flags.',
      'Repair malformed model JSON automatically (max 2 retries) or route to manual review.',
      'Execute at least 2 real read/write tools via model function calling.',
      'Record complete tool-call inputs, outputs, latency, and errors in an audit log.',
    ],
    nonFunctionalRequirements: [
      'Zero arbitrary code execution (`eval`/`exec`) on model-supplied arguments.',
      'Explicit allowlist validation on every tool parameter before execution.',
      'Idempotency keys guarding side-effecting tool calls.',
    ],
    architectureRequirements: [
      'Prompt-injection boundary isolating untrusted user text from system instructions.',
      'Clear workflow state machine (`queued → running → validated → completed/failed`).',
    ],
    milestones: [
      { week: 7, deliverable: 'Prompt registry, few-shot templates, and Pydantic extraction pipeline.' },
      { week: 8, deliverable: 'Tool-calling workflow engine, guardrails, tests, and documentation.' },
    ],
    technologies: ['Python', 'FastAPI', 'Pydantic v2', 'JSON Schema', 'Function Calling / Tools', 'pytest'],
    testCases: [
      'Complex free-form input extracts valid JSON matching every schema constraint.',
      'Invalid tool argument or unknown tool name is rejected and logged safely.',
      'Prompt-injection attempt inside input cannot override system policy or call forbidden tools.',
      'Exceeded retry limit transitions gracefully to `needs_review` state.',
    ],
    submissionRequirements: [
      'Prompt architecture & template library',
      'Structured output validation implementation',
      'Tool integration handlers & allowlist',
      'Validation & repair mechanisms',
      'Error handling & audit logs',
      'Test scenarios & results',
      'Technical documentation (PDF/MD)',
    ],
    rubric: DEFAULT_PROJECT_RUBRIC,
  },
  {
    id: 5,
    code: 'P5',
    title: 'Advanced RAG and Knowledge Intelligence',
    weeksLabel: 'Weeks 9–10',
    startWeek: 9,
    endWeek: 10,
    maxMarks: 100,
    summary:
      'Build a document intelligence and hybrid RAG system with chunking, vector embeddings, metadata filtering, inline citations, and quantitative retrieval evaluation.',
    objectives: [
      'Implement PDF/text ingestion with configurable chunk size, overlap, and metadata.',
      'Build dense + lexical hybrid retrieval with metadata filtering and reranking.',
      'Measure retrieval quality rigorously using Recall@k, Precision@k, MRR, and faithfulness.',
    ],
    problemStatement:
      'Foundation models hallucinate private or recent facts. Deliver an end-to-end RAG knowledge platform that grounds answers strictly in uploaded documents with verifiable source citations.',
    useCase:
      'Enterprise policy assistant, technical manual Q&A, legal brief search, or academic literature hub.',
    prerequisites: ['Project 4 completed', 'Linear algebra basics (cosine similarity)'],
    technicalSpecs: [
      'Ingestion pipeline extracting PDF/Markdown/TXT with page numbers and section headings.',
      'Embedding generator storing normalized vectors in FAISS, Chroma, or pgvector.',
      'Hybrid BM25 + vector retrieval combined via Reciprocal Rank Fusion (RRF).',
      'Evaluation script computing Recall@k, Precision@k, and MRR against a golden test set.',
    ],
    functionalRequirements: [
      'Upload and index multi-page documents with progress status and idempotent re-indexing.',
      'Filter searches by document, department, or upload date metadata.',
      'Return LLM answers with inline `[Source: file, p.X]` citations linking to chunk text.',
      'Refuse gracefully when retrieval similarity falls below the grounding threshold.',
    ],
    nonFunctionalRequirements: [
      'Tenant/user isolation enforced inside vector metadata filters before similarity ranking.',
      'Sub-second retrieval latency on a 500+ chunk corpus.',
      'Citation accuracy verified against golden evaluation queries.',
    ],
    architectureRequirements: [
      'Decoupled offline ingestion worker vs. online query/generation pipeline.',
      'Structured evaluation harness storing run metrics over time.',
    ],
    milestones: [
      { week: 9, deliverable: 'Document ingestion, chunking, embedding pipeline, and vector store.' },
      { week: 10, deliverable: 'Hybrid RAG UI with citations, Recall@k/MRR report, and working app.' },
    ],
    technologies: ['Python', 'FAISS / Chroma / pgvector', 'Embeddings API', 'BM25 / RRF', 'FastAPI', 'React'],
    testCases: [
      'Relevant chunk appears in top-3 results for >= 80% of golden evaluation queries.',
      'Out-of-domain question triggers grounded abstention instead of hallucination.',
      'Metadata filter restricts retrieved passages strictly to the selected document.',
      'Every factual claim maps to a real, clickable citation snippet.',
    ],
    submissionRequirements: [
      'Document ingestion system',
      'Embedding & chunking pipeline',
      'Vector database implementation',
      'Hybrid retrieval & context assembly pipeline',
      'LLM integration with inline source references',
      'Quantitative evaluation report (Recall@k, MRR, faithfulness)',
      'Working application & GitHub repository',
    ],
    rubric: DEFAULT_PROJECT_RUBRIC,
  },
  {
    id: 6,
    code: 'P6',
    title: 'Production-Grade AI Application',
    weeksLabel: 'Weeks 11–12',
    startWeek: 11,
    endWeek: 12,
    maxMarks: 100,
    isFinalCapstone: true,
    summary:
      'Design, harden, containerize, deploy, monitor, and defend a complete end-to-end production AI application combining every skill across the 12-week programme.',
    objectives: [
      'Combine full-stack UX, auth/RBAC, database, AI orchestration, and RAG cleanly.',
      'Complete a formal security & reliability audit covering OWASP LLM Top 10 risks.',
      'Containerize with Docker, deploy live with health checks/monitoring, and document operations.',
    ],
    problemStatement:
      'Demo prototypes fail in production due to security holes, cold starts, unmonitored cost spikes, and missing rollback plans. Ship a real, deployed, monitored AI product ready for users.',
    useCase:
      'Independent capstone AI product solving a verified business, developer, healthcare, education, or operations problem.',
    prerequisites: ['Projects 1–5 completed', 'Docker & cloud hosting basics'],
    technicalSpecs: [
      'Multi-stage production Dockerfile + `docker-compose.yml` running locally with one command.',
      'Automated CI tests (unit, API integration, and prompt/eval regression checks).',
      'Structured logs, request IDs, health/readiness probes, and latency/cost dashboard metrics.',
      'Threat model & security audit verifying auth, rate limits, upload validation, and injection defenses.',
    ],
    functionalRequirements: [
      'Complete user auth, role-based access control, and persistent database records.',
      'Core AI capability (structured workflows, tools, and/or grounded RAG) solving the problem.',
      'Graceful degraded fallback when LLM providers time out or throttle.',
      'Live deployed URL accessible publicly over HTTPS.',
    ],
    nonFunctionalRequirements: [
      'Secrets strictly externalized; zero committed keys verified via scan.',
      'Error budget, backup/migration strategy, and rollback procedure documented.',
      '95th-percentile latency and per-request cost benchmarked and reported.',
    ],
    architectureRequirements: [
      'Complete production architecture diagram (edge/TLS, app containers, DB, vectors, LLM gateway, observability).',
      'Disaster recovery, data retention, and privacy compliance summary.',
    ],
    milestones: [
      { week: 11, deliverable: 'Dockerized app, security audit, CI tests, monitoring, and staging deploy.' },
      { week: 12, deliverable: 'Final live production app, full documentation, repo, and defense presentation.' },
    ],
    technologies: ['React', 'TypeScript', 'FastAPI / Node', 'PostgreSQL / SQLite', 'Vector Store', 'Docker', 'CI/CD', 'Observability'],
    testCases: [
      'Clean clone + Docker build starts cleanly with zero missing undocumented env vars.',
      'Prompt-injection and broken-auth penetration checks fail closed as expected.',
      'Automated integration test suite passes cleanly in CI.',
      'Deployed HTTPS URL serves complete core workflow reliably.',
    ],
    submissionRequirements: [
      'Complete frontend source code',
      'Complete backend source code',
      'AI model & workflow/RAG integration',
      'Database schema & migrations',
      'Authentication & authorization implementation',
      'Automated application testing report',
      'Security assessment (OWASP LLM Top 10)',
      'Docker configuration (`Dockerfile` + compose)',
      'Live deployed application URL (HTTPS)',
      'GitHub repository URL',
      'Comprehensive technical documentation',
      'Final presentation / demonstration',
    ],
    rubric: DEFAULT_PROJECT_RUBRIC,
  },
];

export function getProjectById(id: number): MajorProjectSpec | undefined {
  return MAJOR_PROJECTS.find((p) => p.id === id);
}
