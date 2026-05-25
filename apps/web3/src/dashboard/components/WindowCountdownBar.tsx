import React from 'react';
import { Clock, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress, ProgressTrack, ProgressIndicator } from '@/components/ui/progress';

export interface WindowCountdownBarProps {
  windowOpen: boolean;
  windowRemaining: string; // e.g. '23h 14m', '03h 12m', 'Expired'
  variant?: 'pill' | 'bar' | 'detailed' | 'mini';
  className?: string;
  onClick?: () => void;
}

/**
 * Parses time strings like "23h 14m", "4h 20m", "45m" into total minutes.
 */
function parseWindowRemaining(timeStr: string): number {
  if (!timeStr || timeStr.toLowerCase().includes('expired')) return 0;
  let minutes = 0;
  const hMatch = timeStr.match(/(\d+)\s*h/i);
  const mMatch = timeStr.match(/(\d+)\s*m/i);
  if (hMatch) minutes += parseInt(hMatch[1], 10) * 60;
  if (mMatch) minutes += parseInt(mMatch[1], 10);
  return minutes;
}

/**
 * Calculates remaining percentage against WhatsApp's standard 24-hour (1440 minutes) window.
 */
function getWindowPercentage(windowOpen: boolean, windowRemaining: string): number {
  if (!windowOpen) return 0;
  const remainingMins = parseWindowRemaining(windowRemaining);
  const totalMins = 24 * 60; // 1440
  const pct = (remainingMins / totalMins) * 100;
  return Math.min(Math.max(pct, 2), 100);
}

export const WindowCountdownBar: React.FC<WindowCountdownBarProps> = ({
  windowOpen,
  windowRemaining,
  variant = 'pill',
  className,
  onClick,
}) => {
  const [isHovered, setIsHovered] = React.useState(false);
  const [isTouchOpen, setIsTouchOpen] = React.useState(false);
  const [hoverX, setHoverX] = React.useState<number | null>(null);
  const barRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!isTouchOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setIsTouchOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsTouchOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isTouchOpen]);

  const remainingMins = parseWindowRemaining(windowRemaining);
  const percentage = getWindowPercentage(windowOpen, windowRemaining);

  // Color urgency tiers
  const isUrgent = windowOpen && remainingMins < 120; // < 2 hours
  const isWarning = windowOpen && remainingMins >= 120 && remainingMins < 480; // 2h - 8h

  // Indicator gradient/color (muted, minimal, zero neon)
  const indicatorColorClass = !windowOpen
    ? 'bg-zinc-500 dark:bg-zinc-700'
    : isUrgent
    ? 'bg-rose-600/80 dark:bg-rose-500/70'
    : isWarning
    ? 'bg-amber-500/80 dark:bg-amber-400/70'
    : 'bg-emerald-600/70 dark:bg-emerald-500/60';

  const textColorClass = !windowOpen
    ? 'text-[var(--fg-subtle)]'
    : isUrgent
    ? 'text-[var(--badge-err-fg)]'
    : isWarning
    ? 'text-[var(--badge-warn-fg)]'
    : 'text-[var(--fg-icon)]';

  // 1. Ambient razor-thin top edge bar with mouse-following micro tooltip
  if (variant === 'bar') {
    const handleUpdateHover = (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const rawX = e.clientX - rect.left;
      const tooltipWidth = 190;
      const cursorOffset = 10; // place slightly to the right of the cursor
      let targetX = rawX + cursorOffset;

      // If approaching the right edge, flip to the left of the cursor
      if (targetX + tooltipWidth > rect.width - 8) {
        targetX = rawX - tooltipWidth - cursorOffset;
      }

      // Clamp within left boundary
      const clampedX = Math.max(6, targetX);
      setHoverX(clampedX);
    };

    const handleTapToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
      const rect = barRef.current?.getBoundingClientRect();
      if (rect) {
        const tooltipWidth = Math.min(190, Math.max(120, rect.width - 12));
        const rawX = e.clientX ? e.clientX - rect.left : rect.width / 2 - tooltipWidth / 2;
        const clampedX = Math.max(6, Math.min(rect.width - tooltipWidth - 6, rawX));
        setHoverX(clampedX);
      }
      setIsTouchOpen((prev) => !prev);
      onClick?.();
    };

    const isTooltipVisible = (isHovered || isTouchOpen) && hoverX !== null;

    return (
      <div
        ref={barRef}
        onMouseEnter={(e) => {
          handleUpdateHover(e);
          setIsHovered(true);
        }}
        onMouseMove={handleUpdateHover}
        onMouseLeave={() => setIsHovered(false)}
        className={cn('relative w-full shrink-0 select-none z-30 group/bar cursor-pointer', className)}
      >
        {/* Hit zone & thin ambient countdown line */}
        <button
          type="button"
          onClick={handleTapToggle}
          aria-expanded={isTooltipVisible}
          aria-label={`Meta 24h Window: ${windowOpen ? `${windowRemaining.trim()} left` : 'Expired'}`}
          className="w-full py-1.5 -my-1.5 block text-left focus:outline-none cursor-pointer"
        >
          <div className="w-full h-[1.5px] group-hover/bar:h-[2px] bg-[var(--app-countdown-bar-track)] transition-all duration-200">
            <div
              className={cn(
                'h-full transition-all duration-500 ease-out',
                !windowOpen
                  ? 'bg-zinc-500 dark:bg-zinc-700 w-0'
                  : isUrgent
                  ? 'bg-rose-600/70 dark:bg-rose-500/60 group-hover/bar:bg-rose-600 dark:group-hover/bar:bg-rose-500/80'
                  : isWarning
                  ? 'bg-amber-500/70 dark:bg-amber-500/60 group-hover/bar:bg-amber-500 dark:group-hover/bar:bg-amber-500/80'
                  : 'bg-emerald-600/50 dark:bg-emerald-500/40 group-hover/bar:bg-emerald-600/75 dark:group-hover/bar:bg-emerald-500/60'
              )}
              style={{ width: `${percentage}%` }}
            />
          </div>
        </button>

        {/* Dynamic mouse-following / tap-toggled micro-tooltip */}
        <div
          style={{
            left: `${hoverX ?? 10}px`,
          }}
          className={cn(
            'absolute top-[calc(100%+2px)] pointer-events-none z-50 whitespace-nowrap max-w-[calc(100vw-24px)]',
            'px-2.5 py-0.5 bg-[var(--app-countdown-tooltip)] border border-[var(--edge-countdown-tooltip)] shadow-md backdrop-blur-md rounded',
            'transition-opacity duration-120 ease-out',
            isTooltipVisible ? 'opacity-100' : 'opacity-0'
          )}
        >
          <div className="flex items-center gap-4 sm:gap-6 text-[11.5px] select-none whitespace-nowrap leading-tight">
            <span className="font-medium text-[var(--fg-countdown-tooltip)] tracking-tight">Meta 24h Window</span>
            <span className={cn('font-mono text-[11px] tracking-tight tabular-nums', textColorClass)}>
              {windowOpen ? `${windowRemaining.trim()} left` : 'Expired'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // 2. Full Coss UI Detailed Progress Component (for Customer Details / CRM Pane)
  if (variant === 'detailed') {
    return (
      <div className={cn('space-y-1.5 w-full', className)}>
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-[var(--fg-muted)]">
            <Clock className={cn('w-3.5 h-3.5', isUrgent && 'text-[var(--badge-err-fg)] animate-pulse')} />
            <span>24h Meta Window</span>
          </span>
          <span className={cn('font-mono text-xs tabular-nums', textColorClass)}>
            {windowOpen ? `${windowRemaining} left (${Math.round(percentage)}%)` : 'Expired (0%)'}
          </span>
        </div>
        <Progress value={percentage} max={100} className="w-full">
          <ProgressTrack className="h-2 bg-[var(--app-progress-bg-alt)] border border-[var(--edge-bot-chip)]/60">
            <ProgressIndicator className={indicatorColorClass} />
          </ProgressTrack>
        </Progress>
        <div className="flex items-center justify-between text-[10.5px] text-[var(--fg-subtle)]">
          <span>{windowOpen ? 'Free-form messaging open' : 'Meta template required'}</span>
          <span>{windowOpen ? `${Math.round((24 * 60 - remainingMins) / 60)}h elapsed` : 'Cutoff reached'}</span>
        </div>
      </div>
    );
  }

  // 3. Mini bar for thread row cards
  if (variant === 'mini') {
    if (!windowOpen) {
      return (
        <span className="px-1.5 py-0.2 rounded bg-[var(--app-btn-muted)] text-[var(--fg-faint)] text-[10px] shrink-0 font-mono">
          Closed
        </span>
      );
    }
    return (
      <div
        className={cn('flex items-center gap-1.5 shrink-0 select-none', className)}
        title={`24h Window: ${windowRemaining} left`}
      >
        <div className="h-1 w-9 rounded-full bg-[var(--app-progress-bg-mini)] overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all duration-500', indicatorColorClass)}
            style={{ width: `${percentage}%` }}
          />
        </div>
        <span className="text-[10px] text-[var(--fg-subtle)] font-mono tabular-nums">
          {windowRemaining.replace(' left', '')}
        </span>
      </div>
    );
  }

  // 4. Default: Coss UI Countdown Meter Pill for Thread Header
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      className={cn(
        'inline-flex items-center gap-2 h-[26px] px-2.5 rounded-full transition-all select-none',
        'bg-[var(--app-chip-idle)] border border-[var(--edge-card-inner)] hover:border-[var(--edge-divider-chip)]',
        isUrgent && 'border-[var(--countdown-pill-urgent-border)] bg-[var(--countdown-pill-urgent-bg)]',
        onClick && 'cursor-pointer hover:bg-[var(--app-nav-tab-hover)]',
        className
      )}
      title={
        windowOpen
          ? `Meta 24h Service Window: ${windowRemaining} remaining (${Math.round(percentage)}% of 24h). Free-form messaging active.`
          : '24-hour Meta service window closed. Template message required to reopen.'
      }
    >
      {/* Dynamic Status Icon */}
      {windowOpen ? (
        <Clock
          className={cn(
            'w-3 h-3 shrink-0',
            isUrgent ? 'text-[var(--badge-err-fg)] animate-pulse' : isWarning ? 'text-[var(--badge-warn-fg)]' : 'text-[var(--badge-ok-fg)]'
          )}
        />
      ) : (
        <AlertCircle className="w-3 h-3 shrink-0 text-[var(--fg-subtle)]" />
      )}

      {/* Coss UI Micro Progress Track & Indicator */}
      <div className="h-1.5 w-14 sm:w-16 md:w-20 rounded-full bg-[var(--app-progress-bg-pill)] overflow-hidden shrink-0">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-700 ease-out',
            indicatorColorClass
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Time Remaining Label */}
      <span className={cn('text-[11px] font-mono tabular-nums whitespace-nowrap', textColorClass)}>
        {windowOpen ? `${windowRemaining} left` : '24h expired'}
      </span>
    </div>
  );
};
