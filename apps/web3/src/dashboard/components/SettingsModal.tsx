import React, { useRef, useState } from 'react';
import {
  X,
  Search,
  ChevronRight,
  Plus,
  Sparkles,
  Sun,
  Moon,
  Shield,
  Key,
  Users,
  Building,
  CreditCard,
  Palette,
  Database,
  Workflow,
  Cpu,
} from 'lucide-react';
import type { SettingsTab, UserProfile, Workspace } from '../types';
import { SteepDropdown } from './common/SteepDropdown';
import { SteepModal } from './common/SteepModal';
import { ThemeControl } from './common/ThemeControl';
import { useTheme } from '../../theme/themeContext';
import { useMotionPreference } from '../../preferences/motionPreference';
import { useAccessibleOverlay } from '../hooks/useAccessibleOverlay';
import { useViewport } from '../hooks/useViewport';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
  user: UserProfile;
  workspace: Workspace;
  onUpdateWorkspaceName: (name: string) => void;
}

const MOTION_OPTIONS = [
  { id: 'full', label: 'Full motion', description: 'Animate charts and transitions.' },
  { id: 'reduced', label: 'Reduced motion', description: 'Limit movement and show chart values immediately.' },
] as const;

const THEME_PALETTES = [
  {
    id: 'steep-classic',
    name: 'Steep classic',
    isDefault: true,
    colors: ['#3b82f6', '#10b981', '#34d399', '#f59e0b', '#fbbf24', '#06b6d4', '#60a5fa', '#93c5fd', '#c084fc', '#e9d5ff', '#a7f3d0'],
  },
  {
    id: 'muted',
    name: 'Muted',
    colors: ['#e0a96d', '#7395ae', '#b1a296', '#5d5c61', '#9bc400', '#8076a3', '#f98866', '#ff420e', '#89bdd3', '#c6d57e'],
  },
  {
    id: 'vivid',
    name: 'Vivid',
    colors: ['#a855f7', '#d946ef', '#f97316', '#eab308', '#3b82f6', '#06b6d4', '#ef4444', '#f43f5e', '#22c55e', '#84cc16'],
  },
  {
    id: 'okabe-ito',
    name: 'Okabe-Ito',
    colors: ['#ffffff', '#e69f00', '#56b4e9', '#009e73', '#f0e442', '#0072b2', '#d55e00', '#cc79a7'],
  },
  {
    id: 'grayscale',
    name: 'Grayscale',
    colors: ['#ffffff', '#d4d4d8', '#a1a1aa', '#71717a'],
  },
];

const DATA_SOURCES = [
  { id: 'athena', name: 'Athena', provider: 'AWS', icon: '🏛️' },
  { id: 'bigquery', name: 'BigQuery', provider: 'GCP', icon: '🔍' },
  { id: 'databricks', name: 'Databricks', provider: 'AWS, GCP, Azure', icon: '🧱' },
  { id: 'mysql', name: 'MySQL', provider: 'Any MySQL database', icon: '🐬' },
  { id: 'postgresql', name: 'PostgreSQL', provider: 'Any Postgres database', icon: '🐘' },
  { id: 'redshift', name: 'Redshift', provider: 'AWS', icon: '📦' },
  { id: 'snowflake', name: 'Snowflake', provider: 'AWS, GCP, Azure', icon: '❄️' },
  { id: 'synapse', name: 'Synapse SQL', provider: 'Azure', icon: '⚡' },
  { id: 'sqlserver', name: 'SQL Server', provider: 'Any SQL Server database', icon: '🗄️' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'general',
  user,
  workspace,
  onUpdateWorkspaceName,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [workspaceName, setWorkspaceName] = useState(workspace.name);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  // General tab states
  const [numberFormat, setNumberFormat] = useState('en-US');
  const [todayDataOption, setTodayDataOption] = useState('exclude');
  const [cacheDuration, setCacheDuration] = useState('4h');

  // Steep AI tab states
  const [aiChatEnabled, setAiChatEnabled] = useState(true);
  const [modelRegion, setModelRegion] = useState('us');
  const [workspaceContext, setWorkspaceContext] = useState(
    '"Our primary customer SLA is 24 hours. WhatsApp customer inquiries should first be answered by Foyer AI using grounded RAG documents before human handoff."'
  );

  // Themes state
  const { resolvedTheme } = useTheme();
  const { preference: motionPreference, setPreference: setMotionPreference } = useMotionPreference();
  const [selectedThemeId, setSelectedThemeId] = useState('vivid');
  const [previewOverride, setPreviewOverride] = useState<{
    base: 'dark' | 'light';
    mode: 'dark' | 'light';
  } | null>(null);
  const themePreviewMode =
    previewOverride?.base === resolvedTheme ? previewOverride.mode : resolvedTheme;
  const setThemePreviewMode = (mode: 'dark' | 'light') =>
    setPreviewOverride({ base: resolvedTheme, mode });
  const [viewingThemeDetail, setViewingThemeDetail] = useState(false);

  // Members state
  const [memberRoleFilter, setMemberRoleFilter] = useState('all');
  const [memberLoginFilter, setMemberLoginFilter] = useState('all');
  const [memberSearch, setMemberSearch] = useState('');
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Member');

  // API keys state
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [apiKeyLabel, setApiKeyLabel] = useState('');
  const [apiKeyExpires, setApiKeyExpires] = useState('never');

  // OAuth clients state
  const [isOAuthModalOpen, setIsOAuthModalOpen] = useState(false);
  const [oauthLabel, setOAuthLabel] = useState('');
  const [oauthAuthType, setOAuthAuthType] = useState('post');
  const [oauthRedirectUri, setOauthRedirectUri] = useState('https://example.com/oauth/callback');
  const [restrictScopes, setRestrictScopes] = useState(false);

  const { isMobile } = useViewport();
  const modalRef = useRef<HTMLDivElement>(null);

  useAccessibleOverlay({
    isOpen,
    onClose,
    containerRef: modalRef,
    lockScroll: true,
    trapFocus: true,
    restoreFocus: true,
  });

  if (!isOpen) return null;

  const mobileTabs: { id: SettingsTab; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'members', label: 'Members' },
    { id: 'upgrade', label: 'Upgrade' },
    { id: 'steep-ai', label: 'Steep AI' },
    { id: 'themes', label: 'Themes' },
    { id: 'data-source', label: 'Data Source' },
    { id: 'integrations', label: 'Integrations' },
    { id: 'api', label: 'API' },
    { id: 'oauth-clients', label: 'OAuth clients' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-stretch md:items-center justify-center bg-[var(--app-scrim)] backdrop-blur-xs p-0 md:p-4 animate-in fade-in duration-150 select-none">
      {/* Modal Backdrop click */}
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      {/* Modal Window Container (Full-screen <768px, Fluid 768-1023px, Exact 920x660 >=1024px) */}
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        data-testid="settings-modal"
        tabIndex={-1}
        className={`relative bg-[var(--app-modal)] shadow-[var(--shadow-settings)] flex flex-col overflow-hidden text-[var(--fg-primary)] font-sans z-10 animate-in zoom-in-95 duration-150 outline-none ${
          isMobile
            ? 'w-full h-app-shell border-0 rounded-none pt-safe pb-safe'
            : 'w-full max-w-[920px] h-[min(660px,90dvh)] lg:h-[660px] max-h-[92vh] border border-[var(--edge-modal)] rounded-2xl'
        }`}
      >
        {/* Top Header */}
        <div className="h-[52px] md:h-[50px] px-4 sm:px-6 flex items-center justify-between border-b border-[var(--edge-modal-sep)] shrink-0">
          <h2 className="text-[15px] md:text-[14px] font-semibold text-[var(--fg-primary)]">Settings</h2>
          <button
            type="button"
            data-testid="settings-close-btn"
            data-touch-target="primary"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 md:w-7 md:h-7 -mr-2 md:mr-0 flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-active)] rounded-full transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sticky Horizontal Section Pills (<768px) */}
        <div className="md:hidden border-b border-[var(--edge-modal-sep)] bg-[var(--app-modal-chrome)] px-3 py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
          {mobileTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`settings-mobile-tab-${tab.id}`}
              onClick={() => {
                setActiveTab(tab.id);
                setViewingThemeDetail(false);
              }}
              className={`px-3 py-1.5 rounded-full text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Modal Main Body (Sidebar >=768px + Content) */}
        <div className="flex flex-1 min-h-0">
          {/* Left Settings Navigation (>=768px: 180px tablet / 205px desktop) */}
          <aside className="hidden md:flex md:w-[180px] lg:w-[205px] shrink-0 border-r border-[var(--edge-modal-sep)] p-3 flex-col justify-between overflow-y-auto bg-[var(--app-modal-chrome)] scrollbar-thin">
            <div className="space-y-4">
              {/* Workspace Section */}
              <div>
                <div className="text-[11px] font-medium text-[var(--fg-subtle)] px-2.5 mb-1 uppercase tracking-wider">
                  Workspace
                </div>
                <div className="space-y-0.5">
                  <button
                    onClick={() => { setActiveTab('general'); setViewingThemeDetail(false); }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                      activeTab === 'general'
                        ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-hover)]'
                    }`}
                  >
                    <Building className="w-4 h-4 text-[var(--fg-icon)]" />
                    <span>General</span>
                  </button>

                  <button
                    onClick={() => { setActiveTab('members'); setViewingThemeDetail(false); }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                      activeTab === 'members'
                        ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-hover)]'
                    }`}
                  >
                    <Users className="w-4 h-4 text-[var(--fg-icon)]" />
                    <span>Members</span>
                  </button>

                  <button
                    onClick={() => { setActiveTab('upgrade'); setViewingThemeDetail(false); }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                      activeTab === 'upgrade'
                        ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-hover)]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-[var(--fg-icon)]" />
                    <span>Upgrade</span>
                  </button>
                </div>
              </div>

              {/* Features Section */}
              <div>
                <div className="text-[11px] font-medium text-[var(--fg-subtle)] px-2.5 mb-1 uppercase tracking-wider">
                  Features
                </div>
                <div className="space-y-0.5">
                  <button
                    onClick={() => { setActiveTab('steep-ai'); setViewingThemeDetail(false); }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                      activeTab === 'steep-ai'
                        ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-hover)]'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-[var(--fg-icon)]" />
                    <span>Steep AI</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('themes')}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                      activeTab === 'themes'
                        ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-hover)]'
                    }`}
                  >
                    <Palette className="w-4 h-4 text-[var(--fg-icon)]" />
                    <span>Themes</span>
                  </button>
                </div>
              </div>

              {/* Connections Section */}
              <div>
                <div className="text-[11px] font-medium text-[var(--fg-subtle)] px-2.5 mb-1 uppercase tracking-wider">
                  Connections
                </div>
                <div className="space-y-0.5">
                  <button
                    onClick={() => { setActiveTab('data-source'); setViewingThemeDetail(false); }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                      activeTab === 'data-source'
                        ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-hover)]'
                    }`}
                  >
                    <Database className="w-4 h-4 text-[var(--fg-icon)]" />
                    <span>Data Source</span>
                  </button>

                  <button
                    onClick={() => { setActiveTab('integrations'); setViewingThemeDetail(false); }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                      activeTab === 'integrations'
                        ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-hover)]'
                    }`}
                  >
                    <Workflow className="w-4 h-4 text-[var(--fg-icon)]" />
                    <span>Integrations</span>
                  </button>

                  <button
                    onClick={() => { setActiveTab('api'); setViewingThemeDetail(false); }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                      activeTab === 'api'
                        ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-hover)]'
                    }`}
                  >
                    <Key className="w-4 h-4 text-[var(--fg-icon)]" />
                    <span>API</span>
                  </button>

                  <button
                    onClick={() => { setActiveTab('oauth-clients'); setViewingThemeDetail(false); }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] transition-colors cursor-pointer ${
                      activeTab === 'oauth-clients'
                        ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-nav-tab-hover)]'
                    }`}
                  >
                    <Shield className="w-4 h-4 text-[var(--fg-icon)]" />
                    <span>OAuth clients</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Profile User Bar */}
            <div className="pt-3 border-t border-[var(--edge-modal-sep)] flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-full overflow-hidden bg-[var(--app-avatar-outer)] border border-[var(--edge-avatar-outer)] shrink-0">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[11px] font-bold text-[var(--fg-primary)] bg-[var(--app-avatar-bg)]">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[12px] font-medium text-[var(--fg-primary)] truncate">{user.name}</div>
                <div className="text-[11px] text-[var(--fg-subtle)] truncate">{user.email}</div>
              </div>
            </div>
          </aside>

          {/* Right Content Area */}
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto bg-[var(--app-drawer)] scrollbar-thin">
            {/* 1. GENERAL TAB */}
            {activeTab === 'general' && (
              <div className="max-w-[620px] space-y-6 lg:space-y-7 animate-in fade-in duration-100">
                {/* Workspace Section */}
                <div>
                  <h3 className="text-[16px] font-medium text-[var(--fg-primary)] mb-3">Workspace</h3>
                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 space-y-4">
                    <div>
                      <label className="block text-[12px] text-[var(--fg-muted)] mb-1.5">Name</label>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
                        <input
                          type="text"
                          data-testid="settings-workspace-name-input"
                          value={workspaceName}
                          onChange={(e) => setWorkspaceName(e.target.value)}
                          className="flex-1 bg-[var(--app-input)] border border-[var(--edge-card)] focus:border-[#4f46e5] rounded-xl px-3.5 py-2 text-[16px] md:text-[13px] text-[var(--fg-primary)] outline-none select-text"
                        />
                        <button
                          type="button"
                          onClick={() => onUpdateWorkspaceName(workspaceName)}
                          className="min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:bg-[var(--action-primary-hover)] transition-all cursor-pointer shrink-0"
                        >
                          Update
                        </button>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[var(--edge-card-inner)] flex items-center justify-between gap-3">
                      <div>
                        <div className="text-[12.5px] font-medium text-[var(--fg-primary)]">Logo</div>
                        <div className="text-[11px] text-[var(--fg-subtle)] mt-0.5">
                          200×200px recommended. Max 5Mb.
                        </div>
                      </div>
                      <button
                        type="button"
                        className="w-10 h-10 rounded-xl bg-[var(--app-input)] border border-[var(--edge-card)] hover:border-[var(--edge-input-hover)] flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer shrink-0"
                        title="Upload logo"
                      >
                        <Building className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Time and Formatting Section */}
                <div>
                  <h3 className="text-[16px] font-medium text-[var(--fg-primary)] mb-3">Time and formatting</h3>
                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                      <div>
                        <div className="text-[13px] font-medium text-[var(--fg-primary)]">Number formatting</div>
                        <p className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5 max-w-[340px] leading-relaxed">
                          How numbers are formatted throughout the app and exported reports, including decimal and thousands separators.
                        </p>
                      </div>
                      <SteepDropdown
                        value={numberFormat}
                        onChange={setNumberFormat}
                        options={[
                          { id: 'en-US', label: 'English (US)' },
                          { id: 'en-GB', label: 'English (UK)' },
                          { id: 'id-ID', label: 'Indonesian (ID)' },
                          { id: 'de-DE', label: 'German (DE)' },
                        ]}
                      />
                    </div>

                    <div className="pt-3 border-t border-[var(--edge-card-inner)] flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                      <div>
                        <div className="text-[13px] font-medium text-[var(--fg-primary)]">Today's data</div>
                        <p className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5 max-w-[340px] leading-relaxed">
                          Set the default for today's data. This setting applies to charts with rolling periods and daily time grain.
                        </p>
                      </div>
                      <SteepDropdown
                        value={todayDataOption}
                        onChange={setTodayDataOption}
                        options={[
                          { id: 'exclude', label: 'Exclude by default' },
                          { id: 'include', label: 'Include today' },
                        ]}
                      />
                    </div>
                  </div>
                </div>

                {/* Cache Section */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <h3 className="text-[16px] font-medium text-[var(--fg-primary)]">Cache</h3>
                    <span className="bg-[var(--status-business-bg)] text-[var(--status-business-fg)] border border-[var(--status-business-border)] text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Business
                    </span>
                  </div>
                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                      <div>
                        <div className="text-[13px] font-medium text-[var(--fg-primary)]">Default caching</div>
                        <p className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5 max-w-[340px] leading-relaxed">
                          Set the default cache time for all metrics, entities and targets. Shorter cache times may reduce data staleness.
                        </p>
                      </div>
                      <SteepDropdown
                        value={cacheDuration}
                        onChange={setCacheDuration}
                        options={[
                          { id: '1h', label: '1 hour' },
                          { id: '4h', label: '4 hours (default)' },
                          { id: '24h', label: '24 hours' },
                        ]}
                      />
                    </div>
                  </div>
                </div>

                {/* Danger zone */}
                <div>
                  <h3 className="text-[16px] font-medium text-[var(--fg-primary)] mb-3">Danger zone</h3>
                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                    <div>
                      <div className="text-[13px] font-medium text-[var(--fg-primary)]">Delete workspace</div>
                      <p className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5 max-w-[360px] leading-relaxed">
                        This will remove all members, teams, data source connections, metrics, comments and other content that you may have created.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="min-h-[44px] sm:min-h-0 w-full sm:w-auto px-3.5 py-1.5 rounded-full bg-[var(--status-danger-bg)] hover:bg-[var(--status-danger-hover)] text-[var(--status-danger-fg)] hover:text-[var(--status-danger-fg-hover)] border border-[var(--status-danger-border)] text-[12px] font-medium transition-colors cursor-pointer shrink-0"
                    >
                      Delete workspace
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 2. MEMBERS TAB */}
            {activeTab === 'members' && (
              <div className="space-y-5 animate-in fade-in duration-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                    <SteepDropdown
                      value={memberRoleFilter}
                      onChange={setMemberRoleFilter}
                      triggerLabel={memberRoleFilter === 'all' ? 'Role' : memberRoleFilter}
                      options={[
                        { id: 'all', label: 'All roles' },
                        { id: 'admin', label: 'Admin' },
                        { id: 'member', label: 'Member' },
                        { id: 'viewer', label: 'Viewer' },
                      ]}
                    />
                    <SteepDropdown
                      value={memberLoginFilter}
                      onChange={setMemberLoginFilter}
                      triggerLabel={memberLoginFilter === 'all' ? 'Login method' : memberLoginFilter}
                      options={[
                        { id: 'all', label: 'All login methods' },
                        { id: 'google', label: 'Google' },
                        { id: 'email', label: 'Email' },
                      ]}
                    />
                    <div className="relative w-full sm:w-auto">
                      <Search className="w-3.5 h-3.5 text-[var(--fg-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        placeholder="Search members..."
                        className="h-9 md:h-8 pl-8 pr-3 rounded-lg bg-[var(--app-input-alt)] border border-[var(--edge-card)] text-[16px] md:text-[12px] text-[var(--fg-primary)] placeholder-[var(--fg-subtle)] outline-none w-full sm:w-[160px] sm:focus:w-[200px] transition-all select-text"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsInviteModalOpen(true)}
                    className="min-h-[44px] sm:min-h-0 flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:bg-[var(--action-primary-hover)] transition-all cursor-pointer shadow-sm shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Invite members</span>
                  </button>
                </div>

                {/* Mobile (<768px): Stacked Member Cards */}
                <div className="md:hidden space-y-2">
                  {[
                    { name: user.name, email: user.email, role: 'Admin', active: 'Today', method: 'Google', badge: user.name.charAt(0).toUpperCase(), bg: 'bg-[var(--app-avatar-bg)] text-[var(--fg-primary)]' },
                    { name: 'Nailan Pratama', email: 'nailan@foyer.app', role: 'Member', active: '2 hours ago', method: 'Email', badge: 'N', bg: 'bg-emerald-700 text-white' },
                    { name: 'Sarah Jenkins', email: 'sarah.j@foyer.app', role: 'Member', active: 'Yesterday', method: 'Google', badge: 'S', bg: 'bg-indigo-700 text-white' },
                  ].map((m) => (
                    <div
                      key={m.email}
                      className="rounded-xl border border-[var(--edge-card)] bg-[var(--app-table)] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-medium shrink-0 ${m.bg}`}>
                            {m.badge}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-medium text-[var(--fg-primary)] truncate">{m.name}</div>
                            <div className="text-[11.5px] text-[var(--fg-icon)] truncate">{m.email}</div>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[var(--app-chip)] text-[11px] font-medium text-[var(--fg-primary)] shrink-0">
                          {m.role}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11.5px] text-[var(--fg-muted)] pt-1 border-t border-[var(--edge-table-row)]">
                        <span>Active: {m.active}</span>
                        <span>{m.method}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop & Tablet (>=768px): Members Table */}
                <div className="hidden md:block rounded-xl border border-[var(--edge-card)] overflow-x-auto bg-[var(--app-table)]">
                  <table className="w-full text-left text-[12.5px]">
                    <thead>
                      <tr className="border-b border-[var(--edge-table-head)] text-[var(--fg-subtle)] text-[11.5px] font-normal">
                        <th className="py-2.5 px-4 font-normal">Name</th>
                        <th className="py-2.5 px-4 font-normal">Email</th>
                        <th className="py-2.5 px-4 font-normal">Role</th>
                        <th className="py-2.5 px-4 font-normal">Last active</th>
                        <th className="py-2.5 px-4 font-normal">Login method</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--edge-table-row)]">
                      <tr className="hover:bg-[var(--app-table-hover)] transition-colors">
                        <td className="py-3 px-4 font-medium text-[var(--fg-primary)] flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-full overflow-hidden bg-[var(--app-avatar-bg)] shrink-0">
                            {user.avatarUrl ? (
                              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-[var(--fg-primary)]">
                                {user.name.charAt(0)}
                              </div>
                            )}
                          </div>
                          <span>{user.name}</span>
                        </td>
                        <td className="py-3 px-4 text-[var(--fg-icon)]">{user.email}</td>
                        <td className="py-3 px-4 text-[var(--fg-primary)]">Admin</td>
                        <td className="py-3 px-4 text-[var(--fg-icon)]">Today</td>
                        <td className="py-3 px-4 text-[var(--fg-icon)]">Google</td>
                      </tr>
                      <tr className="hover:bg-[var(--app-table-hover)] transition-colors">
                        <td className="py-3 px-4 font-medium text-[var(--fg-primary)] flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-full bg-emerald-700 flex items-center justify-center text-[10px] text-white shrink-0">
                            N
                          </div>
                          <span>Nailan Pratama</span>
                        </td>
                        <td className="py-3 px-4 text-[var(--fg-icon)]">nailan@foyer.app</td>
                        <td className="py-3 px-4 text-[var(--fg-primary)]">Member</td>
                        <td className="py-3 px-4 text-[var(--fg-icon)]">2 hours ago</td>
                        <td className="py-3 px-4 text-[var(--fg-icon)]">Email</td>
                      </tr>
                      <tr className="hover:bg-[var(--app-table-hover)] transition-colors">
                        <td className="py-3 px-4 font-medium text-[var(--fg-primary)] flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded-full bg-indigo-700 flex items-center justify-center text-[10px] text-white shrink-0">
                            S
                          </div>
                          <span>Sarah Jenkins</span>
                        </td>
                        <td className="py-3 px-4 text-[var(--fg-icon)]">sarah.j@foyer.app</td>
                        <td className="py-3 px-4 text-[var(--fg-primary)]">Member</td>
                        <td className="py-3 px-4 text-[var(--fg-icon)]">Yesterday</td>
                        <td className="py-3 px-4 text-[var(--fg-icon)]">Google</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. UPGRADE TAB */}
            {activeTab === 'upgrade' && (
              <div className="space-y-6 animate-in fade-in duration-100">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 text-center">
                    <div className="text-[11px] text-[var(--fg-muted)]">Active plan</div>
                    <div className="text-[19px] font-bold text-[var(--fg-primary)] mt-1">Pro (Free)</div>
                    <div className="text-[10px] text-[var(--fg-muted)] mt-0.5">Limited to 3 seats &amp; 3 shared reports</div>
                  </div>
                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 text-center">
                    <div className="text-[11px] text-[var(--fg-muted)]">Seats</div>
                    <div className="text-[19px] font-bold text-[var(--fg-primary)] mt-1">3 / 3</div>
                    <div className="text-[10px] text-[var(--fg-muted)] mt-0.5">Upgrade to add more seats</div>
                  </div>
                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 text-center">
                    <div className="text-[11px] text-[var(--fg-muted)]">AI credits</div>
                    <div className="text-[19px] font-bold text-[var(--fg-primary)] mt-1">1,000</div>
                    <div className="text-[10px] text-[var(--fg-muted)] mt-0.5">2 spent this billing period</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <h3 className="text-[15px] font-semibold text-[var(--fg-primary)]">All plans</h3>
                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] p-0.5 rounded-lg flex text-[11px]">
                    <button
                      type="button"
                      onClick={() => setBillingCycle('monthly')}
                      className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                        billingCycle === 'monthly' ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium' : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingCycle('yearly')}
                      className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                        billingCycle === 'yearly' ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)] font-medium' : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                      }`}
                    >
                      Yearly
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <h4 className="text-[15px] font-semibold text-[var(--fg-primary)]">Pro</h4>
                      <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">For growing teams building data culture.</p>
                      <div className="mt-3">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-[24px] font-bold text-[var(--fg-primary)]">$15</span>
                          <span className="text-[11px] text-[var(--fg-muted)]">per seat/mo</span>
                        </div>
                      </div>
                      <button type="button" className="w-full min-h-[44px] sm:min-h-0 mt-4 py-1.5 rounded-full bg-[#6e56cf] hover:bg-[#7c3aed] text-white text-[12px] font-medium transition-colors cursor-pointer">
                        Current plan
                      </button>
                    </div>
                  </div>

                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <h4 className="text-[15px] font-semibold text-[var(--fg-primary)]">Business</h4>
                      <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">For scaling analytics &amp; SLA automation.</p>
                      <div className="mt-3">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-[24px] font-bold text-[var(--fg-primary)]">$25</span>
                          <span className="text-[11px] text-[var(--fg-muted)]">per seat/mo</span>
                        </div>
                      </div>
                      <button type="button" className="w-full min-h-[44px] sm:min-h-0 mt-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)] text-[12px] font-medium transition-colors cursor-pointer">
                        Upgrade
                      </button>
                    </div>
                  </div>

                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 flex flex-col justify-between">
                    <div>
                      <h4 className="text-[15px] font-semibold text-[var(--fg-primary)]">Enterprise</h4>
                      <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">For custom security, audit logs &amp; SLAs.</p>
                      <div className="mt-3">
                        <span className="text-[18px] font-bold text-[var(--fg-primary)]">Custom price</span>
                      </div>
                      <button type="button" className="w-full min-h-[44px] sm:min-h-0 mt-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)] text-[12px] font-medium transition-colors cursor-pointer">
                        Talk to sales
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. STEEP AI TAB */}
            {activeTab === 'steep-ai' && (
              <div className="max-w-[620px] space-y-6 lg:space-y-7 animate-in fade-in duration-100">
                <div>
                  <h3 className="text-[16px] font-medium text-[var(--fg-primary)] mb-1.5">Steep AI settings</h3>
                  <p className="text-[12.5px] text-[var(--fg-muted)] leading-relaxed mb-4">
                    Steep AI helps your team get a deeper understanding of company metrics through natural language. Integrated in your semantic model, all responses are based on your governed metric definitions.
                  </p>

                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-[13px] font-medium text-[var(--fg-primary)]">Enable AI chat</div>
                        <div className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5">
                          Make AI chat available to everyone in your workspace
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAiChatEnabled((prev) => !prev)}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                          aiChatEnabled ? 'bg-[#3b82f6]' : 'bg-[var(--app-switch-off)]'
                        }`}
                      >
                        <span
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                            aiChatEnabled ? 'left-6' : 'left-1'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="pt-3 border-t border-[var(--edge-card-inner)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-[13px] font-medium text-[var(--fg-primary)]">Model region</div>
                        <div className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5">
                          Physical location of the AI data center
                        </div>
                      </div>
                      <SteepDropdown
                        value={modelRegion}
                        onChange={setModelRegion}
                        options={[
                          { id: 'us', label: 'United States' },
                          { id: 'eu', label: 'European Union' },
                          { id: 'ap', label: 'Asia Pacific (Singapore)' },
                        ]}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-[16px] font-medium text-[var(--fg-primary)] mb-3">Context</h3>
                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-[13px] font-medium text-[var(--fg-primary)]">Semantic model context</div>
                        <p className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5 max-w-[380px] leading-relaxed">
                          The AI references definitions and descriptions from your semantic model to interpret your data.
                        </p>
                      </div>
                      <button type="button" className="min-h-[40px] sm:min-h-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--app-btn-subtle)] hover:bg-[var(--app-btn-subtle-hover)] text-[12px] text-[var(--fg-primary)] transition-colors cursor-pointer shrink-0 self-start sm:self-auto">
                        <Cpu className="w-3.5 h-3.5 text-[var(--fg-icon)]" />
                        <span>Modules</span>
                      </button>
                    </div>

                    <div className="pt-3 border-t border-[var(--edge-card-inner)]">
                      <div className="text-[13px] font-medium text-[var(--fg-primary)] mb-1">
                        Additional workspace context
                      </div>
                      <p className="text-[11.5px] text-[var(--fg-subtle)] mb-2 leading-relaxed">
                        Add terminology and context specific to your organization.
                      </p>
                      <textarea
                        value={workspaceContext}
                        onChange={(e) => setWorkspaceContext(e.target.value)}
                        rows={3}
                        className="w-full bg-[var(--app-input)] border border-[var(--edge-card)] focus:border-[#4f46e5] rounded-xl p-3 text-[16px] md:text-[12.5px] text-[var(--fg-primary)] leading-relaxed outline-none select-text resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Usage Section */}
                <div>
                  <h3 className="text-[16px] font-medium text-[var(--fg-primary)] mb-3">Usage</h3>
                  <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="text-[var(--fg-primary)] font-medium">2 / 1,000 credits spent</span>
                      <span className="text-[var(--fg-subtle)]">Plan: Pro (Free)</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[var(--app-progress-track)] overflow-hidden">
                      <div className="h-full bg-[#3b82f6] rounded-full w-[2%]" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 5. THEMES TAB */}
            {activeTab === 'themes' && (
              <div className="max-w-[640px] space-y-6 animate-in fade-in duration-100">
                {!viewingThemeDetail ? (
                  <>
                    <div>
                      <h3 className="text-[16px] font-medium text-[var(--fg-primary)] mb-1.5">Themes</h3>
                      <p className="text-[12.5px] text-[var(--fg-muted)] leading-relaxed">
                        Choose your workspace appearance and pick a built-in palette or define your own chart and widget colors.
                      </p>
                    </div>

                    <div>
                      <div className="text-[12px] font-medium text-[var(--fg-subtle)] uppercase tracking-wider mb-2">
                        Appearance
                      </div>
                      <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-3.5 space-y-2.5">
                        <ThemeControl variant="cards" />
                        <p className="text-[11.5px] text-[var(--fg-subtle)]">
                          Choose Light, Dark, or match your system appearance. Preference is saved automatically.
                        </p>
                      </div>
                    </div>

                    <fieldset>
                      <legend className="text-[12px] font-medium text-[var(--fg-subtle)] uppercase tracking-wider mb-2">
                        Motion
                      </legend>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-3.5">
                        {MOTION_OPTIONS.map(({ id, label, description }) => (
                          <label key={id} className={`flex items-start gap-2 rounded-lg p-2.5 border cursor-pointer focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/60 ${motionPreference === id
                            ? 'bg-[var(--app-nav-tab-active)] border-[var(--edge-strong)]'
                            : 'bg-[var(--app-input)] border-[var(--edge-card)] hover:border-[var(--edge-control-hover)]'}`}>
                            <input type="radio" name="web3-motion" value={id} checked={motionPreference === id}
                              onChange={() => setMotionPreference(id)} className="mt-0.5 size-3.5 shrink-0 accent-[var(--fg-primary)]" />
                            <span>
                              <span className="block text-[12.5px] font-medium text-[var(--fg-primary)]">{label}</span>
                              <span className="block text-[11px] leading-snug text-[var(--fg-muted)]">{description}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <div>
                      <div className="text-[12px] font-medium text-[var(--fg-subtle)] uppercase tracking-wider mb-2">
                        Built-in
                      </div>
                      <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl divide-y divide-[var(--edge-card-inner)] overflow-hidden">
                        {THEME_PALETTES.map((theme) => (
                          <div
                            key={theme.id}
                            onClick={() => {
                              setSelectedThemeId(theme.id);
                              setViewingThemeDetail(true);
                            }}
                            className="p-3.5 flex items-center justify-between gap-3 hover:bg-[var(--app-card-hover)] transition-colors cursor-pointer"
                          >
                            <div className="flex flex-wrap items-center gap-2 sm:gap-4 min-w-0">
                              <span className="text-[13px] text-[var(--fg-primary)] font-medium min-w-[90px] sm:min-w-[100px]">
                                {theme.name}
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {theme.colors.map((color, cIdx) => (
                                  <span
                                    key={cIdx}
                                    style={{ backgroundColor: color }}
                                    className="w-3.5 h-3.5 rounded-full shadow-xs ring-1 ring-inset ring-black/15 dark:ring-white/15 shrink-0"
                                  />
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {theme.isDefault && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--app-chip)] text-[var(--fg-icon)] border border-[var(--edge-chip-border)]">
                                  Default
                                </span>
                              )}
                              <ChevronRight className="w-4 h-4 text-[var(--fg-subtle)]" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[12px] font-medium text-[var(--fg-subtle)] uppercase tracking-wider mb-2">
                        Custom
                      </div>
                      <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-3">
                        <button
                          type="button"
                          className="flex items-center gap-2 text-[12.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>New theme</span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  /* Theme Detail Sub-View */
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setViewingThemeDetail(false)}
                        className="text-[12.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>‹ Themes</span>
                        <span>/</span>
                        <span className="text-[var(--fg-primary)] font-medium capitalize">{selectedThemeId}</span>
                      </button>

                      <button
                        type="button"
                        className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:bg-[var(--action-primary-hover)] transition-all cursor-pointer shadow-sm"
                      >
                        Set as default
                      </button>
                    </div>

                    {/* Chart colors card */}
                    <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 space-y-3">
                      <div className="text-[13px] font-medium text-[var(--fg-primary)]">Chart colors</div>
                      <div className="text-[11.5px] text-[var(--fg-subtle)]">
                        Used for bars, lines and heat maps. Colors are cycled.
                      </div>
                      <div className="p-3 bg-[var(--app-input)] border border-[var(--edge-card-inner)] rounded-xl flex items-center gap-2 flex-wrap">
                        {THEME_PALETTES.find((t) => t.id === selectedThemeId)?.colors.map((c, i) => (
                          <span
                            key={i}
                            style={{ backgroundColor: c }}
                            className="w-4 h-4 rounded-full shadow-xs ring-1 ring-inset ring-black/15 dark:ring-white/15"
                          />
                        ))}
                      </div>
                    </div>

                    {/* Preview Live Charts */}
                    <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="text-[13px] font-medium text-[var(--fg-primary)]">Preview</div>
                        <div className="flex items-center gap-1 bg-[var(--app-input)] border border-[var(--edge-card)] p-1 rounded-lg">
                          <button
                            type="button"
                            onClick={() => setThemePreviewMode('light')}
                            className={`p-1 rounded cursor-pointer ${themePreviewMode === 'light' ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)]' : 'text-[var(--fg-subtle)]'}`}
                            title="Preview in light mode"
                          >
                            <Sun className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setThemePreviewMode('dark')}
                            className={`p-1 rounded cursor-pointer ${themePreviewMode === 'dark' ? 'bg-[var(--app-nav-tab-active)] text-[var(--fg-primary)]' : 'text-[var(--fg-subtle)]'}`}
                            title="Preview in dark mode"
                          >
                            <Moon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div
                          className={`p-3 rounded-lg border transition-colors ${
                            themePreviewMode === 'light'
                              ? 'bg-white border-[#e2e5ec]'
                              : 'bg-[#111114] border-[#26262b]'
                          }`}
                        >
                          <div
                            className={`text-[11px] mb-2 ${
                              themePreviewMode === 'light' ? 'text-[#5f6472]' : 'text-[#71717a]'
                            }`}
                          >
                            Charts preview
                          </div>
                          <div className="h-16 flex items-end gap-1.5 justify-around">
                            <span className="w-3 bg-[#3b82f6] rounded-t h-[40%]" />
                            <span className="w-3 bg-[#10b981] rounded-t h-[75%]" />
                            <span className="w-3 bg-[#f59e0b] rounded-t h-[60%]" />
                            <span className="w-3 bg-[#a855f7] rounded-t h-[90%]" />
                            <span className="w-3 bg-[#ec4899] rounded-t h-[50%]" />
                          </div>
                        </div>

                        <div
                          className={`p-3 rounded-lg border flex flex-col justify-between transition-colors ${
                            themePreviewMode === 'light'
                              ? 'bg-white border-[#e2e5ec]'
                              : 'bg-[#111114] border-[#26262b]'
                          }`}
                        >
                          <div
                            className={`text-[11px] ${
                              themePreviewMode === 'light' ? 'text-[#5f6472]' : 'text-[#71717a]'
                            }`}
                          >
                            Widgets gauge
                          </div>
                          <div className="flex items-center justify-center my-auto py-2 sm:py-0">
                            <div
                              className={`w-12 h-12 rounded-full border-4 border-[#3b82f6] border-t-transparent flex items-center justify-center text-[11px] font-bold ${
                                themePreviewMode === 'light' ? 'text-[#17191c]' : 'text-white'
                              }`}
                            >
                              75%
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 6. DATA SOURCE TAB */}
            {activeTab === 'data-source' && (
              <div className="space-y-6 animate-in fade-in duration-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {DATA_SOURCES.map((ds) => (
                    <div
                      key={ds.id}
                      className="p-3.5 bg-[var(--app-card)] hover:bg-[var(--app-card-hover)] border border-[var(--edge-card)] rounded-xl flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[var(--app-input)] border border-[var(--edge-reasoning)] flex items-center justify-center text-lg shrink-0">
                          {ds.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[var(--fg-primary)] truncate">{ds.name}</div>
                          <div className="text-[11px] text-[var(--fg-subtle)] truncate">{ds.provider}</div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[var(--fg-subtle)] shrink-0" />
                    </div>
                  ))}
                </div>

                <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[13px] font-medium text-[var(--fg-primary)]">Using Cube or dbt Cloud?</div>
                    <div className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5 max-w-[420px]">
                      Connect Steep to Cube or dbt Cloud to use your semantic model with metrics and query engine.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('integrations')}
                    className="min-h-[40px] sm:min-h-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--app-btn-subtle)] hover:bg-[var(--app-btn-subtle-hover)] text-[12px] text-[var(--fg-primary)] transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
                  >
                    <Workflow className="w-3.5 h-3.5 text-[var(--fg-icon)]" />
                    <span>Integrations</span>
                  </button>
                </div>
              </div>
            )}

            {/* 7. INTEGRATIONS TAB */}
            {activeTab === 'integrations' && (
              <div className="space-y-4 animate-in fade-in duration-100">
                <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[var(--app-input)] border border-[var(--edge-reasoning)] flex items-center justify-center text-base shrink-0">
                        💬
                      </div>
                      <div>
                        <div className="text-[13px] font-medium text-[var(--fg-primary)] flex flex-wrap items-center gap-2">
                          <span>Slack</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg-subtle)]" />
                          <span className="text-[11px] text-[var(--fg-subtle)] font-normal">Not connected</span>
                        </div>
                        <div className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5">
                          Connect Steep to Slack to enable report subscriptions and incident alerts.
                        </div>
                      </div>
                    </div>
                    <button type="button" className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:bg-[var(--action-primary-hover)] transition-all cursor-pointer shrink-0 self-start sm:self-auto">
                      Connect
                    </button>
                  </div>
                </div>

                <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[var(--app-input)] border border-[var(--edge-reasoning)] flex items-center justify-center text-base shrink-0">
                        🐙
                      </div>
                      <div>
                        <div className="text-[13px] font-medium text-[var(--fg-primary)] flex flex-wrap items-center gap-2">
                          <span>GitHub</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg-subtle)]" />
                          <span className="text-[11px] text-[var(--fg-subtle)] font-normal">Not connected</span>
                        </div>
                        <div className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5">
                          Connect Steep to a GitHub repository to define your semantic model in code.
                        </div>
                      </div>
                    </div>
                    <button type="button" className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-full bg-[var(--app-chip)] text-[var(--fg-subtle)] text-[12px] font-medium cursor-not-allowed shrink-0 self-start sm:self-auto">
                      Connect
                    </button>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--status-info-bg)] border border-[var(--status-info-border)] text-[11px] text-[var(--status-info-fg)] flex items-center gap-2">
                    <span>ℹ️ GitHub cannot be connected to a workspace in demo mode.</span>
                  </div>
                </div>

                <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[var(--app-input)] border border-[var(--edge-reasoning)] flex items-center justify-center text-base shrink-0">
                        🔶
                      </div>
                      <div>
                        <div className="text-[13px] font-medium text-[var(--fg-primary)] flex flex-wrap items-center gap-2">
                          <span>dbt Cloud</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--fg-subtle)]" />
                          <span className="text-[11px] text-[var(--fg-subtle)] font-normal">Not connected</span>
                        </div>
                        <div className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5">
                          Connect Steep to dbt Cloud to use semantic metrics with query engine from dbt.
                        </div>
                      </div>
                    </div>
                    <button type="button" className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:bg-[var(--action-primary-hover)] transition-all cursor-pointer shrink-0 self-start sm:self-auto">
                      Connect
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 8. API KEYS TAB */}
            {activeTab === 'api' && (
              <div className="space-y-5 animate-in fade-in duration-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-[16px] font-medium text-[var(--fg-primary)]">API Keys</h3>
                    <p className="text-[12px] text-[var(--fg-muted)] mt-0.5">
                      Generate keys for external ingestion and query engines.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsApiKeyModalOpen(true)}
                    className="min-h-[44px] sm:min-h-0 flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:bg-[var(--action-primary-hover)] transition-all cursor-pointer shadow-sm shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create API key</span>
                  </button>
                </div>

                {/* Mobile (<768px): Stacked API Key Card */}
                <div className="md:hidden rounded-xl border border-[var(--edge-card)] bg-[var(--app-table)] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[13px] text-[var(--fg-primary)] flex items-center gap-2">
                      <Key className="w-3.5 h-3.5 text-[var(--fg-icon)]" />
                      <span>Production Sync Key</span>
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]">
                      Active
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11.5px] text-[var(--fg-icon)] pt-1 border-t border-[var(--edge-table-row)]">
                    <span>Created: Nov 24, 2026</span>
                    <span>Expires: Never</span>
                  </div>
                </div>

                {/* Desktop & Tablet (>=768px): API Keys Table */}
                <div className="hidden md:block rounded-xl border border-[var(--edge-card)] overflow-hidden bg-[var(--app-table)]">
                  <table className="w-full text-left text-[12.5px]">
                    <thead>
                      <tr className="border-b border-[var(--edge-table-head)] text-[var(--fg-subtle)] text-[11.5px] font-normal">
                        <th className="py-2.5 px-4 font-normal">Label</th>
                        <th className="py-2.5 px-4 font-normal">Created</th>
                        <th className="py-2.5 px-4 font-normal">Expires</th>
                        <th className="py-2.5 px-4 font-normal">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--edge-table-row)]">
                      <tr className="hover:bg-[var(--app-table-hover)] transition-colors">
                        <td className="py-3 px-4 font-medium text-[var(--fg-primary)] flex items-center gap-2">
                          <Key className="w-3.5 h-3.5 text-[var(--fg-icon)]" />
                          <span>Production Sync Key</span>
                        </td>
                        <td className="py-3 px-4 text-[var(--fg-icon)]">Nov 24, 2026</td>
                        <td className="py-3 px-4 text-[var(--fg-icon)]">Never</td>
                        <td className="py-3 px-4">
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-fg)] border border-[var(--status-success-border)]">
                            Active
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 9. OAUTH CLIENTS TAB */}
            {activeTab === 'oauth-clients' && (
              <div className="space-y-5 animate-in fade-in duration-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-[16px] font-medium text-[var(--fg-primary)]">OAuth clients</h3>
                    <p className="text-[12px] text-[var(--fg-muted)] mt-0.5">
                      Create confidential OAuth clients to authenticate with client ID &amp; secret.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOAuthModalOpen(true)}
                    className="min-h-[44px] sm:min-h-0 flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:bg-[var(--action-primary-hover)] transition-all cursor-pointer shadow-sm shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create client</span>
                  </button>
                </div>

                <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Shield className="w-5 h-5 text-[var(--fg-icon)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[var(--fg-primary)]">Production integration client</div>
                      <div className="text-[11px] text-[var(--fg-subtle)] font-mono mt-0.5 truncate">
                        client_id: 88921a99b00 · Secret: ••••••••••••
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--app-chip)] text-[var(--fg-icon)] self-start sm:self-auto shrink-0">
                    Authorized
                  </span>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Sub-Modal: Create OAuth Client */}
      <SteepModal
        isOpen={isOAuthModalOpen}
        onClose={() => setIsOAuthModalOpen(false)}
        title="Create OAuth client"
        description="Create a confidential OAuth client to let a backend service authenticate to the Steep API or MCP server using a client ID and secret."
        primaryAction={{
          label: 'Create client',
          onClick: () => setIsOAuthModalOpen(false),
        }}
        cancelAction={{
          label: 'Cancel',
          onClick: () => setIsOAuthModalOpen(false),
        }}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[12px] text-[var(--fg-muted)] mb-1.5">Label</label>
            <input
              type="text"
              value={oauthLabel}
              onChange={(e) => setOAuthLabel(e.target.value)}
              placeholder="e.g. Production integration"
              className="w-full bg-[var(--app-input)] border border-[var(--edge-card)] focus:border-[#4f46e5] rounded-xl px-3.5 py-2 text-[16px] md:text-[13px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] outline-none select-text"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
            <span className="text-[12.5px] text-[var(--fg-body-soft)]">Token endpoint authentication</span>
            <SteepDropdown
              value={oauthAuthType}
              onChange={setOAuthAuthType}
              options={[
                { id: 'post', label: 'Client secret (POST body)' },
                { id: 'basic', label: 'Client secret (basic auth)' },
                { id: 'jwt', label: 'Private key JWT' },
              ]}
            />
          </div>

          <div>
            <label className="block text-[12px] text-[var(--fg-muted)] mb-1.5">Redirect URI</label>
            <input
              type="text"
              value={oauthRedirectUri}
              onChange={(e) => setOauthRedirectUri(e.target.value)}
              className="w-full bg-[var(--app-input)] border border-[var(--edge-card)] focus:border-[#4f46e5] rounded-xl px-3.5 py-2 text-[16px] md:text-[13px] text-[var(--fg-primary)] outline-none select-text"
            />
            <button
              type="button"
              className="mt-2 text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add redirect URI</span>
            </button>
          </div>

          <div className="pt-2 border-t border-[var(--edge-card-inner)] flex items-center justify-between gap-3">
            <div>
              <div className="text-[13px] font-medium text-[var(--fg-primary)]">Restrict scopes</div>
              <div className="text-[11.5px] text-[var(--fg-subtle)] mt-0.5 max-w-[340px]">
                Leave off to let client request any scope per authorization.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRestrictScopes((prev) => !prev)}
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                restrictScopes ? 'bg-[#3b82f6]' : 'bg-[var(--app-switch-off)]'
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                  restrictScopes ? 'left-6' : 'left-1'
                }`}
              />
            </button>
          </div>
        </div>
      </SteepModal>

      {/* Sub-Modal: API Key & Scopes */}
      <SteepModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        title="API key"
        description="Keys allow services to query metric definitions, run queries against the semantic engine, and control models."
        primaryAction={{
          label: 'Generate key',
          onClick: () => setIsApiKeyModalOpen(false),
        }}
        cancelAction={{
          label: 'Cancel',
          onClick: () => setIsApiKeyModalOpen(false),
        }}
        maxWidthClass="max-w-[580px]"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[12px] text-[var(--fg-muted)] mb-1.5">Label</label>
            <input
              type="text"
              value={apiKeyLabel}
              onChange={(e) => setApiKeyLabel(e.target.value)}
              placeholder="e.g. Production sync key"
              className="w-full bg-[var(--app-input)] border border-[var(--edge-card)] focus:border-[#4f46e5] rounded-xl px-3.5 py-2 text-[16px] md:text-[13px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] outline-none select-text"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
            <span className="text-[12.5px] text-[var(--fg-body-soft)]">Expires</span>
            <SteepDropdown
              value={apiKeyExpires}
              onChange={setApiKeyExpires}
              options={[
                { id: 'never', label: 'never' },
                { id: '30d', label: 'in 30 days' },
                { id: '90d', label: 'in 90 days' },
                { id: '1y', label: 'in 1 year' },
              ]}
            />
          </div>

          <div className="pt-2 border-t border-[var(--edge-card-inner)]">
            <div className="text-[12.5px] font-medium text-[var(--fg-primary)] mb-2.5">Scopes</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12px]">
              <div>
                <div className="text-[var(--fg-subtle)] font-medium mb-1.5">Read</div>
                <div className="space-y-1.5 text-[var(--fg-body-soft)]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded border-[var(--edge-card)]" />
                    <span>Read metrics</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded border-[var(--edge-card)]" />
                    <span>Read entities</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded border-[var(--edge-card)]" />
                    <span>Read modules</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded border-[var(--edge-card)]" />
                    <span>Read teams</span>
                  </label>
                </div>
              </div>

              <div>
                <div className="text-[var(--fg-subtle)] font-medium mb-1.5">Query &amp; Write</div>
                <div className="space-y-1.5 text-[var(--fg-body-soft)]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded border-[var(--edge-card)]" />
                    <span>Query entity data</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" defaultChecked className="rounded border-[var(--edge-card)]" />
                    <span>Query target data</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" className="rounded border-[var(--edge-card)]" />
                    <span>Manage teams</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" className="rounded border-[var(--edge-card)]" />
                    <span>Trigger semantic sync</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </SteepModal>

      {/* Sub-Modal: Invite Members */}
      <SteepModal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Invite members"
        description="Add teammates to your workspace. They will receive an email invitation to join."
        primaryAction={{
          label: 'Send invitation',
          onClick: () => {
            setIsInviteModalOpen(false);
            setInviteEmail('');
          },
          disabled: !inviteEmail.trim(),
        }}
        cancelAction={{
          label: 'Cancel',
          onClick: () => setIsInviteModalOpen(false),
        }}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[12px] text-[var(--fg-muted)] mb-1.5">Email address</label>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@company.com"
              autoFocus
              className="w-full bg-[var(--app-input)] border border-[var(--edge-card)] focus:border-[#4f46e5] rounded-xl px-3.5 py-2 text-[16px] md:text-[13px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] outline-none select-text"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
            <span className="text-[12.5px] text-[var(--fg-body-soft)]">Role</span>
            <SteepDropdown
              value={inviteRole}
              onChange={setInviteRole}
              options={[
                { id: 'Admin', label: 'Admin (Full workspace control)' },
                { id: 'Member', label: 'Member (Can edit metrics & chats)' },
                { id: 'Viewer', label: 'Viewer (Read-only access)' },
              ]}
            />
          </div>
        </div>
      </SteepModal>
    </div>
  );
};
