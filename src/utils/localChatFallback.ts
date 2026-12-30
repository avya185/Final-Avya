import rulesData from '../../data/rules.json';

export interface LocalChatAction {
  label: string;
  prompt?: string;
  href?: string;
}

export interface LocalChatReply {
  text: string;
  sources: Array<{ uri: string; title: string }>;
  intent: string;
  nextActions: LocalChatAction[];
  isFallback: boolean;
}

const STOPWORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'do', 'does', 'did', 'you', 'your', 'i', 'we',
  'to', 'of', 'for', 'and', 'or', 'in', 'on', 'with', 'can', 'will', 'what',
  'how', 'much', 'my', 'me', 'it', 'this', 'that', 'be', 'have', 'has', 'about',
  'tell', 'please', 'want', 'need', 'get', 'give', 'some', 'any', 'from',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

function buildActions(_intent: string): LocalChatAction[] {
  return [];
}

/**
 * Client-side grounded FAQ matcher powered directly by data/rules.json.
 * Guarantees accurate AI Solutions & Website Development replies even if
 * the backend /api/chat endpoint is offline or deployed as a static site.
 */
export function getLocalChatFallback(userQuery: string): LocalChatReply {
  const raw = userQuery.trim().toLowerCase();

  if (raw && raw.length <= 48) {
    for (const st of rulesData.smalltalk || []) {
      try {
        if (new RegExp(st.regex, 'i').test(raw) && st.replies?.length) {
          return {
            text: st.replies[0],
            sources: [],
            intent: st.id === 'greetings' ? 'welcome' : 'discovery',
            nextActions: buildActions(st.id === 'greetings' ? 'services' : 'discovery'),
            isFallback: true,
          };
        }
      } catch {
        // Skip invalid pattern
      }
    }
  }

  const tokens = tokenize(raw);
  let best: { faq: (typeof rulesData.faqList)[number]; score: number } | null = null;
  for (const faq of rulesData.faqList || []) {
    let score = 0;
    for (const kw of faq.keywords || []) {
      const lk = kw.toLowerCase();
      if (lk.includes(' ') && raw.includes(lk)) score += 3.5;
    }
    const kwTokens = new Set((faq.keywords || []).flatMap((kw) => tokenize(kw)));
    const qTokens = new Set(tokenize(faq.q || ''));
    const aTokens = new Set(tokenize(faq.a || ''));
    for (const t of tokens) {
      if (kwTokens.has(t)) score += 1.8;
      if (qTokens.has(t)) score += 0.65;
      if (t.length > 2 && aTokens.has(t)) score += 0.35;
    }
    if (!best || score > best.score) best = { faq, score };
  }

  if (best && best.score >= 1.5) {
    const intent = best.faq.category || 'discovery';
    return {
      text: best.faq.a,
      sources: best.faq.sources || [],
      intent,
      nextActions: buildActions(intent),
      isFallback: true,
    };
  }

  return {
    text:
      'I can help with **AI Solutions**, **Website Development**, **pricing**, **timelines**, **MaVionix Academy**, or contact info. You can also reach us on **WhatsApp (+91 70651-32579)** or **contactmavionix@gmail.com**.',
    sources: [],
    intent: 'handoff',
    nextActions: [],
    isFallback: true,
  };
}
