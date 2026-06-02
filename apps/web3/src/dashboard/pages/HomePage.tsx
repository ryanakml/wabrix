import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { FunctionReturnType } from 'convex/server';
import { ConvexError } from 'convex/values';
import type { api } from '@wabrix/backend/convex/_generated/api';
import { motion } from 'motion/react';
import { useMotionPreference } from '../../preferences/motionPreference';
import { Calendar, ChevronDown, HelpCircle, MessageSquare, RotateCcw, Sparkles, Users, X } from 'lucide-react';
import { SteepComposer } from '../components/common/SteepComposer';
import { SteepDropdown } from '../components/common/SteepDropdown';
import { PageHeader } from '../components/common/PageHeader';
import { ResponsiveSheet } from '../components/common/ResponsiveSheet';
import { MetricDetail, NeedsAttention, OverviewBento, type MetricSelection } from '../overview/OverviewBento';
import { demoSnapshot } from '../overview/demo';
import {
  DAY_MS, DEFINITIONS, PERIODS, emptySnapshot, metricValue, metricSubtitle, periodLabel,
  type AnalysisSession, type MetricKey, type Period, type Snapshot,
} from '../overview/metrics';

export type RecentConversation = FunctionReturnType<typeof api.dashboard.getOverviewRecentMessagesState>['recentMessages'][number];

export interface HomePageProps {
  days: Period;
  onPeriodChange: (days: Period) => void;
  snapshot?: Snapshot;
  dataMode?: 'demo' | 'seeded' | 'live';
  greetingName?: string;
  overviewControls?: ReactNode;
  recentChats?: RecentConversation[];
  recentChatsLoading?: boolean;
  onOpenRecentChat?: (chat: RecentConversation) => void;
  analysisHistory?: AnalysisSession[];
  analyze?: (question: string, keys: MetricKey[]) => Promise<AnalysisSession>;
  onConnectDataSource: () => void;
  onTryDemoData: () => void;
  onInviteTeammate: () => void;
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  onOpenMobileNav?: () => void;
  workspaceInitial?: string;
  workspaceName?: string;
  onOpenWorkspace?: () => void;
  onOpenSearch?: () => void;
  onNavigateToKnowledge?: () => void;
}

const EASE_STEEP = [0.22, 1, 0.36, 1] as const;
const PERIOD_OPTIONS = PERIODS.map((days) => ({ id: String(days), label: `Last ${days} days` }));
const ANALYSIS_ERRORS: Readonly<Record<string, string>> = {
  OVERVIEW_QUESTION_INVALID: 'Enter a question between 1 and 2,000 characters.',
  OVERVIEW_AI_PROVIDER_REQUIRED: 'Configure an active AI provider in Bot Studio to analyze workspace metrics.',
  OVERVIEW_AI_USAGE_LIMIT: 'This workspace has reached its AI usage limit.',
};
const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' });
const snapshotDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
function activityAge(createdAt: number, now: number) {
  const minutes = Math.max(0, Math.floor((now - createdAt) / 60_000));
  if (minutes === 0) return 'Just now';
  if (minutes < 60) return relativeTime.format(-minutes, 'minute');
  if (minutes < 1440) return relativeTime.format(-Math.floor(minutes / 60), 'hour');
  return relativeTime.format(-Math.floor(minutes / 1440), 'day');
}

function demoAnswer(question: string, keys: MetricKey[], snapshot: Snapshot): string {
  const matched = (Object.keys(DEFINITIONS) as MetricKey[]).filter((key) =>
    question.toLowerCase().includes(DEFINITIONS[key][0].toLowerCase()),
  );
  const selected = keys.length ? keys : matched.length ? matched : ['inbound', 'resolution', 'handoffs'] as const;
  return selected.map((key) => {
    const entry = snapshot.metrics[key];
    const label = DEFINITIONS[key][0];
    if (!entry) return `${label} · Not enough data`;
    if (key === 'attention' || key === 'gaps') {
      const matchingRows = entry.rows?.filter((row) => question.toLowerCase().includes(row.label.toLowerCase()));
      const rows = matchingRows?.length ? matchingRows : entry.rows ?? [];
      return [label, ...rows.map(({ label, value }) => `${label} · ${value}`)].join('\n');
    }
    return [label, metricValue(key, entry.value, true), metricSubtitle(key, entry)].filter(Boolean).join(' · ');
  }).join('\n\n');
}

export function HomePage({
  days, onPeriodChange, snapshot, dataMode = 'live', greetingName, overviewControls, recentChats = [], recentChatsLoading, onOpenRecentChat, analysisHistory, analyze,
  onConnectDataSource, onTryDemoData, onInviteTeammate, isSidebarOpen = true, onToggleSidebar, onOpenMobileNav,
  workspaceInitial, workspaceName, onOpenWorkspace, onOpenSearch, onNavigateToKnowledge,
}: HomePageProps) {
  const { reducedMotion } = useMotionPreference();
  const [hasData, setHasData] = useState(true);
  const [clock, setClock] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const [showDemo, setShowDemo] = useState(false);
  const [askQuery, setAskQuery] = useState('');
  const [selection, setSelection] = useState<MetricSelection | null>(null);
  const [showMetricPicker, setShowMetricPicker] = useState(false);
  const [metricMentions, setMetricMentions] = useState<MetricKey[]>([]);
  const [demoChats, setDemoChats] = useState<AnalysisSession[]>([]);
  const [activeChat, setActiveChat] = useState<AnalysisSession | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const inputRegion = useRef<HTMLDivElement>(null);

  const isDemo = showDemo || dataMode === 'demo';
  const demo = useMemo(() => demoSnapshot(days), [days]);
  const view = isDemo ? demo : snapshot ?? emptySnapshot(days, clock);
  const snapshotCutoff = isDemo || (dataMode === 'seeded' && snapshot) ? view.to - DAY_MS : undefined;
  const savedAnalyses = isDemo ? demoChats : analysisHistory ?? [];
  const otherAnalyses = savedAnalyses.filter((chat) => chat.id !== activeChat?.id);
  const open = (keys: MetricKey[], title: string = DEFINITIONS[keys[0]][0], rowLabel?: string) => setSelection({ keys, title, rowLabel });
  const handleActivateDemo = () => {
    setShowDemo(true);
    setHasData(true);
    onTryDemoData();
  };
  const handleResetToEmpty = () => {
    setShowDemo(false);
    setHasData(false);
  };

  async function runAnalysis(question: string, keys: MetricKey[] = []) {
    if (!question.trim() || submitting) return;
    setAnalysisError('');
    if (!isDemo && !analyze) {
      setAnalysisError('Connect a workspace to analyze its metrics.');
      return;
    }
    setSubmitting(true);
    try {
      const chat = isDemo ? {
        id: crypto.randomUUID(), question: question.trim(), answer: demoAnswer(question.trim(), keys, view),
        createdAt: Date.now(), from: view.from, to: view.to,
      } : await analyze!(question.trim(), keys);
      if (isDemo) setDemoChats((chats) => [chat, ...chats].slice(0, 5));
      setAskQuery('');
      setMetricMentions([]);
      setActiveChat(chat);
    } catch (error) {
      const code = error instanceof ConvexError && typeof error.data === 'string' ? error.data : undefined;
      setAnalysisError(
        code && Object.hasOwn(ANALYSIS_ERRORS, code) ? ANALYSIS_ERRORS[code]
          : 'Analysis could not be completed. Try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleAskSubmit(event?: FormEvent) {
    event?.preventDefault();
    void runAnalysis(askQuery, metricMentions);
  }

  const handlePeriodChange = (period: string) => onPeriodChange(Number(period) as Period);

  return (
    <div className="flex-1 flex flex-col h-full text-[var(--fg-primary)] relative overflow-hidden">
      <PageHeader title="Overview" isSidebarOpen={isSidebarOpen} onToggleSidebar={onToggleSidebar}
        onOpenMobileNav={onOpenMobileNav} workspaceInitial={workspaceInitial} workspaceName={workspaceName}
        onOpenWorkspace={onOpenWorkspace} onOpenSearch={onOpenSearch}
        actions={<>
          {overviewControls}
          {hasData ? <>
            <SteepDropdown value={String(days)} onChange={handlePeriodChange} options={PERIOD_OPTIONS}
              headerTitle="Time" align="right" widthClass="w-[190px]"
              customTrigger={(selected, isOpen) => (
                <button type="button" aria-label={`Overview date range, ${selected?.label}`} aria-expanded={isOpen}
                  className={`flex min-h-[44px] md:min-h-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-[12px] cursor-pointer transition-colors ${isOpen
                    ? 'bg-[var(--app-header-hover)] text-[var(--fg-primary)]'
                    : 'text-[var(--fg-muted)] hover:bg-[var(--app-header-hover)] hover:text-[var(--fg-primary)]'}`}>
                  {selected?.label}
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            />
            <button type="button" data-testid="home-toggle-empty" aria-label="Switch back to onboarding empty state"
              title="Empty state" onClick={handleResetToEmpty}
              className="min-h-[36px] md:min-h-0 flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Empty state</span>
            </button>
          </> : <button type="button" onClick={handleActivateDemo} className="flex min-h-[38px] gap-1.5 items-center px-2 text-[12px] rounded-md hover:bg-[var(--app-header-hover)] cursor-pointer">
            <Sparkles size={15} aria-hidden="true" /> Try demo data
          </button>}
        </>}
      />

      {!hasData ? (
        <div className="flex-1 flex flex-col items-center justify-between px-4 sm:px-6 pt-4 pb-24 md:pb-6 text-center relative overflow-y-auto scrollbar-thin">
          {/* Center Hero Group */}
          <div className="flex flex-col items-center justify-center my-auto w-full">
            {/* Flower Animation (Real Video from Steep CDN) */}
            <div className="relative w-full max-w-[230px] sm:max-w-[301px] aspect-[301/260] flex items-center justify-center mb-1">
              <video
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-contain theme-flower-video pointer-events-none"
              >
                <source src="/assets/steep/flowers-280p-black-DDJ9OoTC.webm" type="video/webm" />
                <source src="/assets/steep/flowers-280p-black-BGETVuj5.mp4" type="video/mp4" />
              </video>
            </div>

            {/* Heading */}
            <h2 className="font-serif text-[30px] sm:text-[38px] leading-[1.15] tracking-[-0.01em] text-[var(--fg-primary)] mb-2.5">
              Get started!
            </h2>

            {/* Description */}
            <p className="text-[var(--fg-muted)] text-[14px] sm:text-[15px] leading-relaxed max-w-[460px] mb-6 sm:mb-7 font-sans">
              Connect your WhatsApp Business API or load demo data to monitor automated AI chats, human handoffs, and RAG retrieval.
            </p>

            {/* Primary Action Buttons */}
            <div className="flex items-center justify-center flex-wrap gap-2.5 mb-6 sm:mb-8">
              <button
                type="button"
                onClick={onConnectDataSource}
                className="min-h-[44px] md:min-h-0 px-4 py-2 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[13px] font-medium hover:bg-[var(--action-primary-hover)] active:scale-[0.98] transition-all shadow-sm cursor-pointer"
              >
                Connect WhatsApp
              </button>
              <button
                type="button"
                onClick={handleActivateDemo}
                className="min-h-[44px] md:min-h-0 px-4 py-2 rounded-full bg-[var(--action-secondary-bg)] text-[var(--fg-primary)] text-[13px] font-medium border border-[var(--edge-control)] hover:bg-[var(--action-secondary-hover)] hover:border-[var(--edge-control-hover)] active:scale-[0.98] transition-all cursor-pointer flex items-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                <span>Try demo data</span>
              </button>
            </div>
          </div>

          {/* Floating Rounded Island Card from Steep screenshot */}
          <div className="w-full max-w-[840px] bg-[var(--app-card-empty)] border border-[var(--edge-card-empty)] rounded-2xl p-4 sm:p-6 text-center shadow-sm shrink-0">
            <h3 className="text-[13.5px] font-medium text-[var(--fg-primary)] mb-1.5">
              Need help getting started?
            </h3>
            <p className="text-[12px] text-[var(--fg-muted)] mb-4 font-sans">
              Invite a teammate to collaborate on setup or contact Foyer and let us guide you through the setup process.
            </p>
            <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-center sm:flex-wrap gap-2 sm:gap-6 text-[12px] text-[var(--fg-muted)]">
              <button
                type="button"
                onClick={onInviteTeammate}
                className="min-h-[40px] md:min-h-0 flex items-center justify-center gap-1.5 hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Invite teammate</span>
              </button>

              <a
                href="mailto:hello@foyer.app"
                className="min-h-[40px] md:min-h-0 flex items-center justify-center gap-1.5 hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Contact Foyer</span>
              </a>

              <button
                type="button"
                onClick={() => window.open('https://wabrix.nylo.me', '_blank')}
                className="min-h-[40px] md:min-h-0 flex items-center justify-center gap-1.5 hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Live demo</span>
              </button>

              <button
                type="button"
                onClick={() => window.open('https://wabrix.nylo.me', '_blank')}
                className="min-h-[40px] md:min-h-0 flex items-center justify-center gap-1.5 hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Help center</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <motion.div initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: EASE_STEEP }} className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="max-w-[1060px] mx-auto w-full px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 pb-24 lg:pb-20 space-y-5 lg:space-y-7">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 mb-4">
                <h2 className="text-[18px] sm:text-[20px] font-semibold text-[var(--fg-primary)] tracking-tight flex items-center gap-2">
                  <span>Good afternoon{greetingName || isDemo ? ` ${greetingName ?? 'bryan'}!` : ''}</span>
                  <span className="text-[18px]" aria-hidden="true">⛅</span>
                </h2>
                {(isDemo || dataMode === 'seeded') && (
                  <span className="text-[11.5px] text-[var(--fg-muted-alt)]">
                    {isDemo ? 'Demo data' : 'Local data preview'}
                    {snapshotCutoff !== undefined && <> · Through <time dateTime={new Date(snapshotCutoff).toISOString().slice(0, 10)}>
                      {snapshotDate.format(snapshotCutoff)}
                    </time> (UTC)</>}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 lg:gap-6 items-start">
                <div className="relative lg:col-span-8" ref={inputRegion}>
                  <h3 className="sr-only">AI Assistant</h3>
                  <SteepComposer value={askQuery} onChange={setAskQuery} onSubmit={handleAskSubmit}
                    placeholder="Ask anything about your WhatsApp conversations, SLA, or knowledge sources…"
                    onAttachDoc={onNavigateToKnowledge} onMentionMetric={() => setShowMetricPicker(true)}
                    timePeriod={String(days)} timeOptions={PERIOD_OPTIONS} onTimeChange={handlePeriodChange}
                    isSubmitting={submitting} className="min-h-[96px]" />
                  {analysisError && <p role="status" className="mt-2 text-[12px] text-[var(--fg-secondary)]">{analysisError}</p>}
                </div>
                <div className="relative lg:col-span-4 pt-1">
                  <h3 className="text-[12px] font-medium text-[var(--fg-secondary)] mb-2">Recent chats</h3>
                  {recentChatsLoading
                    ? <p role="status" className="text-[12px] text-[var(--fg-muted-alt)]">Loading recent chats…</p>
                    : recentChats.length === 0 && <p className="text-[12px] text-[var(--fg-muted-alt)]">No recent chats yet</p>}
                  <div className="space-y-1">
                    {recentChats.map((chat) => (
                      <button key={chat.id} type="button" onClick={() => onOpenRecentChat?.(chat)} title={chat.latestIncomingPreview}
                        className="w-full min-h-[36px] md:min-h-0 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[13px] md:text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-recent-hover)] transition-all text-left cursor-pointer group">
                        <span className="flex items-center gap-2 truncate min-w-0">
                          <MessageSquare className="w-3.5 h-3.5 text-[var(--fg-faint-alt)] group-hover:text-[var(--fg-primary)] shrink-0" aria-hidden="true" />
                          <span className="truncate text-[var(--fg-primary-90)] group-hover:text-[var(--fg-primary)]">{chat.contactName}</span>
                        </span>
                        <time dateTime={new Date(chat.latestIncomingAt).toISOString()} className="text-[10.5px] text-[var(--fg-muted-alt)] shrink-0 tabular-nums">{activityAge(chat.latestIncomingAt, clock)}</time>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-3 sm:mt-4">
                <NeedsAttention metric={view.metrics.attention} open={open} />
              </div>
            </div>
            <OverviewBento snapshot={view} open={open} />
          </div>
        </motion.div>
      )}
      <MetricDetail selection={selection} snapshot={view} close={() => setSelection(null)} analyze={(keys, rowLabel) => {
        setSelection(null);
        inputRegion.current?.scrollIntoView({ block: 'center' });
        void runAnalysis(`Analyze ${rowLabel ?? keys.map((key) => DEFINITIONS[key][0]).join(', ')}`, keys);
      }} />
      <ResponsiveSheet variant="drawer" isOpen={showMetricPicker} onClose={() => setShowMetricPicker(false)} ariaLabel="Choose an Overview metric">
        <div className="flex justify-between gap-3 px-5 py-4 border-b border-[var(--edge-control-subtle)]">
          <h2 className="font-semibold">Mention a metric</h2>
          <button type="button" aria-label="Close metric picker" className="rounded-md text-[var(--fg-muted)] hover:text-[var(--fg-primary)]" onClick={() => setShowMetricPicker(false)}><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-3 py-2">
          {(Object.keys(DEFINITIONS) as MetricKey[]).map((key) => (
            <button key={key} type="button" className="block w-full rounded-lg px-3 py-2.5 text-left text-[13px] hover:bg-[var(--app-recent-hover)] focus-visible:outline-2"
              onClick={() => {
                setAskQuery((question) => question.trim() ? `${question.trim()} ${DEFINITIONS[key][0]}` : `Analyze ${DEFINITIONS[key][0]}`);
                setMetricMentions((prev) => [...new Set([...prev, key])]);
                setShowMetricPicker(false);
              }}>
              {DEFINITIONS[key][0]}
            </button>
          ))}
        </div>
      </ResponsiveSheet>
      <ResponsiveSheet variant="drawer" isOpen={activeChat !== null} onClose={() => setActiveChat(null)} ariaLabel="AI analysis">
        {activeChat && <div className="p-5 space-y-4 overflow-y-auto">
          <div className="flex justify-between gap-3">
            <h2 className="font-semibold">{activeChat.question}</h2>
            <button type="button" aria-label="Close analysis" onClick={() => setActiveChat(null)} className="p-2 -m-2 rounded-md hover:bg-[var(--app-header-hover)]"><X size={18} /></button>
          </div>
          <p className="text-[12px] text-[var(--fg-secondary)]">{periodLabel(activeChat.from, activeChat.to)}{isDemo ? ' · Demo data' : ''}</p>
          <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{activeChat.answer}</p>
          {otherAnalyses.length > 0 && (
            <details className="border-t border-[var(--edge-control-subtle)] pt-3 text-[12px]">
              <summary className="cursor-pointer text-[var(--fg-muted)]">Recent analyses</summary>
              {otherAnalyses.map((chat) => (
                <button type="button" key={chat.id} onClick={() => setActiveChat(chat)}
                  className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-[var(--app-recent-hover)]">{chat.question}</button>
              ))}
            </details>
          )}
        </div>}
      </ResponsiveSheet>
    </div>
  );
}
