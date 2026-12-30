import fs from 'fs';
import path from 'path';

export type ChatAction = { label: string; prompt?: string; href?: string };

export interface ChatPayload {
  text: string;
  sources: Array<{ uri: string; title: string }>;
  intent: string;
  nextActions: ChatAction[];
}

interface SmalltalkEntry {
  id: string;
  regex: string;
  replies: string[];
}

interface RuleFaqEntry {
  q: string;
  a: string;
  category: string;
  keywords: string[];
  sources?: Array<{ uri: string; title: string }>;
}

interface RulesConfig {
  emergency: {
    text: string;
    sources?: Array<{ uri: string; title: string }>;
    intent?: string;
  };
  smalltalk: SmalltalkEntry[];
  faqList: RuleFaqEntry[];
  services?: any[];
}

const DEFAULT_RULES: RulesConfig = {
  emergency: {
    text: 'Thank you for reaching out! We are currently experiencing high request volumes. Please text us on WhatsApp (+91 70651-32579) or email contactmavionix@gmail.com to schedule your direct consultation.',
    sources: [{ uri: 'https://wa.me/917065132579', title: 'MaVionix India Private Limited on WhatsApp' }],
    intent: 'handoff',
  },
  smalltalk: [],
  faqList: [],
};

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'do', 'does', 'did', 'you', 'your', 'i', 'we',
  'to', 'of', 'for', 'and', 'or', 'in', 'on', 'with', 'can', 'will', 'what',
  'how', 'much', 'my', 'me', 'it', 'this', 'that', 'be', 'have', 'has', 'about',
  'tell', 'please', 'want', 'need', 'get', 'give', 'some', 'any', 'from',
]);

let rulesConfig: RulesConfig = DEFAULT_RULES;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

function scoreEntry(queryTokens: string[], rawQuery: string, entry: RuleFaqEntry): number {
  let score = 0;

  for (const kw of entry.keywords || []) {
    const lk = kw.toLowerCase();
    if (lk.includes(' ') && rawQuery.includes(lk)) score += 3.5;
  }

  const kwTokens = new Set((entry.keywords || []).flatMap((kw) => tokenize(kw)));
  for (const t of queryTokens) {
    if (kwTokens.has(t)) score += 1.8;
  }

  const qTokens = new Set(tokenize(entry.q || ''));
  for (const t of queryTokens) {
    if (qTokens.has(t)) score += 0.65;
  }

  const aTokens = new Set(tokenize(entry.a || ''));
  for (const t of queryTokens) {
    if (t.length > 2 && aTokens.has(t)) score += 0.35;
  }

  return score;
}

/**
 * Loads curated FAQ, smalltalk, and emergency rules from data/rules.json.
 */
export function initializeRuleEngine(rulesPath?: string): void {
  const target = rulesPath || path.resolve(process.cwd(), 'data/rules.json');
  try {
    const raw = fs.readFileSync(target, 'utf8');
    const parsed = JSON.parse(raw) as Partial<RulesConfig>;
    rulesConfig = {
      emergency: parsed.emergency || DEFAULT_RULES.emergency,
      smalltalk: Array.isArray(parsed.smalltalk) ? parsed.smalltalk : [],
      faqList: Array.isArray(parsed.faqList) ? parsed.faqList : [],
      services: Array.isArray(parsed.services) ? parsed.services : [],
    };
    console.log(
      `[RuleEngine] Loaded ${rulesConfig.faqList.length} FAQ rules & ${rulesConfig.smalltalk.length} smalltalk patterns from ${path.basename(target)}.`
    );
  } catch (err: any) {
    console.warn(`[RuleEngine] Could not load ${target}; using built-in defaults:`, err?.message || err);
    rulesConfig = DEFAULT_RULES;
  }
}

/**
 * Returns a grounded FAQ or smalltalk reply when live LLM providers are unavailable.
 */
export function getIntelligentFallback(
  messages: Array<{ role?: string; content?: string }>,
  mode = 'sales',
  buildNextActions?: (intent: string) => ChatAction[],
  addSmartFollowup?: (text: string, intent: string, lastMsg: string) => string,
  inferChatIntent?: (lastMsg: string, mode: string) => string
): ChatPayload {
  if (rulesConfig.faqList.length === 0 && rulesConfig.smalltalk.length === 0) {
    initializeRuleEngine();
  }

  const lastUserMsg =
    [...(messages || [])].reverse().find((m) => m.role === 'user' && typeof m.content === 'string')
      ?.content?.trim() || '';
  const rawQuery = lastUserMsg.toLowerCase();

  const makeActions = (intent: string): ChatAction[] =>
    typeof buildNextActions === 'function'
      ? buildNextActions(intent)
      : [
          { label: 'Open WhatsApp', href: 'https://wa.me/917065132579' },
          { label: 'Email Desk', href: 'mailto:contactmavionix@gmail.com' },
        ];

  const intent =
    typeof inferChatIntent === 'function' ? inferChatIntent(rawQuery, mode) : mode || 'discovery';

  // 1) Check exact smalltalk patterns first (greetings, gratitude, goodbye, yes/no)
  if (rawQuery && rawQuery.length <= 48) {
    for (const st of rulesConfig.smalltalk) {
      try {
        if (new RegExp(st.regex, 'i').test(rawQuery) && st.replies.length > 0) {
          const reply = st.replies[Math.floor(Math.random() * st.replies.length)];
          return {
            text: reply,
            sources: [],
            intent: st.id === 'greetings' ? 'welcome' : intent,
            nextActions: makeActions(st.id === 'greetings' ? 'services' : intent),
          };
        }
      } catch {
        // Ignore malformed pattern in rules.json
      }
    }
  }

  // 2) Score against curated FAQ knowledge base (last user message weighted strongest)
  const queryTokens = tokenize(rawQuery);
  if (queryTokens.length > 0) {
    let best: { entry: RuleFaqEntry; score: number } | null = null;
    for (const entry of rulesConfig.faqList) {
      const score = scoreEntry(queryTokens, rawQuery, entry);
      if (!best || score > best.score) {
        best = { entry, score };
      }
    }

    if (best && best.score >= 1.5) {
      const finalIntent = best.entry.category || intent;
      const body =
        typeof addSmartFollowup === 'function'
          ? addSmartFollowup(best.entry.a, finalIntent, rawQuery)
          : best.entry.a;
      return {
        text: body,
        sources: best.entry.sources || [],
        intent: finalIntent,
        nextActions: makeActions(finalIntent),
      };
    }
  }

  // 3) Helpful domain-focused fallback when question doesn't match an exact rule
  const baseText =
    'MaVionix India Private Limited specializes exclusively in **AI Solutions** (custom AI chatbots, WhatsApp bots, RAG assistants, and n8n workflow automations) and **Website Development** (high-speed React/Vite websites, e-commerce stores, custom web apps, UI/UX architecture, and technical SEO).\n\n' +
    'For a tailored answer or fixed-scope quote, share your project goal, target timeline, and rough budget — or message our team directly on **WhatsApp (+91 70651-32579)** or **contactmavionix@gmail.com**.';

  return {
    text: typeof addSmartFollowup === 'function' ? addSmartFollowup(baseText, intent, rawQuery) : baseText,
    sources: [
      { uri: 'https://wa.me/917065132579', title: 'WhatsApp MaVionix India Private Limited (+91 70651-32579)' },
      { uri: 'mailto:contactmavionix@gmail.com', title: 'Email contactmavionix@gmail.com' },
    ],
    intent,
    nextActions: makeActions(intent),
  };
}

/**
 * Safe emergency handler if an unexpected exception occurs in /api/chat.
 */
export function getEmergencyResponse(
  buildNextActions?: (intent: string) => ChatAction[]
): ChatPayload {
  const intent = rulesConfig.emergency.intent || 'handoff';
  return {
    text: rulesConfig.emergency.text,
    sources: rulesConfig.emergency.sources || [],
    intent,
    nextActions:
      typeof buildNextActions === 'function'
        ? buildNextActions(intent)
        : [
            { label: 'Open WhatsApp', href: 'https://wa.me/917065132579' },
            { label: 'Email Desk', href: 'mailto:contactmavionix@gmail.com' },
          ],
  };
}
