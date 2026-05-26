import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { Calendar, ChevronDown, HelpCircle, MessageSquare, RotateCcw, Sparkles, Users, X } from 'lucide-react';
import { SteepComposer } from '../components/common/SteepComposer';
import { PageHeader } from '../components/common/PageHeader';
import { ResponsiveSheet } from '../components/common/ResponsiveSheet';
import { MetricDetail, OverviewBento } from '../overview/OverviewBento';
import { demoSnapshot } from '../overview/demo';
import {
  DEFINITIONS, PERIODS, emptySnapshot, metricValue, metricSubtitle, periodLabel,
  type AnalysisSession, type MetricKey, type Period, type Snapshot,
} from '../overview/metrics';

export interface HomePageProps {
  days: Period;
  onPeriodChange: (days: Period) => void;
  snapshot?: Snapshot;
  dataMode?: 'demo' | 'seeded' | 'live';
  greetingName?: string;
  overviewControls?: ReactNode;
  recentChats?: AnalysisSession[];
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

function demoAnalysis(question: string, keys: MetricKey[], snapshot: Snapshot): AnalysisSession {
  const matched = (Object.keys(DEFINITIONS) as MetricKey[]).filter((key) =>
    question.toLowerCase().includes(DEFINITIONS[key][0].toLowerCase()),
  );
  const selected = keys.length ? keys : matched.length ? matched : ['inbound', 'resolution', 'handoffs'] as const;
  const answer = selected.map((key) => {
    const entry = snapshot.metrics[key];
    const label = DEFINITIONS[key][0];
    if (!entry) return `${label} · Not enough data`;
    if (key === 'attention' || key === 'gaps') {
      return [label, ...(entry.rows ?? []).map(({ label, value }) => `${label} · ${value}`)].join('\n');
    }
    return [label, metricValue(key, entry.value, true), metricSubtitle(key, entry)].filter(Boolean).join(' · ');
  }).join('\n\n');
  return { id: crypto.randomUUID(), question, answer, createdAt: Date.now(), from: snapshot.from, to: snapshot.to };
}

export function HomePage({
  days, onPeriodChange, snapshot, dataMode = 'live', greetingName, overviewControls, recentChats, analyze,
  onConnectDataSource, onTryDemoData, onInviteTeammate, isSidebarOpen = true, onToggleSidebar, onOpenMobileNav,
  workspaceInitial, workspaceName, onOpenWorkspace, onOpenSearch, onNavigateToKnowledge,
}: HomePageProps) {
  const [hasData, setHasData] = useState(true);
  const [showDemo, setShowDemo] = useState(false);
  const [askQuery, setAskQuery] = useState('');
  const [selection, setSelection] = useState<{ keys: MetricKey[]; title: string } | null>(null);
  const [demoChats, setDemoChats] = useState<AnalysisSession[]>([]);
  const [activeChat, setActiveChat] = useState<AnalysisSession | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const inputRegion = useRef<HTMLDivElement>(null);

  const isDemo = showDemo || dataMode === 'demo';
  const view = isDemo ? demoSnapshot(days) : snapshot ?? emptySnapshot(days);
  const history = isDemo ? demoChats : recentChats ?? [];
  const open = (keys: MetricKey[], title: string = DEFINITIONS[keys[0]][0]) => setSelection({ keys, title });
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
      const chat = isDemo ? demoAnalysis(question.trim(), keys, view) : await analyze!(question.trim(), keys);
      if (isDemo) setDemoChats((chats) => [chat, ...chats].slice(0, 5));
      setAskQuery('');
      setActiveChat(chat);
    } catch {
      setAnalysisError('Analysis could not be completed. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleAskSubmit(event?: FormEvent) {
    event?.preventDefault();
    void runAnalysis(askQuery);
  }

  return (
    <div className="flex-1 flex flex-col h-full text-[var(--fg-primary)] relative overflow-hidden">
      <PageHeader title="Overview" isSidebarOpen={isSidebarOpen} onToggleSidebar={onToggleSidebar}
        onOpenMobileNav={onOpenMobileNav} workspaceInitial={workspaceInitial} workspaceName={workspaceName}
        onOpenWorkspace={onOpenWorkspace} onOpenSearch={onOpenSearch}
        actions={<>
          {overviewControls}
          {hasData ? <>
            <label className="relative flex items-center rounded-lg border border-[var(--edge-control)] hover:bg-[var(--app-header-hover)]">
              <select aria-label="Overview date range" value={days} onChange={(event) => onPeriodChange(Number(event.target.value) as Period)}
                className="min-h-[38px] appearance-none bg-transparent pl-2.5 pr-7 py-1 text-[12px] font-medium cursor-pointer">
                {PERIODS.map((period) => <option key={period} value={period}>Last {period} days</option>)}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-2" aria-hidden="true" />
            </label>
            <button type="button" data-testid="home-toggle-empty" aria-label="Open Overview setup"
              title="Overview setup" onClick={handleResetToEmpty}
              className="min-h-[38px] rounded-md px-2 text-[var(--fg-secondary)] hover:bg-[var(--app-header-hover)] cursor-pointer">
              <RotateCcw size={15} aria-hidden="true" />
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
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="max-w-[1060px] mx-auto w-full px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 pb-24 lg:pb-20 space-y-5 lg:space-y-7">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                <h2 className="text-[18px] sm:text-[20px] font-semibold tracking-tight">
                  {greetingName ? `Good afternoon, ${greetingName}` : 'Good afternoon'} <span aria-hidden="true">⛅</span>
                </h2>
                {isDemo && <span className="text-[12px] text-[var(--fg-secondary)]">Demo data</span>}
                {dataMode === 'seeded' && !isDemo && <span className="text-[12px] text-[var(--fg-secondary)]">Local data preview</span>}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
                <div className="lg:col-span-8" ref={inputRegion}>
                  <h3 className="sr-only">AI Assistant</h3>
                  <SteepComposer value={askQuery} onChange={setAskQuery} onSubmit={handleAskSubmit}
                    placeholder="Ask about your support, AI, or WhatsApp metrics…"
                    onAttachDoc={onNavigateToKnowledge} showContextControls={false} isSubmitting={submitting} className="min-h-[96px]" />
                  {analysisError && <p role="status" className="mt-2 text-[12px] text-[var(--fg-secondary)]">{analysisError}</p>}
                </div>
                <div className="lg:col-span-4 pt-1">
                  <h3 className="text-[12px] font-medium text-[var(--fg-secondary)] mb-2">Recent Chats</h3>
                  {history.length === 0 && <p className="text-[12px] text-[var(--fg-secondary)]">No analysis chats yet</p>}
                  {history.map((chat) => (
                    <button key={chat.id} type="button" onClick={() => setActiveChat(chat)}
                      className="w-full min-h-[44px] flex items-center gap-2 px-2 py-1.5 rounded-lg text-[13px] hover:bg-[var(--app-recent-hover)] text-left cursor-pointer">
                      <MessageSquare size={14} aria-hidden="true" className="shrink-0 text-[var(--fg-secondary)]" />
                      <span className="truncate">{chat.question}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <OverviewBento snapshot={view} open={open} />
          </div>
        </motion.div>
      )}
      <MetricDetail selection={selection} snapshot={view} close={() => setSelection(null)} analyze={(keys) => {
        setSelection(null);
        inputRegion.current?.scrollIntoView({ block: 'center' });
        void runAnalysis(`Analyze ${keys.map((key) => DEFINITIONS[key][0]).join(', ')}`, keys);
      }} />
      <ResponsiveSheet variant="drawer" isOpen={activeChat !== null} onClose={() => setActiveChat(null)} ariaLabel="AI analysis">
        {activeChat && <div className="p-5 space-y-4 overflow-y-auto">
          <div className="flex justify-between gap-3">
            <h2 className="font-semibold">{activeChat.question}</h2>
            <button type="button" aria-label="Close analysis" onClick={() => setActiveChat(null)} className="p-2 -m-2 rounded-md hover:bg-[var(--app-header-hover)]"><X size={18} /></button>
          </div>
          <p className="text-[12px] text-[var(--fg-secondary)]">{periodLabel(activeChat.from, activeChat.to)}{isDemo ? ' · Demo data' : ''}</p>
          <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{activeChat.answer}</p>
        </div>}
      </ResponsiveSheet>
    </div>
  );
}
