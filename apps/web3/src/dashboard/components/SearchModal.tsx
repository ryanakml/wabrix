import React, { useRef, useState } from 'react';
import {
  BarChart2,
  BookOpen,
  Bot,
  Home,
  Inbox,
  Menu,
  Search,
  Settings,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import type { NavItem } from '../types';
import { useAccessibleOverlay } from '../hooks/useAccessibleOverlay';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: NavItem) => void;
  onOpenSettings: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onOpenSettings,
}) => {
  const [query, setQuery] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);

  useAccessibleOverlay({
    isOpen,
    onClose,
    containerRef: dialogRef,
    lockScroll: true,
    trapFocus: true,
    restoreFocus: true,
    initialFocusSelector: 'input',
  });

  if (!isOpen) return null;

  const quickActions = [
    { label: 'Overview', tab: 'home' as NavItem, Icon: Home },
    { label: 'Live Inbox', tab: 'inbox' as NavItem, Icon: Inbox },
    { label: 'Bot Studio', tab: 'steep-ai' as NavItem, Icon: Bot },
    { label: 'Knowledge Base', tab: 'knowledge' as NavItem, Icon: BookOpen },
    { label: 'Contacts', tab: 'contacts' as NavItem, Icon: Users },
    { label: 'WABA Gateway', tab: 'gateway' as NavItem, Icon: Wifi },
    { label: 'Analytics', tab: 'metrics' as NavItem, Icon: BarChart2 },
    { label: 'All teams', tab: 'all-teams' as NavItem, Icon: Menu },
  ];

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = quickActions.filter((a) =>
    a.label.toLowerCase().includes(normalizedQuery)
  );
  const showSettings =
    !normalizedQuery ||
    'workspace settings & billing'.includes(normalizedQuery) ||
    'settings'.includes(normalizedQuery);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-3 px-3 sm:pt-24 sm:px-4 bg-[var(--app-scrim)] backdrop-blur-sm animate-in fade-in duration-100">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Quick search"
        data-testid="search-modal"
        tabIndex={-1}
        className="relative w-full max-w-[560px] bg-[var(--app-modal-search)] border border-[var(--edge-search)] rounded-2xl shadow-[var(--shadow-search)] flex flex-col overflow-hidden z-10 text-[var(--fg-primary)] font-sans outline-none"
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 md:py-3.5 border-b border-[var(--edge-search)] gap-2">
          <Search className="w-4 h-4 text-[var(--fg-muted)] shrink-0 mr-1" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, workspace, or commands..."
            data-autofocus="true"
            className="w-full bg-transparent text-[16px] md:text-[13px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] outline-none"
          />
          <kbd className="hidden md:inline-block px-1.5 py-0.5 rounded text-[10px] text-[var(--fg-muted)] bg-[var(--app-kbd)] border border-[var(--edge-kbd)] shrink-0">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="md:hidden min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-active)] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="p-2 max-h-[65dvh] md:max-h-[340px] overflow-y-auto scrollbar-thin space-y-0.5 overscroll-contain">
          <div className="text-[10px] uppercase tracking-wider text-[var(--fg-faint)] px-2.5 py-1 font-semibold">
            Navigation &amp; Commands
          </div>
          {filtered.map((item) => {
            const Icon = item.Icon;
            return (
              <button
                key={item.tab}
                type="button"
                onClick={() => {
                  onNavigate(item.tab);
                  onClose();
                }}
                className="w-full flex items-center justify-between px-3 md:px-2.5 min-h-[44px] md:min-h-0 md:py-2 rounded-lg hover:bg-[var(--app-nav-tab-active)] text-[14px] md:text-[13px] text-left transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 text-[var(--fg-muted)] group-hover:text-[var(--fg-primary)] shrink-0 transition-colors" strokeWidth={1.8} />
                  <span className="text-[var(--fg-body)] group-hover:text-[var(--fg-primary)]">{item.label}</span>
                </div>
                <span className="hidden md:inline text-[11px] text-[var(--fg-muted)] opacity-0 group-hover:opacity-100 transition-opacity">
                  Jump to
                </span>
              </button>
            );
          })}

          {showSettings && (
            <button
              type="button"
              onClick={() => {
                onOpenSettings();
                onClose();
              }}
              className="w-full flex items-center justify-between px-3 md:px-2.5 min-h-[44px] md:min-h-0 md:py-2 rounded-lg hover:bg-[var(--app-nav-tab-active)] text-[14px] md:text-[13px] text-left transition-colors group cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Settings className="w-4 h-4 text-[var(--fg-muted)] group-hover:text-[var(--fg-primary)] shrink-0 transition-colors" strokeWidth={1.8} />
                <span className="text-[var(--fg-body)] group-hover:text-[var(--fg-primary)]">Workspace Settings &amp; Billing</span>
              </div>
              <span className="hidden md:inline text-[11px] text-[var(--fg-muted)] opacity-0 group-hover:opacity-100 transition-opacity">
                Open
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
