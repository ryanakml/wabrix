import React, { useRef } from 'react';
import type { UserProfile, Workspace } from '../types';
import { ThemeControl } from './common/ThemeControl';
import { ResponsiveSheet } from './common/ResponsiveSheet';
import { useViewport } from '../hooks/useViewport';
import { useAccessibleOverlay } from '../hooks/useAccessibleOverlay';

interface WorkspacePopoverProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  workspaces: Workspace[];
  onSelectWorkspace: (id: string) => void;
  onOpenSettings: () => void;
  onOpenMembers: () => void;
  onNewWorkspace: () => void;
  onLogout: () => void;
}

export const WorkspacePopover: React.FC<WorkspacePopoverProps> = ({
  isOpen,
  onClose,
  user,
  workspaces,
  onSelectWorkspace,
  onOpenSettings,
  onOpenMembers,
  onNewWorkspace,
  onLogout,
}) => {
  const { isMobile } = useViewport();
  const popoverRef = useRef<HTMLDivElement>(null);

  useAccessibleOverlay({
    isOpen: isOpen && !isMobile,
    onClose,
    containerRef: popoverRef,
    lockScroll: false,
    trapFocus: true,
    restoreFocus: true,
  });

  const rowPadding = isMobile ? 'px-3 min-h-[44px]' : 'px-2.5 py-1.5';
  const rowText = isMobile ? 'text-[14px]' : 'text-[13px]';

  const content = (
    <>
      {/* User Profile Header */}
      <div className="flex items-center justify-between px-2.5 py-2 hover:bg-[var(--app-popover-hover-soft)] rounded-lg cursor-pointer transition-colors">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-full overflow-hidden bg-[var(--app-popover-avatar-bg)] shrink-0 border border-[var(--edge-popover-avatar)]">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-[var(--fg-popover-avatar)] bg-gradient-to-br from-[var(--app-popover-avatar-from)] to-[var(--app-popover-avatar-to)]">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-medium leading-none text-[var(--fg-primary)] truncate">{user.name}</div>
            <div className="text-[11px] text-[var(--fg-muted)] leading-tight truncate mt-0.5">{user.email}</div>
          </div>
        </div>
        <button
          type="button"
          className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)] p-1 rounded transition-colors text-xs font-mono"
          aria-label="User options"
        >
          ···
        </button>
      </div>

      <div className="h-[1px] bg-[var(--edge-popover)] my-1" />

      {/* Workspaces List */}
      <div className="py-0.5">
        {workspaces.map((ws) => (
          <button
            key={ws.id}
            type="button"
            onClick={() => {
              onSelectWorkspace(ws.id);
              onClose();
            }}
            className={`w-full flex items-center justify-between ${rowPadding} rounded-lg hover:bg-[var(--app-popover-hover)] transition-colors text-left group cursor-pointer`}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded-[5px] bg-[var(--ws-pop-badge-bg)] text-[var(--ws-pop-badge-fg)] font-semibold text-[11px] flex items-center justify-center border border-[var(--ws-pop-badge-border)]">
                {ws.initial}
              </span>
              <span className={`${rowText} font-medium text-[var(--fg-primary)] group-hover:text-[var(--fg-primary)]`}>
                {ws.name}
              </span>
            </div>
            {ws.active && (
              <svg className="w-4 h-4 text-[var(--fg-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
        ))}

        <button
          type="button"
          onClick={() => {
            onNewWorkspace();
            onClose();
          }}
          className={`w-full flex items-center gap-2 ${rowPadding} rounded-lg hover:bg-[var(--app-popover-hover)] ${rowText} text-[var(--fg-muted)] hover:text-[var(--fg-primary)] transition-colors text-left mt-0.5 cursor-pointer`}
        >
          <svg className="w-4 h-4 text-[var(--fg-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>New workspace</span>
        </button>
      </div>

      <div className="h-[1px] bg-[var(--edge-popover)] my-1" />

      {/* Workspace Actions */}
      <div className="py-0.5">
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onClose();
          }}
          className={`w-full flex items-center gap-2.5 ${rowPadding} rounded-lg hover:bg-[var(--app-popover-hover)] ${rowText} text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] transition-colors text-left cursor-pointer`}
        >
          <svg className="w-4 h-4 text-[var(--fg-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
          </svg>
          <span>Settings</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenMembers();
            onClose();
          }}
          className={`w-full flex items-center gap-2.5 ${rowPadding} rounded-lg hover:bg-[var(--app-popover-hover)] ${rowText} text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] transition-colors text-left cursor-pointer`}
        >
          <svg className="w-4 h-4 text-[var(--fg-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <span>Members</span>
        </button>
      </div>

      <div className="h-[1px] bg-[var(--edge-popover)] my-1" />

      {/* Appearance / Theme */}
      <div className="px-2 py-1.5 space-y-1.5">
        <div className="text-[11px] font-medium text-[var(--fg-muted)] px-0.5">
          Theme
        </div>
        <ThemeControl variant="compact" />
      </div>

      <div className="h-[1px] bg-[var(--edge-popover)] my-1" />

      {/* Log out */}
      <div className="py-0.5">
        <button
          type="button"
          onClick={() => {
            onLogout();
            onClose();
          }}
          className={`w-full flex items-center gap-2.5 ${rowPadding} rounded-lg hover:bg-[var(--app-popover-hover)] ${rowText} text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] transition-colors text-left cursor-pointer`}
        >
          <svg className="w-4 h-4 text-[var(--fg-muted)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span>Log out</span>
        </button>
      </div>
    </>
  );

  if (isMobile) {
    return (
      <ResponsiveSheet
        isOpen={isOpen}
        onClose={onClose}
        variant="bottom-sheet"
        ariaLabel="Workspace and account menu"
        testId="workspace-sheet"
      >
        <div className="px-3 pb-2 overflow-y-auto scrollbar-thin text-[var(--fg-primary)]">
          {content}
        </div>
      </ResponsiveSheet>
    );
  }

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-50" onClick={onClose} />

      {/* Popover Surface */}
      <div
        ref={popoverRef}
        role="dialog"
        aria-modal="true"
        aria-label="Workspace and account menu"
        data-testid="workspace-sheet"
        tabIndex={-1}
        className="fixed top-[48px] left-3 w-[268px] max-w-[calc(100vw-24px)] z-[60] bg-[var(--app-popover)] border border-[var(--edge-popover)] rounded-xl shadow-[var(--shadow-popover)] p-1.5 text-[var(--fg-primary)] outline-none animate-in fade-in zoom-in-95 duration-100"
      >
        {content}
      </div>
    </>
  );
};
