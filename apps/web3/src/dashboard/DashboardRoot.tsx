import React, { useState, useEffect, type ReactNode } from 'react';
import { useWorkspaceAssistant, type AssistantIdentity, type Environment } from './assistant/WorkspaceAssistant';
import type { NavItem, SettingsTab, UserProfile, Workspace } from './types';
import { Sidebar } from './components/Sidebar';
import { WorkspacePopover } from './components/WorkspacePopover';
import { SettingsModal } from './components/SettingsModal';
import { CreateWorkspaceModal } from './components/CreateWorkspaceModal';
import { SearchModal } from './components/SearchModal';
import { AskAnythingIsland, AskAnythingTrigger } from './components/AskAnythingPanel';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { useHorizontalResize } from './hooks/useHorizontalResize';
import { useMobileKeyboardOpen, useViewport } from './hooks/useViewport';
import { ConnectedHomePage } from './pages/ConnectedHomePage';
import { ConnectedInboxPage } from './pages/ConnectedInboxPage';
import { ConnectedKnowledgePage } from './pages/ConnectedKnowledgePage';
import { ConnectedBotStudioPage } from './pages/ConnectedBotStudioPage';
import { ConnectedContactsPage } from './pages/ConnectedContactsPage';
import { ConnectedGatewayPage } from './pages/ConnectedGatewayPage';
import { PlaceholderPage } from './pages/PlaceholderPage';

export interface DashboardWorkspace {
  environment: Environment;
  orgId?: string;
  seeded?: boolean;
  assistantIdentity?: AssistantIdentity;
  workspaces?: Workspace[];
  onSelectWorkspace?: (id: string) => void;
  onLogout?: () => void;
  greetingName?: string;
  overviewControls?: ReactNode;
}

export const DashboardRoot: React.FC<{
  workspace: DashboardWorkspace;
  setDemo: (enabled: boolean) => void;
  overviewEmpty: boolean;
}> = ({ workspace, setDemo, overviewEmpty }) => {
  const { isOpen: isAskIslandOpen, setOpen: setIsAskIslandOpen, days, setDays } = useWorkspaceAssistant();
  const askResize = useHorizontalResize({ initialWidth: 360, minWidth: 320, maxWidth: 640, maxRatio: 0.52 });
  const { isMobile, isDesktop } = useViewport();
  const isKeyboardOpen = useMobileKeyboardOpen(isMobile);

  // Navigation State
  const [activeTab, setActiveTab] = useState<NavItem>(() => {
    const hash = window.location.hash;
    if (
      hash.includes('#dashboard/inbox-reference') ||
      hash.includes('#dashboard/live-inbox-ref') ||
      hash.includes('#dashboard/reference')
    ) {
      return 'inbox-reference';
    }
    if (hash.includes('#dashboard/inbox')) return 'inbox';
    if (hash.includes('#dashboard/steep-ai')) return 'steep-ai';
    if (hash.includes('#dashboard/knowledge')) return 'knowledge';
    if (hash.includes('#dashboard/contacts')) return 'contacts';
    if (hash.includes('#dashboard/gateway')) return 'gateway';
    if (hash.includes('#dashboard/metrics')) return 'metrics';
    if (hash.includes('#dashboard/all-teams')) return 'all-teams';
    if (hash.includes('#dashboard/home') || hash.includes('#dashboard/overview')) {
      return 'home';
    }
    return window.location.pathname === '/dashboard' ? 'home' : 'inbox';
  });

  // User & Workspace State
  const [user] = useState<UserProfile>({
    name: 'bryan',
    email: 'brian.sbg12@gmail.com',
  });

  const [workspaces, setWorkspaces] = useState<Workspace[]>([
    { id: 'ws-1', name: 'Foyer', initial: 'F', active: true },
  ]);

  const visibleWorkspaces = workspace.workspaces?.length ? workspace.workspaces : workspaces;
  const activeWorkspace = visibleWorkspaces.find((w) => w.active) || visibleWorkspaces[0];

  // Modals & Popovers State
  const [isWorkspacePopoverOpen, setIsWorkspacePopoverOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [isCreateWorkspaceOpen, setIsCreateWorkspaceOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isInboxMobileThreadOpen, setIsInboxMobileThreadOpen] = useState(false);
  const [requestedConversationId, setRequestedConversationId] = useState<string | null>(null);

  // Sync active tab with URL hash
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      if (
        hash.includes('#dashboard/inbox-reference') ||
        hash.includes('#dashboard/live-inbox-ref') ||
        hash.includes('#dashboard/reference')
      ) {
        setActiveTab('inbox');
      } else if (hash.includes('#dashboard/inbox')) setActiveTab('inbox');
      else if (hash.includes('#dashboard/steep-ai')) setActiveTab('steep-ai');
      else if (hash.includes('#dashboard/knowledge')) setActiveTab('knowledge');
      else if (hash.includes('#dashboard/contacts')) setActiveTab('contacts');
      else if (hash.includes('#dashboard/gateway')) setActiveTab('gateway');
      else if (hash.includes('#dashboard/metrics')) setActiveTab('metrics');
      else if (hash.includes('#dashboard/all-teams')) setActiveTab('all-teams');
      else if (hash.includes('#dashboard/home') || hash.includes('#dashboard/overview')) {
        setActiveTab('home');
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const effectiveMobileNavOpen = !isDesktop && isMobileNavOpen;

  const handleSelectTab = (tab: NavItem) => {
    setActiveTab(tab);
    setIsMobileNavOpen(false);
    if (tab !== 'inbox' && tab !== 'inbox-reference') {
      setIsInboxMobileThreadOpen(false);
    }
    window.location.hash = `#dashboard/${tab}`;
  };

  // Global Keyboard Shortcuts (Cmd+K, Cmd+B)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        if (isDesktop) {
          setIsSidebarOpen((prev) => !prev);
        } else {
          setIsMobileNavOpen((prev) => !prev);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDesktop]);

  const handleSelectWorkspace = (id: string) => {
    if (workspace.workspaces?.some((item) => item.id === id) && workspace.onSelectWorkspace) {
      workspace.onSelectWorkspace(id);
      return;
    }
    setWorkspaces((prev) => prev.map((w) => ({ ...w, active: w.id === id })));
  };

  const handleUpdateWorkspaceName = (newName: string) => {
    setWorkspaces((prev) =>
      prev.map((w) =>
        w.active
          ? {
              ...w,
              name: newName,
              initial: newName.charAt(0).toUpperCase() || 'W',
            }
          : w
      )
    );
  };

  const handleCreateWorkspace = (name: string) => {
    const newWs: Workspace = {
      id: `ws-${Date.now()}`,
      name,
      initial: name.charAt(0).toUpperCase() || 'W',
      active: true,
    };
    setWorkspaces((prev) => [
      ...prev.map((w) => ({ ...w, active: false })),
      newWs,
    ]);
  };

  const isInboxRoute = activeTab === 'inbox' || activeTab === 'inbox-reference';
  const showMobileBottomNav = isMobile && !isKeyboardOpen && !(isInboxRoute && isInboxMobileThreadOpen);

  const sharedHeaderChromeProps = {
    onOpenMobileNav: () => setIsMobileNavOpen(true),
    workspaceInitial: activeWorkspace.initial,
    workspaceName: activeWorkspace.name,
    onOpenWorkspace: () => setIsWorkspacePopoverOpen((prev) => !prev),
    onOpenSearch: () => setIsSearchOpen(true),
  };

  return (
    <div className="w-full h-app-shell bg-[var(--app-canvas)] text-[var(--fg-primary)] flex flex-col lg:flex-row overflow-clip font-sans antialiased selection:bg-[#38bdf8]/30">
      {/* Left Navigation Sidebar (Docked >=1024px, Slide-over Drawer <1024px) */}
      <Sidebar
        mode={isDesktop ? 'docked' : 'drawer'}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        activeWorkspace={activeWorkspace}
        onToggleWorkspacePopover={() => setIsWorkspacePopoverOpen((prev) => !prev)}
        isWorkspacePopoverOpen={isWorkspacePopoverOpen}
        isOpen={isDesktop ? isSidebarOpen : effectiveMobileNavOpen}
        onToggleCollapse={() => setIsSidebarOpen((prev) => !prev)}
        onCloseDrawer={() => setIsMobileNavOpen(false)}
        onOpenSettings={() => {
          setIsMobileNavOpen(false);
          setSettingsTab('general');
          setIsSettingsOpen(true);
        }}
        onOpenSearch={() => {
          setIsMobileNavOpen(false);
          setIsSearchOpen(true);
        }}
        onOpenHelp={() => window.open('https://wabrix.nylo.me', '_blank')}
      />

      {/* Workspace Switcher Popover (Desktop/Tablet) / Bottom Sheet (Mobile <768px) */}
      <WorkspacePopover
        isOpen={isWorkspacePopoverOpen}
        onClose={() => setIsWorkspacePopoverOpen(false)}
        user={user}
        workspaces={visibleWorkspaces}
        onSelectWorkspace={handleSelectWorkspace}
        onOpenSettings={() => {
          setSettingsTab('general');
          setIsSettingsOpen(true);
        }}
        onOpenMembers={() => {
          setSettingsTab('members');
          setIsSettingsOpen(true);
        }}
        onNewWorkspace={() => setIsCreateWorkspaceOpen(true)}
        onLogout={workspace.onLogout ?? (() => {
          alert('Logged out from Foyer session');
        })}
      />

      {/* Multi-Island Split Stage (Full-bleed on mobile <768px; crisp floating islands >=768px) */}
      <div
        className={`flex-1 flex items-stretch min-h-0 min-w-0 gap-0 md:gap-2 md:h-[calc(100dvh-16px)] md:my-2 md:mr-2 ${
          isDesktop && isSidebarOpen ? 'lg:ml-0.5' : 'md:ml-2'
        } transition-all duration-200`}
      >
        {isInboxRoute ? (
          /* Live Inbox manages its own 1-island (empty) or 3-island (populated) split */
          <ConnectedInboxPage
            workspace={workspace}
            requestedConversationId={requestedConversationId}
            onConsumeRequestedConversation={() => setRequestedConversationId(null)}
            isSidebarOpen={isSidebarOpen}
            onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
            {...sharedHeaderChromeProps}
            onMobileThreadOpenChange={setIsInboxMobileThreadOpen}
            onOpenKnowledge={() => handleSelectTab('knowledge')}
            onOpenAgents={() => handleSelectTab('steep-ai')}
            onOpenContacts={() => handleSelectTab('contacts')}
            onOpenSettings={() => {
              setSettingsTab('general');
              setIsSettingsOpen(true);
            }}
          />
        ) : (
          /* Layered Card-on-Canvas Architecture */
          <div className="flex-1 flex items-stretch h-full min-w-0 relative">
            {/* Main Sheet Island */}
            <main className="flex-1 min-w-0 flex flex-col rounded-none border-0 md:rounded-2xl md:border md:border-[var(--edge-sheet)] bg-[var(--app-sheet)] overflow-hidden md:shadow-[var(--shadow-island)] z-10 relative">
              {activeTab === 'knowledge' && (
                <ConnectedKnowledgePage
                  workspace={workspace}
                  isSidebarOpen={isSidebarOpen}
                  onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
                  {...sharedHeaderChromeProps}
                />
              )}

              {activeTab === 'contacts' && (
                <ConnectedContactsPage
                  workspace={workspace}
                  isSidebarOpen={isSidebarOpen}
                  onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
                  {...sharedHeaderChromeProps}
                  onOpenChatWithContact={(conversationId) => {
                    setRequestedConversationId(conversationId);
                    handleSelectTab('inbox');
                  }}
                />
              )}

              {activeTab === 'gateway' && (
                <ConnectedGatewayPage
                  workspace={workspace}
                  isSidebarOpen={isSidebarOpen}
                  onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
                  {...sharedHeaderChromeProps}
                />
              )}

              {activeTab === 'home' && (
                <ConnectedHomePage
                  workspace={workspace}
                  hasData={!overviewEmpty}
                  days={days}
                  onPeriodChange={setDays}
                  isSidebarOpen={isSidebarOpen}
                  onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
                  {...sharedHeaderChromeProps}
                  onConnectDataSource={() => {
                    setSettingsTab('data-source');
                    setIsSettingsOpen(true);
                  }}
                  onTryDemoData={() => setDemo(true)}
                  onResetDemo={() => setDemo(false)}
                  onNavigateToKnowledge={() => handleSelectTab('knowledge')}
                  onInviteTeammate={() => {
                    setSettingsTab('members');
                    setIsSettingsOpen(true);
                  }}
                />
              )}

              {activeTab === 'steep-ai' && (
                <ConnectedBotStudioPage
                  workspace={workspace}
                  isSidebarOpen={isSidebarOpen}
                  onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
                  {...sharedHeaderChromeProps}
                />
              )}

              {activeTab !== 'home' &&
                activeTab !== 'steep-ai' &&
                activeTab !== 'knowledge' &&
                activeTab !== 'contacts' &&
                activeTab !== 'gateway' && (
                  <PlaceholderPage
                    tab={activeTab}
                    isSidebarOpen={isSidebarOpen}
                    onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
                    {...sharedHeaderChromeProps}
                    onAction={() => {
                      setSettingsTab('general');
                      setIsSettingsOpen(true);
                    }}
                  />
                )}

              {/* Steep Floating Purple "Ask anything" Button (Kept mounted so focus restores cleanly on Escape) */}
              {activeTab !== 'steep-ai' && (
                <div
                  aria-hidden={isAskIslandOpen || (isMobile && isKeyboardOpen)}
                  className={`absolute bottom-4 right-4 z-30 transition-opacity duration-150 ${
                    isAskIslandOpen || (isMobile && isKeyboardOpen)
                      ? 'opacity-0 pointer-events-none invisible'
                      : 'opacity-100'
                  }`}
                >
                  <AskAnythingTrigger
                    onClick={() => setIsAskIslandOpen(true)}
                    tabIndex={isAskIslandOpen || (isMobile && isKeyboardOpen) ? -1 : 0}
                  />
                </div>
              )}
            </main>

            {/* Right AI Panel (Docked >=1024px, Slide-over Drawer <1024px) */}
            {activeTab !== 'steep-ai' && (
              <AskAnythingIsland
                isOpen={isAskIslandOpen}
                resize={askResize}
                onClose={() => setIsAskIslandOpen(false)}
              />
            )}
          </div>
        )}
      </div>

      {/* Mobile Primary Bottom Navigation (<768px, yields to soft keyboard) */}
      {showMobileBottomNav && (
        <MobileBottomNav
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onOpenMore={() => setIsMobileNavOpen(true)}
          isMoreOpen={effectiveMobileNavOpen}
        />
      )}

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        initialTab={settingsTab}
        user={user}
        workspace={activeWorkspace}
        onUpdateWorkspaceName={handleUpdateWorkspaceName}
      />

      {/* Create Workspace Modal */}
      <CreateWorkspaceModal
        isOpen={isCreateWorkspaceOpen}
        onClose={() => setIsCreateWorkspaceOpen(false)}
        user={user}
        onCreate={handleCreateWorkspace}
        onLogout={() => alert('Logged out')}
      />

      {/* Quick Search Palette (Cmd+K) */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={handleSelectTab}
        onOpenSettings={() => {
          setSettingsTab('general');
          setIsSettingsOpen(true);
        }}
      />
    </div>
  );
};
