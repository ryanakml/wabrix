import React from 'react';
import { ChevronLeft, Menu, PanelLeft, Search } from 'lucide-react';

export interface PageHeaderProps {
  title: string;
  icon?: React.ReactNode;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onOpenMobileNav?: () => void;
  workspaceInitial?: string;
  workspaceName?: string;
  onOpenWorkspace?: () => void;
  onOpenSearch?: () => void;
  backAction?: {
    label: string;
    onClick: () => void;
  };
  actions?: React.ReactNode;
  className?: string;
}

/**
 * Shared dashboard page header preserving exact 48px desktop bar while adapting
 * cleanly for tablet drawer triggers and phone workspace/search triggers without
 * duplicating navigation buttons.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  icon,
  isSidebarOpen = true,
  onToggleSidebar,
  onOpenMobileNav,
  workspaceInitial = 'F',
  workspaceName = 'Workspace',
  onOpenWorkspace,
  onOpenSearch,
  backAction,
  actions,
  className = '',
}) => {
  return (
    <header
      className={`h-[52px] md:h-[48px] px-3 sm:px-4 md:px-6 flex items-center justify-between gap-2 shrink-0 z-10 border-b border-[var(--edge-header)] ${className}`}
    >
      <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
        {backAction && (
          <button
            type="button"
            onClick={backAction.onClick}
            data-touch-target="primary"
            aria-label={backAction.label}
            className="md:hidden min-w-[44px] min-h-[44px] -ml-1.5 flex items-center justify-center rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* Phone (<768px): Workspace sheet trigger (no redundant hamburger — More tab handles drawer) */}
        {!backAction && onOpenWorkspace && (
          <button
            type="button"
            onClick={onOpenWorkspace}
            data-testid="mobile-workspace-trigger"
            data-touch-target="primary"
            aria-label={`Switch workspace (${workspaceName})`}
            className="md:hidden min-w-[44px] min-h-[44px] -ml-1.5 flex items-center justify-center rounded-lg hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer shrink-0"
          >
            <span className="w-6 h-6 rounded-[6px] bg-[var(--ws-badge-bg)] text-[var(--ws-badge-fg)] font-semibold text-[11.5px] flex items-center justify-center border border-[var(--ws-badge-border)]">
              {workspaceInitial}
            </span>
          </button>
        )}

        {/* Tablet (768-1023px): Single drawer trigger */}
        {onOpenMobileNav && (
          <button
            type="button"
            onClick={onOpenMobileNav}
            data-testid="tablet-nav-trigger"
            aria-label="Open navigation menu"
            title="Open navigation menu"
            className="hidden md:flex lg:hidden p-1.5 -ml-2 mr-1 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        {/* Desktop (>=1024px): Reopen button only when docked sidebar is collapsed */}
        {!isSidebarOpen && onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="hidden lg:flex p-1.5 -ml-2 mr-1 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer shrink-0"
            title="Open sidebar (Cmd+B)"
            aria-label="Open sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        )}

        {icon && <span className="shrink-0 flex items-center">{icon}</span>}
        <h1 className="text-[14px] md:text-[13.5px] font-medium text-[var(--fg-primary-90)] truncate">
          {title}
        </h1>
      </div>

      {/* Right Header Actions */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {onOpenSearch && (
          <button
            type="button"
            onClick={onOpenSearch}
            data-testid="mobile-search-trigger"
            data-touch-target="primary"
            aria-label="Quick search"
            title="Search"
            className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        )}
        {actions}
      </div>
    </header>
  );
};
