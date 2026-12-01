import React from 'react';
import type { NavItem } from '../types';
import { PageHeader } from '../components/common/PageHeader';

interface PlaceholderPageProps {
  tab: NavItem;
  onAction?: () => void;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onOpenMobileNav?: () => void;
  workspaceInitial?: string;
  workspaceName?: string;
  onOpenWorkspace?: () => void;
  onOpenSearch?: () => void;
}

const pageMeta: Record<string, { title: string; subtitle: string; actionLabel: string; asset?: string }> = {
  model: {
    title: 'Model',
    subtitle: 'Define your metrics, dimensions and relationships in a single semantic layer.',
    actionLabel: 'Create module',
    asset: '/assets/steep/ill-metrics-B0-lxbDF.png',
  },
  'model-modules': {
    title: 'Modules',
    subtitle: 'Group related metrics and definitions into clean, reusable modules.',
    actionLabel: 'New module',
    asset: '/assets/steep/ill-metrics-B0-lxbDF.png',
  },
  'model-code': {
    title: 'Code',
    subtitle: 'Inspect and edit your semantic model directly with YAML or SQL-based definitions.',
    actionLabel: 'Open editor',
  },
  'model-targets': {
    title: 'Targets',
    subtitle: 'Set goals and KPI targets to automatically track pacing across your team.',
    actionLabel: 'New target',
    asset: '/assets/steep/ill-targets-Crr4qUgI.png',
  },
  'model-usage': {
    title: 'Usage',
    subtitle: 'Monitor query performance, cache hits, and team exploration patterns.',
    actionLabel: 'View stats',
  },
  knowledge: {
    title: 'Knowledge Base',
    subtitle: 'Upload documents, FAQs, and web URLs to train your WhatsApp AI chatbot.',
    actionLabel: 'Add document',
    asset: '/assets/steep/ill-reports-CWtcESeO.png',
  },
  contacts: {
    title: 'Contacts',
    subtitle: 'Manage your WhatsApp customer profiles, 24-hour service windows, and conversation history.',
    actionLabel: 'Export CSV',
    asset: '/assets/steep/ill-tables-CT2yH9Iu.png',
  },
  metrics: {
    title: 'Metrics',
    subtitle: 'The centralized catalog of all company numbers, definitions, and owners.',
    actionLabel: 'New metric',
    asset: '/assets/steep/ill-metrics-B0-lxbDF.png',
  },
  entities: {
    title: 'Entities',
    subtitle: 'Connect your business entities: customers, orders, products, and subscriptions.',
    actionLabel: 'New entity',
    asset: '/assets/steep/ill-tables-CT2yH9Iu.png',
  },
  reports: {
    title: 'Reports',
    subtitle: 'Build multi-metric canvases, executive briefs, and recurring digests.',
    actionLabel: 'New report',
    asset: '/assets/steep/ill-reports-CWtcESeO.png',
  },
  maps: {
    title: 'Maps',
    subtitle: 'Geographic metric breakdowns and geospatial density visualisations.',
    actionLabel: 'Create map',
  },
  'all-teams': {
    title: 'All teams',
    subtitle: 'Manage team spaces, shared dashboards, and access permissions.',
    actionLabel: 'Create team',
    asset: '/assets/steep/ill-team-space-dark-DjhrdkYm.png',
  },
};

export const PlaceholderPage: React.FC<PlaceholderPageProps> = ({
  tab,
  onAction,
  isSidebarOpen = true,
  onToggleSidebar,
  onOpenMobileNav,
  workspaceInitial,
  workspaceName,
  onOpenWorkspace,
  onOpenSearch,
}) => {
  const meta = pageMeta[tab] || {
    title: tab.charAt(0).toUpperCase() + tab.slice(1),
    subtitle: 'Explore and configure your analytics workspace.',
    actionLabel: 'Get started',
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent text-[var(--fg-primary)] relative overflow-hidden select-none">
      <PageHeader
        title={meta.title}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={onToggleSidebar}
        onOpenMobileNav={onOpenMobileNav}
        workspaceInitial={workspaceInitial}
        workspaceName={workspaceName}
        onOpenWorkspace={onOpenWorkspace}
        onOpenSearch={onOpenSearch}
        actions={
          meta.actionLabel ? (
            <button
              type="button"
              onClick={onAction}
              className="min-h-[36px] md:min-h-0 px-3 py-1 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:bg-[var(--action-primary-hover)] transition-all cursor-pointer"
            >
              {meta.actionLabel}
            </button>
          ) : undefined
        }
      />

      {/* Center Empty/Intro State */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center overflow-y-auto scrollbar-thin pb-20 md:pb-6">
        {meta.asset && (
          <div className="w-[110px] h-[110px] mb-3 flex items-center justify-center pointer-events-none opacity-90">
            <img src={meta.asset} alt={meta.title} className="w-full h-full object-contain" />
          </div>
        )}
        <h2 className="font-serif text-[28px] text-[var(--fg-primary)] font-normal mb-2">
          {meta.title}
        </h2>
        <p className="text-[var(--fg-muted)] text-[14px] leading-relaxed max-w-[380px] mb-6">
          {meta.subtitle}
        </p>
        <button
          type="button"
          onClick={onAction}
          className="min-h-[44px] md:min-h-0 px-4 py-1.5 rounded-full bg-[var(--action-secondary-bg)] text-[var(--fg-primary)] text-[13px] font-medium border border-[var(--edge-control)] hover:bg-[var(--action-secondary-hover)] transition-all cursor-pointer"
        >
          {meta.actionLabel}
        </button>
      </div>
    </div>
  );
};
