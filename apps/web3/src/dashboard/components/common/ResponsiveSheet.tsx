import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAccessibleOverlay } from '../../hooks/useAccessibleOverlay';

export interface ResponsiveSheetProps {
  isOpen: boolean;
  onClose: () => void;
  variant: 'drawer' | 'bottom-sheet';
  side?: 'left' | 'right';
  ariaLabel: string;
  testId?: string;
  widthClass?: string;
  className?: string;
  children: React.ReactNode;
}

const SHEET_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Unified accessible overlay container supporting full-height slide-over drawers
 * and mobile bottom sheets with portal mounting, scroll lock, and focus trapping.
 */
export const ResponsiveSheet: React.FC<ResponsiveSheetProps> = ({
  isOpen,
  onClose,
  variant,
  side = 'right',
  ariaLabel,
  testId,
  widthClass,
  className = '',
  children,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useAccessibleOverlay({
    isOpen,
    onClose,
    containerRef: panelRef,
    lockScroll: true,
    trapFocus: true,
    restoreFocus: true,
  });

  if (typeof document === 'undefined') return null;

  const isDrawer = variant === 'drawer';
  const defaultDrawerWidth =
    side === 'left' ? 'w-[min(86vw,320px)]' : 'w-full sm:w-[420px] sm:max-w-[92vw]';

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className={`fixed inset-0 z-50 flex ${
            isDrawer
              ? side === 'left'
                ? 'justify-start'
                : 'justify-end'
              : 'items-end justify-center'
          }`}
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-[var(--app-scrim)] backdrop-blur-[2px]"
          />

          {/* Panel */}
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            data-testid={testId}
            tabIndex={-1}
            initial={
              isDrawer
                ? { x: side === 'left' ? '-100%' : '100%' }
                : { y: '100%' }
            }
            animate={isDrawer ? { x: 0 } : { y: 0 }}
            exit={
              isDrawer
                ? { x: side === 'left' ? '-100%' : '100%' }
                : { y: '100%' }
            }
            transition={{ duration: 0.24, ease: SHEET_EASE }}
            className={`relative z-10 flex flex-col bg-[var(--app-sheet)] text-[var(--fg-primary)] shadow-[var(--shadow-modal)] outline-none overscroll-contain ${
              isDrawer
                ? `h-app-shell ${widthClass || defaultDrawerWidth} ${
                    side === 'left'
                      ? 'border-r border-[var(--edge-sheet)]'
                      : 'border-l border-[var(--edge-sheet)]'
                  } pt-safe pb-safe`
                : `w-full max-w-[540px] max-h-[85dvh] rounded-t-2xl border-t border-x border-[var(--edge-modal)] pb-[max(12px,env(safe-area-inset-bottom))]`
            } ${className}`}
          >
            {!isDrawer && (
              <div className="pt-2.5 pb-1 flex justify-center shrink-0" aria-hidden="true">
                <div className="w-9 h-1 rounded-full bg-[var(--edge-strong)]/60" />
              </div>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
