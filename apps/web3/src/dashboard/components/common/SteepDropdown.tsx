import React, { useState, useRef, useEffect } from 'react';
import { ChevronsUpDown, Check } from 'lucide-react';
import { useViewport } from '../../hooks/useViewport';
import { ResponsiveSheet } from './ResponsiveSheet';

export interface SteepDropdownItem<T = string> {
  id: T;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  badge?: string;
  disabled?: boolean;
}

export interface SteepDropdownSection<T = string> {
  title?: string;
  items: SteepDropdownItem<T>[];
}

export interface SteepDropdownProps<T = string> {
  value?: T;
  onChange: (value: T) => void;
  options?: SteepDropdownItem<T>[];
  sections?: SteepDropdownSection<T>[];
  triggerLabel?: string;
  placeholder?: string;
  customTrigger?: (selectedItem?: SteepDropdownItem<T>, isOpen?: boolean) => React.ReactNode;
  headerTitle?: string;
  align?: 'left' | 'right';
  direction?: 'auto' | 'up' | 'down';
  widthClass?: string;
  className?: string;
  disabled?: boolean;
}

export function SteepDropdown<T = string>({
  value,
  onChange,
  options,
  sections,
  triggerLabel,
  placeholder = 'Select option...',
  customTrigger,
  headerTitle,
  align = 'left',
  direction = 'auto',
  widthClass = 'min-w-[220px]',
  className = '',
  disabled = false,
}: SteepDropdownProps<T>) {
  const { isMobile } = useViewport();
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(direction === 'up');
  const containerRef = useRef<HTMLDivElement>(null);

  const toggleOpen = () => {
    if (disabled) return;
    setIsOpen((prev) => {
      const next = !prev;
      if (next && !isMobile) {
        if (direction === 'up') {
          setOpenUpward(true);
        } else if (direction === 'down') {
          setOpenUpward(false);
        } else if (containerRef.current) {
          const rect = containerRef.current.getBoundingClientRect();
          const spaceBelow = window.innerHeight - rect.bottom;
          const spaceAbove = rect.top;
          setOpenUpward(spaceBelow < 260 && spaceAbove > spaceBelow);
        }
      }
      return next;
    });
  };

  // Normalize options into sections if plain options provided
  const resolvedSections: SteepDropdownSection<T>[] = sections || [
    { title: headerTitle, items: options || [] },
  ];

  // Find currently selected item
  const allItems = resolvedSections.flatMap((s) => s.items);
  const selectedItem = allItems.find((item) => item.id === value);

  // Close desktop popover on outside click / Esc
  useEffect(() => {
    if (!isOpen || isMobile) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isMobile]);

  const handleSelect = (item: SteepDropdownItem<T>) => {
    if (item.disabled) return;
    onChange(item.id);
    setIsOpen(false);
  };

  const renderSections = (touchMode: boolean) =>
    resolvedSections.map((sec, secIdx) => (
      <div
        key={secIdx}
        className={secIdx > 0 ? 'mt-1 pt-1 border-t border-[var(--edge-card-inner)]' : ''}
      >
        {sec.title && (
          <div className="px-3 pt-2 pb-1 text-[11px] font-medium text-[var(--fg-muted-heading)] uppercase tracking-wider">
            {sec.title}
          </div>
        )}
        {sec.items.map((item) => {
          const isSelected = item.id === value;
          return (
            <button
              key={String(item.id)}
              type="button"
              disabled={item.disabled}
              onClick={() => handleSelect(item)}
              className={`w-full text-left px-3 ${
                touchMode ? 'min-h-[44px] py-2' : 'py-1.5'
              } rounded-lg flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                item.disabled
                  ? 'opacity-40 cursor-not-allowed'
                  : isSelected
                  ? 'bg-[var(--app-dropdown-item-active)] text-[var(--fg-primary)] font-medium'
                  : 'text-[var(--fg-body-soft)] hover:bg-[var(--app-dropdown-item-hover)] hover:text-[var(--fg-primary)]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {item.icon && (
                  <span className="shrink-0 text-[var(--fg-icon)]">{item.icon}</span>
                )}
                <div className="min-w-0">
                  <div
                    className={`truncate ${
                      touchMode ? 'text-[14px]' : 'text-[12.5px]'
                    } leading-tight flex items-center gap-2`}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[var(--app-chip-alt)] text-[var(--fg-icon)]">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  {item.description && (
                    <div className="text-[11px] text-[var(--fg-subtle)] mt-0.5 leading-snug line-clamp-2">
                      {item.description}
                    </div>
                  )}
                </div>
              </div>

              {isSelected && (
                <Check className="w-3.5 h-3.5 text-[var(--fg-primary)] shrink-0 ml-2" />
              )}
            </button>
          );
        })}
      </div>
    ));

  return (
    <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
      {/* Trigger */}
      {customTrigger ? (
        <div onClick={toggleOpen}>
          {customTrigger(selectedItem, isOpen)}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={toggleOpen}
          className="h-8 px-3 rounded-lg bg-[var(--app-dropdown-trigger)] hover:bg-[var(--app-dropdown-trigger-hover)] active:bg-[var(--app-dropdown-trigger-active)] border border-[var(--edge-card)] text-[12.5px] text-[var(--fg-primary)] flex items-center justify-between gap-2.5 transition-colors cursor-pointer select-none font-normal disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span className="flex items-center gap-2 truncate">
            {selectedItem?.icon && <span className="shrink-0">{selectedItem.icon}</span>}
            <span className="truncate">
              {triggerLabel || selectedItem?.label || placeholder}
            </span>
          </span>
          <ChevronsUpDown className="w-3.5 h-3.5 text-[var(--fg-subtle)] shrink-0" />
        </button>
      )}

      {/* Mobile (<768px): Bottom Sheet */}
      {isMobile ? (
        <ResponsiveSheet
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          variant="bottom-sheet"
          ariaLabel={headerTitle || placeholder}
        >
          <div className="px-2 pb-2 overflow-y-auto scrollbar-thin text-[13px] select-none">
            {renderSections(true)}
          </div>
        </ResponsiveSheet>
      ) : (
        /* Desktop / Tablet Popover Menu */
        isOpen && (
          <div
            className={`absolute ${
              align === 'right' ? 'right-0' : 'left-0'
            } ${
              openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
            } ${widthClass} max-w-[calc(100vw-24px)] rounded-xl bg-[var(--app-dropdown)] border border-[var(--edge-card)] shadow-[var(--shadow-dropdown)] p-1 z-50 text-[12.5px] animate-in fade-in zoom-in-95 duration-100 select-none`}
          >
            {renderSections(false)}
          </div>
        )
      )}
    </div>
  );
}
