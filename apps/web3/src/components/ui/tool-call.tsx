import React, { useState } from 'react';
import {
  Wrench,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ToolCallProps {
  name: string;
  label?: string;
  status?: 'success' | 'running' | 'error';
  duration?: string;
  args?: Record<string, unknown> | string;
  result?: Record<string, unknown> | string;
  defaultOpen?: boolean;
  className?: string;
}

export const ToolCall: React.FC<ToolCallProps> = ({
  name,
  label,
  status = 'success',
  duration,
  args,
  result,
  defaultOpen = false,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div
      className={cn(
        'rounded-xl border border-[#262a30] bg-[#14171b] overflow-hidden text-left transition-colors',
        isOpen ? 'border-[#333842]' : 'hover:border-[#2f343d]',
        className
      )}
    >
      {/* Header bar */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#1a1e24]/60 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-5 h-5 rounded-md bg-[#1c2229] border border-[#2c333e] flex items-center justify-center shrink-0 text-[#8e95a3]">
            <Wrench className="w-2.5 h-2.5" />
          </div>

          <div className="min-w-0 flex items-center gap-1.5">
            <span className="font-mono text-[11.5px] font-medium text-[#e4e7ec] truncate">
              {name}
            </span>
            {label && (
              <span className="text-[10px] text-[#717684] truncate hidden sm:inline">
                · {label}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {duration && (
            <div className="flex items-center gap-1 text-[10px] text-[#717684] font-mono">
              <Clock className="w-2.5 h-2.5" />
              <span>{duration}</span>
            </div>
          )}

          {status === 'success' && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#132d24] border border-[#1f4738] text-[9.5px] font-medium text-[#34d399]">
              <CheckCircle2 className="w-2.5 h-2.5" />
              <span>done</span>
            </span>
          )}

          {status === 'running' && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-950/40 border border-amber-800/40 text-[9.5px] font-medium text-amber-400">
              <Sparkles className="w-2.5 h-2.5 animate-spin" />
              <span>executing</span>
            </span>
          )}

          <div className="text-[#646a78]">
            {isOpen ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </div>
        </div>
      </button>

      {/* Expanded Content (Prompt-Kit Tool Inspector) */}
      {isOpen && (
        <div className="border-t border-[#22262d] bg-[#0f1115] p-2.5 space-y-2 text-[11px] font-mono">
          {args && (
            <div>
              <div className="text-[9.5px] uppercase tracking-wider text-[#646a78] font-semibold mb-1">
                Input Arguments
              </div>
              <pre className="p-2 rounded-lg bg-[#090b0d] border border-[#1d2127] text-[#98a2b3] overflow-x-auto text-[10.5px] leading-relaxed">
                {typeof args === 'string' ? args : JSON.stringify(args, null, 2)}
              </pre>
            </div>
          )}

          {result && (
            <div>
              <div className="text-[9.5px] uppercase tracking-wider text-[#646a78] font-semibold mb-1">
                Tool Output
              </div>
              <pre className="p-2 rounded-lg bg-[#090b0d] border border-[#1d2127] text-[#34d399] overflow-x-auto text-[10.5px] leading-relaxed">
                {typeof result === 'string'
                  ? result
                  : JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
