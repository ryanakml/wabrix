import { useEffect, useState } from 'react';

export interface ViewportState {
  isCompactPhone: boolean; // < 480px
  isMobile: boolean; // < 768px
  isTablet: boolean; // 768px - 1023px
  isDesktop: boolean; // >= 1024px
  isCoarsePointer: boolean;
}

function readViewportState(): ViewportState {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return {
      isCompactPhone: false,
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isCoarsePointer: false,
    };
  }
  return {
    isCompactPhone: window.matchMedia('(max-width: 479px)').matches,
    isMobile: window.matchMedia('(max-width: 767px)').matches,
    isTablet: window.matchMedia('(min-width: 768px) and (max-width: 1023px)').matches,
    isDesktop: window.matchMedia('(min-width: 1024px)').matches,
    isCoarsePointer: window.matchMedia('(pointer: coarse)').matches,
  };
}

/**
 * Subscribes to Tailwind-aligned viewport and pointer media queries without resize thrashing.
 */
export function useViewport(): ViewportState {
  const [state, setState] = useState<ViewportState>(readViewportState);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const queries = [
      window.matchMedia('(max-width: 479px)'),
      window.matchMedia('(max-width: 767px)'),
      window.matchMedia('(min-width: 768px) and (max-width: 1023px)'),
      window.matchMedia('(min-width: 1024px)'),
      window.matchMedia('(pointer: coarse)'),
    ];

    const sync = () => setState(readViewportState());
    sync();

    queries.forEach((mq) => mq.addEventListener('change', sync));
    return () => queries.forEach((mq) => mq.removeEventListener('change', sync));
  }, []);

  return state;
}

/**
 * Detects whether a mobile virtual keyboard is likely open using visualViewport height
 * compression or active text input focus on mobile viewports.
 */
export function useMobileKeyboardOpen(enabled: boolean): boolean {
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      return;
    }

    let baselineHeight = window.innerHeight;

    const evaluate = () => {
      const active = document.activeElement;
      const isTextFocused = Boolean(
        active &&
          (active.tagName === 'TEXTAREA' ||
            (active.tagName === 'INPUT' &&
              !['checkbox', 'radio', 'range', 'button', 'submit'].includes(
                (active as HTMLInputElement).type
              )))
      );

      const vvHeight = window.visualViewport?.height ?? window.innerHeight;
      if (window.innerHeight > baselineHeight) {
        baselineHeight = window.innerHeight;
      }
      const heightRatio = vvHeight / Math.max(1, baselineHeight);
      const shrunkByViewport = vvHeight < 520 || heightRatio < 0.78;

      setIsKeyboardOpen(isTextFocused || shrunkByViewport);
    };

    evaluate();

    const vv = window.visualViewport;
    vv?.addEventListener('resize', evaluate);
    window.addEventListener('resize', evaluate);
    document.addEventListener('focusin', evaluate);
    document.addEventListener('focusout', evaluate);

    return () => {
      vv?.removeEventListener('resize', evaluate);
      window.removeEventListener('resize', evaluate);
      document.removeEventListener('focusin', evaluate);
      document.removeEventListener('focusout', evaluate);
    };
  }, [enabled]);

  return enabled && isKeyboardOpen;
}
