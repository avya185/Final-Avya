import type { LessonTextbookChapter } from './lessonChaptersTypes';

export const CHAPTERS_W1_4: LessonTextbookChapter[] = [
  // ---------- WEEK 1: FOUNDATIONS ----------
  {
    lessonId: 'w1-l1',
    prerequisites: ['Basic web/software literacy', 'Familiarity with APIs and JSON conceptually'],
    introduction:
      'AI-powered applications differ from simple chat wrappers by embedding foundation models inside deterministic software loops: authentication, validation, storage, observability, and clear user outcomes.',
    deepDive: [
      'A production AI product starts with a bounded task where language understanding, synthesis, or classification removes measurable human effort. Instead of shipping an open-ended text box, strong engineers identify exact inputs, allowed outputs, failure states, and downstream actions.',
      'Think in three cooperating planes: the Control Plane (auth, billing, quotas, audit logs), the Data Plane (documents, relational state, vector indexes), and the Inference Plane (LLM APIs, embeddings, rerankers, fallback providers).',
      'Always compare automation ROI against deterministic alternatives. If a regex, SQL query, or decision table solves a step at 100% accuracy and $0.00001/call, keep that step out of the LLM.',
    ],
    architectureNote: 'User UI -> API Gateway (Auth + Rate Limit) -> Orchestrator -> [Deterministic Logic | LLM API | Database] -> Validated Response + Telemetry.',
    mathFormula: {
      title: 'Feature Leverage Score',
      expression: 'NetValue = (Frequency * TimeSaved_min * CostPerMin) - (API_Cost + ReviewCost)',
      explanation: 'Prioritize AI features where errors are cheap to verify and task frequency is high.',
    },
    useCase: 'Customer support triage bot that categorizes tickets into billing/bugs/sales, drafts suggested replies for agent approval, and records SLA metadata in Postgres.',
    commonFailures: [
      'Shipping a raw LLM prompt straight to end users with no schema validation or fallback message.',
      'Ignoring latency budgets when chaining 3–5 sequential model calls inside one HTTP request.',
      'No baseline metric to prove the AI version actually outperforms a simple rules-based flow.',
    ],
    bestPractices: [
      'Define measurable success criteria (accuracy, P95 latency, cost per task) before writing prompts.',
      'Keep user approval gates on irreversible actions (refunds, deletions, emails, DB writes).',
      'Log prompt version, model ID, latency, and token usage for every inference call.',
    ],
    exercise: 'Pick one manual workflow at a school, clinic, or small business. Sketch the Control, Data, and Inference planes and write 3 explicit non-AI safeguards.',
    references: [
      { label: 'Twelve-Factor App', url: 'https://12factor.net/' },
      { label: 'Google ML Systems Design', url: 'https://developers.google.com/machine-learning/guides/rules-of-ml' },
    ],
    projectLink: 'Project 1 (Weeks 1–2): AI Application Architecture & Python Prototype.',
  },
  {
    lessonId: 'w1-l2',
    prerequisites: ['Basic programming logic (if/else, functions)'],
    introduction:
      'Traditional software maps inputs to outputs using explicit deterministic rules written by humans. Intelligent applications blend deterministic guardrails with probabilistic models that generalize across ambiguous inputs.',
    deepDive: [
      'Deterministic code shines at exactness: password hashing, role-based access control (RBAC), invoice arithmetic, database transactions, and state-machine transitions. These must return the exact same output every run.',
      'Probabilistic components excel at messy natural language, OCR artifacts, semantic search, summarization, and intent extraction — yet their outputs can vary across temperatures or model updates.',
      'The engineering sweet spot is the "Deterministic Sandwich": strict input validation -> bounded LLM reasoning -> strict output verification before any state change occurs.',
    ],
    architectureNote: 'Input Validation (Deterministic) -> Model Inference (Probabilistic) -> Schema / Policy Gate (Deterministic) -> Commit to DB.',
    useCase: 'Expense reimbursement app: LLM extracts vendor, date, and line items from receipt text, while Python Decimal arithmetic verifies totals, tax percentages, and policy caps.',
    commonFailures: [
      'Asking an LLM to calculate taxes, balances, or auth permissions instead of executing code.',
      'Writing exact-string assertions against probabilistic prose outputs in unit tests.',
    ],
    bestPractices: [
      'Keep arithmetic, authorization, and state transitions strictly in typed application code.',
      'Pin model versions and use low temperature (0–0.2) for repeatable structured tasks.',
    ],
    exercise: 'Classify 10 features of an e-commerce platform as Deterministic, Probabilistic (AI), or Hybrid, justifying each choice in one sentence.',
    references: [
      { label: 'OpenAI Engineering Best Practices', url: 'https://platform.openai.com/docs/guides/production-best-practices' },
    ],
    projectLink: 'Project 1: Include a responsibility matrix separating deterministic code from LLM logic.',
  },
  {
    lessonId: 'w1-l3',
    prerequisites: ['w1-l1', 'w1-l2'],
    introduction:
      'Choosing the right intelligence tier prevents massive over-engineering. Not every problem needs a frontier reasoning LLM; classical ML or heuristics often beat generative models on speed, cost, and interpretability.',
    deepDive: [
      'Artificial Intelligence is the umbrella covering symbolic rules, search, ML, and neural systems. Machine Learning learns statistical mappings from labeled/unlabeled tabular or feature data (e.g., XGBoost for churn prediction).',
      'Deep Learning stacks multi-layer neural networks to discover representations from raw pixels, audio waveforms, and token sequences without manual feature engineering.',
      'Generative AI (especially Transformer-based LLMs and diffusion models) models conditional distributions P(next_token | context) to synthesize new structured text, code, or media.',
    ],
    architectureNote: 'Rules/SQL -> Classical ML (tabular prediction) -> Small Embeddings/Classifiers -> Frontier LLM (complex reasoning & synthesis).',
    mathFormula: {
      title: 'Autoregressive Factorization',
      expression: 'P(x_1, ..., x_T) = prod_{t=1}^{T} P(x_t | x_1, ..., x_{t-1})',
      explanation: 'LLMs predict one token probability distribution at a time conditioned on all preceding tokens.',
    },
    useCase: 'Fraud detection combines deterministic velocity rules, an XGBoost tabular risk score, and an LLM only to draft analyst investigation summaries for flagged accounts.',
    commonFailures: [
      'Using a 100B+ parameter LLM for binary tabular classification with millions of rows.',
      'Confusing fine-tuning (behavior/style adaptation) with RAG (injecting fresh factual knowledge).',
    ],
    bestPractices: [
      'Escalate complexity only when simpler baselines fail to hit target evaluation metrics.',
      'Use embeddings + vector lookup for retrieval, classifiers for routing, and LLMs for synthesis.',
    ],
    exercise: 'Write a decision table mapping 5 concrete problems (spam score, churn forecast, PDF Q&A, invoice OCR, email drafting) to the cheapest viable AI tier.',
    references: [
      { label: 'Google Machine Learning Glossary', url: 'https://developers.google.com/machine-learning/glossary' },
    ],
    projectLink: 'Project 1: Justify your selected model family inside the architecture specification.',
  },
  {
    lessonId: 'w1-l4',
    prerequisites: ['w1-l3'],
    introduction:
      'Effective AI engineers understand tokens, context windows, attention complexity, temperature, and hallucinations from first principles rather than treating LLMs as magical black boxes.',
    deepDive: [
      'Text is split into subword tokens (~4 characters in English; non-English scripts often take more tokens per word). Pricing, rate limits, and context budgets are all measured in tokens, not characters.',
      'Self-attention allows every token to attend to every prior token in the window. Long contexts increase both time-to-first-token (TTFT) and memory cost, and models can suffer "lost-in-the-middle" recall drops when critical facts sit deep inside noisy text.',
      'Sampling controls creativity: temperature=0 favors deterministic greedy output; higher temperatures flatten logits. Top-p (nucleus sampling) caps sampling to the smallest probability mass summing to p.',
    ],
    architectureNote: 'Raw Text -> Tokenizer (IDs) -> Token Embeddings + Positional Encoding -> Transformer Attention Blocks -> Softmax Logits -> Sampling -> Text.',
    mathFormula: {
      title: 'Scaled Dot-Product Attention',
      expression: 'Attention(Q, K, V) = softmax((Q * K^T) / sqrt(d_k)) * V',
      explanation: 'Query-key dot products measure token relevance; scaling by sqrt(d_k) keeps softmax gradients stable.',
    },
    useCase: 'Budgeting a legal PDF summarizer by chunking 100-page contracts into 600-token windows instead of blindly passing 120k tokens on every follow-up question.',
    commonFailures: [
      'Assuming 1 word = 1 token when estimating API bills for multilingual Indian or code payloads.',
      'Expecting the model to refuse unknown facts automatically without grounding or instructions.',
    ],
    bestPractices: [
      'Measure actual prompt + output tokens using provider tokenizer tools before launch.',
      'Set explicit max_output_tokens and request timeouts on every completion call.',
    ],
    exercise: 'Estimate the monthly API cost of 50,000 support turns averaging 900 input tokens and 220 output tokens at two realistic per-million-token pricing tiers.',
    references: [
      { label: 'Attention Is All You Need (Paper)', url: 'https://arxiv.org/abs/1706.03762' },
      { label: 'OpenAI Tokenizer Guide', url: 'https://platform.openai.com/tokenizer' },
    ],
    projectLink: 'Project 1: Include a token and monthly cost estimate table.',
  },
  {
    lessonId: 'w1-l5',
    prerequisites: ['w1-l4'],
    introduction:
      'Clean API boundaries decouple your product from any single AI vendor, protect secret keys exclusively on the server, and make retries, caching, and audits straightforward.',
    deepDive: [
      'Never call OpenAI, Gemini, or Groq directly from browser JavaScript — any key shipped to the client can be extracted in seconds via DevTools and abused.',
      'Place an adapter service inside your backend that exposes a stable internal interface (e.g., generateText(system, messages, schema)). Vendor SDK quirks, retries, and fallback chains live behind that adapter.',
      'Design explicit error envelopes (status code, safe message, retryable flag, request_id) so the frontend gracefully displays retries or offline fallbacks instead of crashing.',
    ],
    architectureNote: 'Browser (No Secrets) -> HTTPS -> Backend API -> LLM Adapter (Timeout + Retry + Fallback) -> SQLite/Postgres Logs.',
    useCase: 'Switching seamlessly from a primary LLM to a fast secondary provider when HTTP 429 rate limits or upstream timeouts strike during peak traffic.',
    commonFailures: [
      'Embedding vendor API keys inside Vite/React environment variables (VITE_*).',
      'Missing timeouts so hung upstream sockets exhaust backend worker threads.',
    ],
    bestPractices: [
      'Keep all secrets server-side and enforce request size caps + rate limiting per IP/user.',
      'Track request_id across frontend, backend logs, and upstream provider diagnostics.',
    ],
    exercise: 'Draw a sequence diagram for a user chat turn covering: happy path, validation 422, upstream 429 retry, and graceful fallback response.',
    references: [
      { label: 'MDN HTTP Status Codes', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status' },
    ],
    projectLink: 'Completes Week 1 Architecture Deliverable & seeds Project 1.',
  },

  // ---------- WEEK 2: PYTHON FOUNDATIONS ----------
  {
    lessonId: 'w2-l1',
    prerequisites: ['Python 3.10+ installed locally', 'VS Code or terminal familiarity'],
    introduction:
      'Reproducible Python environments prevent the classic "works on my laptop" failure across teammates, CI pipelines, and Docker containers.',
    deepDive: [
      'Isolate every project inside a virtual environment (python -m venv .venv) so package versions never collide with system libraries or sibling apps.',
      'Structure applications into clear packages: src/ for domain logic, tests/ for pytest specs, data/ for sample inputs (never secrets), and a pinned requirements.txt or pyproject.toml.',
      'Adopt PEP 8 naming conventions (snake_case functions, PascalCase classes, UPPER_SNAKE constants) and automatic formatting/linting via Ruff or Black.',
    ],
    architectureNote: 'project/ -> .venv/ (ignored) | src/ (app modules) | tests/ (pytest) | .env.example | requirements.txt | README.md.',
    useCase: 'Spinning up an identical Python AI microservice on Windows, macOS, and Linux Docker runners from a single pinned lockfile.',
    commonFailures: [
      'Installing dependencies globally into system Python without a venv.',
      'Committing __pycache__/, .venv/, or .env into Git history.',
    ],
    bestPractices: [
      'Pin direct dependencies and verify python --version inside README setup instructions.',
      'Use pathlib.Path instead of hardcoded backslash/slash string concatenation.',
    ],
    exercise: 'Initialize a fresh venv, create src/main.py and tests/test_main.py, pin dependencies, and write a clean .gitignore.',
    references: [
      { label: 'Python venv Docs', url: 'https://docs.python.org/3/library/venv.html' },
      { label: 'PEP 8 Style Guide', url: 'https://peps.python.org/pep-0008/' },
    ],
    projectLink: 'Project 1: Repository foundation for your Python prototype.',
  },
  {
    lessonId: 'w2-l2',
    prerequisites: ['w2-l1'],
    introduction:
      'Reliable AI data pipelines start with strict type discipline, clean control flow, and safe handling of missing or malformed user inputs.',
    deepDive: [
      'Python is dynamically typed at runtime, yet adding static type hints (str, int, float, Optional[str], dict[str, Any]) lets editors and mypy/pyright catch contract bugs before runtime.',
      'Distinguish None, empty strings, whitespace-only strings, and zero/false values explicitly — check `if value is None:` rather than ambiguous truthiness when `0` is valid.',
      'Prefer early returns (guard clauses) over deeply nested if/elif/else pyramids to keep input validation readable and bug-free.',
    ],
    architectureNote: 'Raw User String -> Strip/Normalize -> Guard Clauses (Type/Range/Empty) -> Branch Logic -> Typed Result.',
    useCase: 'CLI intake validator that sanitizes customer phone numbers, budget bounds, and email syntax before appending leads to a CRM JSON queue.',
    commonFailures: [
      'Using float instead of decimal.Decimal for INR/USD invoice calculations.',
      'Checking `if count:` and accidentally treating 0 as "missing".',
    ],
    bestPractices: [
      'Add explicit type annotations to every public function signature.',
      'Use `decimal.Decimal` for currency and `datetime.now(timezone.utc)` for timestamps.',
    ],
    exercise: 'Write a validated CLI parser that accepts name, email, budget, and priority, rejecting invalid rows with clear error messages while summarizing valid stats.',
    references: [
      { label: 'Python Typing Module', url: 'https://docs.python.org/3/library/typing.html' },
    ],
    projectLink: 'Project 1: Input validation layer.',
  },
  {
    lessonId: 'w2-l3',
    prerequisites: ['w2-l2'],
    introduction:
      'Choosing the right Python data structure turns sluggish scripts into fast, maintainable ingestion engines capable of processing thousands of documents cleanly.',
    deepDive: [
      'Use lists for ordered sequences, dicts for O(1) keyed lookups, sets for fast deduplication/membership tests, tuples for immutable records, and dataclasses for named structured schemas.',
      'List/dict comprehensions keep transforms concise, while generator expressions `(x for x in stream)` keep memory usage O(1) when scanning large log files or document corpora.',
      'Keep pure transformation functions free of global state and I/O side effects so they can be tested in milliseconds without mocking files or networks.',
    ],
    architectureNote: 'Raw Records (list[dict]) -> Dedupe (set) -> Normalize (pure fn) -> Group (defaultdict) -> Summary Stats (dict).',
    mathFormula: {
      title: 'Lookup Complexity Comparison',
      expression: 'list scan: O(N)  |  dict/set lookup: O(1) avg  |  Nested list dedupe: O(N^2) vs set dedupe: O(N)',
      explanation: 'Always index IDs and tags in sets/dicts when processing batch datasets.',
    },
    useCase: 'Deduplicating 20,000 scraped FAQ entries by normalized content hash and grouping counts by topic before embedding.',
    commonFailures: [
      'Using mutable default arguments such as `def append_item(x, buf=[]):`.',
      'Modifying a list while iterating directly over it (skips elements).',
    ],
    bestPractices: [
      'Use `@dataclass(frozen=True)` for immutable domain records.',
      'Default parameters to `None` and instantiate lists/dicts inside the function body.',
    ],
    exercise: 'Implement `summarize_tickets(records)` using pure functions, a set for unique customers, and a dict tallying status counts; verify with 3 edge-case unit assertions.',
    references: [
      { label: 'Python Data Structures', url: 'https://docs.python.org/3/tutorial/datastructures.html' },
      { label: 'Python dataclasses', url: 'https://docs.python.org/3/library/dataclasses.html' },
    ],
    projectLink: 'Completes Week 2 deliverable and Project 1 Python data engine.',
  },

  // ---------- WEEK 3: ADVANCED PYTHON & AI APIS ----------
  {
    lessonId: 'w3-l1',
    prerequisites: ['w2-l3'],
    introduction:
      'Object-Oriented Programming structures multi-component AI systems — encapsulating client sessions, retry state, memory stores, and configuration cleanly.',
    deepDive: [
      'Prefer composition over deep inheritance hierarchies: build a `RAGAssistant` that *has* an `LLMClient`, `Retriever`, and `SessionStore`, rather than inheriting 4 layers deep.',
      'Define lightweight protocols (`typing.Protocol`) or abstract base classes (`abc.ABC`) so you can swap `OpenAIClient`, `GeminiClient`, and `FakeTestClient` seamlessly in tests.',
      'Separate configuration dataclasses (`AppConfig`) from runtime clients so missing settings fail fast at boot time rather than mid-request.',
    ],
    architectureNote: 'AppConfig -> LLMProvider (Protocol) <- [GeminiClient | OpenAIClient | MockClient] -> AssistantService.',
    useCase: 'Swapping between live Gemini API calls in production and a zero-cost deterministic FakeLLMClient during CI test runs.',
    commonFailures: [
      'Building monolithic "God classes" mixing HTTP calls, SQL queries, prompt strings, and CLI printing.',
      'Sharing mutable conversation lists as class attributes across instances.',
    ],
    bestPractices: [
      'Inject dependencies via `__init__` for effortless unit testing.',
      'Keep methods focused on a single cohesive responsibility.',
    ],
    exercise: 'Refactor a procedural script into `Config`, `LLMClient` protocol, and `Assistant` class with an in-memory mock client test.',
    references: [
      { label: 'Python Classes & OOP', url: 'https://docs.python.org/3/tutorial/classes.html' },
      { label: 'typing.Protocol', url: 'https://docs.python.org/3/library/typing.html#typing.Protocol' },
    ],
    projectLink: 'Project 2: Modular LLM client wrapper architecture.',
  },
  {
    lessonId: 'w3-l2',
    prerequisites: ['w3-l1'],
    introduction:
      'Every AI application lives on file I/O, JSON serialization, and defensive exception handling — small mistakes here cause silent corruption or leaked secrets.',
    deepDive: [
      'Always use context managers (`with open(path, "r", encoding="utf-8") as f:`) so file descriptors close reliably even when exceptions fire.',
      'Catch specific exception classes (`json.JSONDecodeError`, `FileNotFoundError`, `TimeoutError`), attach clear context, and re-raise custom domain errors (`UpstreamAPIError`) instead of masking bugs with bare `except:`.',
      'When writing persistent JSON state, write to a temporary file first and replace atomically (`os.replace`) so power/crash interruptions never leave half-written JSON.',
    ],
    architectureNote: 'Input -> Safe Read (UTF-8) -> json.loads -> Schema Validate -> Transform -> Atomic Temp Write + Replace.',
    useCase: 'Saving chat session transcripts and batch extraction results safely to disk on Windows and Linux servers.',
    commonFailures: [
      'Omitting `encoding="utf-8"` and failing on Unicode symbols or Indian languages on Windows cp1252.',
      'Swallowing errors silently and returning `None`, causing confusing downstream `AttributeError`s.',
    ],
    bestPractices: [
      'Validate loaded JSON shape immediately before indexing nested keys.',
      'Use Python `logging` with structured fields rather than bare `print()` statements.',
    ],
    exercise: 'Write a resilient JSON loader/saver utility using `pathlib`, UTF-8, atomic replacement, and explicit custom exceptions.',
    references: [
      { label: 'Python Errors & Exceptions', url: 'https://docs.python.org/3/tutorial/errors.html' },
    ],
    projectLink: 'Project 2: Safe persistence and error handling layer.',
  },
  {
    lessonId: 'w3-l3',
    prerequisites: ['w3-l2'],
    introduction:
      'Evaluating AI model providers objectively keeps your architecture cost-effective, resilient against outages, and aligned with privacy constraints.',
    deepDive: [
      'Compare providers across 6 axes: quality on your own eval set, latency (TTFT & tokens/sec), context window, structured JSON / tool support, pricing per million tokens, and data-retention/zero-training guarantees.',
      'Maintain a tiered routing strategy: fast/inexpensive small models for classification, extraction, and routing; flagship reasoning models only for complex multi-step synthesis.',
      'Never couple application logic to a single vendor outage: configure a secondary fallback provider behind a shared adapter.',
    ],
    architectureNote: 'Task Router -> [Fast Tier Model | Reasoning Tier Model | Embedding Model] + Fallback Provider.',
    useCase: 'Routing simple FAQ intent detection to a fast sub-300ms model while reserving heavy reasoning models for code reviews and multi-document analysis.',
    commonFailures: [
      'Selecting models based purely on marketing leaderboards instead of testing on domain examples.',
      'Sending regulated customer PII to free endpoints without reviewing data-retention terms.',
    ],
    bestPractices: [
      'Benchmark 20–50 representative prompts across latency, cost, and accuracy.',
      'Document model IDs and fallback order inside environment variables.',
    ],
    exercise: 'Build a 1-page provider comparison matrix for your Project 2 chatbot covering latency, token cost, context limit, and JSON support.',
    references: [
      { label: 'Google Gemini Models', url: 'https://ai.google.dev/gemini-api/docs/models' },
      { label: 'OpenAI Models Overview', url: 'https://platform.openai.com/docs/models' },
    ],
    projectLink: 'Project 2: Provider selection rationale.',
  },
  {
    lessonId: 'w3-l4',
    prerequisites: ['w3-l3'],
    introduction:
      'Connecting Python cleanly to OpenAI and Gemini APIs requires environment-based key management, explicit timeouts, and bounded retry logic.',
    deepDive: [
      'Load API keys strictly via `os.environ` (with `python-dotenv` during local dev only). Fail fast with a clear error message if required keys are missing.',
      'Wrap network calls in exponential backoff with jitter (`delay = base * 2^attempt + jitter`) ONLY for retryable codes (HTTP 429, 500, 502, 503, 504) — never retry HTTP 400 or 401 blindly.',
      'Normalize SDK response payloads into a clean internal dataclass (`LLMResponse(text, model, input_tokens, output_tokens, latency_ms)`) so callers stay vendor-agnostic.',
    ],
    architectureNote: 'Env Key Loader -> SDK Adapter -> Timeout Guard (15s) -> Backoff Retry (429/5xx) -> Normalized LLMResponse.',
    mathFormula: {
      title: 'Exponential Backoff Delay',
      expression: 'sleep_s = min(cap, base * 2^attempt) + uniform(0, 0.25)',
      explanation: 'Adding random jitter prevents synchronized retry storms against rate-limited APIs.',
    },
    useCase: 'Python CLI assistant that answers user questions using Gemini or OpenAI, prints latency/token usage, and gracefully reports rate limits.',
    commonFailures: [
      'Retrying HTTP 401 Unauthorized or 400 Bad Request in an infinite loop.',
      'Logging full request headers containing Bearer tokens or API keys.',
    ],
    bestPractices: [
      'Ship a `.env.example` template with blank placeholders and keep `.env` in `.gitignore`.',
      'Always pass explicit `timeout` values to every SDK/HTTP client.',
    ],
    exercise: 'Implement a Python assistant supporting `GEMINI_API_KEY` with fallback message when missing, timeouts, and retry-on-429 logging.',
    references: [
      { label: 'Gemini API Quickstart', url: 'https://ai.google.dev/gemini-api/docs/quickstart' },
    ],
    projectLink: 'Week 3 Deliverable: Working Python AI Assistant.',
  },
  {
    lessonId: 'w3-l5',
    prerequisites: ['w3-l4'],
    introduction:
      'Mastering request structure, roles, system instructions, temperature, top-p, and stop sequences unlocks predictable, economical model behavior.',
    deepDive: [
      'Separate behavioral instructions (`system` role) from user data (`user` role) and prior model turns (`assistant` role). Mixing them encourages drift and prompt injection.',
      'Use `temperature=0.0` for extraction/JSON/classification, `0.3–0.5` for factual QA, and `0.7–0.9` for brainstorming. Avoid changing both `temperature` and `top_p` simultaneously unless you have eval evidence.',
      'Cap `max_output_tokens` carefully: truncating mid-JSON produces invalid syntax, so leave generous headroom for structured schemas and check `finish_reason` (`stop` vs `length`).',
    ],
    architectureNote: 'System Policy + Trimmed History (last K turns) + Current User Query -> Parameterized Request -> Check finish_reason.',
    useCase: 'Tuning a resume-extraction endpoint to `temperature=0.0`, `max_output_tokens=1024`, checking `finish_reason == "stop"` before parsing.',
    commonFailures: [
      'Ignoring `finish_reason="length"` and trying to parse truncated JSON.',
      'Resending entire 200-turn histories until context overflows.',
    ],
    bestPractices: [
      'Implement sliding-window history trimming or rolling conversation summaries.',
      'Record parameter presets per task type in a single typed config module.',
    ],
    exercise: 'Run the same 3 prompts at temperature 0.0, 0.5, and 1.0, compare output variance and token counts, and document recommendations.',
    references: [
      { label: 'OpenAI Chat Completions Parameters', url: 'https://platform.openai.com/docs/api-reference/chat' },
    ],
    projectLink: 'Project 2: Tuned inference configuration.',
  },

  // ---------- WEEK 4: FASTAPI BACKEND ----------
  {
    lessonId: 'w4-l1',
    prerequisites: ['w3-l5'],
    introduction:
      'Clean layered backend architecture keeps AI endpoints maintainable as features grow from a single `/chat` route to multi-user auth, billing, and RAG pipelines.',
    deepDive: [
      'Adopt a 4-layer structure: Routers (HTTP parsing/status codes), Services (business rules & LLM orchestration), Schemas (Pydantic I/O contracts), and Repositories (SQL/vector persistence).',
      'Routers should stay thin (~15–30 lines) and never write raw SQL or construct giant prompt strings inline. This allows reusing services from CLI scripts, cron jobs, and WebSockets.',
      'Centralize startup lifecycle (`lifespan` context manager) to initialize database pools, HTTP clients, and config validation exactly once on boot.',
    ],
    architectureNote: 'HTTP Request -> Router -> Auth Dependency -> Service -> [LLM Client | Repository] -> DB / Vendor.',
    useCase: 'FastAPI AI backend serving web, mobile, and internal webhook clients through a shared service layer.',
    commonFailures: [
      'Putting all routes, SQL, prompts, and auth checks inside one 1,200-line `main.py` file.',
      'Creating a new database connection pool or HTTP client on every incoming request.',
    ],
    bestPractices: [
      'Keep global config in one Pydantic `BaseSettings` object validated at boot.',
      'Add `/health` (liveness) and `/ready` (DB connectivity) endpoints early.',
    ],
    exercise: 'Organize your FastAPI project into `routers/`, `services/`, `schemas/`, and `repositories/` with a clean `main.py`.',
    references: [
      { label: 'FastAPI Bigger Applications', url: 'https://fastapi.tiangolo.com/tutorial/bigger-applications/' },
    ],
    projectLink: 'Project 2: Production backend layout.',
  },
  {
    lessonId: 'w4-l2',
    prerequisites: ['w4-l1'],
    introduction:
      'Consistent REST API design minimizes frontend bugs and makes AI integrations predictable for partners, automated clients, and Swagger consumers.',
    deepDive: [
      'Model URLs around resources (plural nouns: `/api/v1/conversations`, `/api/v1/conversations/{id}/messages`) and verbs via HTTP methods (`GET`, `POST`, `PATCH`, `DELETE`).',
      'Return honest status codes: `200/201` success, `400` bad logic, `401` unauthenticated, `403` forbidden, `404` missing, `409` duplicate conflict, `422` validation failure, `429` rate limited, `502/504` upstream AI failure.',
      'Paginate list endpoints (`limit`, `offset`/cursor) and make creation endpoints idempotent where retries can duplicate side effects.',
    ],
    architectureNote: 'Client -> GET/POST/PATCH/DELETE /api/v1/{resource} -> Status Code + Consistent JSON Envelope.',
    useCase: 'Conversation API supporting `POST /conversations`, `GET /conversations?limit=20`, and `POST /conversations/{id}/messages`.',
    commonFailures: [
      'Returning HTTP `200 OK` with `{"error": "unauthorized"}` in the JSON body.',
      'Returning unbounded arrays of 10,000 messages without pagination.',
    ],
    bestPractices: [
      'Version APIs from day one (`/api/v1/...`) and document consistent error schemas.',
      'Never expose internal stack traces or SQL errors in HTTP responses.',
    ],
    exercise: 'Write the OpenAPI route specification table for a 6-endpoint AI chatbot backend including exact status codes.',
    references: [
      { label: 'HTTP Semantics RFC 9110', url: 'https://httpwg.org/specs/rfc9110.html' },
    ],
    projectLink: 'Project 2: REST API contract.',
  },
  {
    lessonId: 'w4-l3',
    prerequisites: ['w4-l2'],
    introduction:
      'FastAPI pairs Python type annotations with automatic request parsing, OpenAPI/Swagger documentation, dependency injection, and async performance.',
    deepDive: [
      'Use `APIRouter(prefix="/api/v1/chat", tags=["Chat"])` to modularize routes cleanly and `Depends()` for reusable auth, DB session, and rate-limit injection.',
      'Configure CORS explicitly with exact allowed origins (`allow_origins=["https://www.mavionix.in"]`) — never combine `allow_origins=["*"]` with `allow_credentials=True`.',
      'Inspect `/docs` (Swagger UI) and `/openapi.json` continuously; your typed API contract acts as live documentation for React teammates.',
    ],
    architectureNote: 'CORS Middleware -> FastAPI App -> APIRouter -> Depends(get_current_user, get_db) -> Endpoint Handler.',
    useCase: 'Testing every conversation endpoint and 422 edge case interactively in `/docs` before building the React frontend.',
    commonFailures: [
      'Using wildcard CORS `["*"]` together with credentialed cookies.',
      'Forgetting `response_model=...` and accidentally leaking password hashes or internal fields.',
    ],
    bestPractices: [
      'Always define explicit `response_model` schemas on endpoints.',
      'Register global exception handlers returning uniform safe JSON error payloads.',
    ],
    exercise: 'Scaffold a FastAPI app with `/health`, `/api/v1/chat`, and `/api/v1/conversations`, verify CORS, and test all routes in `/docs`.',
    references: [
      { label: 'FastAPI Official Tutorial', url: 'https://fastapi.tiangolo.com/tutorial/' },
    ],
    projectLink: 'Project 2: FastAPI core server.',
  },
  {
    lessonId: 'w4-l4',
    prerequisites: ['w4-l3'],
    introduction:
      'Pydantic v2 acts as your runtime firewall — rejecting oversized prompts, unexpected fields, and invalid enums before a single paid LLM token is spent.',
    deepDive: [
      'Constrain every string with `min_length` and `max_length` (e.g., `Field(min_length=1, max_length=2000)`), restrict choices with `Literal[...]` or `Enum`, and forbid unknown keys via `ConfigDict(extra="forbid")` on strict endpoints.',
      'Use `@field_validator` for trimming whitespace, normalizing email casing, and validating domain invariants like `end_date > start_date`.',
      'Reuse Pydantic schemas for BOTH incoming API requests AND validating structured JSON returned from LLMs.',
    ],
    architectureNote: 'Untrusted JSON -> Pydantic BaseModel (Type + Bounds + Custom Validator) -> Safe Typed Object (or 422).',
    useCase: 'Preventing a malicious 500 KB prompt attack from draining your LLM quota by capping `message` at 2,000 characters in Pydantic.',
    commonFailures: [
      'Accepting untyped `payload: dict` in FastAPI route handlers.',
      'Allowing negative prices/quantities or unbounded list lengths in request arrays.',
    ],
    bestPractices: [
      'Set realistic `max_length` limits on every string and `max_items` on every list.',
      'Provide clear `examples` metadata so Swagger UI stays effortless to test.',
    ],
    exercise: 'Write strict `ChatRequest`, `MessageOut`, and `ErrorResponse` Pydantic v2 models with boundary validators and verify 422 rejections.',
    references: [
      { label: 'Pydantic v2 Documentation', url: 'https://docs.pydantic.dev/latest/' },
    ],
    projectLink: 'Project 2: Complete input/output validation layer.',
  },
  {
    lessonId: 'w4-l5',
    prerequisites: ['w4-l4'],
    introduction:
      'LLM requests are heavily I/O-bound (500 ms–10 s wait). Async programming lets one FastAPI worker serve dozens of concurrent learners without blocking.',
    deepDive: [
      'Python `asyncio` runs a cooperative single-threaded event loop. While one coroutine awaits an HTTP response from Gemini/OpenAI, the loop smoothly handles other incoming requests.',
      'Inside `async def` routes, use ONLY non-blocking libraries (`httpx.AsyncClient`, `aiosqlite`/`asyncpg`). Calling synchronous `requests.post()` or `time.sleep()` freezes the ENTIRE event loop!',
      'Use `asyncio.gather()` to run independent I/O calls (e.g., fetching user prefs + retrieving vector chunks) concurrently, cutting total request latency.',
    ],
    architectureNote: 'Event Loop -> Task A (await httpx LLM) || Task B (await DB query) -> Concurrent Non-Blocking Execution.',
    mathFormula: {
      title: 'Little’s Law (Concurrency Sizing)',
      expression: 'L = lambda * W   (e.g., 15 req/s * 2.0 s = 30 concurrent tasks)',
      explanation: 'Sync workers stall at thread count; async tasks consume kilobytes while waiting on upstream AI APIs.',
    },
    useCase: 'Fetching vector search context and conversation history in parallel before invoking the LLM, cutting pre-inference latency by ~45%.',
    commonFailures: [
      'Calling blocking `requests.post()` inside `async def` endpoints.',
      'Spawning unbounded `asyncio.gather()` fan-outs without an `asyncio.Semaphore` rate cap.',
    ],
    bestPractices: [
      'Share a single `httpx.AsyncClient` instance via FastAPI `lifespan`.',
      'Always wrap external awaits with explicit timeouts and `Semaphore` concurrency caps.',
    ],
    exercise: 'Benchmark 10 simulated 500 ms I/O calls sequentially vs concurrently with `asyncio.gather()` and measure speedup.',
    references: [
      { label: 'Python asyncio Docs', url: 'https://docs.python.org/3/library/asyncio.html' },
      { label: 'HTTPX Async Support', url: 'https://www.python-httpx.org/async/' },
    ],
    projectLink: 'Project 2: Async LLM backend performance.',
  },
  {
    lessonId: 'w4-l6',
    prerequisites: ['w4-l5'],
    introduction:
      'Every multi-user AI backend must enforce server-side authentication, secure password hashing, and strict per-user authorization on every record.',
    deepDive: [
      'Never store plaintext passwords or fast hashes like SHA-256. Use memory-hard password hashing (`scrypt`, `bcrypt`, or `Argon2`) with unique per-user salts and constant-time comparisons (`hmac.compare_digest`).',
      'Prefer `HttpOnly`, `SameSite=Lax`, `Secure` (HTTPS) session cookies over `localStorage` tokens to dramatically shrink XSS token-theft impact.',
      'Enforce row-level ownership (`WHERE id = ? AND user_id = ?`) on every conversation read, update, or delete to prevent IDOR (Insecure Direct Object Reference) leaks.',
    ],
    architectureNote: 'Login -> Argon2/scrypt Verify -> Opaque CSPRNG Session Token -> HttpOnly Cookie -> Auth Dependency -> Scoped SQL.',
    useCase: 'Ensuring User A cannot read User B’s chat history simply by incrementing `/conversations/102` to `/conversations/103`.',
    commonFailures: [
      'Checking roles or `user_id` sent in the request body instead of the verified session.',
      'Allowing unlimited password or OTP guesses without rate limiting.',
    ],
    bestPractices: [
      'Enforce rate limits on login, OTP, signup, and expensive LLM endpoints.',
      'Log security events (failed login, password change, role update) without storing secrets.',
    ],
    exercise: 'Add register/login/logout endpoints with hashed passwords, HttpOnly session cookie, and an ownership-scoped `/conversations` endpoint.',
    references: [
      { label: 'OWASP Authentication Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html' },
    ],
    projectLink: 'Completes Project 2 & prepares you for Mid-Term Examination I (180 min).',
  },
];
