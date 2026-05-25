import React, { useEffect, useRef, useCallback } from 'react';

export interface AutoResizeTextareaProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  onFocus?: React.FocusEventHandler<HTMLTextAreaElement>;
  placeholder?: string;
  className?: string;
  maxHeight?: number;
  autoFocus?: boolean;
}

/**
 * Multi-line chat textarea that auto-expands up to `maxHeight` (default 140px),
 * inserts newlines on Shift+Enter, and submits on Enter.
 */
export const AutoResizeTextarea: React.FC<AutoResizeTextareaProps> = ({
  value,
  onChange,
  onSubmit,
  onFocus,
  placeholder = '',
  className = '',
  maxHeight = 140,
  autoFocus = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const syncHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    if (!value) return;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [value, maxHeight]);

  useEffect(() => {
    syncHeight();
  }, [syncHeight]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => syncHeight());
    observer.observe(el);
    return () => observer.disconnect();
  }, [syncHeight]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim()) {
        onSubmit?.();
      }
    }
  };

  return (
    <textarea
      ref={textareaRef}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={handleKeyDown}
      onFocus={onFocus}
      placeholder={placeholder}
      autoFocus={autoFocus}
      style={{ maxHeight: `${maxHeight}px` }}
      className={`w-full bg-transparent resize-none overflow-y-auto scrollbar-thin leading-[1.5] focus:outline-none select-text ${className}`}
    />
  );
};
