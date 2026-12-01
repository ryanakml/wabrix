import React from 'react';
import { Home, Inbox, Bot, LayoutGrid } from 'lucide-react';
import type { NavItem } from '../../types';

export interface MobileBottomNavProps {
  activeTab: NavItem;
  onSelectTab: (tab: NavItem) => void;
  onOpenMore: () => void;
  isMoreOpen: boolean;
  unreadInboxCount?: number;
}

const PRIMARY_TABS: NavItem[] = ['home', 'inbox', 'inbox-reference', 'steep-ai'];

/**
 * Mobile (<768px) primary bottom navigation bar with 44px+ touch targets,
 * unread inbox badge, and safe-area bottom inset.
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenMore,
  isMoreOpen,
  unreadInboxCount = 2,
}) => {
  const isMoreActive = isMoreOpen || !PRIMARY_TABS.includes(activeTab);

  return (
    <nav
      aria-label="Mobile primary navigation"
      data-testid="mobile-bottom-nav"
      className="md:hidden shrink-0 w-full bg-[var(--app-sheet)] border-t border-[var(--edge-sheet)] pb-safe z-30 select-none"
    >
      <div className="grid grid-cols-4 h-[56px] px-1">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          data-testid="mobile-nav-home"
          data-touch-target="primary"
          aria-current={activeTab === 'home' && !isMoreOpen ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] min-w-[44px] rounded-xl transition-colors cursor-pointer ${
            activeTab === 'home' && !isMoreOpen
              ? 'text-[var(--fg-primary)]'
              : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
          }`}
        >
          <Home className="w-[18px] h-[18px]" strokeWidth={activeTab === 'home' && !isMoreOpen ? 2.1 : 1.7} />
          <span className="text-[10.5px] font-medium leading-none">Overview</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('inbox')}
          data-testid="mobile-nav-inbox"
          data-touch-target="primary"
          aria-current={
            (activeTab === 'inbox' || activeTab === 'inbox-reference') && !isMoreOpen
              ? 'page'
              : undefined
          }
          className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] min-w-[44px] rounded-xl transition-colors cursor-pointer ${
            (activeTab === 'inbox' || activeTab === 'inbox-reference') && !isMoreOpen
              ? 'text-[var(--fg-primary)]'
              : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
          }`}
        >
          <div className="relative">
            <Inbox
              className="w-[18px] h-[18px]"
              strokeWidth={
                (activeTab === 'inbox' || activeTab === 'inbox-reference') && !isMoreOpen
                  ? 2.1
                  : 1.7
              }
            />
            {unreadInboxCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#3b82f6] text-white text-[9.5px] font-semibold flex items-center justify-center tabular-nums">
                {unreadInboxCount}
              </span>
            )}
          </div>
          <span className="text-[10.5px] font-medium leading-none">Inbox</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('steep-ai')}
          data-testid="mobile-nav-bot"
          data-touch-target="primary"
          aria-current={activeTab === 'steep-ai' && !isMoreOpen ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] min-w-[44px] rounded-xl transition-colors cursor-pointer ${
            activeTab === 'steep-ai' && !isMoreOpen
              ? 'text-[var(--fg-primary)]'
              : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
          }`}
        >
          <Bot
            className="w-[18px] h-[18px]"
            strokeWidth={activeTab === 'steep-ai' && !isMoreOpen ? 2.1 : 1.7}
          />
          <span className="text-[10.5px] font-medium leading-none">Bot Studio</span>
        </button>

        <button
          type="button"
          onClick={onOpenMore}
          data-testid="mobile-nav-more"
          data-touch-target="primary"
          aria-expanded={isMoreOpen}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] min-w-[44px] rounded-xl transition-colors cursor-pointer ${
            isMoreActive
              ? 'text-[var(--fg-primary)]'
              : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
          }`}
        >
          <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={isMoreActive ? 2.1 : 1.7} />
          <span className="text-[10.5px] font-medium leading-none">More</span>
        </button>
      </div>
    </nav>
  );
};
