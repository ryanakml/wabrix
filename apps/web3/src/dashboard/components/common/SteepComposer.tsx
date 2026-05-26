import React, { useState } from 'react';
import { Plus, AtSign, Clock, ArrowUp } from 'lucide-react';
import { SteepDropdown, type SteepDropdownItem } from './SteepDropdown';
import { AutoResizeTextarea } from './AutoResizeTextarea';

export interface SteepComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e?: React.FormEvent) => void;
  placeholder?: string;
  onAttachDoc?: () => void;
  onMentionMetric?: () => void;
  onTimeChange?: (timePeriod: string) => void;
  timePeriod?: string;
  timeOptions?: SteepDropdownItem<string>[];
  currentTimePeriod?: string;
  isSubmitting?: boolean;
  className?: string;
  autoFocus?: boolean;
  showContextControls?: boolean;
}

const TIME_PERIOD_OPTIONS: SteepDropdownItem<string>[] = [
  { id: 'this_week', label: 'This week', icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'this_month', label: 'This month', icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'this_year', label: 'This year', icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'last_week', label: 'Last week', icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'last_month', label: 'Last month', icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'last_year', label: 'Last year', icon: <Clock className="w-3.5 h-3.5" /> },
];

export const SteepComposer: React.FC<SteepComposerProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = 'Ask anything...',
  onAttachDoc,
  onMentionMetric,
  onTimeChange,
  timePeriod,
  timeOptions = TIME_PERIOD_OPTIONS,
  currentTimePeriod = 'this_month',
  isSubmitting = false,
  className = '',
  autoFocus = false,
  showContextControls = true,
}) => {
  const [internalTime, setInternalTime] = useState(currentTimePeriod);
  const selectedTime = timePeriod ?? internalTime;

  const handleTimeSelect = (id: string) => {
    setInternalTime(id);
    onTimeChange?.(id);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim() && !isSubmitting) {
          onSubmit(e);
        }
      }}
      className={`rounded-2xl bg-[var(--app-composer)] border border-[var(--edge-sheet)] focus-within:border-[var(--edge-focus-subtle)] px-3.5 md:px-4 py-3 md:py-3.5 flex flex-col justify-between transition-colors shadow-sm ${className}`}
    >
      <AutoResizeTextarea
        value={value}
        onChange={onChange}
        onSubmit={() => {
          if (value.trim() && !isSubmitting) {
            onSubmit();
          }
        }}
        onFocus={(e) => {
          if (typeof window !== 'undefined' && window.innerWidth < 768) {
            e.currentTarget.closest('form')?.scrollIntoView({
              block: 'nearest',
              behavior: 'smooth',
            });
          }
        }}
        placeholder={placeholder}
        autoFocus={autoFocus}
        maxHeight={132}
        className="text-[16px] md:text-[13.5px] text-[var(--fg-primary)] placeholder-[var(--fg-muted-alt)]"
      />

      <div className="flex items-center justify-between pt-2.5 md:pt-3">
        {/* Left Actions: +, @, 🕒 */}
        <div className="flex items-center gap-0.5 md:gap-3 text-[var(--fg-muted-alt)]">
          {onAttachDoc ? (
            <button
              type="button"
              onClick={onAttachDoc}
              className="min-w-[40px] min-h-[40px] md:min-w-0 md:min-h-0 flex items-center justify-center rounded-lg hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
              title="Attach document (Knowledge RAG)"
              aria-label="Attach document"
            >
              <Plus className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              className="min-w-[40px] min-h-[40px] md:min-w-0 md:min-h-0 flex items-center justify-center rounded-lg hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
              title="Add attachment"
              aria-label="Add attachment"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}

          {showContextControls && (onMentionMetric ? (
            <button
              type="button"
              onClick={onMentionMetric}
              className="min-w-[40px] min-h-[40px] md:min-w-0 md:min-h-0 flex items-center justify-center rounded-lg hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
              title="Mention persona or metric"
              aria-label="Mention persona or metric"
            >
              <AtSign className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              className="min-w-[40px] min-h-[40px] md:min-w-0 md:min-h-0 flex items-center justify-center rounded-lg hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
              title="Mention"
              aria-label="Mention"
            >
              <AtSign className="w-4 h-4" />
            </button>
          ))}

          {/* Time Filter Dropdown Trigger */}
          {showContextControls && <SteepDropdown
            value={selectedTime}
            onChange={handleTimeSelect}
            options={timeOptions}
            headerTitle="Time"
            widthClass="w-[190px]"
            customTrigger={(_, isOpen) => (
              <button
                type="button"
                className={`min-w-[40px] min-h-[40px] md:min-w-0 md:min-h-0 flex items-center justify-center rounded-lg transition-colors cursor-pointer gap-1 ${
                  isOpen ? 'text-[var(--fg-primary)]' : 'hover:text-[var(--fg-primary)]'
                }`}
                title="Select time period"
                aria-label="Select time period"
              >
                <Clock className="w-4 h-4" />
              </button>
            )}
          />}
        </div>

        {/* Circular Send Arrow */}
        <button
          type="submit"
          disabled={!value.trim() || isSubmitting}
          className={`w-10 h-10 md:w-7 md:h-7 rounded-full flex items-center justify-center transition-all cursor-pointer shrink-0 ${
            value.trim() && !isSubmitting
              ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)] active:scale-95 shadow-sm'
              : 'bg-[var(--action-disabled-bg)] text-[var(--fg-disabled)] cursor-not-allowed'
          }`}
          title="Send query"
          aria-label="Send query"
        >
          <ArrowUp className="w-4 h-4 md:w-3.5 md:h-3.5" />
        </button>
      </div>
    </form>
  );
};
