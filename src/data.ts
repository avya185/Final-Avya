import { ServiceCategory, ServiceFaq, Testimonial, FutureGoal, Certification } from './types';

export const SERVICES: ServiceCategory[] = [
  {
    label: "AI Solutions",
    icon: "Cpu",
    descShort: "Intelligent AI assistants, automation pipelines, and data-driven workflows built for real business impact.",
    descLong: "From custom RAG chatbots and WhatsApp AI assistants to workflow automation, analytics dashboards, and AI-powered content pipelines — designed to streamline operations and scale outcomes.",
    subs: [
      {
        label: "WhatsApp AI Bot",
        short: "Interactive AI-powered customer flows directly inside WhatsApp.",
        long: "Convert prospects into leads, schedule bookings, and trigger automated template alerts. Connect your official WhatsApp Business API to custom AI and automation backends for reliable 24/7 engagement.",
        deliverables: ["WhatsApp API setup", "Interactions & keyword menu", "Lead capture forms inside chat", "Pre-approved templates setup", "Document/media dispatch logic"],
        timeline: "7-21 days",
        pricing: { basic: "INR 7,999", standard: "INR 14,999", premium: "INR 24,999+" },
        tech: ["Meta API Sandbox", "Twilio API", "360dialog Connector", "NodeJS"],
        includes: ["Up to 5 FAQ conversational flows", "CSV lead exports"],
        addOns: ["In-chat payments processing", "Multi-language AI menu", "AI fallback reasoning"],
        faq: [{ q: "Will we need a verified business account?", a: "Yes, to launch public API workflows Meta requires business verification. We will help you navigate this step seamlessly." }]
      },
      {
        label: "AI Chatbot",
        short: "A smart assistant trained on your business knowledge bases.",
        long: "An AI system utilizing advanced LLMs such as Gemini and OpenAI. Grounded strictly on your manuals, PDFs, guidelines, and pricing docs, meaning it answers accurately without fabricating facts.",
        deliverables: ["Data ingest pipelines", "Knowledge base vector store", "AI response mapping", "Responsive chat overlay widget", "Admin chat logs review UI"],
        timeline: "2-4 weeks",
        pricing: { basic: "INR 14,999", standard: "INR 24,999", premium: "INR 49,999+" },
        tech: ["Gemini 3.5 Flash", "Pinecone Vector Store", "LangChain Suite"],
        includes: ["Processing of up to 100 knowledge base pages", "Security boundaries configured"],
        addOns: ["Microphone audio input", "CRM integration", "Customer agent human handoff"],
        faq: [{ q: "How do we prevent AI from telling lies?", a: "We apply rigorous system instructions, strict RAG (Retrieval-Augmented Generation) grounding, and boundary constraints to keep responses based 100% on your provided data." }]
      },
      {
        label: "Multiplatform AI Bot",
        short: "One single conversational AI brain, active on all channels.",
        long: "A robust conversation management system. Configure your FAQ tree and AI agent once, then automatically deploy to Web, WhatsApp, Messenger, and Telegram channels simultaneously.",
        deliverables: ["Unified conversational design", "Connector adaptors setup", "State sync controller", "Multi-channel analytics board", "Failover failcheck system"],
        timeline: "3-6 weeks",
        pricing: { basic: "INR 19,999", standard: "INR 34,999", premium: "INR 59,999+" },
        tech: ["Botpress", "Dialogflow CX", "Kore.ai", "Node.js Server"],
        includes: ["Activation across 3 channels", "Operational documentation"],
        addOns: ["IVR Telephony routing", "Custom Stripe billing blocks", "Salesforce dashboard connector"],
        faq: [{ q: "Can we have different responses per channel?", a: "Yes. Standard text replies are kept uniform, but you can deploy rich slider buttons on web pages while WhatsApp utilizes text numbers." }]
      },
      {
        label: "Lead Capture AI Widget",
        short: "A smart web popup helper that qualifies site visitors.",
        long: "An interactive website overlay widget that prompts visitors with multiple-choice questions about what they are seeking, collects their info, and alerts your sales rep instantly.",
        deliverables: ["Embeddable widget javascript", "Interactive pricing calculator inside bot", "Automated email notifications", "Google Sheets CRM hookup", "Custom trigger rules (exit intent, delay)"],
        timeline: "3-7 days",
        pricing: { basic: "INR 4,999", standard: "INR 7,999", premium: "INR 12,999+" },
        tech: ["Vanilla JavaScript", "Zapier integrations", "Webhooks"],
        includes: ["Automated Excel lead syncing", "Styling matched to your website"],
        addOns: ["OTP verification during chat", "Lead qualification score rating"],
        faq: [{ q: "Is this easy to place on our existing website?", a: "Absolutely. We supply a lightweight script tag. Just copy-paste it right above your closing body tag on any website structure." }]
      },
      {
        label: "Support Helpdesk AI Bot",
        short: "Automate tier-1 customer help and ticket routing.",
        long: "Connect with support tools like Freshdesk or Zendesk. The bot qualifies issues, guides users to self-help answers, and creates rich support tickets for human agents when needed.",
        deliverables: ["Zendesk/Freshdesk API client setup", "Auto-suggest articles algorithm", "Ticket capture formatting", "User satisfaction check (CSAT)", "Support routing logic"],
        timeline: "2-5 weeks",
        pricing: { basic: "INR 9,999", standard: "INR 19,999", premium: "INR 39,999+" },
        tech: ["Zendesk API", "Freshdesk API", "RAG vector docs", "NodeJS"],
        includes: ["Integrates with your Zen/Fresh databases", "Up to 3 product segments mapping"],
        addOns: ["Human Agent Live Handoff", "AI multilingual support routing", "Voice support routing"],
        faq: [{ q: "How much support load does this deflect?", a: "Our support bots typically deflect between 25% and 45% of repetitive Tier-1 issues, freeing your team to resolve deeper requests." }]
      },
      {
        label: "Voicebot / IVR AI",
        short: "Conversational AI voice assistant over standard phone lines.",
        long: "An advanced, conversational voice response system. It talks, listens, gathers user responses, passes them to your CRM, and transfers callers to the right departments.",
        deliverables: ["Virtual phone number setup", "Prompt logic (Speech-to-text/Text-to-speech)", "Dynamic call-flow script", "Call outcomes mapping tool", "Call logs archive storage"],
        timeline: "3-8 weeks",
        pricing: { basic: "INR 14,999", standard: "INR 29,999", premium: "INR 59,999+" },
        tech: ["Twilio Voice Service", "Asterisk", "Google TTS & STT", "FastAPI"],
        includes: ["Standard IVR selection tree", "Up to 5 caller scenarios mapping"],
        addOns: ["Fine-tuned LLM reasoning", "Agent hot-transfer hook", "Anonymization filters (PCI compliance)"],
        faq: [{ q: "Are Indian accents supported?", a: "Yes. The AI pipeline is trained heavily to understand diverse Indian accents, local terms, and conversational rhythms in English, Hindi, and Hinglish mixtures." }]
      },
      {
        label: "Custom AI Tools",
        short: "An internal AI utility built to process your target tasks.",
        long: "Tailor artificial intelligence to your operational tasks. We develop document summarizing pipelines, data grading models, auto-taggers, and report compilers with easy admin panels.",
        deliverables: ["Operational workflow map", "Model fine-tuning or prompt routing", "Custom web interface panel", "Analytics metrics database", "API deployment"],
        timeline: "3-8 weeks",
        pricing: { basic: "INR 19,999", standard: "INR 49,999", premium: "Custom Enterprise Docs" },
        tech: ["Gemini 3.5 Flash", "LlamaIndex API", "React Dashboard", "FastAPI Server"],
        includes: ["Security guards configured", "Developer code annotations"],
        addOns: ["Local model deployment", "Dynamic model retraining scheduler"],
        faq: [{ q: "How is our proprietary data secured?", a: "We utilize API setups that do not use your prompt data for training, and configure strict access policies to keep your knowledge base isolated." }]
      },
      {
        label: "Process Automation",
        short: "Synchronize applications to eliminate manual data entry.",
        long: "Save precious hours weekly. Trigger spreadsheets from email leads, assign sales reps automatically on booking events, sync CRM fields, and alert Slack/WhatsApp reps instantly.",
        deliverables: ["Data flow diagrams", "Operational automation config", "Application connections mapping", "System failure alert rules", "Logs dashboard"],
        timeline: "5-14 days",
        pricing: { basic: "INR 9,999", standard: "INR 19,999", premium: "INR 29,999+" },
        tech: ["n8n Workflow Engine", "Make.com Node API", "Zapier Integration", "Python Scripts"],
        includes: ["Up to 5 workflow connections", "Support for up to 10k monthly runs"],
        addOns: ["On-premise n8n setup", "Advanced custom payload scripts"],
        faq: [{ q: "What if a connected service goes offline?", a: "We configure persistent retry queues, error alert routes, and backup triggers to keep your data flowing once services reconnect." }]
      },
      {
        label: "AI Analytics Dashboards",
        short: "Unified, live operations reporting in one single view.",
        long: "Prune multiple tabs. We map database setups, CRM endpoints, web analytics pipelines, and spreadsheet rows to serve clear, AI-assisted metrics on one screen.",
        deliverables: ["Cloud database connects", "Automated ETL formatting scripts", "Metric KPI calculation algorithms", "Desktop/Mobile responsive layout", "Scheduled PDF deliveries"],
        timeline: "2-5 weeks",
        pricing: { basic: "INR 9,999", standard: "INR 24,999", premium: "INR 49,999+" },
        tech: ["Metabase", "Looker Studio", "Grafana", "NodeJS / SQLite"],
        includes: ["3 major dashboard views mapping", "User auth settings setup"],
        addOns: ["Real-time socket streams", "Anomalous metric auto alerts"],
        faq: [{ q: "Is our reporting data kept real-time?", a: "We optimize sync timings to match source limits; most operational setups sync hourly, while database connections load live on request." }]
      },
      {
        label: "CRM & Lead Scoring Automation",
        short: "Grade and route inbound leads to sales reps in seconds.",
        long: "Automate inbound routing. Score leads based on field variables (company size, location, intent), assign sales reps immediately via calendar events, and trigger follow-up emails.",
        deliverables: ["Scoring logic setup", "CRM schema update maps", "Assigned sales rep algorithms", "Notification alert templates", "Nurture sequence setup"],
        timeline: "2-4 weeks",
        pricing: { basic: "INR 14,999", standard: "INR 29,999", premium: "INR 59,999+" },
        tech: ["HubSpot CRM API", "Zoho Developer Console", "Zapier Logic", "Python SDKs"],
        includes: ["Qualification score system built", "Up to 3 distinct routing sequences"],
        addOns: ["Predictive ML scoring model", "Abuse form-submission filter"],
        faq: [{ q: "Under what CRMs does this run?", a: "We configure scoring and routing across HubSpot, Zoho CRM, Salesforce, Pipedrive, and Custom SQL tables." }]
      },
      {
        label: "Predictive Analytics / ML",
        short: "Forecast trend paths and customer churn using ML.",
        long: "Leverage standard machine learning models to forecast inventory demands, flag high-risk accounts likely to churn, or identify cross-selling opportunities based on purchasing trends.",
        deliverables: ["Historical database review", "Features engineering logic", "Selected model validation reports", "API predictive output gateway", "Operations documentation"],
        timeline: "4-10+ weeks",
        pricing: { basic: "INR 24,999", standard: "INR 74,999", premium: "Enterprise Scope" },
        tech: ["Python Data Stack", "Scikit Learn Lib", "TensorFlow Analytics", "Docker"],
        includes: ["Model verification metrics report", "REST API predictive hooks"],
        addOns: ["Model retraining pipelines", "Cloud server orchestrations"],
        faq: [{ q: "How much data history is required?", a: "For seasonal forecasts, we recommend at least 12 to 24 months of historical records to achieve reliable outputs." }]
      },
      {
        label: "Data Prep & ETL Pipelines",
        short: "Clean, translate, and pipe operational databases easily.",
        long: "Tame database chaos. We construct ETL pipelines that extract raw client metrics, format structural columns, run quality tests, and deposit uniform outputs into clean databases.",
        deliverables: ["Database schema maps", "Transformations code scripts", "Automated scheduling system", "System error reports tracker", "Master datastore setup"],
        timeline: "2-6 weeks",
        pricing: { basic: "INR 9,999", standard: "INR 29,999", premium: "INR 59,999+" },
        tech: ["Airbyte Connection Engine", "dbt Engine", "Apache Airflow SDK", "PostgreSQL"],
        includes: ["Data quality test framework setup", "Unified schema master file"],
        addOns: ["Real-time event streaming setup", "Strict encryption-at-rest profiles"],
        faq: [{ q: "Can we sync on-premise hardware databases?", a: "Yes, we construct secure SSH/VPN gateways to pull data safely from physical servers to your target cloud system." }]
      },
      {
        label: "AI Content Workflows",
        short: "Automated AI pipelines for researching, drafting, and publishing web content.",
        long: "We build structured AI-powered content workflows tailored to your voice and website CMS. Automating topic research, outlining, draft generation, review queues, and metadata structuring helps your team publish consistently without manual bottlenecks.",
        deliverables: ["Target topic & query workflow setup", "Structured prompt templates library", "AI-assisted drafting & review pipeline", "Metadata & CMS publishing automation", "Quality & review checklist"],
        timeline: "2-5 days setup",
        pricing: { basic: "INR 499 (starter workflow)", standard: "INR 999 (expanded flow)", premium: "INR 1,999+" },
        tech: ["OpenAI / Gemini API", "n8n Automation", "WordPress / CMS Webhooks"],
        includes: ["Voice calibration system prompts", "Structured heading templates"],
        addOns: ["Automated CMS scheduling", "Human-in-the-loop approval queue"],
        faq: [{ q: "How do we ensure AI-assisted content stays accurate?", a: "Every workflow includes fact-verification checkpoints, strict grounding prompts, and a human review step before anything is published." }]
      },
      {
        label: "AI Product Catalog Automation",
        short: "AI-driven catalog enrichment and attribute tagging for web stores.",
        long: "Eliminate tedious manual SKU updates. We set up AI pipelines that transform raw supplier spec sheets into structured, benefit-focused product data, search tags, and bulk import feeds synchronized with your e-commerce website.",
        deliverables: ["Automated attribute extraction pipeline", "Structured summary & bullet templates", "Search tag generation logic", "Bulk CSV / API sync formatting", "Catalog validation rules"],
        timeline: "1-3 days (typical setup)",
        pricing: { basic: "INR 299 / batch unit", standard: "Bulk workflow package", premium: "Enterprise Custom" },
        tech: ["Excel / CSV Pipelines", "Shopify API", "OpenAI / Gemini API"],
        includes: ["Automated search tags mapping", "Variant template rules"],
        addOns: ["Multilingual catalog feeds", "Live inventory feed sync"],
        faq: [{ q: "Do you support bulk catalog updates?", a: "Yes, we automate bulk imports via structured CSV or direct API syncing matching Shopify, WooCommerce, or custom web stores." }]
      },
      {
        label: "AI Multilingual Localization",
        short: "AI-assisted English–Hindi localization pipelines for web and chat systems.",
        long: "Connect with regional audiences seamlessly inside your website or AI chatbot. We configure context-aware AI localization pipelines with business terminology glossaries and human verification checkpoints for accurate English and Hindi outputs.",
        deliverables: ["Glossary & context prompt setup", "Automated EN-HI localization pipeline", "Formatting & Unicode verification", "CMS / chatbot integration hooks"],
        timeline: "2-5 days (typical setup)",
        pricing: { basic: "INR 0.80 / unit", standard: "INR 1.50 / unit (Reviewed)", premium: "Enterprise SLA" },
        tech: ["LLM Localization API", "JSON / i18n Pipelines", "Custom Glossary Maps"],
        includes: ["Tone adaptation rules", "Unicode Devanagari validation"],
        addOns: ["Voice/TTS audio integration", "Multi-channel chatbot language switcher"],
        faq: [{ q: "Is the Hindi output formatted in Devanagari script?", a: "Yes. Workflows output clean Devanagari Unicode formatting, and can also be configured for Romanized Hindi (Hinglish) where needed." }]
      },
      {
        label: "AI Campaign Messaging Workflows",
        short: "Automated AI prompt systems for structured messaging and follow-up flows.",
        long: "Streamline repetitive communication tasks with AI-assisted workflow templates. We configure structured prompt pipelines that generate consistent follow-ups, email sequences, and CRM-triggered message drafts aligned with your website funnels.",
        deliverables: ["5-10 reusable prompt templates", "Trigger-based message automation", "CRM webhook integration", "A/B variant workflow options", "Team usage guidelines"],
        timeline: "2-5 days",
        pricing: { basic: "INR 999 (starter flow)", standard: "INR 2,499 (multi-flow)", premium: "INR 4,999+" },
        tech: ["n8n / Zapier", "HubSpot / CRM API", "Gemini / OpenAI API"],
        includes: ["Audience segment prompt rules", "Review-before-send safeguards"],
        addOns: ["Multilingual message variants", "Automated performance logging"],
        faq: [{ q: "Do you run or manage paid ad accounts?", a: "No. MaVionix India Private Limited specializes exclusively in AI Solutions and Website Development, so we build the automated workflows and web infrastructure your team runs." }]
      },
      {
        label: "AI Knowledge Base & Documentation Systems",
        short: "Structured documentation pipelines and RAG-ready operational manuals.",
        long: "Turn scattered product specs, SOPs, and developer guides into searchable, AI-ready knowledge bases. We structure, index, and connect documentation pipelines so both your team and your AI assistants can retrieve accurate answers instantly.",
        deliverables: ["Knowledge structure blueprint", "Markdown / vector ingestion pipeline", "Automated indexing workflow", "Searchable internal portal setup", "API / RAG integration hooks"],
        timeline: "5-20 days",
        pricing: { basic: "INR 2,499", standard: "INR 9,999", premium: "Custom Enterprise Docs" },
        tech: ["Markdown (git flavored)", "Vector Databases", "Git repositories", "LangChain"],
        includes: ["Structured export version", "Integrated taxonomy & glossary"],
        addOns: ["AI Q&A assistant overlay", "Automated sync on repo updates"],
        faq: [{ q: "Do these stay synced when our docs change?", a: "Yes. We can configure automated ingestion pipelines that re-index your knowledge base whenever documentation updates are pushed." }]
      },
      {
        label: "AI Strategy & Architecture Consulting",
        short: "Pragmatic AI readiness roadmaps and workflow architecture reviews.",
        long: "Pragmatic roadmap sessions for AI adoption. We examine your current operational bottlenecks, evaluate suitable AI models and integrations, and map out an actionable implementation plan before you invest in custom builds.",
        deliverables: ["Discovery interviews", "Prioritized AI roadmap draft", "Model & stack evaluation", "Budget requirements outline"],
        timeline: "Per Hour / Day",
        pricing: { basic: "INR 1,499 / hr", standard: "INR 9,999 / day", premium: "Quarterly Retainer" },
        tech: ["Architecture Diagrams", "Workflow Blueprints"],
        includes: ["Session video recordings archive", "Draft review session"],
        addOns: ["Interactive AI pilot prototype", "Detailed technical specification doc"],
        faq: [{ q: "Do you sign confidentiality agreements?", a: "Yes, we require mutual NDA agreements prior to sharing proprietary business specs." }]
      },
      {
        label: "AI Adoption Training & Workshops",
        short: "Help your staff adopt AI assistants and automation workflows daily.",
        long: "Upskill your team to get real value from the AI systems we build. We conduct hands-on sessions covering prompt engineering, AI chatbot operations, n8n pipeline monitoring, analytics dashboard reading, and AI output verification.",
        deliverables: ["Target learning curriculum", "Live virtual sessions", "Recorded lessons archives", "Handy cheat-sheet docs", "Operational assessments"],
        timeline: "1-3 sessions",
        pricing: { basic: "INR 2,999", standard: "INR 7,999", premium: "INR 19,999+ On-Site" },
        tech: ["Google Meet", "Zoom", "Interactive Sandboxes"],
        includes: ["Full lesson access for up to 10 staff", "Interactive prompt exercises library"],
        addOns: ["In-person team training", "Custom sandbox exercise environment"],
        faq: [{ q: "Can sessions be saved for future hires?", a: "Yes. All workshop assets, workflow templates, and recordings are yours to store and reuse internally." }]
      }
    ]
  },
  {
    label: "Website Development",
    icon: "Globe",
    descShort: "Fast websites, web UI/UX systems, and web apps built for clarity, speed, and conversions.",
    descLong: "From fast marketing sites and e-commerce stores to custom web apps, responsive UI/UX architecture, technical performance, and cloud deployment — designed for speed, search visibility, and high conversion rates.",
    subs: [
      {
        label: "WordPress Site",
        short: "A clean business website your team can update easily.",
        long: "We set up and customize a professional WordPress website with responsive layouts, essential security plugins, custom contact forms, search engine readiness, and clear handoff training.",
        deliverables: ["Theme setup & custom web styling", "Fully responsive build", "Security & caching optimization", "Contact/Lead capture forms", "In-built SEO settings", "Walkthrough training session"],
        timeline: "7-14 days",
        pricing: { basic: "INR 7,999", standard: "INR 11,999", premium: "INR 15,999+" },
        tech: ["WordPress", "Elementor", "WooCommerce", "Yoast SEO"],
        includes: ["1 revision (Basic)", "3 revisions (Premium)"],
        addOns: ["Multi-language site setup", "Membership system portal", "Advanced Speed Booster"],
        faq: [{ q: "Can I update the content myself?", a: "Yes. We record a customized helper walkthrough video showing you how to edit text and images without touching code." }]
      },
      {
        label: "E-commerce",
        short: "A complete online store built to sell smoothly.",
        long: "Launch your customized e-commerce storefront with product cataloging, secure checkout workflows, domestic/international shipping rules, tax calculations, email notifications, and comprehensive sales dashboard tools.",
        deliverables: ["Fluid Storefront UI", "Full Cataloging & Categorization", "Payment Gateway Integration", "Shipping & Tax rules configured", "Automated transaction emails", "Web analytics setup"],
        timeline: "2-4 weeks",
        pricing: { basic: "INR 14,999", standard: "INR 24,999", premium: "INR 39,999+" },
        tech: ["WooCommerce", "Shopify", "Razorpay", "Stripe API"],
        includes: ["10 products (Basic)", "50 products (Standard)", "Bulk import CSV tools (Premium)"],
        addOns: ["AI product recommendations", "Abandoned cart retrieval flows", "Subscription billing portal"],
        faq: [{ q: "Which platform is best for me?", a: "We analyze your targeted product count, checkout requirements, and long-term plans to recommend Shopify, WooCommerce, or custom React code." }]
      },
      {
        label: "Landing Page",
        short: "A focused page for campaigns, launches, and lead generation.",
        long: "A single, highly optimized web page designed around a clear Call-To-Action (CTA). Highly suitable for product launches, business promotions, or targeted lead generation.",
        deliverables: ["High-impact Hero & section layout", "Lead acquisition forms", "Trust blocks & social proof", "Vite/Tailwind high speed code", "Google Analytics & pixel tracking"],
        timeline: "3-7 days",
        pricing: { basic: "INR 4,999", standard: "INR 7,999", premium: "INR 10,999+" },
        tech: ["HTML5 / Tailwind CSS", "React", "Vite", "Webflow"],
        includes: ["Page structure & CTA layout guidance", "Speed-loading optimizations"],
        addOns: ["WhatsApp interactive CTA", "Countdown urgency timer", "HubSpot CRM submission hook"],
        faq: [{ q: "Do you help structure the page messaging?", a: "Yes. We provide strategic section layouts and conversion-focused structural templates, and can connect AI-assisted content workflows if needed." }]
      },
      {
        label: "Custom Web App",
        short: "A tailored portal, dashboard, or SaaS-style product.",
        long: "For requirements where templates fall short. We build robust, custom web applications utilizing modern backend architectures, complete with role-based auth, custom dashboards, database systems, and secure API gateways.",
        deliverables: ["Product wireframing & UX design", "Polished frontend design", "API Architecture & server logic", "User authentication flow", "Secure SQL/noSQL database", "Production cloud deployment"],
        timeline: "4-12+ weeks",
        pricing: { basic: "INR 29,999", standard: "INR 75k - 2L", premium: "Enterprise Custom" },
        tech: ["React / Vue", "Node.js (Express)", "Postgres / Mongo", "AWS / GCP Cloud"],
        includes: ["Git Repo Access", "Staging environment pipeline"],
        addOns: ["Responsive PWA install support", "Web push notifications", "AI Assistant Integration"],
        faq: [{ q: "Can we build this in phases?", a: "Yes. We highly recommend building an MVP (Minimum Viable Product) first, launching quickly, and scaling based on user metrics." }]
      },
      {
        label: "Website Care & Maintenance",
        short: "Regular updates, cloud backups, and active uptime checks.",
        long: "Ongoing website health monitoring. We handle core updates, plugin maintenance, security audits, automated database backups, database adjustments, and minor layout edits so you never worry about your site crashing.",
        deliverables: ["Twice-weekly updates", "Malware scanning & malware logs", "Off-site daily backups", "Minor formatting/layout edits", "Uptime monitor alarms"],
        timeline: "Monthly Retainer",
        pricing: { basic: "INR 2,499/mo", standard: "INR 4,999/mo", premium: "INR 9,999/mo+" },
        tech: ["Linux WP-CLI", "UpdraftPlus", "Cloudflare CDN"],
        includes: ["Monthly health reports", "Response times under 4 hours (Prem)"],
        addOns: ["Ad-hoc coding blocks", "Staging server testing environment", "Monthly conversion audits"],
        faq: [{ q: "What happens if our site goes offline?", a: "With our automated monitoring tools, we are alerted instantly and resolve host-level issues before you or your customers even notice." }]
      },
      {
        label: "Speed & Security Optimization",
        short: "Make your page load fast and secure against bots.",
        long: "Fix Core Web Vitals (LCP, CLS, FID) to rank higher on search engines. We compress resources, setup efficient media delivery pipelines, setup Cloudflare firewall configurations, and block malicious attacks.",
        deliverables: ["Lighthouse optimization audit", "Lossless asset compression", "Minified scripts & style bundling", "DNS/SSL routing adjustments", "Server firewall rules configuration"],
        timeline: "3-10 days",
        pricing: { basic: "INR 3,999", standard: "INR 7,999", premium: "INR 14,999+" },
        tech: ["Google Lighthouse", "WebPageTest", "Cloudflare WAF"],
        includes: ["Before-and-after performance metrics", "Clean backup state saved"],
        addOns: ["Uptime alert monitors", "Malware removal guarantee"],
        faq: [{ q: "Can we achieve a 90+ score on mobile?", a: "In most cases, yes! We prune unused legacy plugins, configure lazy loading, set correct dimensions, and optimize cache rules to maximize speed." }]
      },
      {
        label: "Website UI/UX Architecture",
        short: "User-friendly interfaces and wireframes built for modern websites.",
        long: "Prioritize seamless navigation inside every web product. We map user journeys, build wireframe architectures, craft polished mobile/desktop mockups, and prepare developer-ready component exports in Figma for Website Development.",
        deliverables: ["Interactive user journey flows", "Low-fidelity wireframes", "High-fidelity Figma web screens", "Tailored CSS styling rules sheet", "Responsive specs mockup"],
        timeline: "2-6 weeks",
        pricing: { basic: "INR 6,999", standard: "INR 19,999", premium: "INR 39,999+" },
        tech: ["Figma", "Adobe XD", "Zeplin"],
        includes: ["Clickable interactive Figma proto", "Typography/Color components setup"],
        addOns: ["A/B usability testing report", "Full multi-state design system"],
        faq: [{ q: "Can our developer build directly from your designs?", a: "Yes. We handoff developer-ready Figma links utilizing complete grids, components, autolayouts, and CSS token tags." }]
      },
      {
        label: "Web Visual Identity & Icon Systems",
        short: "Clean web-ready marks, SVG icons, and header visuals for your site.",
        long: "As part of your Website Development build, we craft clean SVG wordmarks, favicons, icon sets, and responsive header visuals so your website looks sharp across desktop, tablet, and mobile screens.",
        deliverables: ["3-5 web-ready visual concepts", "Optimized SVG master assets", "Favicon & high-res transparent PNG variants", "Mini web typography overview sheet"],
        timeline: "5-10 days",
        pricing: { basic: "INR 999", standard: "INR 2,499", premium: "INR 4,999+" },
        tech: ["Figma", "SVG Optimization", "Adobe Illustrator"],
        includes: ["Favicon & Open Graph preview sizes", "2 refinement revisions (Basic)"],
        addOns: ["Animated SVG header mark", "Component token style sheet"],
        faq: [{ q: "Do we own the full rights to the web assets?", a: "Yes. Once invoices are settled, full vector and optimized web assets created for your site are permanently yours." }]
      },
      {
        label: "Responsive Web Component Library",
        short: "Reusable UI cards, carousels, and interactive section templates.",
        long: "Keep every new page cohesive and fast to launch. We build modular, responsive component libraries — hero blocks, feature cards, carousels, and reusable layout sections ready to deploy directly inside your website.",
        deliverables: ["Reusable card & section components", "Editable Figma & Tailwind sources", "Responsive breakpoints setup", "Grid visual preview schema"],
        timeline: "3-7 days",
        pricing: { basic: "INR 499 (starter set)", standard: "INR 1,499 (expanded set)", premium: "INR 2,999+" },
        tech: ["React", "Tailwind CSS", "Figma"],
        includes: ["Fully reusable layout components", "Color & spacing guidelines sheet"],
        addOns: ["Animated motion transitions", "Dark/light mode token variants"],
        faq: [{ q: "Can these components plug into our existing site?", a: "Yes. Components are built cleanly with modular styling tokens so they integrate smoothly into React, Tailwind, or CMS-backed sites." }]
      },
      {
        label: "Web Style Guide & Design Tokens",
        short: "Complete package of web typography, CSS variables, and layout grids.",
        long: "The baseline visual rulebook for your web platform. Defines exact hex/RGB CSS variables, typography scales, spacing rules, button states, and responsive grid parameters to keep every page and web app consistent.",
        deliverables: ["Consolidated web style board", "CSS token & hex/RGB color codes", "Recommended web font pairings", "Button, form & card state specs", "Responsive layout guideline sheet"],
        timeline: "1-2 weeks",
        pricing: { basic: "INR 3,499", standard: "INR 7,999", premium: "INR 14,999+" },
        tech: ["Figma", "Tailwind Config", "CSS Variables"],
        includes: ["Developer-ready style guide PDF", "Dark/light color token codes"],
        addOns: ["Responsive email HTML templates", "Interactive Storybook catalog"],
        faq: [{ q: "What if we are starting a website from scratch?", a: "We recommend pairing the Web Style Guide with Website UI/UX Architecture for a seamless build-to-launch workflow." }]
      },
      {
        label: "Interactive Web Presentation Portal",
        short: "Browser-based interactive pitch and product presentation pages.",
        long: "Present your product, roadmap, or investor overview right inside a fast, shareable web page. We build interactive, mobile-responsive presentation portals with custom charts, embedded demos, and crisp slide-style storytelling.",
        deliverables: ["Interactive web deck structure", "Custom responsive slide sections", "Data visualizations & metric blocks", "Custom icon & asset styling", "Live shareable URL + PDF export"],
        timeline: "5-14 days",
        pricing: { basic: "INR 1,999", standard: "INR 4,999", premium: "INR 9,999+" },
        tech: ["React", "Tailwind CSS", "Figma"],
        includes: ["Responsive desktop & mobile layouts", "Shareable password-optional link"],
        addOns: ["Embedded AI demo widgets", "Analytics view tracking"],
        faq: [{ q: "Is our presentation data kept confidential?", a: "Strictly. We sign an NDA before you share any proprietary text, metrics, or investor details." }]
      },
      {
        label: "Web Campaign Landing & Email Templates",
        short: "Responsive landing modules, downloadable PDFs, and HTML email layouts.",
        long: "Digital-first assets engineered specifically for your web ecosystem — including responsive campaign landing blocks, lead-magnet PDF layouts, and tested HTML email templates ready to connect with your website forms.",
        deliverables: ["Modular landing section layouts", "Responsive HTML email templates", "Interactive web lead-magnet layout", "Cross-client testing checklist"],
        timeline: "5-10 days",
        pricing: { basic: "INR 1,499", standard: "INR 3,999", premium: "INR 8,999+" },
        tech: ["HTML5 / CSS", "Tailwind", "Figma"],
        includes: ["Mobile-tested responsive code", "Reusable block structure"],
        addOns: ["CRM form webhook connection", "A/B landing layout variants"],
        faq: [{ q: "Do you handle offline printing?", a: "No. MaVionix India Private Limited focuses strictly on AI Solutions and Website Development, so all assets are built for web and digital deployment." }]
      },
      {
        label: "Website Content Architecture & UX Writing",
        short: "Clear heading hierarchies, navigation flows, and metadata structure.",
        long: "Structure your website pages for clarity and conversions. We organize information architecture, heading hierarchies, conversion-oriented CTA flows, and structured SEO metadata tags across your home, service, and landing pages.",
        deliverables: ["Page hierarchy & sitemap outline", "Section-by-section wireframe layout", "Target SEO metadata structure", "CTA label & flow recommendations", "Revision cycles support"],
        timeline: "3-10 days",
        pricing: { basic: "INR 1,499 / page", standard: "INR 4,999 Site Pack", premium: "Custom Enterprise Scope" },
        tech: ["Figma Wireframes", "Schema Markup", "CMS Editors"],
        includes: ["Search-intent structure mapping", "Conversational layout wireframes"],
        addOns: ["Interactive A/B headline tests", "AI localization workflow hookup"],
        faq: [{ q: "Can you review our existing website page structure?", a: "Yes. We provide rapid page structure audits highlighting UX friction and conversion opportunities." }]
      },
      {
        label: "Technical Website SEO & Schema",
        short: "On-page technical structure, sitemaps, and Core Web Vitals tuning.",
        long: "Built directly into our Website Development practice. We resolve site crawl failures, add semantic JSON-LD schema markup, configure dynamic XML sitemaps, optimize loading speed, and structure clean metadata tags so search engines index your site reliably.",
        deliverables: ["Current index health audit report", "Semantic HTML & schema markup", "Technical layout code corrections", "Dynamic XML sitemaps setup", "Mobile layout optimizations"],
        timeline: "2-6 weeks",
        pricing: { basic: "INR 3,999", standard: "INR 7,999", premium: "Sustained Retainer" },
        tech: ["Google Analytics (GA4)", "Google Search Console", "Screaming Frog Crawler"],
        includes: ["End-of-month technical health report", "Index status verification tests"],
        addOns: ["AI content workflow integration", "Quarterly Core Web Vitals checks"],
        faq: [{ q: "How soon do technical fixes take effect?", a: "On-page and technical improvements typically register index updates in 2-4 weeks; organic visibility builds steadily over 3-6 months depending on competition." }]
      },
      {
        label: "Cloud Hosting & Web Deployment",
        short: "Deploy your website securely to AWS, Google Cloud, or Vercel.",
        long: "Avoid host crashes. We provision server infrastructure, configure SSL routing, map domain DNS setups, configure automated backups, and deploy CDN and CI/CD pipelines built specifically for your website or web app.",
        deliverables: ["Cloud server instance setup", "Automated DNS & SSL integration", "GitHub CI/CD deployment pipeline", "Uptime alarm alerts setup", "Operation credentials handoff"],
        timeline: "3-10 days",
        pricing: { basic: "INR 5,999", standard: "INR 11,999", premium: "INR 25,000+" },
        tech: ["AWS Systems", "Google Cloud Engine", "Vercel deployments", "Cloudflare"],
        includes: ["Comprehensive credentials vault setup", "Standard architecture guide docs"],
        addOns: ["High-availability load balancers", "Strict Postgres encryption configurations"],
        faq: [{ q: "Can you migrate our old website host?", a: "Yes. We migrate existing databases, domains, and scripts with zero downtime in over 90% of setups." }]
      },
      {
        label: "Ongoing Website Support Retainer",
        short: "Priority web updates, security patches, and rapid debugging.",
        long: "Keep your website and connected integrations running smoothly. A pre-purchased block of monthly developer support hours to implement page updates, patch security dependencies, tune performance, and resolve bugs quickly.",
        deliverables: ["Dedicated support ticket channel", "Rapid codebase bug-fixes", "Layout & page updates", "Monthly library security updates", "Consolidated hours logging"],
        timeline: "Monthly Retainer",
        pricing: { basic: "INR 1,999 / mo", standard: "INR 4,999 / mo", premium: "INR 14,999 / mo+" },
        tech: ["Jira / Linear tracking", "Github branches", "Slack Support Sync"],
        includes: ["Guaranteed 24-hr SLAs (Standard)", "Unused hours rollover support (30 days limit)"],
        addOns: ["24/7 emergency pager setup", "Staging environment hosting"],
        faq: [{ q: "What happens if we require more hours in a month?", a: "Retainer tier users get priority over-allocation at discounted rates, billed at standard end-of-month cycles." }]
      },
      {
        label: "Website Technical & UX Audits",
        short: "Complete web speed, code quality, accessibility, and UX checks.",
        long: "Discover structural bottlenecks on your live site. We audit page loading delays, review codebase quality, verify security configurations, trace UX conversion hurdles, and build a prioritized checklist to optimize performance.",
        deliverables: ["Pre-audit alignment call", "Site technical tests & logs", "Prioritized items catalog", "Suggested code corrections overview", "Review call session"],
        timeline: "5-15 days",
        pricing: { basic: "INR 2,499", standard: "INR 7,499", premium: "INR 19,999+" },
        tech: ["Lighthouse analyzer", "Cloud security crawlers", "UX heatmaps"],
        includes: ["Pragmatic audit outcomes catalog PDF", "1-hr discussion session"],
        addOns: ["Direct codebase optimization support", "Quarterly automated audit runs"],
        faq: [{ q: "Do you implement the suggested improvements?", a: "Yes. We outline them clearly so your internal team can apply them, or you can commission MaVionix India Private Limited to implement them as a Website Development sprint." }]
      }
    ]
  }
];

export const FAQ_LIST: ServiceFaq[] = [
  {
    category: "services",
    q: "What services does MaVionix India Private Limited offer?",
    a: "MaVionix India Private Limited specializes exclusively in two core services: 1) AI Solutions (custom AI chatbots, WhatsApp AI bots, RAG knowledge assistants, workflow automation, CRM pipelines, predictive analytics, AI content workflows, and AI team enablement), and 2) Website Development (business websites, e-commerce stores, landing pages, custom web apps, website UI/UX architecture, technical SEO & speed optimization, cloud deployment, and ongoing website care).",
    keywords: ["what", "services", "offer", "capabilities", "skills", "agency", "provide", "ai solutions", "website development"]
  },
  {
    category: "timeline",
    q: "How long does a typical project take?",
    a: "Small to mid-size deliverables (e.g., standard landing page, WordPress business setup, WhatsApp AI bot, or website UI/UX kit) typically take 2-6 weeks. Custom web applications, SaaS-style portals, or extensive AI automation bundles take 6-12+ weeks, structured around precise milestones: 1) Strategy & Discovery, 2) Mockups & Web UX Design, 3) Active Building & Tests, 4) Integration & Quality Check, and 5) Launch Handoff & walkthroughs.",
    keywords: ["how long", "timeline", "duration", "duration time", "weeks", "months", "days", "milestones"]
  },
  {
    category: "pricing",
    q: "What are your pricing options?",
    a: "We structure pricing to suit project requirements: 1) Fixed-Scope Packages (ideal for defined deliverables such as a landing page, business website, or standard WhatsApp AI bot), 2) Milestone-Based Billing (ideal for larger Custom Web Apps and AI platforms, paying as each chunk completes), and 3) Monthly Retainers (for priority website coding, cloud hosting care, automated backups, and ongoing technical health checks). Sharing your target budget range allows us to configure optimal options.",
    keywords: ["pricing", "cost", "options", "models", "budget", "billing", "how much", "rate", "rate cards"]
  },
  {
    category: "support",
    q: "Do you provide support after delivery?",
    a: "Yes. Each MaVionix India Private Limited package is delivered with custom staff video guides and standard handoff documentation. We offer dedicated Monthly Maintenance Retainers (handling regular security patches, off-site cloud backups, speed audits, and support-ticket response times under 4 hours) so your websites and AI systems maintain peak performance.",
    keywords: ["support", "maintenance", "after delivery", "help desk", "bug fixes", "service agreements", "sla", "crashes"]
  },
  {
    category: "technical",
    q: "Which technologies do you work with?",
    a: "We deploy modern stacks across Website Development and AI Solutions. Frontends: React, TypeScript, Next.js, and Tailwind CSS. Backends: Node.js, Express, Python (FastAPI/Flask), SQL, and NoSQL databases. Hosting cloud: Amazon Web Services (AWS), Google Cloud Platform (GCP), Vercel, Firebase, and Cloudflare. AI logic: Google Gemini SDK, OpenAI API, LangChain frameworks, vector databases, and n8n/Make-driven automation pipelines.",
    keywords: ["technologies", "tech stack", "languages", "libraries", "node", "react", "tailwindcss", "python", "aws", "gcp", "database"]
  },
  {
    category: "services",
    q: "How do I start a project with MaVionix India Private Limited?",
    a: "To begin, submit your project brief through our online Project Request Form, or message us directly on WhatsApp. We typically review your context in 24 hours, coordinate a brief 30-minute Strategy Call to align on deliverables, write a clear scope and quote proposal, and begin active building once the plan is approved.",
    keywords: ["start project", "onboarding", "briefs", "how to start", "proposal", "contract", "kickoff"]
  },
  {
    category: "services",
    q: "Which industries do you specialize in?",
    a: "We deliver AI Solutions and Website Development across diverse, high-growth sectors, tailoring architectures for: E-commerce storefronts, Healthcare / clinical workflows, online EdTech platforms, Real Estate portals, corporate B2B services, Hospitality, Logistics, Manufacturing, and digital SaaS products.",
    keywords: ["industries", "sectors", "clients", "healthcare", "real estate", "ecommerce", "edtech", "saas", "domains"]
  },
  {
    category: "technical",
    q: "Can you build a custom AI chatbot for my business?",
    a: "Yes. We build AI chatbots trained specifically on your product PDFs, FAQs, documentation, or site links using RAG vectors. The chat reads, interprets, and answers users accurately without making up values, complete with human helper handoff paths, support ticket integrations (e.g. Zendesk), or sales lead qualifications.",
    keywords: ["bot", "chatbot", "custom chatbot", "ai bot", "sales assistant", "grounding", "lies", "meta", "whatsapp"]
  },
  {
    category: "services",
    q: "Can MaVionix India Private Limited redesign my existing website instead of building from scratch?",
    a: "Yes. We can audit your current website, preserve the useful content and visual assets, then rebuild weak sections for better speed, mobile layout, conversion flow, accessibility, and SEO structure. If the old stack is limiting growth, we recommend a phased rebuild so your live business is not disrupted.",
    keywords: ["redesign", "existing website", "revamp", "old site", "conversion", "mobile layout"]
  },
  {
    category: "services",
    q: "Do you provide both UI/UX design and development for websites in one package?",
    a: "Yes. Our Website Development engagements include UI/UX planning, responsive interface design, frontend development, backend setup, AI integrations, testing, launch support, and handoff documentation. We can also execute in phased milestones starting with wireframes and design systems before full engineering.",
    keywords: ["design and development", "full package", "ui ux", "frontend", "backend", "handoff"]
  },
  {
    category: "services",
    q: "Can you connect my website with WhatsApp, forms, CRM, or Google Sheets?",
    a: "Yes. We regularly connect websites and AI bots with WhatsApp click-to-chat flows, form submissions, Google Sheets, email alerts, HubSpot, Zoho CRM, payment gateways, booking calendars, and custom dashboards. The exact integration plan depends on your tools and approval access.",
    keywords: ["integrations", "whatsapp", "forms", "crm", "google sheets", "hubspot", "zoho", "calendar"]
  },
  {
    category: "services",
    q: "Do you build e-commerce stores?",
    a: "Yes. We build e-commerce storefronts with product catalogs, checkout flows, payment gateway setup, shipping rules, basic analytics, and mobile-optimized product pages. Depending on your product count and operations needs, we may recommend Shopify, WooCommerce, or a custom web app.",
    keywords: ["ecommerce", "shopify", "woocommerce", "store", "checkout", "products", "payment"]
  },
  {
    category: "services",
    q: "Can you create web UI visual systems, interactive decks, and digital interface assets?",
    a: "Yes — as part of our Website Development service, we craft web-ready visual systems, color and typography CSS tokens, SVG icon sets, responsive component layouts, and interactive browser-based presentation portals. We do not offer standalone offline print or general graphic design packages.",
    keywords: ["web ui", "design system", "visual system", "interactive deck", "tokens", "components"]
  },
  {
    category: "timeline",
    q: "Can you deliver urgent projects faster?",
    a: "Sometimes. We can offer expedited delivery when the scope is clear, content is ready, and required approvals are available quickly. Rush timelines may require a priority fee and a reduced first-release scope so quality does not suffer.",
    keywords: ["urgent", "rush", "fast delivery", "expedited", "quick", "deadline"]
  },
  {
    category: "timeline",
    q: "What can delay a project timeline?",
    a: "Common delays include late content, unclear requirements, pending payment gateway approvals, slow domain or hosting access, third-party API restrictions, and large revision changes after approval. We reduce delays by defining milestones and access requirements before active build work begins.",
    keywords: ["delay", "late", "requirements", "access", "approval", "revision", "gateway"]
  },
  {
    category: "timeline",
    q: "Do you work in milestones?",
    a: "Yes. Larger projects are usually divided into discovery, design, build, integration, testing, launch, and handoff milestones. This keeps progress visible and lets you approve each major stage before the next one begins.",
    keywords: ["milestones", "stages", "phases", "approval", "progress", "workflow"]
  },
  {
    category: "timeline",
    q: "How quickly can a landing page go live?",
    a: "A focused landing page can often go live within 5-10 working days if inputs, web assets, domain access, and form requirements are ready. More advanced animation, payment, CRM, or multilingual AI setups can extend the schedule.",
    keywords: ["landing page", "go live", "launch", "5 days", "10 days", "domain"]
  },
  {
    category: "pricing",
    q: "Do you require advance payment?",
    a: "Yes. Most projects begin with an advance payment to reserve production time and confirm the scope. Larger projects can be split into milestone payments tied to design approval, build completion, integration, and launch handoff.",
    keywords: ["advance", "payment", "deposit", "milestone payment", "invoice", "billing"]
  },
  {
    category: "pricing",
    q: "Can you work within a fixed budget?",
    a: "Yes. Share your target budget and must-have outcomes, and we will recommend the strongest scope that fits. If the requested scope is larger than the budget, we suggest a phased MVP plan instead of overpromising.",
    keywords: ["fixed budget", "budget", "mvp", "scope", "affordable", "phased"]
  },
  {
    category: "pricing",
    q: "Are domain, hosting, paid plugins, or API fees included?",
    a: "Third-party costs such as domains, hosting, premium plugins, email services, API usage, WhatsApp provider fees, and payment gateway charges are usually billed separately unless they are explicitly included in your proposal. We list expected external costs before launch.",
    keywords: ["domain", "hosting", "plugins", "api fees", "third party", "whatsapp fees", "gateway"]
  },
  {
    category: "pricing",
    q: "Do you offer monthly retainers?",
    a: "Yes. Retainers can cover website care, minor page updates, uptime checks, analytics reviews, AI automation monitoring, bug support, and priority development hours. The right retainer depends on how often your systems change after launch.",
    keywords: ["retainer", "monthly", "maintenance", "priority", "updates", "support plan"]
  },
  {
    category: "support",
    q: "What happens after launch?",
    a: "After launch, we verify forms, links, analytics, performance, mobile layouts, and core AI/web integrations. We also provide handoff guidance so your team understands how to request edits, review leads, and manage routine updates.",
    keywords: ["after launch", "handoff", "forms", "analytics", "performance", "training"]
  },
  {
    category: "support",
    q: "Do you fix bugs after delivery?",
    a: "Yes. Bugs related to the agreed project scope are handled during the included post-delivery support window. New features, major design changes, third-party policy changes, or issues caused by external edits may require a separate update quote.",
    keywords: ["bugs", "bug fix", "warranty", "post delivery", "support window", "changes"]
  },
  {
    category: "support",
    q: "Will you train my team to use the website or dashboard?",
    a: "Yes. We provide practical handoff guidance, and for many packages we record a walkthrough showing how to update web pages, check submissions, manage products, or use AI admin dashboards. Team workshops can be added for larger workflows.",
    keywords: ["training", "walkthrough", "team", "dashboard", "admin", "content updates"]
  },
  {
    category: "support",
    q: "Can you maintain websites built by another developer?",
    a: "Yes, after a technical audit. We first review the codebase, hosting, plugins, security status, and access setup. If the current build is unstable, we may recommend repair work before accepting a maintenance retainer.",
    keywords: ["maintain old website", "another developer", "audit", "plugins", "security", "repair"]
  },
  {
    category: "technical",
    q: "Will my website be mobile responsive?",
    a: "Yes. Mobile responsiveness is standard across our website and web app builds. We test core pages across common screen sizes and tune spacing, navigation, text scaling, forms, and call-to-action layouts for mobile users.",
    keywords: ["mobile", "responsive", "screen sizes", "phone", "tablet", "layout"]
  },
  {
    category: "technical",
    q: "Do you set up analytics and conversion tracking?",
    a: "Yes. We can configure tools such as Google Analytics, Google Tag Manager, Meta Pixel, event tracking, form submission tracking, and basic conversion funnels directly within your website build. Exact setup depends on your stack and consent requirements.",
    keywords: ["analytics", "tracking", "gtm", "meta pixel", "conversion", "events", "funnels"]
  },
  {
    category: "technical",
    q: "How do you protect business data in AI automations?",
    a: "We use scoped access, environment variables, private API keys, minimal data sharing, role-based permissions where available, and clear separation between client knowledge bases. For sensitive projects, we can also sign NDAs and document data handling boundaries.",
    keywords: ["security", "data protection", "ai automation", "api keys", "nda", "privacy", "permissions"]
  },
  {
    category: "technical",
    q: "Can you migrate my old website to a new platform?",
    a: "Yes. We can migrate content, media, pages, forms, domains, DNS settings, and basic SEO metadata to a new platform. For larger sites, we create a migration checklist to reduce downtime and preserve important URLs.",
    keywords: ["migration", "old website", "new platform", "dns", "seo", "urls", "downtime"]
  },
  {
    category: "technical",
    q: "Do you optimize site speed and Core Web Vitals?",
    a: "Yes. We optimize images, scripts, caching, layout stability, font loading, hosting configuration, and unnecessary plugin usage. For existing sites, we begin with a speed audit and then prioritize fixes based on business impact.",
    keywords: ["speed", "core web vitals", "performance", "cache", "images", "lcp", "cls"]
  }
];

export const TESTIMONIALS: Testimonial[] = [
  {
    name: "Rohit Sneha",
    role: "HR Head",
    company: "HiringTech",
    reviewDate: "Mar 2026",
    content: "MaVionix India Private Limited's team designed and deployed an automated WhatsApp candidate qualifying chatbot for our recruitment cycles. It deflects repetitive questions, tracks basic credentials, and exports results directly into our Sheet databases. Our onboarding turnaround times plummeted by 40%!",
    ratingValue: 4.9,
    serviceTag: "AI Solutions",
    impactMetric: "−40% Turnaround",
    avatar: "https://images.unsplash.com/photo-1568602471122-7832951cc4c5?auto=format&fit=crop&crop=faces&w=200&h=200&q=85"
  },
  {
    name: "Aman Kapoor",
    role: "CEO",
    company: "D2C Apparel Brand",
    reviewDate: "Nov 2026",
    content: "We partnered with MaVionix India Private Limited for an entire website redesign and conversion audit. They optimized our page loading times from 6.8 seconds to sub-2 seconds, set up seamless Shopify catalog syncs, and mapped streamlined cart checkouts. Our conversion metrics jumped 40% in a single month!",
    ratingValue: 4.6,
    serviceTag: "Website Development",
    impactMetric: "+40% Conversions",
    avatar: "https://images.unsplash.com/photo-1547425260-76bcadfb4f2c?auto=format&fit=crop&crop=faces&w=200&h=200&q=85"
  },
  {
    name: "Priya Arora",
    role: "Sales Head",
    company: "UrbanBuild Realty",
    reviewDate: "Jun 2026",
    content: "Our team needed an active, reliable lead qualification chatbot to coordinate 24/7 inbound inquiries on multiplatform layouts. The Botpress/Node-driven hybrid designed by MaVionix India Private Limited gathers prospect locations, matches matching properties, and notifies on-duty reps on WhatsApp instantly. Flawless execution!",
    ratingValue: 5.0,
    serviceTag: "AI Solutions",
    impactMetric: "24/7 Lead Capture",
    avatar: "https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&crop=faces&w=200&h=200&q=85"
  },
  {
    name: "Sneha Malhotra",
    role: "Founder",
    company: "EduLeap",
    reviewDate: "Sep 2026",
    content: "From custom website UI/UX design systems and interactive Figma prototypes to building a fast web platform and auto-scoring AI lead qualification backend, MaVionix India Private Limited delivered a comprehensive Website Development and AI Solutions package. Professional communication and measurable business results.",
    ratingValue: 4.7,
    serviceTag: "AI + Web",
    impactMetric: "Full-Stack Build",
    avatar: "https://images.unsplash.com/photo-1551836022-deb4988cc6c0?auto=format&fit=crop&crop=faces&w=200&h=200&q=85"
  },
  {
    name: "Karan Malhotra",
    role: "Director",
    company: "CarePlus Diagnostics",
    reviewDate: "Dec 2026",
    content: "MaVionix India Private Limited integrated a grounded AI appointment and lab-report assistant on our website and WhatsApp desk. Patients get instant answers on test prep, branches, and pricing round the clock — cutting repetitive front-desk phone calls by 62% within six weeks.",
    ratingValue: 4.8,
    serviceTag: "AI Solutions",
    impactMetric: "−62% Support Calls",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&crop=faces&w=200&h=200&q=85"
  },
  {
    name: "Meera Nair",
    role: "Co-Founder",
    company: "WanderStay Hotels",
    reviewDate: "Jan 2026",
    content: "Our legacy booking site was losing mobile guests at checkout. MaVionix India Private Limited rebuilt it in React with crisp room showcases, instant availability search, and fast image optimization. Direct website bookings rose 53% in the very first quarter after launch.",
    ratingValue: 4.5,
    serviceTag: "Website Development",
    impactMetric: "+53% Direct Bookings",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&crop=faces&w=200&h=200&q=85"
  },
  {
    name: "Daniel Brooks",
    role: "VP Operations",
    company: "NorthStar Freight",
    reviewDate: "Aug 2026",
    content: "We used to spend hours manually copying quote requests from emails into spreadsheets. MaVionix India Private Limited engineered an automated AI triage workflow synced straight to our CRM with real-time Slack alerts — saving our dispatch team roughly 18 hours every week.",
    ratingValue: 4.9,
    serviceTag: "AI Solutions",
    impactMetric: "18 hrs/wk Saved",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&crop=faces&w=200&h=200&q=85"
  },
  {
    name: "Ananya Deshmukh",
    role: "Product Lead",
    company: "FinLedger Cloud",
    reviewDate: "May 2026",
    content: "Clean TypeScript code, crisp responsive UI/UX across every phone and laptop size, and a 98 Lighthouse performance score straight out of deployment. Their engineering discipline and transparent weekly previews made launching effortless.",
    ratingValue: 4.8,
    serviceTag: "Website Development",
    impactMetric: "98 Lighthouse Score",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&crop=faces&w=200&h=200&q=85"
  },
  {
    name: "Marcus Reid",
    role: "Founder",
    company: "BrightDesk SaaS",
    reviewDate: "Oct 2026",
    content: "MaVionix India Private Limited embedded a custom RAG documentation copilot directly inside our marketing site and dashboard. Trial users now get accurate onboarding answers in seconds, response speed is 3× faster, and our support backlog dropped noticeably.",
    ratingValue: 5.0,
    serviceTag: "AI Solutions",
    impactMetric: "3× Faster Replies",
    avatar: "https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&crop=faces&w=200&h=200&q=85"
  },
  {
    name: "Kavita Joshi",
    role: "Managing Partner",
    company: "Apex Legal Advisory",
    reviewDate: "Jul 2026",
    content: "We needed an authoritative, modern web presence paired with instant client intake. MaVionix India Private Limited delivered a refined website with structured SEO pages and automated consultation booking that more than doubled our qualified monthly inquiries.",
    ratingValue: 4.8,
    serviceTag: "Website Development",
    impactMetric: "2.4× Inquiries",
    avatar: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&crop=faces&w=200&h=200&q=85"
  }
];

export const FUTURE_GOALS: FutureGoal[] = [
  {
    year: "2026",
    title: "Global Client Expansion",
    description: "Delivering AI Solutions and Website Development to small business operations and growing teams beyond Indian boundaries through fully structured, rapid, remote-delivery pipelines."
  },
  {
    year: "2027",
    title: "Proprietary AI SaaS Assets",
    description: "Designing and deploying focused, subscription-based AI tools to make database operations and automated qualifying accessible for small businesses."
  },
  {
    year: "2028",
    title: "Applied AI Innovations Hub",
    description: "Opening an experimental research segment between Rohini, Delhi - 110085 and Modinagar, Ghaziabad - 201204 to experiment with optimized micro-LLM configurations and custom on-premise pipeline setups."
  },
  {
    year: "2029",
    title: "Domain-Specific AI Classrooms",
    description: "Developing pre-configured, context-aligned training packages for EdTech, automated Healthcare routing, and clinical scheduling databases."
  },
  {
    year: "2030",
    title: "Global Automation Excellence",
    description: "To be recognized as a premier, high-quality AI Solutions and Website Development partner known for clean code, prompt delivery timelines, and measurable outcomes."
  }
];

export const CERTIFICATIONS: Certification[] = [
  { name: "Ministry of MSME, Govt. of India Registered", status: "Active Status", badgeType: "award" },
  { name: "DPIIT Department of Startup India Recognition", status: "Applied / Active Review", badgeType: "shield" },
  { name: "National Career Services Govt. of India Registered", status: "Active Status Verified", badgeType: "check" },
  { name: "OpenAI API Integration Specialized Partners Focus", status: "Applied Expert Focus", badgeType: "medal" }
];
