import React, { useEffect, useRef, useState } from 'react';
import { getLocalChatFallback } from '../utils/localChatFallback';
import { AnimatePresence, motion } from 'motion/react';
import { Send, Trash2, X } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

const STARTER_PROMPTS = [
  'What services does MaVionix offer?',
  'What are your pricing packages?',
  'Tell me about MaVionix Academy',
  'How can I contact your team?',
];

const formatNowTime = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const INITIAL_MESSAGE: ChatMessage = {
  role: 'assistant',
  content:
    'Hi! I am **MaVi**, your assistant at **MaVionix India Private Limited**. Ask me about our **AI Solutions**, **Website Development**, **pricing**, **timelines**, or **MaVionix Academy**.',
};

const formatInline = (text: string) => {
  const tokens = text.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (/^https?:\/\//.test(token)) {
      return (
        <a
          key={idx}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-purple-400/70 underline-offset-2 font-medium break-all hover:text-[#401070] dark:hover:text-[#e9d5ff]"
        >
          {token.replace(/^https?:\/\//, '')}
        </a>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
};

const renderMessageText = (content: string) => {
  const lines = content.split('\n');
  return lines.map((line, index) => {
    const trimmed = line.trim();
    if (/^[-•*]\s+/.test(trimmed)) {
      return (
        <div key={index} className="flex items-start gap-2 mt-1 first:mt-0">
          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-purple-500 dark:bg-[#c878f8]" />
          <span className="min-w-0 flex-1">{formatInline(trimmed.replace(/^[-•*]\s+/, ''))}</span>
        </div>
      );
    }
    return (
      <React.Fragment key={index}>
        {formatInline(line)}
        {index < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
};

const BOT_AVATAR_SRC = '/mavionix-logo.png';
const CHAT_STORAGE_KEY = 'mavionix-ai-chat';

const loadSavedMessages = (): ChatMessage[] => {
  if (typeof window === 'undefined') return [INITIAL_MESSAGE];
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [INITIAL_MESSAGE];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.role && parsed[0]?.content) {
      return parsed.slice(-24).map((m: ChatMessage) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: String(m.content),
        ...(m.timestamp ? { timestamp: String(m.timestamp) } : {}),
      }));
    }
  } catch {
    // Ignore malformed saved history
  }
  return [INITIAL_MESSAGE];
};

export default function AIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(loadSavedMessages);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const chatBottomRef = useRef<HTMLDivElement>(null);
  const widgetRootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const focusTimer = window.setTimeout(() => {
      if (window.innerWidth >= 768) inputRef.current?.focus();
    }, 150);

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (widgetRootRef.current && !widgetRootRef.current.contains(target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // Ignore storage errors
    }
  }, [messages]);

  const handleSend = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    setInputText('');
    const userMsg: ChatMessage = { role: 'user', content: trimmed, timestamp: formatNowTime() };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 14000);
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          pageContext: window.location.hash || window.location.pathname,
          messages: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      window.clearTimeout(timeoutId);

      if (!response.ok) throw new Error('Chat request failed');
      const data = await response.json();
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            data.text ||
            'Please reach us at contactmavionix@gmail.com or WhatsApp +91 70651-32579.',
          timestamp: formatNowTime(),
        },
      ]);
    } catch {
      const local = getLocalChatFallback(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: local.text,
          timestamp: formatNowTime(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    try {
      window.localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setMessages([{ ...INITIAL_MESSAGE, timestamp: formatNowTime() }]);
  };

  return (
    <div
      id="mavionix-ai-assistant"
      ref={widgetRootRef}
      className="fixed bottom-[max(0.85rem,env(safe-area-inset-bottom))] right-[max(0.85rem,env(safe-area-inset-right))] sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:right-[max(1.25rem,env(safe-area-inset-right))] z-50"
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label="MaVi Chat Assistant"
            className="ai-widget-panel absolute bottom-[54px] right-0 w-[min(352px,calc(100vw-1.7rem))] h-[min(460px,calc(100dvh-6.25rem))] sm:w-[368px] sm:h-[490px] max-w-[calc(100vw-1.7rem)] rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0b1020] shadow-[0_18px_48px_-14px_rgba(15,23,42,0.35)] flex flex-col overflow-hidden"
          >
            {/* Simple Header */}
            <div className="ai-widget-header flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={BOT_AVATAR_SRC}
                  alt="MaVi"
                  className="h-8 w-8 rounded-full object-contain bg-slate-950 p-0.5 ring-1 ring-white/25 shrink-0"
                />
                <div className="min-w-0 leading-tight">
                  <h4 className="text-sm font-bold text-white truncate">MaVi</h4>
                  <p className="text-[11px] text-purple-100/85 truncate">MaVionix Assistant</p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleClear}
                  title="Clear chat"
                  aria-label="Clear chat history"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close chat"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="ai-widget-body flex-1 min-h-0 overflow-y-auto px-3.5 py-3.5 space-y-3 bg-slate-50/70 dark:bg-[#080c18]">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={idx}
                    className={`flex flex-col max-w-[88%] ${isUser ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                  >
                    <div
                      className={`px-3.5 py-2.5 text-[13px] leading-relaxed break-words rounded-2xl ${
                        isUser
                          ? 'ai-widget-bubble-user rounded-br-sm text-white'
                          : 'ai-widget-bubble-bot rounded-bl-sm border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {renderMessageText(msg.content)}
                    </div>
                    {msg.timestamp && (
                      <span className="mt-1 px-1 text-[10px] text-slate-400 dark:text-slate-500 tabular-nums">
                        {msg.timestamp}
                      </span>
                    )}
                  </div>
                );
              })}

              {isLoading && (
                <div className="mr-auto inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] px-4 py-3">
                  <span className="sr-only">MaVi is typing</span>
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      className="h-1.5 w-1.5 rounded-full bg-purple-500 dark:bg-[#c878f8]"
                      animate={{ opacity: [0.35, 1, 0.35] }}
                      transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.16 }}
                    />
                  ))}
                </div>
              )}

              {messages.length === 1 && !isLoading && (
                <div className="pt-1 flex flex-col gap-1.5">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] px-3 py-2 text-left text-[12.5px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#582090] dark:hover:border-[#c878f8] transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              <div ref={chatBottomRef} />
            </div>

            {/* Minimal Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend(inputText);
              }}
              className="ai-widget-input-row flex items-center gap-2 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#0b1020] px-3 py-2.5 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask anything about MaVionix..."
                disabled={isLoading}
                maxLength={800}
                className="ai-widget-input flex-1 min-w-0 h-9 rounded-full border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-900 px-3.5 text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#582090] focus:outline-none focus:ring-2 focus:ring-purple-500/20 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isLoading || !inputText.trim()}
                aria-label="Send message"
                style={{ backgroundColor: '#6d28d9', color: '#ffffff' }}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:opacity-40 transition-opacity cursor-pointer"
              >
                <Send size={14} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clean Launcher */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen((prev) => !prev)}
        className="ai-widget-fab flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border-2 border-purple-300/60 dark:border-[#b85ee6]/55 shadow-lg cursor-pointer"
        aria-label={isOpen ? 'Close chat' : 'Open chat with MaVi'}
        title="Chat with MaVi"
      >
        {isOpen ? (
          <X size={18} className="text-white" />
        ) : (
          <img
            src={BOT_AVATAR_SRC}
            alt="Chat with MaVi"
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-full object-contain bg-slate-950 p-0.5"
          />
        )}
      </motion.button>
    </div>
  );
}
