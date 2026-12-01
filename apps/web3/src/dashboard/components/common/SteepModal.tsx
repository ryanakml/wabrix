import React, { useRef } from 'react';
import { X } from 'lucide-react';
import { useAccessibleOverlay } from '../../hooks/useAccessibleOverlay';

export interface SteepModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  badge?: string;
  description?: string;
  children: React.ReactNode;
  footerActions?: React.ReactNode;
  primaryAction?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    loading?: boolean;
  };
  cancelAction?: {
    label?: string;
    onClick?: () => void;
  };
  destructiveAction?: {
    label: string;
    onClick: () => void;
  };
  maxWidthClass?: string;
  className?: string;
}

export const SteepModal: React.FC<SteepModalProps> = ({
  isOpen,
  onClose,
  title,
  badge,
  description,
  children,
  footerActions,
  primaryAction,
  cancelAction,
  destructiveAction,
  maxWidthClass = 'max-w-[540px]',
  className = '',
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  useAccessibleOverlay({
    isOpen,
    onClose,
    containerRef: modalRef,
    lockScroll: true,
    trapFocus: true,
    restoreFocus: true,
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--app-scrim)] backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-150 select-none">
      {/* Backdrop click dismiss */}
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      {/* Modal Dialog (Bottom sheet on <640px, centered dialog on >=640px) */}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`relative w-full ${maxWidthClass} max-h-[92dvh] sm:max-h-[90vh] bg-[var(--app-modal)] border-t sm:border border-[var(--edge-modal)] rounded-t-2xl sm:rounded-2xl shadow-[var(--shadow-modal)] flex flex-col overflow-hidden outline-none animate-in zoom-in-95 duration-150 z-10 ${className}`}
      >
        {/* Mobile grab indicator */}
        <div className="sm:hidden pt-2.5 flex justify-center shrink-0" aria-hidden="true">
          <div className="w-9 h-1 rounded-full bg-[var(--edge-strong)]/60" />
        </div>

        {/* Header */}
        <div className="px-5 sm:px-6 pt-4 sm:pt-5 pb-4 border-b border-[var(--edge-modal-sep)] flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[15.5px] font-semibold text-[var(--fg-primary)] tracking-tight truncate">
                {title}
              </h2>
              {badge && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[var(--app-avatar-outer)] text-[var(--fg-icon)] border border-[var(--edge-chip-modal)] shrink-0 uppercase">
                  {badge}
                </span>
              )}
            </div>
            {description && (
              <p className="text-[12.5px] text-[var(--fg-muted)] leading-relaxed line-clamp-2">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-active)] transition-colors cursor-pointer shrink-0 -mr-2 sm:-mr-1"
            title="Close dialog (Esc)"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 px-5 sm:px-6 py-5 overflow-y-auto sm:max-h-[60vh] scrollbar-thin space-y-4 text-[13px] text-[var(--fg-primary-90)] overscroll-contain">
          {children}
        </div>

        {/* Footer */}
        {(primaryAction || cancelAction || destructiveAction || footerActions) && (
          <div className="px-5 sm:px-6 py-3.5 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-3.5 border-t border-[var(--edge-modal-sep)] bg-[var(--app-modal-chrome)] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div>
              {destructiveAction && (
                <button
                  type="button"
                  onClick={destructiveAction.onClick}
                  className="min-h-[44px] sm:min-h-0 text-[12.5px] font-medium text-[var(--status-danger-fg)] hover:text-[var(--status-danger-fg-hover)] transition-colors cursor-pointer"
                >
                  {destructiveAction.label}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5 ml-auto w-full sm:w-auto justify-end">
              {footerActions}

              {cancelAction && (
                <button
                  type="button"
                  onClick={cancelAction.onClick || onClose}
                  className="min-h-[44px] sm:min-h-0 px-3.5 py-1.5 rounded-lg text-[13px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-active)] transition-colors cursor-pointer"
                >
                  {cancelAction.label || 'Cancel'}
                </button>
              )}

              {primaryAction && (
                <button
                  type="button"
                  disabled={primaryAction.disabled || primaryAction.loading}
                  onClick={primaryAction.onClick}
                  className={`min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-full text-[13px] font-medium transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer ${
                    primaryAction.disabled || primaryAction.loading
                      ? 'bg-[var(--action-disabled-modal-bg)] text-[var(--fg-disabled)] cursor-not-allowed'
                      : 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)] active:scale-98'
                  }`}
                >
                  {primaryAction.loading ? (
                    <span className="w-3.5 h-3.5 border-2 border-[var(--action-primary-spinner-track)] border-t-[var(--action-primary-fg)] rounded-full animate-spin" />
                  ) : null}
                  <span>{primaryAction.label}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
