import React, { useLayoutEffect, useRef, useState } from 'react';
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
import { useWorkspaceAssistant } from '../assistant/WorkspaceAssistant';
import { PERIODS, periodLabel, type Period } from '../overview/metrics';
import { SteepComposer } from './common/SteepComposer';
import { ResponsiveSheet } from './common/ResponsiveSheet';
import SpinnerBars from './common/SpinnerBars';
import type { useHorizontalResize } from '../hooks/useHorizontalResize';
import { useViewport } from '../hooks/useViewport';
import { AssistantMarkdown } from './AssistantMarkdown';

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
  resize: ReturnType<typeof useHorizontalResize>;
}

const timeOptions = PERIODS.map((days) => ({ id: String(days), label: `Last ${days} days` }));
const starterPrompts = [
  'Show inbound chat volume by market',
  'Where did AI resolution grow in this period?',
  'How to configure WABA Webhook HMAC SHA-256?',
  'Draft a warm retail greeting prompt',
];
const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const updatedLabel = (updatedAt: number) => Date.now() - updatedAt < 60_000 ? 'Just now' : dateFormat.format(updatedAt);

export const AskAnythingIsland: React.FC<AskAnythingIslandProps> = ({ isOpen, onClose, resize }) => {
  const assistant = useWorkspaceAssistant();
  const { activeId, session, turns, input, setInput, historyOpen: isHistoryDrawerOpen, setHistoryOpen: setIsHistoryDrawerOpen,
    search: historySearch, setSearch: setHistorySearch, category: selectedCategory, setCategory: setSelectedCategory } = assistant;
  const { isDesktop } = useViewport();
  const { width: panelWidth, isResizing, startResize } = resize;
  const [openEvidence, setOpenEvidence] = useState<Record<string, boolean>>({});
  const transcript = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const lastTurn = turns.at(-1);
  const filteredSessions = selectedCategory === 'inbox_copilot' || selectedCategory === 'bot_studio' ? [] : assistant.sessions;
  useLayoutEffect(() => { pinned.current = true; }, [activeId, isOpen]);
  useLayoutEffect(() => {
    const element = transcript.current;
    if (isOpen && pinned.current && element) element.scrollTop = element.scrollHeight;
  }, [activeId, isOpen, lastTurn?.id, lastTurn?.answer, lastTurn?.status]);

  const sendPrompt = async (question: string) => {
    if (await assistant.send(question)) setInput('');
  };

  const panelInner = (
    <div className="w-full h-full flex flex-col justify-between relative bg-transparent">
      {/* Top Header */}
      <header className="h-[52px] lg:h-[48px] px-3 lg:px-2 flex items-center justify-between shrink-0 border-b border-[var(--edge-island-sep)] bg-transparent z-20">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setIsHistoryDrawerOpen(!isHistoryDrawerOpen)}
            className={`flex items-center gap-2 text-[13px] lg:text-[12.5px] font-medium transition-colors cursor-pointer px-2.5 min-h-[40px] lg:min-h-0 lg:py-1.5 rounded-lg border max-w-[220px] truncate ${
              isHistoryDrawerOpen
                ? 'bg-[var(--app-table-hover)] border-[var(--edge-session-toggle)] text-[var(--fg-primary)]'
                : 'border-transparent text-[var(--fg-primary-90)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)]'
            }`}
            title="Switch or manage conversations"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
            <span className="truncate">
              {session?.title ?? 'New AI chat'}
            </span>
            <ChevronsUpDown className="w-3 h-3 text-[var(--fg-muted-alt)] shrink-0 ml-0.5" />
          </button>
        </div>

        {/* Right Header Actions */}
        <div className="flex items-center gap-0.5 text-[var(--fg-muted)] shrink-0">
          <button
            type="button"
            onClick={() => void assistant.newChat()}
            className="min-w-[40px] min-h-[40px] lg:min-w-0 lg:min-h-0 lg:p-1.5 flex items-center justify-center rounded-md hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer"
            title="Start new conversation"
            aria-label="Start new conversation"
          >
            <Plus className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsHistoryDrawerOpen(!isHistoryDrawerOpen)}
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
                onClick={() => void assistant.newChat()}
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
              {assistant.historyLoading ? (
                <div className="py-12 flex justify-center"><SpinnerBars label="Loading chats…" /></div>
              ) : filteredSessions.length === 0 ? (
                <div className="py-12 text-center text-[var(--fg-muted-alt)] text-[12px]">
                  No chats found
                </div>
              ) : (
                filteredSessions.map((s) => {
                  const isSelected = s.id === activeId;
                  return (
                    <div
                      key={s.id}
                      onClick={() => assistant.selectChat(s.id)}
                      onKeyDown={(event) => {
                        if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                          event.preventDefault();
                          assistant.selectChat(s.id);
                        }
                      }}
                      role="button"
                      tabIndex={0}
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
                            {updatedLabel(s.updatedAt)}
                          </span>
                          <button
                            type="button"
                            onClick={(event) => { event.stopPropagation(); void assistant.archive(s.id); }}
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
              {filteredSessions.length > 0 && assistant.moreHistory && (
                <button type="button" onClick={assistant.moreHistory} className="px-3 py-2 text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]">Load more chats</button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Content */}
      {activeId && !session && turns.length === 0 ? (
        <div className="p-4 flex-1 flex items-center justify-center"><SpinnerBars label="Loading conversation…" /></div>
      ) : turns.length === 0 ? (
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
            Ask about WhatsApp analytics or workspace operations.
          </p>

          <div className="space-y-2">
            {starterPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendPrompt(prompt)}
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
                    session?.category === 'analytics' ? 'bg-[#3b82f6]' : 'bg-[#10b981]'
                  }`}
                />
                <span>{session?.category === 'analytics' ? 'Analytics' : 'How-To Guide'}</span>
              </span>
              <span className="truncate text-[var(--fg-muted-alt)]">· Workspace</span>
            </div>
            <span className="tabular-nums text-[var(--fg-faint-alt)] shrink-0 text-[10.5px]">
              {session ? updatedLabel(session.updatedAt) : 'Just now'}
            </span>
          </div>

          <div ref={transcript} onScroll={(event) => {
            const element = event.currentTarget;
            pinned.current = element.scrollHeight - element.scrollTop - element.clientHeight < 44;
          }} aria-label="Assistant conversation" className="flex-1 overflow-y-auto scrollbar-thin px-4 py-4 space-y-5 overscroll-contain">
            {assistant.moreTurns && (
              <button type="button" onClick={assistant.moreTurns} className="text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]">Load earlier messages</button>
            )}
            {turns.map((t) => {
              const isExp = openEvidence[t.id] ?? false;
              const isGenerating = t.status === 'queued' || t.status === 'streaming';
              const canRetry = (t.status === 'failed' || t.status === 'cancelled') && t.id === lastTurn?.id;
              return (
                <div key={t.id} className="space-y-3.5 text-[13px] md:text-[12.5px]">
                  <div className="flex justify-end">
                    <div className="px-3.5 py-2 rounded-2xl bg-[var(--app-bubble-user)] text-[var(--fg-primary)] max-w-[85%] leading-relaxed select-text">
                      {t.question}
                    </div>
                  </div>

                  <div className="space-y-2 leading-relaxed select-text">
                    {t.evidence.length > 0 && (
                      <>
                        <button
                          type="button"
                          aria-expanded={isExp}
                          onClick={() => setOpenEvidence((prev) => ({ ...prev, [t.id]: !isExp }))}
                          className="flex items-center gap-1 text-[11.5px] text-[var(--fg-muted-alt)] hover:text-[var(--fg-primary)] cursor-pointer py-1 md:py-0"
                        >
                          <span>Sources</span>
                          {isExp ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                        </button>
                        {isExp && (
                          <ul className="pl-2.5 border-l border-[var(--edge-reasoning)] text-[11.5px] text-[var(--fg-muted)]">
                            {t.evidence.map((entry, index) => (
                              <li key={index}>{entry.tool.replaceAll('_', ' ')} · {entry.from !== undefined && entry.to !== undefined
                                ? periodLabel(entry.from, entry.to) : 'Requested range unavailable'}</li>
                            ))}
                          </ul>
                        )}
                      </>
                    )}
                    {t.answer && <AssistantMarkdown content={t.answer} />}
                    {isGenerating && <div className="flex items-center gap-2 text-[11.5px] text-[var(--fg-muted)]">
                      <span role="status">{t.answer ? 'Writing response…' : 'Thinking…'}</span>
                      {session?.activeTurnId === t.id && (
                        <button type="button" onClick={() => void assistant.cancel(t.id)}
                          className="rounded px-2 py-1 hover:bg-[var(--app-header-hover-alt)] hover:text-[var(--fg-primary)]">Stop</button>
                      )}
                    </div>}
                    {t.error && <p role="status" className="text-[12px] text-[var(--fg-muted)]">{t.error}</p>}
                    {t.status === 'cancelled' && <p role="status" className="text-[12px] text-[var(--fg-muted)]">Response stopped</p>}
                    {canRetry && <button type="button" onClick={() => void assistant.retry(t.id)}
                      className="rounded px-2 py-1 text-[11.5px] text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)]">Retry response</button>}
                    {t.evidence.some((entry) => entry.from !== undefined) && (
                      <div className="inline-flex items-center gap-1 text-[11.5px] text-[var(--link-source)]">
                        <FileText className="w-3 h-3" />
                        <span>Workspace Overview</span>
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
        {assistant.error && <p role="alert" className="px-2 pb-2 text-[12px] text-[var(--fg-muted)]">{assistant.error}</p>}
        <SteepComposer
          value={input}
          onChange={setInput}
          onSubmit={() => void sendPrompt(input)}
          isSubmitting={assistant.waiting}
          timePeriod={String(assistant.days)}
          timeOptions={timeOptions}
          onTimeChange={(days) => assistant.setDays(Number(days) as Period)}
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
