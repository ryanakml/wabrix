import React, { useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  ChevronsUpDown,
  Plus,
  PanelRight,
  Clock,
  Sparkles,
  ChevronDown,
  ChevronRight,
  FileText,
  Search,
  Trash2,
  MessageSquare,
} from 'lucide-react';
import type {
  AIChatSession,
  AIChatCategory,
  AIChatTurn,
} from '../state/aiChatStore';
import {
  INITIAL_SESSIONS,
  CATEGORY_CONFIG,
} from '../state/aiChatStore';
import { SteepComposer } from './common/SteepComposer';
import { ResponsiveSheet } from './common/ResponsiveSheet';
import { useHorizontalResize } from '../hooks/useHorizontalResize';
import { useViewport } from '../hooks/useViewport';

interface AskTriggerButtonProps {
  onClick: () => void;
  tabIndex?: number;
}

/**
 * Steep bottom-right purple AI button:
 * Compact circle by default -> Smoothly expands to "Ask anything" on hover.
 */
export const AskAnythingTrigger: React.FC<AskTriggerButtonProps> = ({ onClick, tabIndex }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      tabIndex={tabIndex}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      data-testid="ask-anything-trigger"
      data-touch-target="primary"
      aria-label="Ask anything"
      layout
      transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
      className="min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 md:h-9 rounded-full bg-[var(--action-accent-purple-bg)] hover:bg-[var(--action-accent-purple-hover)] border border-[var(--action-accent-purple-border)] text-[var(--action-accent-purple-fg)] shadow-xl flex items-center justify-center px-3 md:px-2.5 cursor-pointer select-none overflow-hidden"
      title="Ask anything"
    >
      {/* Steep Chat Bubble + Sparkle Icon */}
      <span className="w-4 h-4 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4">
          <path
            d="M4.5 3.5H15.5C16.6046 3.5 17.5 4.39543 17.5 5.5V12.5C17.5 13.6046 16.6046 14.5 15.5 14.5H8.5L4.5 17.5V14.5C3.39543 14.5 2.5 13.6046 2.5 12.5V5.5C2.5 4.39543 3.39543 3.5 4.5 3.5Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M11.5 6.8L12.05 8.25L13.5 8.8L12.05 9.35L11.5 10.8L10.95 9.35L9.5 8.8L10.95 8.25L11.5 6.8Z"
            fill="currentColor"
          />
        </svg>
      </span>

      <AnimatePresence initial={false}>
        {hovered && (
          <motion.span
            initial={{ width: 0, opacity: 0, marginLeft: 0 }}
            animate={{ width: 'auto', opacity: 1, marginLeft: 8 }}
            exit={{ width: 0, opacity: 0, marginLeft: 0 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.26 }}
            className="hidden md:inline text-[12.5px] font-medium text-[var(--action-accent-purple-fg)] whitespace-nowrap pr-1 overflow-hidden"
          >
            Ask anything
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
};

export interface AskAnythingIslandProps {
  isOpen: boolean;
  onClose: () => void;
  onExpandToFullStudio?: () => void;
  contextSubject?: string;
  initialSessionId?: string | null;
}

/**
 * Steep Separate Right Floating AI Island with Full Conversation History Management.
 * Renders as a docked resizable split island on desktop (>=1024px) and an accessible
 * slide-over drawer on mobile/tablet (<1024px) while preserving all session/draft state.
 */
export const AskAnythingIsland: React.FC<AskAnythingIslandProps> = ({
  isOpen,
  onClose,
  contextSubject,
  initialSessionId,
}) => {
  const { isDesktop } = useViewport();
  const [sessions, setSessions] = useState<AIChatSession[]>(INITIAL_SESSIONS);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    initialSessionId ?? 'session-analytics-1'
  );
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<AIChatCategory>('all');
  const [input, setInput] = useState('');
  const [timePeriod, setTimePeriod] = useState('this_month');
  const { width: panelWidth, isResizing, startResize } = useHorizontalResize({
    initialWidth: 360,
    minWidth: 320,
    maxWidth: 640,
    maxRatio: 0.52,
  });
  const [openReasoning, setOpenReasoning] = useState<Record<string, boolean>>({
    'turn-a1': true,
    'turn-s1': true,
  });

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || null,
    [sessions, activeSessionId]
  );

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (selectedCategory !== 'all' && s.category !== selectedCategory) {
        return false;
      }
      if (
        historySearch &&
        !s.title.toLowerCase().includes(historySearch.toLowerCase()) &&
        !s.snippet.toLowerCase().includes(historySearch.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [sessions, selectedCategory, historySearch]);

  const starterPrompts = contextSubject
    ? [
        `Summarize ${contextSubject}'s conversation`,
        `Draft grounded reply from store SOP`,
        `Are we within the 24h Meta reply window?`,
      ]
    : [
        'Show inbound chat volume by market',
        'Where did AI resolution grow this month?',
        'How to configure WABA Webhook HMAC SHA-256?',
        'Draft a warm retail greeting prompt',
      ];

  const handleStartNewChat = () => {
    setActiveSessionId(null);
    setIsHistoryDrawerOpen(false);
  };

  const handleSelectSession = (id: string) => {
    setActiveSessionId(id);
    setIsHistoryDrawerOpen(false);
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSessionId === id) {
      setActiveSessionId(null);
    }
  };

  const sendPrompt = (q: string) => {
    if (!q.trim()) return;
    const lower = q.toLowerCase();

    let category: 'inbox_copilot' | 'analytics' | 'guidance' | 'bot_studio' =
      'guidance';
    let categoryLabel = 'How-To Guide';
    let title = q.slice(0, 38) + (q.length > 38 ? '...' : '');

    if (
      lower.includes('volume') ||
      lower.includes('sla') ||
      lower.includes('resolution') ||
      lower.includes('growth') ||
      lower.includes('rate') ||
      lower.includes('metric') ||
      lower.includes('target')
    ) {
      category = 'analytics';
      categoryLabel = 'Analytics';
    } else if (
      lower.includes('summarize') ||
      lower.includes('sop') ||
      lower.includes('sarah') ||
      lower.includes('nailan') ||
      lower.includes('customer') ||
      lower.includes('reply') ||
      lower.includes('order') ||
      contextSubject
    ) {
      category = 'inbox_copilot';
      categoryLabel = 'Support Copilot';
    } else if (
      lower.includes('prompt') ||
      lower.includes('persona') ||
      lower.includes('guardrail') ||
      lower.includes('tone') ||
      lower.includes('debounce')
    ) {
      category = 'bot_studio';
      categoryLabel = 'Bot Studio';
    }

    const newTurn: AIChatTurn = {
      id: `turn-${Date.now()}`,
      question: q,
      reasoning:
        category === 'analytics'
          ? 'Querying workspace telemetry, Meta webhook ingress events, and monthly SLA deflection models.'
          : category === 'inbox_copilot'
          ? `Inspecting indexed vector chunks in store-sop-2026.pdf and active 24h Meta session context for ${
              contextSubject || 'customer'
            }.`
          : category === 'bot_studio'
          ? 'Evaluating tone mirroring guidelines, burst debouncer, and prompt injection shield rules.'
          : 'Querying Foyer platform documentation, Meta Cloud API v23.0 specs, and administrator guides.',
      answer:
        category === 'analytics'
          ? 'Inbound WhatsApp volume reached 14.8K messages (+18.4% MoM) with 86.4% autonomous AI resolution and 1.8s median first-response time. Zero SLA breaches detected in the last 7 days.'
          : category === 'inbox_copilot'
          ? `Berdasarkan SOP dan katalog resmi: Pesanan sebelum pukul 14:00 WIB langsung diproses dan dikirim di hari yang sama via J&T Express. Garansi retur gratis berlaku 7 hari.`
          : category === 'bot_studio'
          ? 'Sistem prompt diperbarui dengan parameter debounce 3.5s, natural Indonesian tone, dan threshold anti-injection 0.92.'
          : 'Untuk mengaktifkan HMAC verification: Buka WABA Gateway > Targets, salin Webhook Secret, dan validasi header X-Hub-Signature-256 pada payload ingress.',
      source:
        category === 'inbox_copilot'
          ? 'store-sop-2026.pdf · §2.1'
          : category === 'analytics'
          ? 'WABA Operations · Overview'
          : 'Foyer Documentation',
      time: 'Just now',
    };

    setOpenReasoning((prev) => ({ ...prev, [newTurn.id]: true }));
    setInput('');

    if (!activeSessionId) {
      const newSession: AIChatSession = {
        id: `session-${Date.now()}`,
        title,
        category,
        categoryLabel,
        snippet: newTurn.answer.slice(0, 85) + '...',
        updatedAt: 'Just now',
        contextPage: contextSubject || 'Workspace',
        turns: [newTurn],
      };
      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
    } else {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? {
                ...s,
                snippet: newTurn.answer.slice(0, 85) + '...',
                updatedAt: 'Just now',
                turns: [...s.turns, newTurn],
              }
            : s
        )
      );
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    sendPrompt(input);
  };

  const panelInner = (
    <div className="w-full h-full flex flex-col justify-between relative bg-transparent">
      {/* Top Header */}
      <header className="h-[52px] lg:h-[48px] px-3 lg:px-2 flex items-center justify-between shrink-0 border-b border-[var(--edge-island-sep)] bg-transparent z-20">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setIsHistoryDrawerOpen((prev) => !prev)}
            className={`flex items-center gap-2 text-[13px] lg:text-[12.5px] font-medium transition-colors cursor-pointer px-2.5 min-h-[40px] lg:min-h-0 lg:py-1.5 rounded-lg border max-w-[220px] truncate ${
              isHistoryDrawerOpen
                ? 'bg-[var(--app-table-hover)] border-[var(--edge-session-toggle)] text-[var(--fg-primary)]'
                : 'border-transparent text-[var(--fg-primary-90)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)]'
            }`}
            title="Switch or manage conversations"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
            <span className="truncate">
              {activeSession ? activeSession.title : 'New AI chat'}
            </span>
            <ChevronsUpDown className="w-3 h-3 text-[var(--fg-muted-alt)] shrink-0 ml-0.5" />
          </button>
        </div>

        {/* Right Header Actions */}
        <div className="flex items-center gap-0.5 text-[var(--fg-muted)] shrink-0">
          <button
            type="button"
            onClick={handleStartNewChat}
            className="min-w-[40px] min-h-[40px] lg:min-w-0 lg:min-h-0 lg:p-1.5 flex items-center justify-center rounded-md hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer"
            title="Start new conversation"
            aria-label="Start new conversation"
          >
            <Plus className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsHistoryDrawerOpen((prev) => !prev)}
            className={`min-w-[40px] min-h-[40px] lg:min-w-0 lg:min-h-0 lg:p-1.5 flex items-center justify-center rounded-md transition-colors cursor-pointer ${
              isHistoryDrawerOpen
                ? 'text-[var(--fg-primary)] bg-[var(--app-table-hover)]'
                : 'hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)]'
            }`}
            title="Conversation History"
            aria-label="Conversation History"
          >
            <Clock className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] lg:min-w-0 lg:min-h-0 lg:p-1.5 flex items-center justify-center rounded-md hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer"
            title={isDesktop ? 'Minimize panel' : 'Close panel'}
            aria-label={isDesktop ? 'Minimize panel' : 'Close panel'}
          >
            {isDesktop ? <PanelRight className="w-3.5 h-3.5" /> : <X className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Conversation History Drawer */}
      <AnimatePresence>
        {isHistoryDrawerOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="absolute inset-x-0 top-[52px] lg:top-[48px] bottom-0 z-30 bg-[var(--app-canvas)] flex flex-col border-t border-[var(--edge-island-drawer)]"
          >
            <div className="px-3.5 py-3 flex items-center justify-between border-b border-[var(--edge-island-drawer)]">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-medium text-[var(--fg-primary)]">
                  Recent chats
                </span>
                <span className="text-[11px] text-[var(--fg-count)] tabular-nums">
                  ({filteredSessions.length})
                </span>
              </div>
              <button
                type="button"
                onClick={handleStartNewChat}
                className="flex items-center gap-1.5 px-2.5 py-1.5 lg:px-2 lg:py-1 rounded-md text-[12px] lg:text-[11.5px] text-[var(--fg-icon)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-hover)] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New chat</span>
              </button>
            </div>

            <div className="p-3 border-b border-[var(--edge-island-drawer)] space-y-2">
              <div className="h-[38px] md:h-[30px] rounded-lg bg-[var(--app-input-search)] border border-[var(--edge-search-input)] focus-within:border-[#3b82f6] px-2.5 flex items-center gap-2 transition-colors">
                <Search className="w-3.5 h-3.5 text-[var(--fg-faint)] shrink-0" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search chats..."
                  className="w-full bg-transparent text-[16px] md:text-[12px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] focus:outline-none select-text"
                />
                {historySearch && (
                  <button
                    type="button"
                    onClick={() => setHistorySearch('')}
                    className="text-[var(--fg-faint)] hover:text-[var(--fg-primary)] cursor-pointer p-1"
                    aria-label="Clear search"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5 text-[11.5px]">
                {(
                  [
                    { id: 'all', label: 'All', dot: null },
                    { id: 'analytics', label: 'Analytics', dot: 'bg-[#3b82f6]' },
                    { id: 'inbox_copilot', label: 'Support', dot: 'bg-[#a855f7]' },
                    { id: 'guidance', label: 'Guide', dot: 'bg-[#10b981]' },
                    { id: 'bot_studio', label: 'Persona', dot: 'bg-[#f59e0b]' },
                  ] as const
                ).map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 md:py-1 rounded-full whitespace-nowrap transition-colors cursor-pointer shrink-0 border ${
                        isActive
                          ? 'bg-[var(--app-chip-active)] text-[var(--fg-primary)] border-[var(--edge-chip-active)] font-medium shadow-sm'
                          : 'bg-[var(--app-chip-idle)] text-[var(--fg-muted)] border-[var(--edge-card-inner)] hover:text-[var(--fg-primary)] hover:border-[var(--edge-divider-chip)]'
                      }`}
                    >
                      {cat.dot && (
                        <span className={`w-2 h-2 rounded-full ${cat.dot} shrink-0`} />
                      )}
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin p-2 space-y-1">
              {filteredSessions.length === 0 ? (
                <div className="py-12 text-center text-[var(--fg-muted-alt)] text-[12px]">
                  No chats found
                </div>
              ) : (
                filteredSessions.map((s) => {
                  const isSelected = s.id === activeSessionId;
                  return (
                    <div
                      key={s.id}
                      onClick={() => handleSelectSession(s.id)}
                      className={`px-3 py-2.5 rounded-xl transition-all cursor-pointer group relative ${
                        isSelected
                          ? 'bg-[var(--app-session-selected)] text-[var(--fg-primary)]'
                          : 'hover:bg-[var(--app-session-hover)] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] md:text-[12.5px] font-medium text-[var(--fg-primary)] truncate">
                          {s.title}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] text-[var(--fg-count)] tabular-nums lg:group-hover:hidden">
                            {s.updatedAt}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteSession(s.id, e)}
                            className="flex lg:hidden lg:group-hover:flex items-center justify-center w-7 h-7 lg:w-4 lg:h-4 rounded text-[var(--fg-muted)] hover:text-[#ef4444] transition-colors cursor-pointer"
                            title="Delete conversation"
                            aria-label={`Delete ${s.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5 lg:w-3 lg:h-3" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-0.5 text-[11.5px] text-[var(--fg-muted-alt)] truncate leading-normal">
                        {s.snippet}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Content */}
      {!activeSession || activeSession.turns.length === 0 ? (
        <div className="flex-1 flex flex-col justify-center px-6 sm:px-9 overflow-y-auto scrollbar-thin">
          <div className="w-[116px] h-[116px] self-end mr-2 mb-2 pointer-events-none opacity-95">
            <img
              src="/assets/steep/ill-magic-dark-B2QrUOjr.png"
              alt="Ask Foyer AI"
              className="w-full h-full object-contain"
            />
          </div>

          <h3 className="text-[15.5px] font-semibold text-[var(--fg-primary)] mb-2">
            How can I help?
          </h3>
          <p className="text-[12px] text-[var(--fg-muted)] mb-3">
            Ask about WhatsApp analytics, store policies, or guidance.
          </p>

          <div className="space-y-2">
            {starterPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendPrompt(prompt)}
                className="w-full flex items-start gap-2.5 text-left py-1.5 md:py-0 text-[13px] md:text-[12px] text-[var(--fg-body-soft)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer group"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--sparkle-accent)] shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                <span>{prompt}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="shrink-0 px-3 py-2.5 bg-[var(--app-canvas)] border-b border-[var(--edge-island-sep)] flex items-center justify-between text-[11px] text-[var(--fg-subtle)] z-10">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--app-session-pill)] border border-[var(--edge-session-pill)] text-[11px] font-medium text-[var(--fg-primary)] shrink-0">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    activeSession.category === 'analytics'
                      ? 'bg-[#3b82f6]'
                      : activeSession.category === 'inbox_copilot'
                      ? 'bg-[#a855f7]'
                      : activeSession.category === 'guidance'
                      ? 'bg-[#10b981]'
                      : 'bg-[#f59e0b]'
                  }`}
                />
                <span>{CATEGORY_CONFIG[activeSession.category].label}</span>
              </span>
              {activeSession.contextPage && (
                <span className="truncate text-[var(--fg-muted-alt)]">
                  · {activeSession.contextPage}
                </span>
              )}
            </div>
            <span className="tabular-nums text-[var(--fg-faint-alt)] shrink-0 text-[10.5px]">
              {activeSession.updatedAt}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-thin px-4 py-4 space-y-5 overscroll-contain">
            {activeSession.turns.map((t) => {
              const isExp = openReasoning[t.id] ?? false;
              return (
                <div key={t.id} className="space-y-3.5 text-[13px] md:text-[12.5px]">
                  <div className="flex justify-end">
                    <div className="px-3.5 py-2 rounded-2xl bg-[var(--app-bubble-user)] text-[var(--fg-primary)] max-w-[85%] leading-relaxed select-text">
                      {t.question}
                    </div>
                  </div>

                  <div className="space-y-2 leading-relaxed select-text">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenReasoning((prev) => ({
                          ...prev,
                          [t.id]: !isExp,
                        }))
                      }
                      className="flex items-center gap-1 text-[11.5px] text-[var(--fg-muted-alt)] hover:text-[var(--fg-primary)] cursor-pointer py-1 md:py-0"
                    >
                      <span>Reasoning</span>
                      {isExp ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                    </button>

                    {isExp && (
                      <div className="pl-2.5 border-l border-[var(--edge-reasoning)] text-[11.5px] text-[var(--fg-muted)]">
                        {t.reasoning}
                      </div>
                    )}

                    <p className="text-[var(--fg-body)] whitespace-pre-line">
                      {t.answer}
                    </p>

                    {t.source && (
                      <div className="inline-flex items-center gap-1 text-[11.5px] text-[var(--link-source)]">
                        <FileText className="w-3 h-3" />
                        <span>{t.source}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Composer */}
      <div className="p-2.5 pb-[max(10px,env(safe-area-inset-bottom))] lg:pb-2.5 shrink-0 border-t border-[var(--edge-island-sep)] bg-[var(--app-canvas)]">
        <SteepComposer
          value={input}
          onChange={setInput}
          onSubmit={() => handleSubmit()}
          timePeriod={timePeriod}
          onTimeChange={setTimePeriod}
          placeholder="Ask anything (analytics, SOP, guide, prompt)..."
        />
      </div>
    </div>
  );

  if (!isDesktop) {
    return (
      <ResponsiveSheet
        isOpen={isOpen}
        onClose={onClose}
        variant="drawer"
        side="right"
        ariaLabel="Ask Foyer AI"
        testId="ask-anything-sheet"
        className="bg-[var(--app-canvas)]"
      >
        {panelInner}
      </ResponsiveSheet>
    );
  }

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.aside
          data-testid="ask-anything-docked"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: panelWidth, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={
            isResizing
              ? { duration: 0 }
              : { type: 'spring', bounce: 0, duration: 0.34 }
          }
          className="h-full shrink-0 flex flex-col select-none relative z-0 overflow-hidden bg-transparent pl-3"
        >
          {/* Left-edge Resize Handle */}
          <div
            onMouseDown={startResize}
            title="Drag to resize sidebar"
            className="absolute left-0 top-2 bottom-2 w-3 cursor-col-resize z-30 flex items-center justify-center group"
          >
            <div
              className={`w-[2px] h-10 rounded-full transition-colors ${
                isResizing
                  ? 'bg-[var(--resize-handle-active)]'
                  : 'bg-transparent group-hover:bg-[var(--edge-strong)]'
              }`}
            />
          </div>

          {panelInner}
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
