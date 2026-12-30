export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface CourseLesson {
  id: string;
  title: string;
  duration: string;
  summary: string;
  keyPoints: string[];
  snippetLabel?: string;
  snippet?: string;
  pdfUrl?: string;
  pdfLabel?: string;
}

export interface CourseModule {
  id: string;
  title: string;
  lessons: CourseLesson[];
}

export interface WeeklyAssignmentSpec {
  week: number;
  title: string;
  assignmentType:
    | 'architecture'
    | 'code'
    | 'api_backend'
    | 'fullstack'
    | 'prompt_engineering'
    | 'semantic_search'
    | 'rag'
    | 'business_app'
    | 'security'
    | 'deployment'
    | 'capstone';
  rubricLabel: string;
  summary: string;
  tasks: string[];
  submissionRequirements: string[];
  maxMarks: number;
  isCapstone?: boolean;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  week: number;
  description: string;
}

export interface CourseWeek {
  week: number;
  title: string;
  moduleLabel: string;
  stageLabel: string;
  estimatedHours: string;
  objectives: string[];
  lessons: CourseLesson[];
  practicalWork: string[];
  deliverable: string;
  assignment: WeeklyAssignmentSpec;
  requiresMidterm?: boolean;
  milestoneId?: string;
}

export interface AICourse {
  id: string;
  title: string;
  provider: string;
  category: string;
  level: string;
  format: string;
  duration: string;
  weeklyCommitment: string;
  totalHours: string;
  rating: number;
  students: string;
  instructor: string;
  description: string;
  coverImage: string;
  tags: string[];
  passingScore: number;
  totalModules: number;
  totalWeeks: number;
  recommendedAllocation: Array<{ label: string; hours: string }>;
  evaluationWeights: Array<{ label: string; weight: number; key: string }>;
  milestones: ProjectMilestone[];
  weeks: CourseWeek[];
  modules: CourseModule[];
}

const WEEK_PDF_GUIDES: Record<string, { pdfUrl: string; pdfLabel: string }> = {
  'w1-l1': { pdfUrl: '/course-guides/week-1-ai-app-architecture.pdf', pdfLabel: 'Week 1 Study Guide — AI App Architecture (PDF)' },
  'w2-l1': { pdfUrl: '/course-guides/week-2-python-foundations.pdf', pdfLabel: 'Week 2 Study Guide — Python Foundations (PDF)' },
  'w3-l1': { pdfUrl: '/course-guides/week-3-advanced-python-ai-apis.pdf', pdfLabel: 'Week 3 Study Guide — Advanced Python & AI APIs (PDF)' },
  'w4-l1': { pdfUrl: '/course-guides/week-4-fastapi-backend-development.pdf', pdfLabel: 'Week 4 Study Guide — FastAPI Backend Engineering (PDF)' },
  'w5-l1': { pdfUrl: '/course-guides/week-5-react-frontend-ai-ui.pdf', pdfLabel: 'Week 5 Study Guide — React Frontend & AI Chat UI (PDF)' },
  'w6-l1': { pdfUrl: '/course-guides/week-6-prompt-engineering-structured-outputs.pdf', pdfLabel: 'Week 6 Study Guide — Prompt Engineering & Structured Outputs (PDF)' },
  'w7-l1': { pdfUrl: '/course-guides/week-7-rag-embeddings-vector-search.pdf', pdfLabel: 'Week 7 Study Guide — RAG, Embeddings & Vector Search (PDF)' },
  'w8-l1': { pdfUrl: '/course-guides/week-8-advanced-rag-evaluation.pdf', pdfLabel: 'Week 8 Study Guide — Advanced RAG & Evaluation (PDF)' },
  'w9-l1': { pdfUrl: '/course-guides/week-9-intelligent-ai-applications.pdf', pdfLabel: 'Week 9 Study Guide — Intelligent AI Business Apps (PDF)' },
  'w10-l1': { pdfUrl: '/course-guides/week-10-ai-testing-security-reliability.pdf', pdfLabel: 'Week 10 Study Guide — Testing, Security & Reliability (PDF)' },
  'w11-l1': { pdfUrl: '/course-guides/week-11-docker-cloud-deployment.pdf', pdfLabel: 'Week 11 Study Guide — Docker, Cloud & Capstone Architecture (PDF)' },
  'w12-l1': { pdfUrl: '/course-guides/week-12-capstone-certification.pdf', pdfLabel: 'Week 12 Study Guide — Capstone Integration & Certification (PDF)' },
};

const makeLesson = (
  id: string,
  title: string,
  duration: string,
  summary: string,
  keyPoints: string[],
  snippetLabel?: string,
  snippet?: string
): CourseLesson => ({
  id,
  title,
  duration,
  summary,
  keyPoints,
  ...(snippetLabel ? { snippetLabel } : {}),
  ...(snippet ? { snippet } : {}),
  ...(WEEK_PDF_GUIDES[id] || {}),
});

export const WEEKS_DATA: CourseWeek[] = [
  {
    week: 1,
    title: 'Foundations of AI-Powered Application Development',
    moduleLabel: 'Module 1',
    stageLabel: 'Foundations',
    estimatedHours: '8–10 hrs',
    objectives: [
      'Differentiate traditional deterministic software from AI-powered intelligent applications.',
      'Understand core concepts across AI, ML, Deep Learning, Generative AI, and LLMs.',
      'Design a complete frontend, backend, database, and LLM API architecture diagram.',
    ],
    lessons: [
      {
        ...makeLesson(
          'w1-l1',
          'Introduction to AI-Powered Application Development',
          '32 min',
          'Explore how modern software integrates foundation models into real user workflows, APIs, and business tools.',
          [
            'Identify high-leverage product features such as triage, extraction, search, and drafting.',
            'Balance deterministic code reliability with probabilistic model capabilities.',
            'Map user journeys from prompt input to verified database persistence.',
          ]
        ),
        pdfUrl: '/course-guides/week-1-ai-app-architecture.pdf',
        pdfLabel: 'Week 1 Architecture Study Guide (PDF)',
      },
      makeLesson(
        'w1-l2',
        'Traditional Software vs. Intelligent Applications',
        '28 min',
        'Compare rule-based branching against semantic understanding, embeddings, and generative reasoning.',
        [
          'Use deterministic code for billing, auth, validation, and state transitions.',
          'Use AI models for unstructured text, classification, synthesis, and conversational UX.',
          'Design human-in-the-loop fallbacks whenever confidence is low.',
        ]
      ),
      makeLesson(
        'w1-l3',
        'AI, ML, Deep Learning and Generative AI',
        '35 min',
        'Build a clear mental hierarchy connecting symbolic AI, classical ML, neural networks, transformers, and GenAI.',
        [
          'Choose predictive ML for tabular forecasts and GenAI for unstructured language/multimodal tasks.',
          'Understand pre-training, fine-tuning, and inference-time prompting trade-offs.',
          'Avoid using expensive LLMs where lightweight heuristics perform better.',
        ]
      ),
      makeLesson(
        'w1-l4',
        'Understanding Large Language Models',
        '38 min',
        'Learn tokenization, attention mechanisms at an application level, context windows, temperature, and hallucinations.',
        [
          'Track prompt + completion tokens to estimate latency and API cost per request.',
          'Use lower temperature (0.0–0.3) for structured tasks and higher for brainstorming.',
          'Mitigate hallucinations via grounding context, strict schemas, and evaluation.',
        ]
      ),
      makeLesson(
        'w1-l5',
        'AI Application Architecture and APIs',
        '36 min',
        'Design production 3-tier AI architectures separating React UI, FastAPI backend, vector/SQL storage, and LLM providers.',
        [
          'Never expose LLM API keys directly in frontend JavaScript bundles.',
          'Add timeouts, retries, caching, and logging at the API gateway/service layer.',
          'Plan modular provider wrappers so models can be swapped safely.',
        ],
        'Reference Architecture Flow',
        `[React UI] -> HTTPS -> [FastAPI Backend / Auth / Validation]
                          |--> [SQLite / PostgreSQL (Users, History)]
                          |--> [Vector Store (Embeddings, Chunks)]
                          +--> [LLM Provider API (OpenAI / Gemini)]`
      ),
    ],
    practicalWork: [
      'Analyze existing AI-powered applications.',
      'Design an architecture diagram for an AI application.',
    ],
    deliverable: 'AI application architecture diagram and technical concept note.',
    assignment: {
      week: 1,
      title: 'Design Your First AI-Powered Application',
      assignmentType: 'architecture',
      rubricLabel: 'Architecture Rubric',
      summary:
        'Select a real-world problem and propose an end-to-end AI-powered software solution with a clean architecture diagram and technical workflow.',
      tasks: [
        'Select an existing real-world problem.',
        'Propose an AI-powered software solution.',
        'Identify the AI model or service required.',
        'Design the frontend, backend and database architecture.',
        'Draw a system architecture diagram.',
        'Explain the complete application workflow.',
      ],
      submissionRequirements: [
        'PDF project report.',
        'Architecture diagram.',
        'Problem statement.',
        'Proposed technology stack.',
      ],
      maxMarks: 100,
    },
  },
  {
    week: 2,
    title: 'Programming Foundations for AI Applications',
    moduleLabel: 'Module 2 – Part 1',
    stageLabel: 'Foundations',
    estimatedHours: '8–10 hrs',
    objectives: [
      'Write clean, modular Python programs using functions, collections, and control flow.',
      'Transform and validate structured user input into normalized Python dictionaries and lists.',
      'Prepare solid Python fluency ahead of API integrations and FastAPI development.',
    ],
    lessons: [
      makeLesson(
        'w2-l1',
        'Python Fundamentals',
        '40 min',
        'Set up virtual environments, packages, modern Python 3 syntax, formatting, and interactive debugging.',
        [
          'Isolate every project inside its own venv with pinned requirements.txt.',
          'Use clear naming, type hints, and docstrings from day one.',
          'Master f-strings and string normalization utilities for text processing.',
        ]
      ),
      makeLesson(
        'w2-l2',
        'Variables, Data Types and Control Flow',
        '42 min',
        'Apply strings, numbers, booleans, conditionals, loops, and comprehensions to real data workflows.',
        [
          'Validate input types and empty values early using guard clauses.',
          'Use list/dict comprehensions responsibly for clean transformations.',
          'Keep branching shallow with early returns.',
        ]
      ),
      makeLesson(
        'w2-l3',
        'Functions and Data Structures',
        '48 min',
        'Design reusable functions working with lists, tuples, sets, and nested dicts to model records cleanly.',
        [
          'Write pure helper functions that accept typed inputs and return predictable dicts.',
          'Leverage sets for fast deduplication and dicts for O(1) lookups.',
          'Separate CLI/UI prompts from core business logic.',
        ],
        'Structured Record Processor',
        `def summarize_leads(leads: list[dict]) -> dict:
    qualified = [l for l in leads if l.get("budget", 0) >= 5000]
    return {"total": len(leads), "qualified": len(qualified), "items": qualified}`
      ),
    ],
    practicalWork: [
      'Develop Python programs.',
      'Process structured information.',
      'Work with user input and application logic.',
    ],
    deliverable: 'Python-based data processing application.',
    assignment: {
      week: 2,
      title: 'Develop a Python Data Processing System',
      assignmentType: 'code',
      rubricLabel: 'Code Rubric',
      summary:
        'Build a clean Python CLI application that ingests user input, processes structured records with functions and error handling, and outputs valid JSON.',
      tasks: [
        'Create a Python application.',
        'Accept user input.',
        'Process structured data.',
        'Use functions and appropriate data structures.',
        'Implement exception handling.',
        'Generate structured JSON output.',
      ],
      submissionRequirements: [
        'Python source code.',
        'GitHub repository.',
        'README documentation.',
        'Execution screenshots.',
      ],
      maxMarks: 100,
    },
  },
  {
    week: 3,
    title: 'Advanced Python and AI API Integration',
    moduleLabel: 'Module 2 – Part 2 & Module 3',
    stageLabel: 'Foundations',
    estimatedHours: '8–10 hrs',
    milestoneId: 'milestone-w3',
    objectives: [
      'Apply object-oriented Python, file I/O, JSON serialization, and resilient exception handling.',
      'Integrate OpenAI and Gemini APIs securely via environment variables.',
      'Ship your first working Python AI Assistant project milestone.',
    ],
    lessons: [
      makeLesson(
        'w3-l1',
        'Object-Oriented Programming',
        '38 min',
        'Encapsulate AI clients, message histories, and configuration cleanly inside Python classes.',
        [
          'Model cohesive abstractions like LLMClient, ConversationStore, and Config.',
          'Favor composition over deep inheritance hierarchies.',
          'Use dataclasses to represent structured inputs and responses.',
        ]
      ),
      makeLesson(
        'w3-l2',
        'JSON, File Handling and Exception Handling',
        '36 min',
        'Read/write UTF-8 JSON safely with context managers and handle network/parsing errors gracefully.',
        [
          'Always open files with `with open(..., encoding="utf-8")`.',
          'Catch specific exceptions (ValueError, KeyError, TimeoutError) rather than bare except.',
          'Persist structured logs and chat transcripts predictably.',
        ]
      ),
      makeLesson(
        'w3-l3',
        'Introduction to AI Model Providers',
        '30 min',
        'Compare OpenAI, Google Gemini, Anthropic, and fast inference providers across latency, context, and cost.',
        [
          'Check rate limits, token pricing, structured output support, and zero-training policies.',
          'Keep prompts provider-agnostic behind a clean adapter interface.',
          'Plan automatic failover when primary providers throttle or fail.',
        ]
      ),
      makeLesson(
        'w3-l4',
        'OpenAI and Gemini API Integration',
        '44 min',
        'Authenticate with `.env` keys, send system + user messages, and parse generated text reliably.',
        [
          'Load keys strictly via `os.getenv` and add `.env` to `.gitignore`.',
          'Provide a `.env.example` documenting required variable names only.',
          'Validate API responses are non-empty before displaying to users.',
        ],
        'Safe Env-Based Client Pattern',
        `import os
from dotenv import load_dotenv

load_dotenv()
API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("OPENAI_API_KEY")
if not API_KEY:
    raise RuntimeError("Missing API key in environment (.env)")`
      ),
      makeLesson(
        'w3-l5',
        'API Requests, Responses and Model Parameters',
        '34 min',
        'Tune temperature, max output tokens, stop sequences, timeouts, and exponential backoff retries.',
        [
          'Set explicit HTTP timeouts so hung calls never freeze your application.',
          'Retry transient 429/503 responses with bounded exponential backoff.',
          'Log token usage metadata for cost visibility.',
        ]
      ),
    ],
    practicalWork: [
      'Connect a Python application to an AI model.',
      'Build a basic AI assistant.',
      'Implement API error handling and secure environment variables.',
    ],
    deliverable: 'Working Python AI assistant.',
    assignment: {
      week: 3,
      title: 'Develop a Python-Based AI Assistant',
      assignmentType: 'code',
      rubricLabel: 'API Integration Rubric',
      summary:
        'Connect Python to a live LLM API using `.env` secret management, handle failures gracefully, and present polished answers to user questions.',
      tasks: [
        'Integrate an AI API.',
        'Accept user questions.',
        'Send API requests.',
        'Process model responses.',
        'Handle API failures and invalid inputs.',
        'Implement environment-based API key management.',
        'Display the final generated response.',
      ],
      submissionRequirements: [
        'Complete Python application.',
        'Source code.',
        'GitHub repository.',
        'API integration documentation.',
        'Demonstration screenshots or video.',
      ],
      maxMarks: 100,
    },
  },
  {
    week: 4,
    title: 'Backend Development for AI Applications',
    moduleLabel: 'Module 4',
    stageLabel: 'Foundations → Mid-Term Gate',
    estimatedHours: '9–10 hrs',
    objectives: [
      'Design clean REST API architectures for AI-powered backends.',
      'Build validated FastAPI services using Pydantic, async I/O, and auth protection.',
      'Complete Weeks 1–4 and pass the mandatory Mid-Term Examination before Week 5.',
    ],
    lessons: [
      makeLesson(
        'w4-l1',
        'Backend Architecture',
        '30 min',
        'Separate routers, services, schemas, and data repositories so AI backends remain testable and scalable.',
        [
          'Keep HTTP controllers thin; place LLM calls inside dedicated service modules.',
          'Centralize configuration, logging, and error translation.',
          'Design idempotent endpoints where possible.',
        ]
      ),
      makeLesson(
        'w4-l2',
        'REST API Development',
        '32 min',
        'Choose resource URLs, HTTP verbs, status codes, pagination, and consistent JSON error envelopes.',
        [
          'Use 200/201 for success, 400/422 for validation errors, 401/403 for auth, 429 for throttling.',
          'Return structured error objects with clear user-safe messages.',
          'Version API prefixes cleanly (`/api/v1/...`).',
        ]
      ),
      makeLesson(
        'w4-l3',
        'FastAPI Fundamentals',
        '38 min',
        'Scaffold FastAPI routes, dependency injection, automatic OpenAPI/Swagger docs, and CORS rules.',
        [
          'Restrict CORS origins explicitly to trusted frontend hosts.',
          'Inspect live Swagger docs at `/docs` to verify request/response shapes.',
          'Organize route modules using `APIRouter`.',
        ]
      ),
      makeLesson(
        'w4-l4',
        'Pydantic and Request Validation',
        '36 min',
        'Enforce strict schemas, length bounds, enums, and nested models before invoking AI APIs.',
        [
          'Reject oversized prompts and malformed payloads before incurring LLM cost.',
          'Define typed response models so frontend contracts stay rock-solid.',
          'Attach realistic field descriptions for OpenAPI consumers.',
        ],
        'FastAPI + Pydantic Endpoint',
        `from pydantic import BaseModel, Field

class ChatRequest(BaseModel):
    session_id: str = Field(min_length=4, max_length=64)
    message: str = Field(min_length=1, max_length=2000)`
      ),
      makeLesson(
        'w4-l5',
        'Asynchronous Programming',
        '34 min',
        'Use `async`/`await` and non-blocking HTTP clients (`httpx`) to keep concurrent AI API requests snappy.',
        [
          'Avoid blocking sync calls inside async FastAPI path operations.',
          'Run independent retrieval/checks concurrently with `asyncio.gather`.',
          'Enforce timeouts on every external network await.',
        ]
      ),
      makeLesson(
        'w4-l6',
        'Authentication and Backend Integration',
        '36 min',
        'Protect AI endpoints using hashed passwords, HttpOnly session cookies or JWTs, and per-user history scoping.',
        [
          'Hash passwords with scrypt/bcrypt/argon2 and compare tokens in constant time.',
          'Always scope database reads/writes by authenticated `user_id`.',
          'Apply rate limits on public and expensive LLM endpoints.',
        ]
      ),
    ],
    practicalWork: [
      'Develop an AI chatbot backend.',
      'Implement conversation endpoints.',
      'Connect the backend to an LLM API.',
    ],
    deliverable: 'Functional AI backend with API documentation.',
    assignment: {
      week: 4,
      title: 'Build an AI Chatbot Backend Using FastAPI',
      assignmentType: 'api_backend',
      rubricLabel: 'Backend API Rubric',
      summary:
        'Ship a documented FastAPI chatbot backend with Pydantic validation, conversation history endpoints, and resilient LLM integration.',
      tasks: [
        'Create a FastAPI application.',
        'Develop REST API endpoints.',
        'Integrate an AI model.',
        'Validate requests using Pydantic.',
        'Implement exception handling.',
        'Create conversation history endpoints.',
        'Test APIs using Swagger UI or an API testing tool.',
      ],
      submissionRequirements: [
        'Functional FastAPI backend.',
        'Source code.',
        'API documentation.',
        'GitHub repository.',
        'Testing screenshots.',
      ],
      maxMarks: 100,
    },
  },
  {
    week: 5,
    title: 'Frontend Development and AI User Interfaces',
    moduleLabel: 'Module 5',
    stageLabel: 'Full-Stack & Advanced AI',
    estimatedHours: '8–10 hrs',
    requiresMidterm: true,
    milestoneId: 'milestone-w5',
    objectives: [
      'Build responsive, accessible React chat interfaces connected to FastAPI.',
      'Manage message state, loading indicators, error recovery, and conversation history.',
      'Stream AI tokens smoothly for low perceived latency.',
    ],
    lessons: [
      makeLesson(
        'w5-l1',
        'Frontend Architecture',
        '28 min',
        'Organize components, API clients, state hooks, and design tokens for maintainable AI web apps.',
        [
          'Isolate network requests inside typed client helper modules.',
          'Keep presentation components focused and reusable.',
          'Plan mobile-first layouts and keyboard accessibility.',
        ]
      ),
      makeLesson(
        'w5-l2',
        'React Fundamentals',
        '34 min',
        'Review JSX, props, conditional rendering, lists with stable keys, and controlled form inputs.',
        [
          'Use semantic HTML buttons/labels and crisp focus rings.',
          'Avoid storing derived data in redundant state.',
          'Keep event handlers predictable and side-effect free.',
        ]
      ),
      makeLesson(
        'w5-l3',
        'Components and State Management',
        '36 min',
        'Coordinate optimistic user messages, pending responses, abort controllers, and context state.',
        [
          'Clean up in-flight requests on unmount or cancel clicks.',
          'Prevent duplicate submits while a response is generating.',
          'Synchronize UI state cleanly with backend persistence.',
        ]
      ),
      makeLesson(
        'w5-l4',
        'Frontend and Backend Integration',
        '35 min',
        'Connect React `fetch` calls to FastAPI with credentials, error parsing, and typed responses.',
        [
          'Parse non-2xx JSON payloads gracefully and display actionable errors.',
          'Keep environment URLs in `VITE_API_BASE_URL` or proxy routes.',
          'Handle 401 session expiry by redirecting cleanly to login.',
        ]
      ),
      makeLesson(
        'w5-l5',
        'Interactive AI Chat Interfaces',
        '38 min',
        'Craft polished message bubbles, markdown/code formatting, auto-scroll, quick prompts, and copy controls.',
        [
          'Render user vs. assistant turns with unmistakable visual contrast.',
          'Support Enter-to-send and Shift+Enter for multiline input.',
          'Expose copy-response and regenerate controls.',
        ]
      ),
      makeLesson(
        'w5-l6',
        'Streaming Responses and User Experience',
        '36 min',
        'Consume SSE/streamed chunks via `ReadableStream` to display tokens live with typing indicators.',
        [
          'Buffer partial chunks safely before updating message text.',
          'Show immediate feedback on first byte and graceful retry on dropped streams.',
          'Respect `prefers-reduced-motion` on subtle animations.',
        ]
      ),
    ],
    practicalWork: [
      'Create a responsive AI chatbot.',
      'Connect React to the FastAPI backend.',
      'Implement chat history and loading states.',
    ],
    deliverable: 'Complete full-stack AI chatbot.',
    assignment: {
      week: 5,
      title: 'Build a Full-Stack AI Chatbot',
      assignmentType: 'fullstack',
      rubricLabel: 'Full-Stack Rubric',
      summary:
        'Combine a responsive React chat frontend with your FastAPI backend, persisting chat history with crisp loading and error UX.',
      tasks: [
        'Create a React frontend.',
        'Build a responsive chatbot interface.',
        'Connect the frontend to the FastAPI backend.',
        'Implement chat history.',
        'Add loading and error states.',
        'Display AI-generated responses.',
      ],
      submissionRequirements: [
        'Working application.',
        'GitHub repository.',
        'Frontend and backend source code.',
        'Demonstration video.',
      ],
      maxMarks: 100,
    },
  },
  {
    week: 6,
    title: 'Advanced Prompt Engineering and Structured Outputs',
    moduleLabel: 'Module 6',
    stageLabel: 'Full-Stack & Advanced AI',
    estimatedHours: '8–10 hrs',
    milestoneId: 'milestone-w6',
    objectives: [
      'Author versioned system instructions, context-aware prompts, and few-shot templates.',
      'Extract validated JSON outputs using Pydantic schemas and retry guards.',
      'Implement function calling / tool integration cleanly.',
    ],
    lessons: [
      makeLesson('w6-l1', 'Prompt Engineering for Applications', '32 min', 'Treat prompts as engineered software artifacts with version control and regression tests.', ['Separate intent, rules, context, and output schema into clear sections.', 'Measure quality on real edge-case fixtures before deploying edits.']),
      makeLesson('w6-l2', 'System and User Instructions', '30 min', 'Establish role boundaries, tone, refusal policies, and delimiter hygiene.', ['Never splice untrusted user input directly into system prompts.', 'State explicit fallback behavior when evidence is insufficient.']),
      makeLesson('w6-l3', 'Context-Aware Prompting', '30 min', 'Inject user metadata, session summaries, and domain glossaries without blowing up token budgets.', ['Trim stale turns cleanly while retaining structured facts.', 'Rank context snippets by relevance rather than dumping whole files.']),
      makeLesson('w6-l4', 'Few-Shot Prompting', '32 min', 'Guide tricky classification, tone, and extraction tasks using concise input/output pairs.', ['Pick 2–4 diverse examples covering boundary cases.', 'Verify examples mirror the exact target JSON schema.']),
      makeLesson('w6-l5', 'Structured JSON Outputs', '38 min', 'Use native JSON mode / structured outputs and validate every field server-side with Pydantic.', ['Specify enums, required keys, and nullable fallbacks.', 'Log and repair rare schema mismatches gracefully.'], 'Pydantic Extraction Schema', `class LeadExtraction(BaseModel):
    full_name: str
    service: Literal["AI Solutions", "Website Development"]
    budget_inr: int | None = None
    urgency: Literal["low", "medium", "high"]`),
      makeLesson('w6-l6', 'Function Calling and Tool Integration', '40 min', 'Let models request typed external actions (lookup, calculate, search) safely through server validation.', ['Whitelist allowed tool names and validate every argument strictly.', 'Require confirmation before executing destructive or financial actions.']),
    ],
    practicalWork: [
      'Develop an AI information extraction system.',
      'Generate structured JSON responses.',
      'Validate model outputs using Pydantic.',
      'Integrate an external tool through function calling.',
    ],
    deliverable: 'AI-powered structured information extraction application.',
    assignment: {
      week: 6,
      title: 'Develop an AI Information Extraction System',
      assignmentType: 'prompt_engineering',
      rubricLabel: 'Prompt Engineering Rubric',
      summary:
        'Design reusable role-based prompts, extract schema-validated JSON via Pydantic, and integrate at least one safe function-calling tool.',
      tasks: [
        'Design structured system instructions.',
        'Implement role-based prompts.',
        'Create reusable prompt templates.',
        'Generate structured JSON responses.',
        'Validate outputs using Pydantic.',
        'Implement error handling for invalid outputs.',
        'Demonstrate function calling or tool integration.',
      ],
      submissionRequirements: [
        'Working application.',
        'Prompt documentation.',
        'Sample input and output.',
        'Source code.',
      ],
      maxMarks: 100,
    },
  },
  {
    week: 7,
    title: 'RAG and Vector Databases: Foundations',
    moduleLabel: 'Module 7 – Part 1',
    stageLabel: 'Full-Stack & Advanced AI',
    estimatedHours: '8–10 hrs',
    objectives: [
      'Understand why Retrieval-Augmented Generation beats raw prompting for private data.',
      'Chunk documents cleanly, compute embeddings, and index them in a vector database.',
      'Build a working semantic document search engine.',
    ],
    lessons: [
      makeLesson('w7-l1', 'Introduction to Retrieval-Augmented Generation', '30 min', 'Ground LLMs on live proprietary documents without expensive fine-tuning.', ['Separate ingestion (offline/async) from query-time retrieval.', 'Keep source IDs attached to every retrieved passage.']),
      makeLesson('w7-l2', 'Understanding Embeddings', '34 min', 'Turn sentences into dense vectors where semantic proximity maps to cosine similarity.', ['Use the same embedding model for indexing and querying.', 'Normalize vectors when computing dot-product similarity.']),
      makeLesson('w7-l3', 'Semantic Search', '32 min', 'Compare keyword search (BM25) against dense vector search and inspect top-K results.', ['Catch synonyms and paraphrasing effortlessly with vectors.', 'Inspect similarity thresholds to filter unrelated hits.']),
      makeLesson('w7-l4', 'Document Processing and Chunking', '38 min', 'Clean PDF/HTML artifacts and apply heading-aware overlapping chunk windows.', ['Target 300–600 tokens per chunk with 10–15% overlap.', 'Attach filename, page number, and section heading metadata.']),
      makeLesson('w7-l5', 'Introduction to Vector Databases', '36 min', 'Explore FAISS, Chroma, pgvector, and managed vector stores across scale and ops trade-offs.', ['Persist index files cleanly and version embeddings per schema.', 'Use metadata filters for multi-tenant document isolation.']),
    ],
    practicalWork: [
      'Process PDF and text documents.',
      'Generate embeddings.',
      'Store document vectors.',
      'Implement semantic similarity search.',
    ],
    deliverable: 'Document ingestion and semantic search system.',
    assignment: {
      week: 7,
      title: 'Build a Semantic Document Search System',
      assignmentType: 'semantic_search',
      rubricLabel: 'Vector Search Rubric',
      summary:
        'Ingest sample documents, chunk and embed them into FAISS/Chroma, and deliver ranked semantic search results with metadata.',
      tasks: [
        'Collect a small set of sample documents.',
        'Extract document content.',
        'Implement text chunking.',
        'Generate embeddings.',
        'Store vectors in FAISS, Chroma or another suitable vector store.',
        'Implement semantic search.',
        'Display the most relevant retrieved documents.',
      ],
      submissionRequirements: [
        'Working semantic search application.',
        'Source code.',
        'Search result examples.',
        'Technical report.',
      ],
      maxMarks: 100,
    },
  },
  {
    week: 8,
    title: 'Advanced RAG Application Development',
    moduleLabel: 'Module 7 – Part 2',
    stageLabel: 'Full-Stack & Advanced AI',
    estimatedHours: '8–10 hrs',
    milestoneId: 'milestone-w8',
    objectives: [
      'Assemble full RAG pipelines with hybrid retrieval, metadata filtering, and citations.',
      'Evaluate retrieval recall, faithfulness, and answer relevance systematically.',
      'Deliver the functional RAG-based PDF AI assistant project milestone.',
    ],
    lessons: [
      makeLesson('w8-l1', 'Building a Retrieval Pipeline', '35 min', 'Chain query rewriting, vector search, deduplication, and top-K context assembly.', ['Rewrite ambiguous follow-up questions using short chat history.', 'Cap assembled context tokens cleanly to avoid truncation.']),
      makeLesson('w8-l2', 'Integrating Retrieved Context with LLMs', '34 min', 'Craft grounded prompts instructing models to answer strictly from citations and abstain cleanly.', ['Render clickable source pills displaying document + page number.', 'Return safe fallback replies when evidence is absent.']),
      makeLesson('w8-l3', 'Vector Database Integration', '36 min', 'Connect document upload APIs, background indexing, updates, and deletions to vector stores.', ['Delete stale chunks when a document is re-uploaded or removed.', 'Enforce per-user/tenant namespace isolation on every query.']),
      makeLesson('w8-l4', 'Hybrid Search and Metadata Filtering', '38 min', 'Fuse semantic vectors with exact keyword/SKU matches and filter by category, owner, or date.', ['Combine BM25 + cosine similarity via reciprocal rank fusion (RRF).', 'Re-rank top 15–20 candidates down to the best 4–5 snippets.']),
      makeLesson('w8-l5', 'RAG Evaluation and Retrieval Optimization', '36 min', 'Score context precision, answer faithfulness, and latency on a curated golden QA test set.', ['Debug wrong answers by checking retrieval first before tweaking prompts.', 'Track chunk-hit rate and abstention accuracy after every change.']),
    ],
    practicalWork: [
      'Build an AI document assistant.',
      'Implement question answering over PDFs.',
      'Display source references.',
      'Evaluate retrieval quality and response accuracy.',
    ],
    deliverable: 'Functional RAG-based PDF AI assistant.',
    assignment: {
      week: 8,
      title: 'Build an AI-Powered PDF Assistant',
      assignmentType: 'rag',
      rubricLabel: 'RAG System Rubric',
      summary:
        'Build an end-to-end PDF Q&A assistant using embeddings, grounded LLM answers, visible source references, and retrieval evaluation metrics.',
      tasks: [
        'Implement PDF document ingestion.',
        'Extract and preprocess text.',
        'Generate document embeddings.',
        'Store and retrieve relevant information.',
        'Connect retrieved context with an LLM.',
        'Generate answers based on uploaded documents.',
        'Display supporting source references.',
        'Evaluate answer relevance and retrieval quality.',
      ],
      submissionRequirements: [
        'Functional RAG application.',
        'Source code.',
        'GitHub repository.',
        'Evaluation report.',
        'Demonstration video.',
      ],
      maxMarks: 100,
    },
  },
  {
    week: 9,
    title: 'Intelligent AI Applications and Real-World Integration',
    moduleLabel: 'Module 8',
    stageLabel: 'Business Apps, Security & Deployment',
    estimatedHours: '8–10 hrs',
    milestoneId: 'milestone-w9',
    objectives: [
      'Apply document, research, recommendation, analytics, vision, audio, and automation patterns.',
      'Translate a real business bottleneck into a functional AI prototype.',
      'Demonstrate measurable business workflow impact and value.',
    ],
    lessons: [
      makeLesson('w9-l1', 'AI Document Processing Systems', '30 min', 'Automate invoice parsing, resume screening, and policy extraction with human review queues.', ['Combine OCR/text extraction with strict Pydantic JSON outputs.', 'Flag low-confidence fields for manual verification.']),
      makeLesson('w9-l2', 'AI Research and Knowledge Management', '30 min', 'Build internal wiki synthesis, citation-linked briefs, and topic clustering workflows.', ['Ground every brief in verifiable source links.', 'Allow teams to bookmark and curate verified answers.']),
      makeLesson('w9-l3', 'Recommendation Applications', '32 min', 'Match products, lessons, or leads using embedding similarity + business filters.', ['Blend semantic affinity with popularity, stock, and eligibility rules.', 'Handle cold-start items gracefully.']),
      makeLesson('w9-l4', 'AI-Powered Data Analysis', '32 min', 'Summarize CSV/SQL metrics safely without giving LLMs unrestricted write queries.', ['Run read-only parameterized queries or pre-aggregated stats.', 'Explain charts and anomalies concisely in plain English.']),
      makeLesson('w9-l5', 'Image and Vision Integration', '32 min', 'Accept image uploads safely and extract visual descriptions, labels, or receipt fields.', ['Validate MIME type and file size strictly before forwarding to vision APIs.', 'Resize large images client/server side to reduce latency and token cost.']),
      makeLesson('w9-l6', 'Speech and Audio Applications', '30 min', 'Wire speech-to-text transcription and TTS voice responses into support and accessibility tools.', ['Show editable transcripts so users can fix domain jargon.', 'Support mobile permissions and clear recording states.']),
      makeLesson('w9-l7', 'AI-Powered Business Automation', '34 min', 'Connect webhooks, CRMs, email alerts, and AI triage into reliable self-running workflows.', ['Use idempotency keys and retry queues on external triggers.', 'Keep human sign-off before irreversible customer communications.']),
    ],
    practicalWork: [
      'Develop a small business-oriented AI application.',
      'Integrate an appropriate AI capability.',
      'Present the application workflow and use case.',
    ],
    deliverable: 'Working prototype of an AI-powered business application.',
    assignment: {
      week: 9,
      title: 'Develop an AI-Powered Business Solution',
      assignmentType: 'business_app',
      rubricLabel: 'Business App Rubric',
      summary:
        'Pick one business solution (Support Assistant, Report Generator, Document Processor, Research Assistant, or Recommender) and build a working prototype.',
      tasks: [
        'Identify a business problem.',
        'Design the solution.',
        'Select appropriate AI capabilities.',
        'Implement the application.',
        'Integrate a backend and data source.',
        'Test the application’s functionality.',
        'Present the business value.',
      ],
      submissionRequirements: [
        'Functional prototype.',
        'Business problem statement.',
        'Architecture diagram.',
        'Source code.',
        'Project presentation.',
      ],
      maxMarks: 100,
    },
  },
  {
    week: 10,
    title: 'AI Application Testing, Security and Reliability',
    moduleLabel: 'Module 9 – Part 1',
    stageLabel: 'Business Apps, Security & Deployment',
    estimatedHours: '8–10 hrs',
    objectives: [
      'Write unit tests, integration tests, and automated LLM evaluation checks.',
      'Defend against prompt injection, data exfiltration, and PII leakage.',
      'Audit API keys, input validation, rate limits, and error recovery.',
    ],
    lessons: [
      makeLesson('w10-l1', 'Software Testing Fundamentals', '28 min', 'Design balanced test pyramids covering pure logic, API contracts, and user flows.', ['Mock external LLM APIs in unit tests so suites stay deterministic and free.', 'Test empty, malformed, oversized, and unauthorized inputs.']),
      makeLesson('w10-l2', 'Unit and Integration Testing', '34 min', 'Test FastAPI endpoints, Pydantic validators, auth cookies, and database persistence end-to-end.', ['Use isolated temporary SQLite databases for test runs.', 'Assert status codes, schemas, and side effects rigorously.']),
      makeLesson('w10-l3', 'Evaluating LLM Responses', '34 min', 'Build repeatable rubric-based and LLM-as-judge evaluations for accuracy and tone.', ['Track pass rate across a frozen regression suite before every prompt change.', 'Measure grounding faithfulness and latency together.']),
      makeLesson('w10-l4', 'Prompt Injection and AI Security', '38 min', 'Recognize direct and indirect prompt injections (OWASP LLM Top 10) and harden tool boundaries.', ['Never let model output execute raw SQL, shell commands, or arbitrary redirects.', 'Delimit untrusted retrieved documents clearly from system rules.']),
      makeLesson('w10-l5', 'Data Privacy and Secure API Management', '34 min', 'Mask PII, configure least-privilege secrets, enforce rate limits, and document retention rules.', ['Redact emails/phones/secrets from diagnostic logs.', 'Confirm vendor zero-training API policies for sensitive business data.']),
    ],
    practicalWork: [
      'Test AI application endpoints.',
      'Evaluate response quality.',
      'Identify security vulnerabilities.',
      'Implement validation and error handling.',
    ],
    deliverable: 'Tested and security-reviewed AI application.',
    assignment: {
      week: 10,
      title: 'Perform an AI Application Security and Reliability Audit',
      assignmentType: 'security',
      rubricLabel: 'Security & Testing Rubric',
      summary:
        'Write tests, probe for prompt injection and invalid inputs, review secret management, and submit a comprehensive audit report.',
      tasks: [
        'Write unit tests.',
        'Perform API integration testing.',
        'Evaluate AI-generated responses.',
        'Test invalid user inputs.',
        'Identify potential prompt injection vulnerabilities.',
        'Review API key management.',
        'Implement appropriate input validation.',
        'Prepare a security and testing report.',
      ],
      submissionRequirements: [
        'Test cases.',
        'Test execution results.',
        'Security audit report.',
        'Updated source code.',
      ],
      maxMarks: 100,
    },
  },
  {
    week: 11,
    title: 'Deployment, Cloud Infrastructure and Capstone Development',
    moduleLabel: 'Module 9 – Part 2 & Module 10 – Part 1',
    stageLabel: 'Business Apps, Security & Deployment',
    estimatedHours: '8–10 hrs',
    objectives: [
      'Containerize AI web apps cleanly using Docker and multi-stage builds.',
      'Deploy frontends, backends, and databases with HTTPS, secrets, logging, and health checks.',
      'Finalize and propose your Week 12 capstone problem and architecture.',
    ],
    lessons: [
      makeLesson('w11-l1', 'Docker and Containerization', '38 min', 'Author lean Dockerfiles, `.dockerignore`, multi-stage builds, and compose stacks.', ['Never copy `.env` or `.git` into production container images.', 'Run containers as non-root users with pinned base tags.']),
      makeLesson('w11-l2', 'Cloud Deployment', '36 min', 'Deploy FastAPI + React + persistent DB to Render, Railway, Fly.io, Vercel, or AWS/GCP.', ['Configure managed environment secrets, CORS domains, and HTTPS.', 'Expose `/health` endpoints for uptime and rolling restarts.']),
      makeLesson('w11-l3', 'Monitoring and Logging', '32 min', 'Track structured JSON logs, latency percentiles, 5xx spikes, and LLM token spend alerts.', ['Attach request IDs across frontend/backend calls.', 'Set daily API spend caps to prevent runaway bills.']),
      makeLesson('w11-l4', 'Identifying a Real-World Capstone Problem', '28 min', 'Scope an achievable, high-impact end-to-end AI application solving a real user problem.', ['Define measurable success criteria and clear MVP boundaries.', 'Avoid bloated scope—ship one polished end-to-end workflow.']),
      makeLesson('w11-l5', 'Designing the Application Architecture', '34 min', 'Map data model, API contracts, AI pipeline, security controls, and deployment topology.', ['Document failure modes and fallback behavior ahead of coding.', 'Break implementation into daily milestones for Week 12.']),
    ],
    practicalWork: [
      'Containerize an AI application.',
      'Deploy it to an appropriate hosting platform.',
      'Prepare the final capstone architecture.',
      'Begin final project implementation.',
    ],
    deliverable: 'Deployed application prototype and approved capstone proposal.',
    assignment: {
      week: 11,
      title: 'Deploy an AI-Powered Application',
      assignmentType: 'deployment',
      rubricLabel: 'Deployment Rubric',
      summary:
        'Containerize and deploy a full-stack AI app with environment secrets, database connectivity, live URL verification, and deployment docs.',
      tasks: [
        'Prepare the application for deployment.',
        'Create a Docker configuration.',
        'Configure environment variables.',
        'Deploy the frontend and backend.',
        'Configure database connectivity.',
        'Test the deployed application.',
        'Prepare deployment documentation.',
        'Provide a working application URL.',
      ],
      submissionRequirements: [
        'Deployed application URL.',
        'GitHub repository.',
        'Docker configuration.',
        'Deployment documentation.',
        'Testing evidence.',
      ],
      maxMarks: 100,
    },
  },
  {
    week: 12,
    title: 'Final Capstone, Evaluation and Certification',
    moduleLabel: 'Module 10 – Part 2',
    stageLabel: 'Capstone & Final Examination',
    estimatedHours: '9–10 hrs',
    milestoneId: 'milestone-w12',
    objectives: [
      'Integrate frontend, backend, AI models, and database into one deployed capstone app.',
      'Complete final testing, documentation, presentation, and instructor capstone approval.',
      'Pass the Final Examination (>= 70%) to qualify for official MaVionix India Private Limited certification.',
    ],
    lessons: [
      makeLesson('w12-l1', 'Frontend and Backend Integration', '30 min', 'Eliminate edge-case bugs across auth, state sync, CORS, loading states, and responsive breakpoints.', ['Audit every interactive control on desktop and mobile.', 'Verify zero console errors or unhandled promise rejections.']),
      makeLesson('w12-l2', 'AI Model and Database Integration', '30 min', 'Polish prompt grounding, transaction safety, schema integrity, and clean failure recovery.', ['Test provider timeouts and rate-limit fallbacks live.', 'Back up seed fixtures and verify fresh-DB boot works.']),
      makeLesson('w12-l3', 'Application Testing and Optimization', '30 min', 'Tune bundle sizes, API latency, caching, accessibility, and OWASP security checks.', ['Compress images, lazy-load heavy views, and check Core Web Vitals.', 'Run final unit/integration tests cleanly.']),
      makeLesson('w12-l4', 'Project Documentation', '28 min', 'Produce an executive README, architecture diagram, API docs, setup steps, and evaluation report.', ['Include realistic sample screenshots and environment setup checklist.', 'Explain trade-offs, known limits, and next steps clearly.']),
      makeLesson('w12-l5', 'Final Demonstration and Presentation', '28 min', 'Deliver a concise, crisp demo highlighting the user problem, architecture, live flow, and impact.', ['Walk through one real happy path plus one handled error case.', 'Keep slides focused on outcomes and technical rigor.']),
    ],
    practicalWork: [
      'Complete the capstone application.',
      'Perform final testing.',
      'Submit source code and documentation.',
      'Present the deployed application.',
      'Complete the final examination.',
    ],
    deliverable: 'Final deployed AI-powered application, GitHub repository, project documentation and presentation.',
    assignment: {
      week: 12,
      title: 'Develop and Present a Complete AI-Powered Application (Capstone)',
      assignmentType: 'capstone',
      rubricLabel: 'Capstone Rubric',
      summary:
        'Independently build, deploy, document, and present a production-ready AI application integrating everything learned across Weeks 1–12. Requires instructor approval for certification.',
      tasks: [
        'Complete project abstract, problem statement, and technical requirements.',
        'Deliver clean system architecture, frontend, backend, AI integration, and database.',
        'Attach testing & evaluation report, live deployment URL, and GitHub repository.',
        'Prepare full project documentation and final presentation / demo video.',
      ],
      submissionRequirements: [
        'Project abstract & problem statement.',
        'Technical requirements & system architecture.',
        'Frontend & backend source code + GitHub repository.',
        'AI integration & database implementation.',
        'Testing and evaluation report.',
        'Deployment URL, documentation & final presentation/demo video.',
      ],
      maxMarks: 100,
      isCapstone: true,
    },
  },
];

export const PROJECT_MILESTONES: ProjectMilestone[] = [
  { id: 'milestone-w3', title: 'Python AI Assistant', week: 3, description: 'Env-secured Python assistant calling a live LLM API with error handling.' },
  { id: 'milestone-w5', title: 'Full-Stack AI Chatbot', week: 5, description: 'Responsive React chat UI connected to FastAPI backend with persisted history.' },
  { id: 'milestone-w6', title: 'Structured AI Information Extractor', week: 6, description: 'Pydantic-validated JSON extraction app with function calling.' },
  { id: 'milestone-w8', title: 'RAG-Based PDF Assistant', week: 8, description: 'Document ingestion, embeddings, vector retrieval, citations, and eval report.' },
  { id: 'milestone-w9', title: 'AI Business Application', week: 9, description: 'Real-world business prototype demonstrating workflow automation and value.' },
  { id: 'milestone-w12', title: 'Final AI Application Capstone', week: 12, description: 'Complete deployed end-to-end AI application approved by instructor.' },
];

export const AI_COURSES: AICourse[] = [
  {
    id: 'genai-prompt-foundations',
    title: 'AI-Powered Application Development',
    provider: 'MaVionix India Private Limited',
    category: '12-Week Flagship Program',
    level: 'Advanced',
    format: 'Self-reading & Project-based (No Video Lectures)',
    duration: '12 Weeks',
    weeklyCommitment: '8–10 hours / week',
    totalHours: '96–120 hours',
    rating: 4.9,
    students: '1,240',
    instructor: 'MaVionix India Private Limited AI Faculty',
    description:
      'Advanced, self-reading, project-based 12-week engineering programme with zero video lectures: 6 graded major projects, 12 weekly quizzes (20 MCQs + 5 numerical each = 300 questions), and 3 formal 180-minute proctored examinations after Weeks 4, 8, and 12.',
    coverImage:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1000&h=625&fit=crop&q=85',
    tags: ['Self-Reading', 'Python', 'FastAPI', 'React', 'RAG', 'Security', 'Docker'],
    passingScore: 70,
    totalModules: 10,
    totalWeeks: 12,
    recommendedAllocation: [
      { label: 'Technical self-reading modules', hours: '3 hrs' },
      { label: 'Coding labs & documentation review', hours: '3 hrs' },
      { label: 'Major project implementation (P1–P6)', hours: '2–3 hrs' },
      { label: 'Weekly quiz & revision', hours: '1 hr' },
    ],
    evaluationWeights: [
      { key: 'quizzes', label: 'Weekly Quizzes (12 × 25 Qs)', weight: 30 },
      { key: 'projects', label: 'Six Major Graded Projects (P1–P6)', weight: 50 },
      { key: 'exams', label: 'Three Formal Proctored Exams (180m each)', weight: 20 },
    ],
    milestones: PROJECT_MILESTONES,
    weeks: WEEKS_DATA,
    modules: WEEKS_DATA.map((w) => ({
      id: `week-${w.week}`,
      title: `Week ${w.week}: ${w.title}`,
      lessons: w.lessons,
    })),
  },
];

export const FLAGSHIP_COURSE: AICourse = AI_COURSES[0];

export function getAllCourseLessons(course: AICourse): CourseLesson[] {
  if (course.weeks?.length) {
    return course.weeks.flatMap((w) => w.lessons);
  }
  return course.modules.flatMap((m) => m.lessons);
}

export function getTotalLessonCount(course: AICourse): number {
  return getAllCourseLessons(course).length;
}
