import { useState, useEffect, useRef } from 'react';

interface UseHorizontalResizeOptions {
  initialWidth: number;
  minWidth?: number;
  maxWidth?: number;
  maxRatio?: number;
  rightOffset?: number;
  edge?: 'left' | 'right';
}

/**
 * Manages horizontal drag resizing for left-anchored (edge='right') or right-anchored (edge='left') panels.
 */
export function useHorizontalResize({
  initialWidth,
  minWidth = 320,
  maxWidth = 680,
  maxRatio = 0.56,
  rightOffset = 0,
  edge = 'left',
}: UseHorizontalResizeOptions) {
  const [width, setWidth] = useState(initialWidth);
  const [windowWidth, setWindowWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );
  const [isResizing, setIsResizing] = useState(false);
  const dragStartRef = useRef<{ x: number; width: number }>({ x: 0, width: initialWidth });

  useEffect(() => {
    const handleWindowResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, []);

  const clampedMax = Math.min(maxWidth, windowWidth * maxRatio);
  const effectiveMax = Math.max(minWidth, clampedMax);
  const clampedWidth = Math.max(minWidth, Math.min(effectiveMax, width));

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dynamicMax = Math.max(minWidth, Math.min(maxWidth, window.innerWidth * maxRatio));
      const nextWidth =
        edge === 'right'
          ? dragStartRef.current.width + (e.clientX - dragStartRef.current.x)
          : window.innerWidth - e.clientX - rightOffset;
      setWidth(Math.max(minWidth, Math.min(dynamicMax, nextWidth)));
    };

    const handleMouseUp = () => setIsResizing(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, minWidth, maxWidth, maxRatio, rightOffset, edge]);

  return {
    width: clampedWidth,
    isResizing,
    startResize: (e: React.MouseEvent) => {
      e.preventDefault();
      dragStartRef.current = { x: e.clientX, width: clampedWidth };
      setIsResizing(true);
    },
  };
}
