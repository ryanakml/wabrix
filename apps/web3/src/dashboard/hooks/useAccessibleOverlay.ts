import { useEffect, useRef, type RefObject } from 'react';

// Module-level reference-counted scroll lock & overlay stack so nested overlays behave cleanly.
let scrollLockCount = 0;
let savedOverflow = '';
let savedOverscroll = '';
const overlayStack: symbol[] = [];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  });
}

function lockBackgroundScroll() {
  if (typeof document === 'undefined') return;
  if (scrollLockCount === 0) {
    const docEl = document.documentElement;
    savedOverflow = docEl.style.overflow;
    savedOverscroll = docEl.style.overscrollBehavior;
    docEl.style.overflow = 'hidden';
    docEl.style.overscrollBehavior = 'contain';
  }
  scrollLockCount += 1;
}

function unlockBackgroundScroll() {
  if (typeof document === 'undefined') return;
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) {
    const docEl = document.documentElement;
    docEl.style.overflow = savedOverflow;
    docEl.style.overscrollBehavior = savedOverscroll;
  }
}

export interface UseAccessibleOverlayOptions {
  isOpen: boolean;
  onClose: () => void;
  containerRef: RefObject<HTMLElement | null>;
  lockScroll?: boolean;
  trapFocus?: boolean;
  restoreFocus?: boolean;
  initialFocusSelector?: string;
}

/**
 * Provides reference-counted scroll locking, top-most Escape dismissal,
 * Tab/Shift+Tab focus trapping, and focus restoration on close.
 */
export function useAccessibleOverlay({
  isOpen,
  onClose,
  containerRef,
  lockScroll = true,
  trapFocus = true,
  restoreFocus = true,
  initialFocusSelector,
}: UseAccessibleOverlayOptions) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const overlayId = Symbol('overlay');
    overlayStack.push(overlayId);
    const previousActive =
      typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;

    if (lockScroll) {
      lockBackgroundScroll();
    }

    const focusTimer = window.requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container) return;

      const preferred =
        (initialFocusSelector && container.querySelector<HTMLElement>(initialFocusSelector)) ||
        container.querySelector<HTMLElement>('[data-autofocus], [autofocus]');

      if (preferred && typeof preferred.focus === 'function') {
        preferred.focus({ preventScroll: true });
        return;
      }

      if (!container.contains(document.activeElement)) {
        const focusables = getFocusableElements(container);
        if (focusables.length > 0) {
          focusables[0].focus({ preventScroll: true });
        } else {
          container.focus({ preventScroll: true });
        }
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      const isTopMost = overlayStack[overlayStack.length - 1] === overlayId;
      if (!isTopMost) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab' && trapFocus) {
        const container = containerRef.current;
        if (!container) return;

        const focusables = getFocusableElements(container);
        if (focusables.length === 0) {
          e.preventDefault();
          container.focus({ preventScroll: true });
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!active || !container.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus({ preventScroll: true });
          return;
        }

        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.removeEventListener('keydown', handleKeyDown, true);

      const idx = overlayStack.lastIndexOf(overlayId);
      if (idx !== -1) {
        overlayStack.splice(idx, 1);
      }

      if (lockScroll) {
        unlockBackgroundScroll();
      }

      if (restoreFocus && previousActive && previousActive.isConnected) {
        window.requestAnimationFrame(() => {
          previousActive.focus({ preventScroll: true });
        });
      }
    };
  }, [isOpen, containerRef, lockScroll, trapFocus, restoreFocus, initialFocusSelector]);
}
