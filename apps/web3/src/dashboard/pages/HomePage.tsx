import React, { useState } from 'react';
import type { FunctionReturnType } from 'convex/server';
import type { api } from '@wabrix/backend/convex/_generated/api';
import { motion } from 'motion/react';
import {
  Users,
  MessageSquare,
  Calendar,
  HelpCircle,
  Sparkles,
  RotateCcw,
  Pencil,
  ArrowRight,
  Flag,
  LayoutDashboard,
} from 'lucide-react';
import { SteepComposer } from '../components/common/SteepComposer';
import { PageHeader } from '../components/common/PageHeader';

type InboundOverview = NonNullable<FunctionReturnType<typeof api.dashboard.getOverviewInboundPreview>>;

interface HomePageProps {
  inbound?: InboundOverview;
  seededPreview?: boolean;
  greetingName?: string;
  overviewControls?: React.ReactNode;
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
  onNavigateToInbox?: () => void;
  onNavigateToBotStudio?: () => void;
  onNavigateToKnowledge?: () => void;
  onOpenAiSession?: (sessionId: string) => void;
}

const EASE_STEEP = [0.22, 1, 0.36, 1] as const;

const INBOUND_BARS = [
  { month: 'Mar', val: 54 },
  { month: 'Apr', val: 60 },
  { month: 'May', val: 65 },
  { month: 'Jun', val: 71 },
  { month: 'Jul', val: 80 },
  { month: 'Aug', val: 86 },
  { month: 'Sep', val: 92 },
  { month: 'Oct', val: 100 },
  { month: 'Nov', val: 83, current: true },
];

const compactNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const SAMPLE_COUNTRIES = [
  { code: 'ID', value: '8.4K' },
  { code: 'SG', value: '2.6K' },
  { code: 'MY', value: '1.9K' },
  { code: 'AU', value: '1.1K' },
  { code: 'US', value: '0.8K' },
];

function PendingDataDot({ metric }: { metric: string }) {
  return (
    <span
      data-overview-unmapped={metric}
      role="img"
      aria-label={`${metric} uses sample data`}
      title="Sample data · backend mapping pending"
      className="absolute right-2 top-2 z-10 size-1.5 rounded-full bg-rose-500"
    />
  );
}

const RAG_BARS = [
  { month: 'Mar', val: 66 },
  { month: 'Apr', val: 69 },
  { month: 'May', val: 64 },
  { month: 'Jun', val: 74 },
  { month: 'Jul', val: 84 },
  { month: 'Aug', val: 83 },
  { month: 'Sep', val: 89 },
  { month: 'Oct', val: 96 },
  { month: 'Nov', val: 72, current: true },
];

const WEBHOOK_BARS = [
  { month: 'Mar', val: 56, target: 58 },
  { month: 'Apr', val: 62, target: 63 },
  { month: 'May', val: 68, target: 68 },
  { month: 'Jun', val: 73, target: 73 },
  { month: 'Jul', val: 80, target: 79 },
  { month: 'Aug', val: 86, target: 85 },
  { month: 'Sep', val: 83, target: 88 },
  { month: 'Oct', val: 92, target: 93 },
  { month: 'Nov', val: 76, target: 96, current: true },
];

export const HomePage: React.FC<HomePageProps> = ({
  inbound,
  seededPreview = false,
  greetingName = 'bryan',
  overviewControls,
  onConnectDataSource,
  onTryDemoData,
  onInviteTeammate,
  onToggleSidebar,
  isSidebarOpen = true,
  onOpenMobileNav,
  workspaceInitial,
  workspaceName,
  onOpenWorkspace,
  onOpenSearch,
  onNavigateToInbox,
  onNavigateToBotStudio,
  onNavigateToKnowledge,
  onOpenAiSession,
}) => {
  // Dual-State: Empty State (Default Steep Art) vs Populated Steep Home Dashboard
  const [hasData, setHasData] = useState(true);
  const [askQuery, setAskQuery] = useState('');
  const [selectedTimePeriod, setSelectedTimePeriod] = useState('this_month');
  const peakInbound = Math.max(1, ...(inbound?.series.map((month) => month.count) ?? []));
  const inboundBars = inbound ? inbound.series.map((month, index) => ({
    month: month.month,
    val: Math.round((month.count / peakInbound) * 100),
    current: index === inbound.series.length - 1,
  })) : INBOUND_BARS;
  const inboundChange = inbound?.changePercent;
  const inboundTotal = inbound ? compactNumber.format(inbound.total) : '14.8K';
  const changeText = inboundChange == null ? '↑ 18.4%'
    : `${inboundChange < 0 ? '↓' : '↑'} ${Math.abs(inboundChange).toFixed(1)}%`;
  const changeLabel = seededPreview || !inbound ? 'vs last month' : 'vs same closed days last month';
  const countryRows = inbound?.countries?.map(({ countryCode, count }) => ({
    code: countryCode,
    value: seededPreview ? `${(count / 1000).toFixed(1)}K` : compactNumber.format(count),
  })) ?? SAMPLE_COUNTRIES;

  const handleActivateDemo = () => {
    setHasData(true);
    onTryDemoData();
  };

  const handleResetToEmpty = () => {
    setHasData(false);
  };

  const handleAskSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (onNavigateToBotStudio) {
      onNavigateToBotStudio();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent text-[var(--fg-primary)] relative overflow-hidden select-none">
      {/* Top Header Bar */}
      <PageHeader
        title="Overview"
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        onOpenMobileNav={onOpenMobileNav}
        workspaceInitial={workspaceInitial}
        workspaceName={workspaceName}
        onOpenWorkspace={onOpenWorkspace}
        onOpenSearch={onOpenSearch}
        actions={
          <>{overviewControls}{hasData ? (
            <>
              <button
                type="button"
                onClick={onNavigateToBotStudio}
                aria-label="Edit overview"
                className="min-h-[36px] md:min-h-0 flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span className="hidden min-[380px]:inline">Edit</span>
              </button>
              <button
                type="button"
                data-testid="home-toggle-empty"
                onClick={handleResetToEmpty}
                aria-label="Switch back to pristine onboarding empty state"
                className="min-h-[36px] md:min-h-0 flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
                title="Switch back to pristine onboarding empty state"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden min-[380px]:inline">Empty state</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleActivateDemo}
              aria-label="Load live operational telemetry"
              className="min-h-[36px] md:min-h-0 flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
              title="Load live operational telemetry"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden min-[380px]:inline">Live demo state</span>
            </button>
          )}</>
        }
      />

      {/* ========================================================================= */}
      {/* STATE A: PRISTINE EMPTY STATE (Original Steep Art & Poetics)              */}
      {/* ========================================================================= */}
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
              Connect your WhatsApp Business API or load sample live telemetry to monitor automated AI chats, human handoffs, and RAG retrieval.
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
        /* ========================================================================= */
        /* STATE B: POPULATED OVERVIEW (1:1 Steep Home Layout for Wabrix OS)         */
        /* ========================================================================= */
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: EASE_STEEP }}
          className="flex-1 overflow-y-auto scrollbar-thin"
        >
          <div className="max-w-[1060px] mx-auto w-full px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 pb-24 lg:pb-20 space-y-6 lg:space-y-9">
            {/* 1. Greeting + Omni-Prompt Bar & Recent Chats */}
            <div>
              <h2 className="text-[18px] sm:text-[20px] font-semibold text-[var(--fg-primary)] tracking-tight mb-4 flex items-center gap-2">
                <span>Good afternoon {greetingName}!</span>
                <span className="text-[18px]">⛅</span>
              </h2>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
                {/* Omni-Ask Input Box (8 cols) */}
                <div className="relative lg:col-span-8">
                  <PendingDataDot metric="Overview composer" />
                  <SteepComposer
                    value={askQuery}
                    onChange={setAskQuery}
                    onSubmit={handleAskSubmit}
                    timePeriod={selectedTimePeriod}
                    onTimeChange={setSelectedTimePeriod}
                    placeholder="Ask anything about your WhatsApp conversations, SLA, or RAG sources..."
                    onAttachDoc={onNavigateToKnowledge}
                    onMentionMetric={onNavigateToBotStudio}
                    className="min-h-[96px]"
                  />
                </div>

                {/* Recent Chats / Sessions (4 cols) */}
                <div className="relative lg:col-span-4 pt-1">
                  <PendingDataDot metric="Recent chats" />
                  <div className="text-[12px] font-medium text-[var(--fg-secondary)] mb-2 flex items-center justify-between">
                    <span>Recent chats</span>
                  </div>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAiSession
                          ? onOpenAiSession('session-analytics-1')
                          : onNavigateToBotStudio?.()
                      }
                      className="w-full min-h-[44px] md:min-h-0 flex items-center justify-between gap-2 px-2.5 py-2.5 md:py-1.5 rounded-lg text-[13px] md:text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-recent-hover)] transition-all text-left cursor-pointer group"
                    >
                      <div className="flex items-center gap-2 truncate min-w-0">
                        <MessageSquare className="w-3.5 h-3.5 text-[var(--fg-faint-alt)] group-hover:text-[var(--fg-primary)] shrink-0" />
                        <span className="truncate text-[var(--fg-primary-90)] group-hover:text-[var(--fg-primary)]">
                          Inbound Velocity Analysis
                        </span>
                      </div>
                      <span className="text-[10.5px] text-[var(--fg-timestamp)] shrink-0 tabular-nums">15m ago</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAiSession
                          ? onOpenAiSession('session-support-1')
                          : onNavigateToInbox?.()
                      }
                      className="w-full min-h-[44px] md:min-h-0 flex items-center justify-between gap-2 px-2.5 py-2.5 md:py-1.5 rounded-lg text-[13px] md:text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-recent-hover)] transition-all text-left cursor-pointer group"
                    >
                      <div className="flex items-center gap-2 truncate min-w-0">
                        <MessageSquare className="w-3.5 h-3.5 text-[var(--fg-faint-alt)] group-hover:text-[var(--fg-primary)] shrink-0" />
                        <span className="truncate text-[var(--fg-primary-90)] group-hover:text-[var(--fg-primary)]">
                          Sarah Jenkins · Claim #WB-102
                        </span>
                      </div>
                      <span className="text-[10.5px] text-[var(--fg-timestamp)] shrink-0 tabular-nums">1h ago</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAiSession
                          ? onOpenAiSession('session-guide-1')
                          : onNavigateToBotStudio?.()
                      }
                      className="w-full min-h-[44px] md:min-h-0 flex items-center justify-between gap-2 px-2.5 py-2.5 md:py-1.5 rounded-lg text-[13px] md:text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-recent-hover)] transition-all text-left cursor-pointer group"
                    >
                      <div className="flex items-center gap-2 truncate min-w-0">
                        <MessageSquare className="w-3.5 h-3.5 text-[var(--fg-faint-alt)] group-hover:text-[var(--fg-primary)] shrink-0" />
                        <span className="truncate text-[var(--fg-primary-90)] group-hover:text-[var(--fg-primary)]">
                          WABA Webhook HMAC Setup
                        </span>
                      </div>
                      <span className="text-[10.5px] text-[var(--fg-timestamp)] shrink-0 tabular-nums">3h ago</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Primary Workspace Bento Grid */}
            <div className="space-y-4">
              {/* Row 1: 8-col Split Bar/Region Card + 4-col Donut Ring Card */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* 8-col Inbound Messages + Region Breakdown */}
                <div
                  data-overview-inbound-source={inbound ? (seededPreview ? 'seeded' : 'live') : 'sample'}
                  onClick={onNavigateToInbox}
                  className="lg:col-span-8 rounded-2xl bg-[var(--bento-blue-bg)] hover:bg-[var(--bento-blue-hover)] ring-1 ring-inset ring-[var(--bento-blue-border)] transition-colors p-4 sm:p-5 cursor-pointer grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6"
                >
                  {/* Left Chart (7 cols) */}
                  <div className="relative md:col-span-7 flex flex-col justify-between min-h-[200px] sm:min-h-[210px]">
                    {!inbound && <PendingDataDot metric="Inbound messages" />}
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                        Inbound messages
                      </span>
                      <div className="text-right shrink-0">
                        <div className="text-[24px] sm:text-[26px] leading-none font-normal text-[var(--bento-blue-val)] tracking-tight">
                          {inboundTotal}
                        </div>
                        <div className="text-[11px] text-[var(--bento-blue-delta)] mt-1">
                          {inboundChange === null ? (
                            <span className="text-[var(--bento-blue-muted)]">Comparison unavailable</span>
                          ) : (
                            <>
                              {changeText} <span className="text-[var(--bento-blue-muted)]">{changeLabel}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 9-Month Rounded-Top Bar Chart */}
                    <div className="pt-6">
                      <div
                        data-chart-bar-group="inbound-months"
                        className="h-[118px] flex items-end justify-between gap-1 sm:gap-2.5 px-0 sm:px-1"
                      >
                        {inboundBars.map((bar, idx) => (
                          <div
                            key={bar.month}
                            data-bar-height={bar.val}
                            className="flex-1 flex flex-col items-center justify-end h-full gap-2 min-w-0"
                          >
                            <div className="w-full flex items-end justify-center h-[92px]">
                              <motion.div
                                initial={{ height: '0%' }}
                                whileInView={{ height: `${bar.val}%` }}
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{
                                  duration: 0.55,
                                  delay: idx * 0.04,
                                  ease: EASE_STEEP,
                                }}
                                className="w-[9px] sm:w-[14px] rounded-t-[3px] bg-[var(--bento-blue-bar)]"
                              />
                            </div>
                            {bar.current ? (
                              <span
                                data-chart-tick-label
                                className="px-1 sm:px-1.5 py-0.5 rounded-full bg-[var(--bento-blue-bar)] text-[var(--bento-blue-pill-fg)] text-[8.5px] sm:text-[9.5px] font-semibold leading-none whitespace-nowrap"
                              >
                                {bar.month}
                              </span>
                            ) : (
                              <span
                                data-chart-tick-label
                                className="text-[9px] sm:text-[10px] text-[var(--bento-blue-muted)] leading-none whitespace-nowrap"
                              >
                                {bar.month}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Region Breakdown (5 cols) */}
                  <div
                    data-overview-country-source={inbound?.countries ? (seededPreview ? 'seeded' : 'live') : 'sample'}
                    className="relative md:col-span-5 flex flex-col pt-4 border-t border-[var(--bento-blue-divider)] md:pt-0 md:border-t-0"
                  >
                    {!inbound?.countries && <PendingDataDot metric="Country" />}
                    <span
                      className="text-[13px] font-medium text-[var(--fg-primary-90)] mb-3"
                      title="Inbound messages this month by phone numbering region"
                    >
                      Country
                    </span>
                    <div className="divide-y divide-[var(--bento-blue-divider)] text-[12px] flex-1 flex flex-col justify-center">
                      {countryRows.length === 0 && (
                        <span className="text-[var(--bento-blue-muted)]">No inbound messages this month</span>
                      )}
                      {countryRows.map(({ code, value }) => (
                        <div
                          key={code}
                          data-country-code={code}
                          className="py-2 flex items-center justify-between"
                        >
                          <span className="text-[var(--bento-blue-code)]">{code === 'ZZ' ? 'Unknown' : code}</span>
                          <span className="text-[var(--bento-blue-val)] tabular-nums">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 4-col 24h Active Service Windows Donut Gauge */}
                <div
                  onClick={onNavigateToInbox}
                  className="relative lg:col-span-4 rounded-2xl bg-[var(--bento-neutral-bg)] hover:bg-[var(--bento-neutral-hover)] ring-1 ring-inset ring-[var(--bento-neutral-border)] transition-colors p-4 sm:p-5 flex flex-col justify-between min-h-[210px] cursor-pointer"
                >
                  <PendingDataDot metric="Active 24h windows" />
                  <div>
                    <div className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                      Active 24h windows
                    </div>
                    <div className="text-[11.5px] text-[var(--fg-muted-alt)] mt-0.5">
                      Week of Nov 23 vs Capacity
                    </div>
                  </div>

                  <div className="relative w-[132px] h-[132px] mx-auto my-2 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                      <circle
                        cx="60"
                        cy="60"
                        r="48"
                        fill="none"
                        stroke="var(--bento-neutral-track)"
                        strokeWidth="7"
                      />
                      <motion.circle
                        cx="60"
                        cy="60"
                        r="48"
                        fill="none"
                        stroke="var(--bento-blue-bar)"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray="301.6"
                        initial={{ strokeDashoffset: 301.6 }}
                        whileInView={{ strokeDashoffset: 195 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{ duration: 0.9, delay: 0.12, ease: EASE_STEEP }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[20px] text-[var(--fg-primary)] font-normal tracking-tight leading-tight">
                        1,420
                      </span>
                      <span className="text-[11px] text-[var(--fg-muted-alt)] mt-0.5">
                        / 4,000
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 2: 5-col Big Number Card + 7-col Smooth Spline Curve Card */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* 5-col AI Resolved Conversations */}
                <div className="relative md:col-span-5 rounded-2xl bg-[var(--bento-blue-bg)] ring-1 ring-inset ring-[var(--bento-blue-border)] p-4 sm:p-5 flex flex-col justify-between min-h-[195px] md:min-h-[215px]">
                  <PendingDataDot metric="AI resolved chats" />
                  <div>
                    <div className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                      AI resolved chats
                    </div>
                    <div className="text-[11.5px] text-[var(--bento-blue-muted)] mt-0.5">
                      November
                    </div>
                  </div>

                  <div className="my-auto text-center py-4">
                    <div className="text-[34px] font-normal text-[var(--bento-blue-val)] tracking-tight leading-none">
                      12.4K
                    </div>
                    <div className="text-[11.5px] text-[var(--bento-blue-delta)] mt-2">
                      86.4% <span className="text-[var(--bento-blue-muted)]">of Target</span>
                    </div>
                  </div>
                </div>

                {/* 7-col Human Handoffs Smooth Spline Area Chart */}
                <div
                  onClick={onNavigateToInbox}
                  className="relative md:col-span-7 rounded-2xl bg-[var(--bento-neutral-bg)] hover:bg-[var(--bento-neutral-hover)] ring-1 ring-inset ring-[var(--bento-neutral-border)] transition-colors p-4 sm:p-5 flex flex-col justify-between min-h-[215px] cursor-pointer"
                >
                  <PendingDataDot metric="Human handoffs" />
                  <div className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                    Human handoffs
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 items-end gap-4 sm:gap-3 pt-2">
                    <div className="sm:col-span-3 pb-1 flex sm:block items-baseline justify-between gap-2">
                      <div className="text-[26px] font-normal text-[var(--fg-primary)] leading-none tracking-tight">
                        14
                      </div>
                      <div className="text-[11px] text-[var(--bento-blue-delta)] sm:mt-1.5">
                        ↓ 22% <span className="text-[var(--fg-muted-alt)]">vs last 7 days</span>
                      </div>
                    </div>

                    <div className="sm:col-span-9 min-w-0">
                      <svg viewBox="0 0 380 115" className="w-full h-[110px] overflow-visible">
                        <defs>
                          <linearGradient id="handoffGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--bento-blue-grad)" stopOpacity="0.22" />
                            <stop offset="100%" stopColor="var(--bento-blue-grad)" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>
                        <motion.path
                          d="M 10,55 C 32,55 42,26 60,28 C 78,30 84,82 98,80 C 112,78 118,46 134,48 C 150,50 162,84 178,80 C 194,76 202,16 218,18 C 234,20 242,46 258,42 C 274,38 286,22 304,26 C 322,30 334,86 350,84 C 360,83 366,64 372,58 L 372,105 L 10,105 Z"
                          fill="url(#handoffGrad)"
                          initial={{ opacity: 0 }}
                          whileInView={{ opacity: 1 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ duration: 0.6, delay: 0.25 }}
                        />
                        <motion.path
                          d="M 10,55 C 32,55 42,26 60,28 C 78,30 84,82 98,80 C 112,78 118,46 134,48 C 150,50 162,84 178,80 C 194,76 202,16 218,18 C 234,20 242,46 258,42 C 274,38 286,22 304,26 C 322,30 334,86 350,84 C 360,83 366,64 372,58"
                          fill="none"
                          stroke="var(--bento-blue-line)"
                          strokeWidth="1.75"
                          initial={{ pathLength: 0, opacity: 0 }}
                          whileInView={{ pathLength: 1, opacity: 1 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ duration: 0.85, ease: EASE_STEEP }}
                        />
                        <motion.circle
                          cx="10"
                          cy="55"
                          r="3"
                          fill="var(--bento-blue-bar)"
                          initial={{ scale: 0, opacity: 0 }}
                          whileInView={{ scale: 1, opacity: 1 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ duration: 0.3, delay: 0.1 }}
                        />
                        <motion.circle
                          cx="372"
                          cy="58"
                          r="3"
                          fill="var(--bento-blue-bar)"
                          initial={{ scale: 0, opacity: 0 }}
                          whileInView={{ scale: 1, opacity: 1 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ duration: 0.3, delay: 0.7 }}
                        />
                      </svg>
                      <div
                        data-chart-ticks="handoffs-days"
                        className="flex items-center justify-between text-[9.5px] text-[var(--fg-faint)] px-1 mt-1"
                      >
                        {['T', 'W', 'T', 'F', 'S', 'S', 'M', 'T', 'W', 'T', 'F', 'S', 'S', 'M'].map(
                          (d, i) => (
                            <span
                              key={i}
                              className={
                                i === 13
                                  ? 'w-4 h-4 rounded-full bg-[var(--bento-blue-bar)] text-[var(--bento-blue-pill-fg)] font-semibold flex items-center justify-center shrink-0'
                                  : i === 6
                                  ? 'w-4 h-4 rounded-full border border-[var(--bento-neutral-ring)] flex items-center justify-center text-[var(--fg-muted)] shrink-0'
                                  : i % 2 === 1
                                  ? 'hidden min-[380px]:inline shrink-0'
                                  : 'shrink-0'
                              }
                            >
                              {d}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Reports Quick Row */}
              <div className="relative rounded-2xl bg-[var(--reports-bg)] border border-[var(--reports-border)] px-4 sm:px-5 py-4">
                <PendingDataDot metric="Reports" />
                <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--fg-primary)] mb-2 md:mb-3">
                  <span>Reports</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-1 md:gap-4">
                  <button
                    type="button"
                    onClick={onNavigateToInbox}
                    className="min-h-[44px] md:min-h-0 py-1.5 md:py-0 flex items-center gap-3 text-left group cursor-pointer"
                  >
                    <span className="text-[15px]">🎉</span>
                    <div className="min-w-0">
                      <div className="text-[13px] md:text-[12.5px] font-medium text-[var(--fg-primary)] group-hover:text-[var(--reports-hover)] transition-colors truncate">
                        Weekly WABA SLA digest
                      </div>
                      <div className="text-[11px] text-[var(--fg-faint)]">bryan</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={onNavigateToBotStudio}
                    className="min-h-[44px] md:min-h-0 py-1.5 md:py-0 flex items-center gap-3 text-left group cursor-pointer"
                  >
                    <Flag className="w-4 h-4 text-[var(--reports-flag)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] md:text-[12.5px] font-medium text-[var(--fg-primary)] group-hover:text-[var(--reports-hover)] transition-colors truncate">
                        AI deflection &amp; handoff metrics
                      </div>
                      <div className="text-[11px] text-[var(--fg-faint)]">bryan</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={onNavigateToKnowledge}
                    className="min-h-[44px] md:min-h-0 py-1.5 md:py-0 flex items-center gap-3 text-left group cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[var(--reports-dash)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] md:text-[12.5px] font-medium text-[var(--fg-primary)] group-hover:text-[var(--reports-hover)] transition-colors truncate">
                        RAG grounding deep-dive
                      </div>
                      <div className="text-[11px] text-[var(--fg-faint)]">bryan</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* 3. Team Section: [A] AI Automation (Steep Plum & Lavender) */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-[5px] bg-[var(--bento-purple-badge-bg)] text-[var(--bento-purple-badge-fg)] font-bold text-[11px] flex items-center justify-center">
                  A
                </span>
                <h3 className="text-[15.5px] font-semibold text-[var(--fg-primary)] tracking-tight">
                  AI Automation
                </h3>
              </div>

              {/* Row 1: 8-col RAG Grounded Replies + 4-col Voice Notes */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div
                  onClick={onNavigateToKnowledge}
                  className="relative lg:col-span-8 rounded-2xl bg-[var(--bento-purple-bg)] hover:bg-[var(--bento-purple-hover)] ring-1 ring-inset ring-[var(--bento-purple-border)] transition-colors p-4 sm:p-5 cursor-pointer grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6"
                >
                  <PendingDataDot metric="RAG grounded replies" />
                  <div className="md:col-span-7 flex flex-col justify-between min-h-[200px] sm:min-h-[205px]">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                        RAG Grounded Replies
                      </span>
                      <div className="text-right shrink-0">
                        <div className="text-[24px] sm:text-[26px] leading-none font-normal text-[var(--bento-purple-val)] tracking-tight">
                          8,940
                        </div>
                        <div className="text-[11px] text-[var(--bento-purple-delta)] mt-1">
                          ↑ 24.2% <span className="text-[var(--bento-purple-muted)]">vs last month</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6">
                      <div
                        data-chart-bar-group="rag-months"
                        className="h-[115px] flex items-end justify-between gap-1 sm:gap-2.5 px-0 sm:px-1"
                      >
                        {RAG_BARS.map((bar, idx) => (
                          <div
                            key={bar.month}
                            className="flex-1 flex flex-col items-center justify-end h-full gap-2 min-w-0"
                          >
                            <div className="w-full flex items-end justify-center h-[88px]">
                              <motion.div
                                initial={{ height: '0%' }}
                                whileInView={{ height: `${bar.val}%` }}
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{
                                  duration: 0.55,
                                  delay: idx * 0.04,
                                  ease: EASE_STEEP,
                                }}
                                className="w-[9px] sm:w-[14px] rounded-t-[3px] bg-[var(--bento-purple-bar)]"
                              />
                            </div>
                            {bar.current ? (
                              <span
                                data-chart-tick-label
                                className="px-1 sm:px-1.5 py-0.5 rounded-full bg-[var(--bento-purple-bar)] text-[var(--bento-purple-pill-fg)] text-[8.5px] sm:text-[9.5px] font-semibold leading-none whitespace-nowrap"
                              >
                                {bar.month}
                              </span>
                            ) : (
                              <span
                                data-chart-tick-label
                                className="text-[9px] sm:text-[10px] text-[var(--bento-purple-muted)] leading-none whitespace-nowrap"
                              >
                                {bar.month}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-5 flex flex-col pt-4 border-t border-[var(--bento-blue-divider)] md:pt-0 md:border-t-0">
                    <span className="text-[13px] font-medium text-[var(--fg-primary-90)] mb-3">
                      Top Sources
                    </span>
                    <div className="divide-y divide-[var(--bento-blue-divider)] text-[12px] flex-1 flex flex-col justify-center">
                      {[
                        { name: 'store-sop.pdf', val: '3,410' },
                        { name: 'shipping-policy.pdf', val: '2,180' },
                        { name: 'foyer.app/faq', val: '1,890' },
                        { name: 'wholesale-2026.md', val: '940' },
                        { name: 'returns-sla.md', val: '520' },
                      ].map((row) => (
                        <div
                          key={row.name}
                          className="py-2 flex items-center justify-between gap-2"
                        >
                          <span className="text-[var(--bento-purple-source)] truncate">{row.name}</span>
                          <span className="text-[var(--bento-purple-val)] tabular-nums shrink-0">{row.val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="relative lg:col-span-4 rounded-2xl bg-[var(--bento-purple-bg)] ring-1 ring-inset ring-[var(--bento-purple-border)] p-4 sm:p-5 flex flex-col justify-between min-h-[190px] lg:min-h-[205px]">
                  <PendingDataDot metric="Voice notes transcribed" />
                  <div>
                    <div className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                      Voice Notes Transcribed
                    </div>
                    <div className="text-[11.5px] text-[var(--bento-purple-muted)] mt-0.5">
                      November
                    </div>
                  </div>

                  <div className="my-auto text-center py-4">
                    <div className="text-[32px] font-normal text-[var(--bento-purple-val-alt)] tracking-tight leading-none">
                      1,284
                    </div>
                    <div className="text-[11.5px] text-[var(--bento-purple-delta)] mt-2">
                      ↑ 31.5% <span className="text-[var(--bento-purple-muted)]">vs last month</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 2: 3 Equal 4-col Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="relative rounded-2xl bg-[var(--bento-neutral-bg)] ring-1 ring-inset ring-[var(--bento-neutral-border)] p-4 sm:p-5 flex flex-col justify-between min-h-[185px]">
                  <PendingDataDot metric="Grounding accuracy" />
                  <div>
                    <div className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                      Grounding Accuracy %
                    </div>
                    <div className="text-[11.5px] text-[var(--fg-muted-alt)] mt-0.5">
                      November
                    </div>
                  </div>
                  <div className="my-auto text-center py-3">
                    <div className="text-[30px] font-normal text-[var(--bento-purple-neutral-val)] tracking-tight leading-none">
                      96.24%
                    </div>
                    <div className="text-[11px] text-[var(--bento-purple-delta)] mt-2">
                      ↑ 1.45pp <span className="text-[var(--fg-muted-alt)]">vs last month</span>
                    </div>
                  </div>
                </div>

                <div className="relative rounded-2xl bg-[var(--bento-neutral-bg)] ring-1 ring-inset ring-[var(--bento-neutral-border)] p-4 sm:p-5 flex flex-col justify-between min-h-[185px]">
                  <PendingDataDot metric="Average reply latency" />
                  <div>
                    <div className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                      Avg Reply Latency
                    </div>
                    <div className="text-[22px] font-normal text-[var(--fg-primary)] mt-1 leading-none">
                      1.6s
                    </div>
                    <div className="text-[11px] text-[var(--bento-purple-delta)] mt-1">
                      ↓ 24.1% <span className="text-[var(--fg-muted-alt)]">vs last Mon</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <svg viewBox="0 0 220 56" className="w-full h-[52px] overflow-visible">
                      <defs>
                        <linearGradient id="purpleSpark" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--bento-purple-grad)" stopOpacity="0.22" />
                          <stop offset="100%" stopColor="var(--bento-purple-grad)" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <motion.path
                        d="M 6,8 C 22,42 36,48 52,36 C 68,24 84,46 104,42 C 124,38 136,22 156,34 C 176,46 194,16 214,28 L 214,54 L 6,54 Z"
                        fill="url(#purpleSpark)"
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{ duration: 0.6, delay: 0.25 }}
                      />
                      <motion.path
                        d="M 6,8 C 22,42 36,48 52,36 C 68,24 84,46 104,42 C 124,38 136,22 156,34 C 176,46 194,16 214,28"
                        fill="none"
                        stroke="var(--bento-purple-line)"
                        strokeWidth="1.75"
                        initial={{ pathLength: 0, opacity: 0 }}
                        whileInView={{ pathLength: 1, opacity: 1 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{ duration: 0.85, ease: EASE_STEEP }}
                      />
                      <motion.circle
                        cx="6"
                        cy="8"
                        r="2.5"
                        fill="var(--bento-purple-dot)"
                        initial={{ scale: 0, opacity: 0 }}
                        whileInView={{ scale: 1, opacity: 1 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{ duration: 0.3, delay: 0.1 }}
                      />
                      <motion.circle
                        cx="214"
                        cy="28"
                        r="2.5"
                        fill="var(--bento-purple-dot)"
                        initial={{ scale: 0, opacity: 0 }}
                        whileInView={{ scale: 1, opacity: 1 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{ duration: 0.3, delay: 0.7 }}
                      />
                    </svg>
                    <div
                      data-chart-ticks="latency-days"
                      className="flex items-center justify-between text-[9.5px] text-[var(--fg-faint)] mt-1"
                    >
                      {['M', 'T', 'W', 'T', 'F', 'S', 'S', 'M'].map((d, i) => (
                        <span
                          key={i}
                          className={
                            i === 7
                              ? 'w-4 h-4 rounded-full bg-[var(--bento-purple-bar)] text-[var(--bento-purple-pill-fg)] font-semibold flex items-center justify-center shrink-0'
                              : i === 0
                              ? 'w-4 h-4 rounded-full border border-[var(--bento-neutral-ring)] flex items-center justify-center shrink-0'
                              : 'shrink-0'
                          }
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="relative sm:col-span-2 lg:col-span-1 rounded-2xl bg-[var(--bento-neutral-bg)] ring-1 ring-inset ring-[var(--bento-neutral-border)] p-4 sm:p-5 flex flex-col justify-between min-h-[185px]">
                  <PendingDataDot metric="Messages per resolved session" />
                  <div>
                    <div className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                      Msgs per Resolved Session
                    </div>
                    <div className="text-[11.5px] text-[var(--fg-muted-alt)] mt-0.5">
                      November
                    </div>
                  </div>
                  <div className="my-auto text-center py-3">
                    <div className="text-[30px] font-normal text-[var(--bento-purple-neutral-val)] tracking-tight leading-none">
                      3.85
                    </div>
                    <div className="text-[11px] text-[var(--bento-purple-delta)] mt-2">
                      ↓ 12.4% <span className="text-[var(--fg-muted-alt)]">vs last month</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Team Section: [W] WABA Operations (Steep Forest & Mint) */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-[5px] bg-[var(--bento-green-badge-bg)] text-[var(--bento-green-badge-fg)] font-bold text-[11px] flex items-center justify-center">
                  W
                </span>
                <h3 className="text-[15.5px] font-semibold text-[var(--fg-primary)] tracking-tight">
                  WABA Operations
                </h3>
              </div>

              {/* Row 1: 8-col Webhook Events + Target Line + 4-col Verified Contacts */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="relative lg:col-span-8 rounded-2xl bg-[var(--bento-green-bg)] ring-1 ring-inset ring-[var(--bento-green-border)] p-4 sm:p-5 flex flex-col justify-between min-h-[205px]">
                  <PendingDataDot metric="Webhook events delivered" />
                  <div className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                    Webhook Events Delivered
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 items-end gap-4 pt-4">
                    <div className="sm:col-span-3 pb-1 flex sm:block items-baseline justify-between gap-2">
                      <div className="text-[26px] font-normal text-[var(--bento-green-val)] leading-none tracking-tight">
                        52.4K
                      </div>
                      <div className="text-[11px] text-[var(--bento-green-delta)] sm:mt-1.5">
                        99.98% <span className="text-[var(--bento-green-muted)]">of SLA Target</span>
                      </div>
                    </div>

                    <div className="sm:col-span-9 min-w-0">
                      <div
                        data-chart-bar-group="webhook-months"
                        className="h-[115px] flex items-end justify-between gap-1 sm:gap-2.5 px-0 sm:px-1 relative"
                      >
                        {WEBHOOK_BARS.map((bar, idx) => (
                          <div
                            key={bar.month}
                            className="flex-1 flex flex-col items-center justify-end h-full gap-2 relative min-w-0"
                          >
                            <div className="w-full flex items-end justify-center h-[88px] relative">
                              {/* Dashed Target Indicator */}
                              <div
                                style={{ bottom: `${bar.target}%` }}
                                className="absolute left-0 right-0 border-t border-dashed border-[var(--bento-green-target)]"
                              />
                              <motion.div
                                initial={{ height: '0%' }}
                                whileInView={{ height: `${bar.val}%` }}
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{
                                  duration: 0.55,
                                  delay: idx * 0.04,
                                  ease: EASE_STEEP,
                                }}
                                className="w-[9px] sm:w-[13px] rounded-t-[3px] bg-[var(--bento-green-bar)]"
                              />
                            </div>
                            {bar.current ? (
                              <span
                                data-chart-tick-label
                                className="px-1 sm:px-1.5 py-0.5 rounded-full bg-[var(--bento-green-bar)] text-[var(--bento-green-pill-fg)] text-[8.5px] sm:text-[9.5px] font-semibold leading-none whitespace-nowrap"
                              >
                                {bar.month}
                              </span>
                            ) : (
                              <span
                                data-chart-tick-label
                                className="text-[9px] sm:text-[10px] text-[var(--bento-green-muted)] leading-none whitespace-nowrap"
                              >
                                {bar.month}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative lg:col-span-4 rounded-2xl bg-[var(--bento-green-bg)] ring-1 ring-inset ring-[var(--bento-green-border)] p-4 sm:p-5 flex flex-col justify-between min-h-[190px] lg:min-h-[205px]">
                  <PendingDataDot metric="Synced WhatsApp contacts" />
                  <div>
                    <div className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                      Synced WhatsApp Contacts
                    </div>
                    <div className="text-[11.5px] text-[var(--bento-green-muted)] mt-0.5">
                      November
                    </div>
                  </div>

                  <div className="my-auto text-center py-4">
                    <div className="text-[32px] font-normal text-[var(--bento-green-val)] tracking-tight leading-none">
                      9,406
                    </div>
                    <div className="text-[11.5px] text-[var(--bento-green-delta)] mt-2">
                      102% <span className="text-[var(--bento-green-muted)]">of Target</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 2: 4-col Mint Donut Gauge + 8-col Edge Ingress Latency Area Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="relative lg:col-span-4 rounded-2xl bg-[var(--bento-neutral-bg)] ring-1 ring-inset ring-[var(--bento-neutral-border)] p-4 sm:p-5 flex flex-col justify-between min-h-[205px]">
                  <PendingDataDot metric="Delivery vs target" />
                  <div>
                    <div className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                      Delivery vs Target
                    </div>
                    <div className="text-[11.5px] text-[var(--fg-muted-alt)] mt-0.5">
                      Meta Cloud API v23.0
                    </div>
                  </div>

                  <div className="relative w-[124px] h-[124px] mx-auto my-2 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                      <circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="none"
                        stroke="var(--bento-neutral-track)"
                        strokeWidth="7"
                      />
                      <motion.circle
                        cx="60"
                        cy="60"
                        r="46"
                        fill="none"
                        stroke="var(--bento-green-bar)"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray="289"
                        initial={{ strokeDashoffset: 289 }}
                        whileInView={{ strokeDashoffset: 58 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{ duration: 0.9, delay: 0.12, ease: EASE_STEEP }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[19px] text-[var(--bento-green-val)] font-normal tracking-tight leading-tight">
                        52.4K
                      </span>
                      <span className="text-[10.5px] text-[var(--fg-muted-alt)] mt-0.5">
                        / 65.8K
                      </span>
                    </div>
                  </div>
                </div>

                <div className="relative lg:col-span-8 rounded-2xl bg-[var(--bento-neutral-bg)] ring-1 ring-inset ring-[var(--bento-neutral-border)] p-4 sm:p-5 flex flex-col justify-between min-h-[205px]">
                  <PendingDataDot metric="Edge webhook latency" />
                  <div className="text-[13px] font-medium text-[var(--fg-primary-90)]">
                    Avg Edge Webhook Latency (ms)
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 items-end gap-4 pt-3">
                    <div className="sm:col-span-3 pb-1 flex sm:block items-baseline justify-between gap-2">
                      <div className="text-[26px] font-normal text-[var(--bento-green-val)] leading-none tracking-tight">
                        24.20
                      </div>
                      <div className="text-[11px] text-[var(--bento-green-delta)] sm:mt-1.5">
                        ↓ 0.82% <span className="text-[var(--fg-muted-alt)]">vs last month</span>
                      </div>
                    </div>

                    <div className="sm:col-span-9 min-w-0">
                      <svg viewBox="0 0 360 105" className="w-full h-[100px] overflow-visible">
                        <defs>
                          <linearGradient id="mintFlatArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--bento-green-grad)" stopOpacity="0.22" />
                            <stop offset="100%" stopColor="var(--bento-green-grad)" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        <motion.path
                          d="M 8,18 L 52,19 L 96,18 L 140,20 L 184,18 L 228,17 L 272,19 L 316,18 L 352,18 L 352,98 L 8,98 Z"
                          fill="url(#mintFlatArea)"
                          initial={{ opacity: 0 }}
                          whileInView={{ opacity: 1 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ duration: 0.6, delay: 0.25 }}
                        />
                        <motion.path
                          d="M 8,18 L 52,19 L 96,18 L 140,20 L 184,18 L 228,17 L 272,19 L 316,18 L 352,18"
                          fill="none"
                          stroke="var(--bento-green-line)"
                          strokeWidth="1.75"
                          initial={{ pathLength: 0, opacity: 0 }}
                          whileInView={{ pathLength: 1, opacity: 1 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ duration: 0.85, ease: EASE_STEEP }}
                        />
                        <motion.circle
                          cx="8"
                          cy="18"
                          r="2.5"
                          fill="var(--bento-green-bar)"
                          initial={{ scale: 0, opacity: 0 }}
                          whileInView={{ scale: 1, opacity: 1 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ duration: 0.3, delay: 0.1 }}
                        />
                        <motion.circle
                          cx="352"
                          cy="18"
                          r="2.5"
                          fill="var(--bento-green-bar)"
                          initial={{ scale: 0, opacity: 0 }}
                          whileInView={{ scale: 1, opacity: 1 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ duration: 0.3, delay: 0.7 }}
                        />
                      </svg>
                      <div
                        data-chart-ticks="edge-latency-months"
                        className="flex items-center justify-between text-[9px] sm:text-[10px] text-[var(--fg-faint)] px-0 sm:px-1 mt-1"
                      >
                        {['Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'].map(
                          (m, idx) => (
                            <span
                              key={m}
                              className={
                                idx === 8
                                  ? 'px-1 sm:px-1.5 py-0.5 rounded-full bg-[var(--bento-green-bar)] text-[var(--bento-green-pill-fg)] text-[8.5px] sm:text-[9.5px] font-semibold leading-none whitespace-nowrap'
                                  : 'whitespace-nowrap'
                              }
                            >
                              {m}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              className="text-center text-[11px] text-[var(--fg-faint)] pt-2"
              title={seededPreview ? 'Local Convex preview · November 2026' : undefined}
            >
              {inbound && !seededPreview ? 'Connected to workspace' : 'Refreshed just now'}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
