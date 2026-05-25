import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '../../../theme/themeContext';

interface ThemeControlProps {
  variant?: 'compact' | 'cards';
}

const OPTIONS: {
  id: ThemePreference;
  label: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'light', label: 'Light', description: 'Crisp daylight surfaces', Icon: Sun },
  { id: 'dark', label: 'Dark', description: 'Charcoal low-glare studio', Icon: Moon },
  { id: 'system', label: 'System', description: 'Match OS appearance', Icon: Monitor },
];

export const ThemeControl: React.FC<ThemeControlProps> = ({ variant = 'compact' }) => {
  const { preference, setPreference } = useTheme();

  if (variant === 'cards') {
    return (
      <div
        role="radiogroup"
        aria-label="Theme"
        className="grid grid-cols-3 gap-3"
      >
        {OPTIONS.map(({ id, label, description, Icon }) => {
          const isSelected = preference === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={label}
              onClick={() => setPreference(id)}
              className={`group text-left rounded-xl p-2.5 border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]/60 ${
                isSelected
                  ? 'bg-[var(--app-nav-tab-active)] border-[var(--edge-strong)] shadow-xs'
                  : 'bg-[var(--app-input)] border-[var(--edge-card)] hover:border-[var(--edge-control-hover)]'
              }`}
            >
              {/* Miniature Workspace Preview */}
              <div className="h-14 rounded-lg overflow-hidden border border-[var(--edge-card-inner)] mb-2.5 flex">
                {id === 'light' && (
                  <div className="w-full h-full bg-[#f1f2f5] p-1.5 flex gap-1">
                    <div className="w-3.5 h-full rounded-sm bg-[#e4e7ee]" />
                    <div className="flex-1 h-full rounded-sm bg-white border border-[#e2e5ec] p-1 space-y-1">
                      <div className="w-7 h-1.5 rounded-full bg-[#17191c]/80" />
                      <div className="grid grid-cols-2 gap-1">
                        <div className="h-5 rounded-[3px] bg-[#edf3fe] border border-[#d4e2fb]" />
                        <div className="h-5 rounded-[3px] bg-[#f4effd] border border-[#e0d3fa]" />
                      </div>
                    </div>
                  </div>
                )}
                {id === 'dark' && (
                  <div className="w-full h-full bg-[#0e0e10] p-1.5 flex gap-1">
                    <div className="w-3.5 h-full rounded-sm bg-[#18181a]" />
                    <div className="flex-1 h-full rounded-sm bg-[#161618] border border-[#242428] p-1 space-y-1">
                      <div className="w-7 h-1.5 rounded-full bg-white/80" />
                      <div className="grid grid-cols-2 gap-1">
                        <div className="h-5 rounded-[3px] bg-[#142132]" />
                        <div className="h-5 rounded-[3px] bg-[#241934]" />
                      </div>
                    </div>
                  </div>
                )}
                {id === 'system' && (
                  <div className="w-full h-full flex">
                    <div className="w-1/2 h-full bg-[#f1f2f5] p-1.5 pr-0.5 flex gap-1">
                      <div className="w-2.5 h-full rounded-sm bg-[#e4e7ee]" />
                      <div className="flex-1 h-full rounded-l-sm bg-white border-y border-l border-[#e2e5ec] p-1">
                        <div className="w-4 h-1.5 rounded-full bg-[#17191c]/80 mb-1" />
                        <div className="h-5 rounded-[3px] bg-[#edf3fe]" />
                      </div>
                    </div>
                    <div className="w-1/2 h-full bg-[#0e0e10] p-1.5 pl-0.5 flex">
                      <div className="flex-1 h-full rounded-r-sm bg-[#161618] border-y border-r border-[#242428] p-1">
                        <div className="w-4 h-1.5 rounded-full bg-white/80 mb-1" />
                        <div className="h-5 rounded-[3px] bg-[#241934]" />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--fg-primary)]">
                  <Icon className="w-3.5 h-3.5 text-[var(--fg-icon)]" />
                  <span>{label}</span>
                </span>
                {isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg-primary)]" />
                )}
              </div>
              <div className="text-[11px] text-[var(--fg-muted)] mt-0.5 leading-snug">
                {description}
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="grid grid-cols-3 p-0.5 rounded-lg bg-[var(--app-input)] border border-[var(--edge-card)] gap-0.5"
    >
      {OPTIONS.map(({ id, label, Icon }) => {
        const isSelected = preference === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={label}
            onClick={() => setPreference(id)}
            className={`flex items-center justify-center gap-1 px-2 py-1 rounded-md text-[11.5px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]/60 ${
              isSelected
                ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium shadow-2xs'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
            }`}
          >
            <Icon className="w-3 h-3 shrink-0" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
};
