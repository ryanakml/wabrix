import React from 'react';
import type { NavItem, Workspace } from '../types';
import { PanelLeft, Search, Settings, X } from 'lucide-react';
import { ResponsiveSheet } from './common/ResponsiveSheet';
import { ThemeControl } from './common/ThemeControl';
import { useViewport } from '../hooks/useViewport';

interface SidebarProps {
  mode?: 'docked' | 'drawer';
  activeTab: NavItem;
  onSelectTab: (tab: NavItem) => void;
  activeWorkspace: Workspace;
  onToggleWorkspacePopover: () => void;
  isWorkspacePopoverOpen: boolean;
  onOpenSettings?: () => void;
  onOpenSearch: () => void;
  onOpenHelp: () => void;
  unreadInboxCount?: number;
  isOpen?: boolean;
  onToggleCollapse?: () => void;
  onCloseDrawer?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  mode = 'docked',
  activeTab,
  onSelectTab,
  activeWorkspace,
  onToggleWorkspacePopover,
  isWorkspacePopoverOpen,
  onOpenSettings,
  onOpenSearch,
  onOpenHelp,
  unreadInboxCount = 2,
  isOpen = true,
  onToggleCollapse,
  onCloseDrawer,
}) => {
  const { isMobile } = useViewport();

  if (mode === 'drawer') {
    const closeAnd = (fn: () => void) => () => {
      onCloseDrawer?.();
      fn();
    };

    const drawerNavButtonClass = (isActive: boolean) =>
      `w-full flex items-center justify-between gap-2.5 px-3 min-h-[44px] rounded-xl text-[14px] transition-colors cursor-pointer text-left ${
        isActive
          ? 'bg-[var(--app-sidebar-active)] text-[var(--fg-primary)] font-medium shadow-xs'
          : 'text-[var(--fg-muted)] hover:text-[var(--fg-nav-hover)] hover:bg-[var(--app-sidebar-hover)]'
      }`;

    return (
      <ResponsiveSheet
        isOpen={isOpen}
        onClose={() => onCloseDrawer?.()}
        variant="drawer"
        side="left"
        ariaLabel="Workspace navigation"
        testId="mobile-nav-drawer"
      >
        <div className="flex-1 flex flex-col justify-between overflow-y-auto scrollbar-thin select-none font-sans">
          <div>
            {/* Drawer Header: Workspace + Search + Close */}
            <div className="h-[52px] px-3 flex items-center justify-between border-b border-[var(--edge-header)] shrink-0">
              <button
                type="button"
                onClick={onToggleWorkspacePopover}
                className="flex items-center gap-2 px-2 min-h-[44px] rounded-lg hover:bg-[var(--app-control-hover-soft)] transition-colors text-left cursor-pointer min-w-0"
              >
                <span className="w-6 h-6 rounded-[6px] bg-[var(--ws-badge-bg)] text-[var(--ws-badge-fg)] font-semibold text-[11.5px] flex items-center justify-center border border-[var(--ws-badge-border)] shrink-0">
                  {activeWorkspace.initial}
                </span>
                <span className="text-[14px] font-medium text-[var(--fg-primary)] truncate">
                  {activeWorkspace.name}
                </span>
                <svg
                  className={`w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0 transition-transform duration-150 ${
                    isWorkspacePopoverOpen ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={closeAnd(onOpenSearch)}
                  data-touch-target="primary"
                  aria-label="Search workspace"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-control-hover)] transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onCloseDrawer?.()}
                  data-touch-target="primary"
                  aria-label="Close navigation menu"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-control-hover)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Navigation Items (Tablet shows all; Phone omits Overview/Inbox/Bot Studio already in bottom bar) */}
            <nav className="p-3 space-y-1">
              {!isMobile && (
                <>
                  <button
                    type="button"
                    onClick={closeAnd(() => onSelectTab('home'))}
                    className={drawerNavButtonClass(activeTab === 'home')}
                  >
                    <span className="flex items-center gap-3">
                      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                      </svg>
                      <span>Overview</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={closeAnd(() => onSelectTab('inbox'))}
                    className={drawerNavButtonClass(activeTab === 'inbox' || activeTab === 'inbox-reference')}
                  >
                    <span className="flex items-center gap-3">
                      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                      </svg>
                      <span>Live Inbox</span>
                    </span>
                    {unreadInboxCount > 0 && (
                      <span className="w-5 h-5 rounded-full bg-[#3b82f6] text-white text-[11px] font-semibold flex items-center justify-center">
                        {unreadInboxCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={closeAnd(() => onSelectTab('steep-ai'))}
                    className={drawerNavButtonClass(activeTab === 'steep-ai')}
                  >
                    <span className="flex items-center gap-3">
                      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                      </svg>
                      <span>Bot Studio</span>
                    </span>
                  </button>
                </>
              )}

              {isMobile && (
                <div className="text-[11px] font-medium text-[var(--fg-faint)] px-3 pt-1 pb-1 tracking-wider uppercase">
                  Workspace Pages
                </div>
              )}

              <button
                type="button"
                onClick={closeAnd(() => onSelectTab('knowledge'))}
                className={drawerNavButtonClass(activeTab === 'knowledge')}
              >
                <span className="flex items-center gap-3">
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                  <span>Knowledge Base</span>
                </span>
              </button>

              <button
                type="button"
                onClick={closeAnd(() => onSelectTab('contacts'))}
                className={drawerNavButtonClass(activeTab === 'contacts')}
              >
                <span className="flex items-center gap-3">
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <span>Contacts</span>
                </span>
                <span className="text-[11px] text-[var(--fg-muted)] font-mono">142</span>
              </button>

              <button
                type="button"
                onClick={closeAnd(() => onSelectTab('gateway'))}
                className={drawerNavButtonClass(activeTab === 'gateway')}
              >
                <span className="flex items-center gap-3">
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
                  </svg>
                  <span>WABA Gateway</span>
                </span>
                <span className="w-2 h-2 rounded-full bg-[#25d366]" title="Meta Cloud API v23.0 active" />
              </button>

              <button
                type="button"
                onClick={closeAnd(() => onSelectTab('metrics'))}
                className={drawerNavButtonClass(activeTab === 'metrics')}
              >
                <span className="flex items-center gap-3">
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <span>Analytics</span>
                </span>
              </button>

              <div className="pt-2 mt-2 border-t border-[var(--edge-hairline)]">
                <div className="text-[11px] font-medium text-[var(--fg-faint)] px-3 mb-1 tracking-wider uppercase">
                  Teams &amp; System
                </div>
                <button
                  type="button"
                  onClick={closeAnd(() => onSelectTab('all-teams'))}
                  className={drawerNavButtonClass(activeTab === 'all-teams')}
                >
                  <span className="flex items-center gap-3">
                    <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                    <span>All teams</span>
                  </span>
                </button>

                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={closeAnd(onOpenSettings)}
                    className={drawerNavButtonClass(false)}
                  >
                    <span className="flex items-center gap-3">
                      <Settings className="w-4 h-4 shrink-0" />
                      <span>Workspace Settings</span>
                    </span>
                  </button>
                )}
              </div>
            </nav>
          </div>

          {/* Drawer Footer: Theme + Help + Landing */}
          <div className="p-3.5 border-t border-[var(--edge-hairline)] space-y-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--fg-muted)] px-0.5">Theme</div>
              <ThemeControl variant="compact" />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={onOpenHelp}
                className="min-w-[44px] min-h-[44px] rounded-full border border-[var(--edge-control)] flex items-center justify-center text-[13px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-control-hover)] transition-colors cursor-pointer shrink-0"
                title="Help & Resources"
                aria-label="Help and resources"
              >
                ?
              </button>

            </div>
          </div>
        </div>
      </ResponsiveSheet>
    );
  }

  return (
    <aside
      data-testid="desktop-sidebar"
      className={`group/sidebar h-screen bg-transparent flex flex-col justify-between shrink-0 select-none text-sm font-sans z-30 transition-all duration-200 ${
        isOpen ? 'w-[210px] opacity-100' : 'w-0 opacity-0 pointer-events-none overflow-hidden'
      }`}
    >
      <div>
        {/* Top Header & Workspace Trigger (Aligned horizontally with main sheet header) */}
        <div className="h-[48px] mt-2 px-2.5 flex items-center justify-between gap-1 shrink-0 mb-1">
          {/* Workspace Monogram & Name */}
          <button
            onClick={onToggleWorkspacePopover}
            className={`flex items-center gap-2 min-w-0 px-1.5 py-1 rounded-md transition-colors text-left group cursor-pointer ${
              isWorkspacePopoverOpen
                ? 'bg-[var(--app-control-hover)]'
                : 'hover:bg-[var(--app-control-hover-soft)]'
            }`}
          >
            <span className="w-5 h-5 rounded-[5px] bg-[var(--ws-badge-bg)] text-[var(--ws-badge-fg)] font-semibold text-[11px] flex items-center justify-center border border-[var(--ws-badge-border)] shrink-0">
              {activeWorkspace.initial}
            </span>
            <span className="text-[13px] font-medium text-[var(--fg-primary)] truncate min-w-0 max-w-[95px]">
              {activeWorkspace.name}
            </span>
            <svg
              className={`w-3.5 h-3.5 shrink-0 text-[var(--fg-muted)] transition-transform duration-150 ${isWorkspacePopoverOpen ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Action Icons: Collapse (revealed on sidebar hover, left of Search) & Search (far right) */}
          <div className="flex shrink-0 items-center gap-0.5">
            {onToggleCollapse && (
              <button
                onClick={onToggleCollapse}
                className="w-7 h-7 flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-control-hover)] rounded-md transition-all duration-150 opacity-0 pointer-events-none group-hover/sidebar:opacity-100 group-hover/sidebar:pointer-events-auto cursor-pointer"
                title="Collapse sidebar (Cmd+B)"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={onOpenSearch}
              className="w-7 h-7 flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-control-hover)] rounded-md transition-colors cursor-pointer"
              title="Search (Cmd+K)"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Primary Navigation List */}
        <nav className="space-y-0.5 px-2">
          {/* Overview */}
          <button
            onClick={() => onSelectTab('home')}
            className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer ${
              activeTab === 'home'
                ? 'bg-[var(--app-sidebar-active)] text-[var(--fg-primary)] font-medium shadow-sm'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-nav-hover)] hover:bg-[var(--app-sidebar-hover)]'
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <span>Overview</span>
          </button>

          {/* Inbox */}
          <button
            onClick={() => onSelectTab('inbox')}
            className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer ${
              activeTab === 'inbox'
                ? 'bg-[var(--app-sidebar-active)] text-[var(--fg-primary)] font-medium shadow-sm'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-nav-hover)] hover:bg-[var(--app-sidebar-hover)]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
              <span>Live Inbox</span>
            </div>
            {unreadInboxCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#3b82f6] text-white text-[10px] font-semibold flex items-center justify-center">
                {unreadInboxCount}
              </span>
            )}
          </button>

          {/* Bot Studio (Steep AI Playground) */}
          <button
            onClick={() => onSelectTab('steep-ai')}
            className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer ${
              activeTab === 'steep-ai'
                ? 'bg-[var(--app-sidebar-active)] text-[var(--fg-primary)] font-medium shadow-sm'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-nav-hover)] hover:bg-[var(--app-sidebar-hover)]'
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            <span>Bot Studio</span>
          </button>

          {/* Knowledge (RAG Docs & Files) */}
          <button
            onClick={() => onSelectTab('knowledge')}
            className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer ${
              activeTab === 'knowledge'
                ? 'bg-[var(--app-sidebar-active)] text-[var(--fg-primary)] font-medium shadow-sm'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-nav-hover)] hover:bg-[var(--app-sidebar-hover)]'
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <span>Knowledge Base</span>
          </button>

          {/* Contacts (CRM WhatsApp Contacts) */}
          <button
            onClick={() => onSelectTab('contacts')}
            className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-[13px] transition-colors group cursor-pointer ${
              activeTab === 'contacts'
                ? 'bg-[var(--app-sidebar-active)] text-[var(--fg-primary)] font-medium shadow-sm'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-nav-hover)] hover:bg-[var(--app-sidebar-hover)]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <span>Contacts</span>
            </div>
            <span className="text-[10px] text-[var(--fg-muted)] font-mono">142</span>
          </button>

          {/* WABA Gateway (Infrastructure & Health) */}
          <button
            onClick={() => onSelectTab('gateway')}
            className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-[13px] transition-colors group cursor-pointer ${
              activeTab === 'gateway'
                ? 'bg-[var(--app-sidebar-active)] text-[var(--fg-primary)] font-medium shadow-sm'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-nav-hover)] hover:bg-[var(--app-sidebar-hover)]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
              </svg>
              <span>WABA Gateway</span>
            </div>
            <span className="w-1.5 h-1.5 rounded-full bg-[#25d366]" title="Meta Cloud API v23.0 active" />
          </button>

          {/* Analytics / Metrics */}
          <button
            onClick={() => onSelectTab('metrics')}
            className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer ${
              activeTab === 'metrics'
                ? 'bg-[var(--app-sidebar-active)] text-[var(--fg-primary)] font-medium shadow-sm'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-nav-hover)] hover:bg-[var(--app-sidebar-hover)]'
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span>Analytics</span>
          </button>
        </nav>

        {/* Teams Section */}
        <div className="mt-4 pt-3 border-t border-[var(--edge-hairline)]">
          <div className="text-[11px] font-medium text-[var(--fg-faint)] px-2 mb-1 tracking-wider uppercase">
            Workspace
          </div>
          <button
            onClick={() => onSelectTab('all-teams')}
            className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-[13px] transition-colors cursor-pointer ${
              activeTab === 'all-teams'
                ? 'bg-[var(--app-sidebar-active)] text-[var(--fg-primary)] font-medium shadow-sm'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-nav-hover)] hover:bg-[var(--app-sidebar-hover)]'
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span>All teams</span>
          </button>
        </div>
      </div>

      {/* Help and resources */}
      <div className="p-3 flex items-center gap-2">
        <button
          onClick={onOpenHelp}
          className="w-6 h-6 rounded-full border border-[var(--edge-control)] flex items-center justify-center text-[12px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:border-[var(--edge-popover-avatar)] hover:bg-[var(--app-control-hover)] transition-colors cursor-pointer shrink-0"
          title="Help & Resources"
        >
          ?
        </button>

      </div>
    </aside>
  );
};
