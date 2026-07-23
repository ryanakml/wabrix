import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileCode2,
  PanelLeft,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Webhook,
  X,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { ResponsiveSheet } from '../components/common/ResponsiveSheet';
import SpinnerBars from '../components/common/SpinnerBars';
import { useViewport } from '../hooks/useViewport';
import { ConnectWabaWizardModal } from './ConnectWabaWizardModal';
import type {
  GatewayIntegrationSummary,
  GatewayLifecycleEventItem,
  GatewayLiveBridge,
  GatewayTemplateItem,
  GatewayTemplateSyncLogItem,
} from './gatewayTypes';

export interface GatewayPageProps {
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  onOpenMobileNav?: () => void;
  workspaceInitial?: string;
  workspaceName?: string;
  onOpenWorkspace?: () => void;
  onOpenSearch?: () => void;
  liveBridge?: GatewayLiveBridge;
}

type GatewayTab = 'setup' | 'templates' | 'activity';

const DEMO_INTEGRATION: GatewayIntegrationSummary = {
  enabled: true,
  connectionStatus: 'configured',
  webhookStatus: 'receiving',
  approvalStatus: 'approved',
  phoneVerificationStatus: 'verified',
  phoneNumberId: '1029662463560881',
  businessAccountId: '2215594839179646',
  hasAccessToken: true,
  hasAppSecret: true,
  hasVerifyToken: true,
  lastWebhookEventAt: Date.now() - 4 * 60 * 1000,
  lastTemplateSyncAt: Date.now() - 18 * 60 * 1000,
  lastTemplateSyncError: null,
  callbackUrl: 'https://ingress.wabrix.app/webhooks/whatsapp',
};

const DEMO_TEMPLATES: GatewayTemplateItem[] = [
  {
    id: 'demo-tpl-1',
    name: 'order_confirmation_v1',
    category: 'UTILITY',
    language: 'en_US',
    status: 'approved',
    body: 'Hi {{1}}, your order {{2}} is confirmed and being prepared for dispatch.',
    rejectionReason: null,
  },
  {
    id: 'demo-tpl-2',
    name: 'shipping_update_id',
    category: 'UTILITY',
    language: 'id',
    status: 'approved',
    body: 'Halo Kak {{1}}, pesanan {{2}} sudah dikirim via {{3}} dengan resi {{4}}.',
    rejectionReason: null,
  },
  {
    id: 'demo-tpl-3',
    name: 'reseller_restock_alert',
    category: 'MARKETING',
    language: 'id',
    status: 'pending',
    body: 'Stok paket bundling reseller sudah ready kembali hari ini. Balas PESAN untuk order.',
    rejectionReason: null,
  },
  {
    id: 'demo-tpl-4',
    name: 'promo_flash_sale',
    category: 'MARKETING',
    language: 'en_US',
    status: 'rejected',
    body: 'URGENT! Claim your 80% discount before midnight today!!!',
    rejectionReason: 'Promotional formatting violated Meta spam/urgency guidelines.',
  },
];

const DEMO_SYNC_LOGS: GatewayTemplateSyncLogItem[] = [
  {
    id: 'demo-sync-1',
    status: 'success',
    action: 'sync_templates',
    lastError: null,
    createdAt: Date.now() - 18 * 60 * 1000,
  },
];

const DEMO_LIFECYCLE_EVENTS: GatewayLifecycleEventItem[] = [
  {
    id: 'demo-life-1',
    eventType: 'webhook_verified',
    status: 'ok',
    details: 'Meta webhook challenge verified on ingress endpoint.',
    createdAt: Date.now() - 42 * 60 * 1000,
  },
  {
    id: 'demo-life-2',
    eventType: 'credentials_saved',
    status: 'ok',
    details: 'WABA ID & Phone Number ID updated.',
    createdAt: Date.now() - 45 * 60 * 1000,
  },
];

const BLOCKER_LABELS: Record<string, string> = {
  missing_phone_number_id: 'Phone Number ID is missing.',
  missing_business_account_id: 'WhatsApp Business Account (WABA) ID is missing.',
  missing_access_token: 'Permanent System User Access Token has not been saved.',
  missing_app_secret: 'Meta App Secret (HMAC-SHA256) has not been saved.',
  missing_verify_token: 'Webhook Verify Token has not been configured.',
  webhook_pending:
    'Webhook is still pending. Copy Callback URL & Verify Token into Meta App → WhatsApp → Configuration and click Verify and Save.',
  phone_verification_pending: 'Phone number verification with Meta is still pending.',
  phone_verification_failed: 'Phone number verification failed. Re-check your Phone Number ID and token.',
  integration_disabled: 'WhatsApp Gateway is currently disabled for this workspace.',
  configure_integration: 'Enter your WABA ID, Phone Number ID, and Permanent Token below to connect.',
};

function formatRelativeTime(ts: number | null | undefined): string {
  if (!ts) return 'Never';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString();
}

function formatBlocker(code: string): string {
  return BLOCKER_LABELS[code] || code.replace(/_/g, ' ');
}

export const GatewayPage: React.FC<GatewayPageProps> = ({
  onToggleSidebar,
  isSidebarOpen = true,
  onOpenMobileNav,
  workspaceInitial = 'W',
  workspaceName = 'Workspace',
  onOpenWorkspace,
  onOpenSearch,
  liveBridge,
}) => {
  const { isMobile, isDesktop } = useViewport();
  const isLive = Boolean(liveBridge);
  const [demoConnected, setDemoConnected] = useState(true);
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<GatewayTab>('setup');
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [isMobileInspectorOpen, setIsMobileInspectorOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Inline setup form state (hydrated from live integration)
  const [wabaId, setWabaId] = useState('');
  const [phoneId, setPhoneId] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [appSecret, setAppSecret] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [showSecrets, setShowSecrets] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const integration: GatewayIntegrationSummary | null = isLive
    ? liveBridge?.integration ?? null
    : demoConnected
      ? DEMO_INTEGRATION
      : null;

  const hasConnectedCredentials = Boolean(
    integration &&
      (integration.businessAccountId.trim() ||
        integration.phoneNumberId.trim() ||
        integration.connectionStatus !== 'not_connected'),
  );

  useEffect(() => {
    if (!integration) return;
    setWabaId(integration.businessAccountId);
    setPhoneId(integration.phoneNumberId);
    setEnabled(integration.enabled);
  }, [integration]);

  const templates: GatewayTemplateItem[] = useMemo(
    () => (isLive ? liveBridge?.templates ?? [] : DEMO_TEMPLATES),
    [isLive, liveBridge?.templates],
  );

  const blockers: string[] = isLive ? liveBridge?.blockers ?? [] : [];
  const botConfigured = isLive ? Boolean(liveBridge?.botConfigured) : true;
  const linkedBotName = isLive ? liveBridge?.linkedBotName ?? null : 'Storefront Assistant';
  const canManage = isLive ? Boolean(liveBridge?.canManage) : true;

  const activityItems = useMemo(() => {
    const syncLogs: GatewayTemplateSyncLogItem[] = isLive
      ? liveBridge?.templateSyncLogs ?? []
      : DEMO_SYNC_LOGS;
    const lifeEvents: GatewayLifecycleEventItem[] = isLive
      ? liveBridge?.lifecycleEvents ?? []
      : DEMO_LIFECYCLE_EVENTS;

    const combined = [
      ...lifeEvents.map((ev) => ({
        id: `life-${ev.id}`,
        title: ev.eventType.replace(/_/g, ' '),
        status: ev.status,
        detail: ev.details,
        createdAt: ev.createdAt,
      })),
      ...syncLogs.map((log) => ({
        id: `sync-${log.id}`,
        title: log.action.replace(/_/g, ' '),
        status: log.status,
        detail: log.lastError,
        createdAt: log.createdAt,
      })),
    ];
    combined.sort((a, b) => b.createdAt - a.createdAt);
    return combined;
  }, [isLive, liveBridge?.lifecycleEvents, liveBridge?.templateSyncLogs]);

  const filteredTemplates = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q),
    );
  }, [templates, searchFilter]);

  const selectedTemplate =
    filteredTemplates.find((t) => t.id === selectedTemplateId) ||
    filteredTemplates[0] ||
    null;

  const isDirty = Boolean(
    wabaId.trim() !== (integration?.businessAccountId ?? '') ||
      phoneId.trim() !== (integration?.phoneNumberId ?? '') ||
      enabled !== (integration?.enabled ?? true) ||
      accessToken.trim() ||
      appSecret.trim() ||
      verifyToken.trim(),
  );

  const handleCopy = (value: string, key: string) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1600);
  };

  const handleVerifyConnection = async () => {
    if (!isLive || !liveBridge) {
      setIsRefreshing(true);
      setTimeout(() => setIsRefreshing(false), 600);
      return;
    }
    setIsRefreshing(true);
    try {
      await liveBridge.onRefreshLifecycle();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSyncTemplates = async () => {
    if (!isLive || !liveBridge) {
      setIsRefreshing(true);
      setTimeout(() => setIsRefreshing(false), 600);
      return;
    }
    setIsRefreshing(true);
    try {
      await liveBridge.onSyncTemplates();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSave = async () => {
    if (!isLive || !liveBridge) {
      setSaveNotice('Saved');
      setTimeout(() => setSaveNotice(null), 1800);
      return;
    }
    const cleanWaba = wabaId.trim();
    const cleanPhone = phoneId.trim();
    if (!cleanWaba || !cleanPhone) {
      setFormError('WABA ID and Phone Number ID are required.');
      return;
    }
    setFormError(null);
    setSaveNotice(null);
    try {
      await liveBridge.onSaveIntegration({
        businessAccountId: cleanWaba,
        phoneNumberId: cleanPhone,
        accessToken: accessToken.trim() || undefined,
        appSecret: appSecret.trim() || undefined,
        verifyToken: verifyToken.trim() || undefined,
        enabled,
      });
      await liveBridge.onRefreshLifecycle();
      setAccessToken('');
      setAppSecret('');
      setVerifyToken('');
      setSaveNotice('Saved & verified');
      setTimeout(() => setSaveNotice(null), 2200);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save WABA settings.');
    }
  };

  const renderDotStatus = (label: string, tone: 'ok' | 'warn' | 'err') => {
    const dot =
      tone === 'ok'
        ? 'bg-[var(--badge-ok-dot)]'
        : tone === 'warn'
          ? 'bg-[var(--badge-warn-dot)]'
          : 'bg-[var(--badge-err-dot)]';
    const text =
      tone === 'ok'
        ? 'text-[var(--badge-ok-fg)]'
        : tone === 'warn'
          ? 'text-[var(--badge-warn-fg)]'
          : 'text-[var(--badge-err-fg)]';
    return (
      <span className={`inline-flex items-center gap-1.5 text-[12px] ${text}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
        {label}
      </span>
    );
  };

  const callbackUrl = integration?.callbackUrl ?? DEMO_INTEGRATION.callbackUrl;

  const connectionTone: 'ok' | 'warn' | 'err' =
    !integration || integration.connectionStatus === 'not_connected'
      ? 'warn'
      : !integration.enabled || integration.connectionStatus === 'disabled'
        ? 'err'
        : 'ok';

  const connectionSummary =
    !integration || integration.connectionStatus === 'not_connected'
      ? 'Not connected yet'
      : !integration.enabled || integration.connectionStatus === 'disabled'
        ? 'Gateway disabled'
        : integration.webhookStatus === 'receiving'
          ? 'Connected & receiving events'
          : integration.webhookStatus === 'verified'
            ? 'Connected & webhook verified'
            : 'Credentials saved · webhook pending';

  const headerActions = !hasConnectedCredentials ? (
    !isLive ? (
      <button
        type="button"
        onClick={() => setDemoConnected(true)}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
        title="Load live demo state"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
        <span>Live demo state</span>
      </button>
    ) : null
  ) : (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={activeTab === 'templates' ? handleSyncTemplates : handleVerifyConnection}
        disabled={isRefreshing || Boolean(liveBridge?.syncing)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 md:py-1 rounded-md text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] disabled:opacity-50 transition-colors cursor-pointer"
      >
        <RefreshCw
          className={`w-3.5 h-3.5 ${isRefreshing || liveBridge?.syncing ? 'animate-spin' : ''}`}
        />
        <span className="hidden sm:inline">
          {activeTab === 'templates' ? 'Sync templates' : 'Verify connection'}
        </span>
      </button>

      {canManage && (
        <button
          type="button"
          onClick={() => setIsWizardOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 md:py-1 rounded-md text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Setup wizard</span>
        </button>
      )}

      {!isLive && (
        <button
          type="button"
          onClick={() => setDemoConnected(false)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
          title="Switch back to pristine empty state"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Empty state</span>
        </button>
      )}

      {activeTab === 'setup' && canManage && (
        <button
          type="button"
          onClick={handleSave}
          disabled={Boolean(liveBridge?.saving) || (!isDirty && !saveNotice)}
          className={`px-3.5 py-1.5 md:py-1 rounded-full text-[12px] font-medium transition-all cursor-pointer ${
            isDirty
              ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:opacity-90'
              : 'bg-[var(--app-btn-muted)] text-[var(--fg-muted)]'
          } disabled:opacity-50`}
        >
          {liveBridge?.saving ? 'Saving...' : saveNotice || 'Save changes'}
        </button>
      )}
    </div>
  );

  const templateInspectorBody = (
    <div className="w-full h-full flex flex-col overflow-y-auto scrollbar-thin">
      <div className="h-[48px] px-4 border-b border-[var(--edge-hairline)] flex items-center justify-between gap-2 shrink-0">
        <span className="text-[12.5px] font-medium text-[var(--fg-primary)]">
          Template Details
        </span>
        {!isDesktop && (
          <button
            type="button"
            onClick={() => setIsMobileInspectorOpen(false)}
            aria-label="Close template details"
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-lg flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {selectedTemplate ? (
        <div className="p-5 space-y-5 text-[13px]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-mono font-medium text-[var(--fg-primary)] break-all">
                {selectedTemplate.name}
              </h3>
              {renderDotStatus(
                selectedTemplate.status.toUpperCase(),
                selectedTemplate.status === 'approved'
                  ? 'ok'
                  : selectedTemplate.status === 'pending'
                    ? 'warn'
                    : 'err',
              )}
            </div>
            <div className="text-[12px] text-[var(--fg-muted)]">
              {selectedTemplate.category} · {selectedTemplate.language}
            </div>
          </div>

          <div className="border-t border-[var(--edge-row-div)] pt-4 space-y-2">
            <div className="text-[11.5px] font-medium text-[var(--fg-editorial-muted)]">
              Message body
            </div>
            <div className="text-[12.5px] text-[var(--fg-editorial)] leading-relaxed bg-[var(--app-sheet)] border border-[var(--edge-sheet)] rounded-xl p-3.5 select-text whitespace-pre-wrap">
              {selectedTemplate.body}
            </div>
          </div>

          {selectedTemplate.rejectionReason &&
            selectedTemplate.rejectionReason.trim().toUpperCase() !== 'NONE' && (
              <div className="rounded-xl bg-[var(--badge-err-bg)] border border-[var(--badge-err-border)] p-3.5 flex items-start gap-2.5 text-[12px] text-[var(--badge-err-body)]">
                <AlertTriangle className="w-4 h-4 text-[var(--badge-err-dot)] shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-[var(--badge-err-heading)]">
                    Meta Rejection Reason
                  </div>
                  <p className="mt-0.5 leading-relaxed">{selectedTemplate.rejectionReason}</p>
                </div>
              </div>
            )}

          {isLive && canManage && liveBridge && (
            <button
              type="button"
              onClick={() => liveBridge.onArchiveTemplate(selectedTemplate.id)}
              className="inline-flex items-center gap-1.5 text-[12px] text-[var(--fg-muted)] hover:text-[var(--badge-err-fg)] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Archive template</span>
            </button>
          )}
        </div>
      ) : (
        <div className="p-5 text-[12.5px] text-[var(--fg-muted)]">
          Select a template to inspect its body and status.
        </div>
      )}
    </div>
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent text-[var(--fg-primary)] relative overflow-hidden select-none">
      {/* Header matching BotStudioPage */}
      {!isDesktop ? (
        <PageHeader
          title="WABA Gateway"
          icon={<Webhook className="w-4 h-4 text-[var(--fg-icon-alt)] hidden sm:block" />}
          onOpenMobileNav={onOpenMobileNav}
          workspaceInitial={workspaceInitial}
          workspaceName={workspaceName}
          onOpenWorkspace={onOpenWorkspace}
          onOpenSearch={onOpenSearch}
          actions={headerActions}
        />
      ) : (
        <header className="h-[52px] px-6 flex items-center justify-between shrink-0 z-10 border-b border-[var(--edge-hairline)]">
          <div className="flex items-center gap-2.5">
            {!isSidebarOpen && onToggleSidebar && (
              <button
                type="button"
                onClick={onToggleSidebar}
                className="p-1.5 -ml-2 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer"
                title="Open sidebar (Cmd+B)"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            )}
            <Webhook className="w-4 h-4 text-[var(--fg-icon-alt)]" />
            <h1 className="text-[14px] font-medium text-[var(--fg-primary-95)] tracking-tight">
              WABA Gateway
            </h1>
          </div>
          {headerActions}
        </header>
      )}

      {isLive && liveBridge?.loading ? (
        <div className="flex-1 flex items-center justify-center">
          <SpinnerBars />
        </div>
      ) : !hasConnectedCredentials ? (
        <div className="flex-1 flex flex-col items-center justify-center px-5 sm:px-6 text-center pb-20 md:pb-0">
          <div className="w-[96px] h-[96px] sm:w-[110px] sm:h-[110px] mb-3 flex items-center justify-center pointer-events-none opacity-90">
            <img
              src="/assets/steep/ill-targets-Crr4qUgI.png"
              alt="WABA Gateway"
              className="w-full h-full object-contain"
            />
          </div>

          <h2 className="font-serif text-[24px] sm:text-[28px] text-[var(--fg-primary)] font-normal mb-2">
            WABA Gateway
          </h2>

          <p className="text-[var(--fg-muted)] text-[13.5px] sm:text-[14px] leading-relaxed max-w-[380px] mb-6">
            Connect your Meta WhatsApp Business Account via Cloud API credentials and monitor webhook readiness.
          </p>

          <button
            type="button"
            data-touch-target="primary"
            onClick={() => setIsWizardOpen(true)}
            className="min-h-[44px] md:min-h-0 px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[13px] font-medium hover:opacity-90 transition-all cursor-pointer"
          >
            Connect WhatsApp API
          </button>
        </div>
      ) : (
        <>
          {/* Quiet underline sub-nav matching KnowledgePage / Inbox */}
          <div className="px-4 sm:px-6 border-b border-[var(--edge-hairline)] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-6 text-[12.5px] overflow-x-auto scrollbar-none">
              {(
                [
                  { id: 'setup', label: 'Setup & Health' },
                  { id: 'templates', label: `Templates (${templates.length})` },
                  { id: 'activity', label: `Activity (${activityItems.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2.5 border-b-2 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'border-[var(--fg-primary)] text-[var(--fg-primary)]'
                      : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'templates' && (
              <div className="relative hidden sm:block">
                <Search className="w-3.5 h-3.5 text-[var(--fg-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Search templates..."
                  className="h-7 pl-8 pr-2.5 rounded-lg bg-[var(--app-input-alt)] border border-[var(--edge-card)] text-[12px] text-[var(--fg-primary)] placeholder-[var(--fg-subtle)] outline-none w-[180px] focus:w-[220px] transition-all select-text"
                />
              </div>
            )}
          </div>

          {/* TAB 1: SETUP & HEALTH (Left editorial config + Right Connection Status card) */}
          {activeTab === 'setup' && (
            <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden min-h-0">
              {/* Left Column: Webhook & Meta Cloud API Credentials */}
              <div className="flex-1 min-w-0 lg:overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-4 sm:px-8 lg:px-10 py-6 lg:py-8">
                <div className="max-w-[640px] mx-auto space-y-7 pb-6 lg:pb-10">
                  {(formError || liveBridge?.error) && (
                    <div className="rounded-xl bg-[var(--badge-err-bg)] border border-[var(--badge-err-border)] px-4 py-3 text-[12.5px] text-[var(--badge-err-body)] flex items-center gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-[var(--badge-err-dot)] shrink-0" />
                      <span>{formError || liveBridge?.error}</span>
                    </div>
                  )}

                  {/* 1. Webhook Configuration */}
                  <section className="space-y-3.5">
                  <div>
                    <h2 className="text-[15px] font-medium text-[var(--fg-editorial)]">
                      Webhook endpoint
                    </h2>
                    <p className="text-[12.5px] text-[var(--fg-editorial-muted)] mt-0.5">
                      Paste into Meta App → WhatsApp → Configuration and subscribe to{' '}
                      <code className="font-mono text-[11.5px]">messages</code>.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-[12px] text-[var(--fg-editorial-muted)]">
                        Callback URL
                      </label>
                      <div className="flex items-center gap-2 rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] px-3.5 py-2.5">
                        <span className="flex-1 font-mono text-[12.5px] text-[var(--fg-editorial)] truncate select-text">
                          {callbackUrl}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(callbackUrl, 'callback-url')}
                          className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer shrink-0"
                          title="Copy Callback URL"
                        >
                          {copiedField === 'callback-url' ? (
                            <Check className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[12px] text-[var(--fg-editorial-muted)]">
                        Verify Token
                      </label>
                      <div className="flex items-center gap-2 rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] focus-within:border-[var(--edge-strong)] px-3.5 py-2">
                        <input
                          type="text"
                          value={verifyToken}
                          onChange={(e) => setVerifyToken(e.target.value)}
                          disabled={!canManage}
                          placeholder={
                            integration?.hasVerifyToken
                              ? 'Configured (enter new token to rotate)'
                              : 'Enter or generate a verify token'
                          }
                          className="flex-1 min-w-0 bg-transparent font-mono text-[16px] md:text-[12.5px] text-[var(--fg-editorial)] placeholder-[var(--fg-placeholder)] focus:outline-none select-text"
                        />
                        {canManage && (
                          <button
                            type="button"
                            onClick={() =>
                              setVerifyToken(
                                `wabrix_verify_${Math.random().toString(36).slice(2, 10)}`,
                              )
                            }
                            className="text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] px-2 py-0.5 rounded-md border border-[var(--edge-sheet)] cursor-pointer shrink-0"
                          >
                            Generate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (verifyToken) handleCopy(verifyToken, 'verify-token');
                          }}
                          className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer shrink-0"
                          title="Copy Verify Token"
                        >
                          {copiedField === 'verify-token' ? (
                            <Check className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                <div className="border-t border-[var(--edge-row-div)]" />

                {/* 3. Meta Cloud API Credentials */}
                <section className="space-y-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <h2 className="text-[15px] font-medium text-[var(--fg-editorial)]">
                        Meta Cloud API credentials
                      </h2>
                      <p className="text-[12.5px] text-[var(--fg-editorial-muted)] mt-0.5">
                        Tokens and App Secrets are encrypted at rest in Convex.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSecrets((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer shrink-0"
                    >
                      {showSecrets ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      <span>{showSecrets ? 'Hide secrets' : 'Show secrets'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="text-[12px] text-[var(--fg-editorial-muted)]">WABA ID</label>
                      <input
                        type="text"
                        value={wabaId}
                        onChange={(e) => setWabaId(e.target.value)}
                        disabled={!canManage}
                        placeholder="2215594839179646"
                        className="w-full rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3.5 py-2.5 text-[16px] md:text-[13px] font-mono text-[var(--fg-editorial)] placeholder-[var(--fg-placeholder)] focus:outline-none select-text transition-colors"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[12px] text-[var(--fg-editorial-muted)]">
                        Phone Number ID
                      </label>
                      <input
                        type="text"
                        value={phoneId}
                        onChange={(e) => setPhoneId(e.target.value)}
                        disabled={!canManage}
                        placeholder="1029662463560881"
                        className="w-full rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3.5 py-2.5 text-[16px] md:text-[13px] font-mono text-[var(--fg-editorial)] placeholder-[var(--fg-placeholder)] focus:outline-none select-text transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[12px] text-[var(--fg-editorial-muted)]">
                      System User Permanent Access Token
                    </label>
                    <input
                      type={showSecrets ? 'text' : 'password'}
                      value={accessToken}
                      onChange={(e) => setAccessToken(e.target.value)}
                      disabled={!canManage}
                      placeholder={
                        integration?.hasAccessToken ? 'Saved (enter to replace)' : 'EAAG...'
                      }
                      className="w-full rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3.5 py-2.5 text-[16px] md:text-[13px] font-mono text-[var(--fg-editorial)] placeholder-[var(--fg-placeholder)] focus:outline-none select-text transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[12px] text-[var(--fg-editorial-muted)]">
                      Meta App Secret (HMAC-SHA256)
                    </label>
                    <input
                      type={showSecrets ? 'text' : 'password'}
                      value={appSecret}
                      onChange={(e) => setAppSecret(e.target.value)}
                      disabled={!canManage}
                      placeholder={
                        integration?.hasAppSecret
                          ? 'Saved (enter to replace)'
                          : '32-char Meta App Secret'
                      }
                      className="w-full rounded-xl bg-[var(--app-sheet)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3.5 py-2.5 text-[16px] md:text-[13px] font-mono text-[var(--fg-editorial)] placeholder-[var(--fg-placeholder)] focus:outline-none select-text transition-colors"
                    />
                  </div>

                  {/* Runtime toggle pill matching Bot Studio Guardrails pills */}
                  {canManage && (
                    <div className="pt-1 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setEnabled((v) => !v)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[12px] border transition-colors cursor-pointer ${
                          enabled
                            ? 'bg-[var(--badge-ok-bg)] border-[var(--badge-ok-border)] text-[var(--badge-ok-fg)]'
                            : 'bg-[var(--app-sheet)] border-[var(--edge-sheet)] text-[var(--fg-muted)]'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Gateway {enabled ? 'Enabled' : 'Disabled'}</span>
                      </button>

                      {integration?.lastTemplateSyncAt && (
                        <span className="text-[11.5px] text-[var(--fg-muted)]">
                          Last template sync {formatRelativeTime(integration.lastTemplateSyncAt)}
                        </span>
                      )}
                    </div>
                  )}
                </section>
                </div>
              </div>

              {/* Right Column: Connection Status Card (consistent with Bot Studio right card) */}
              <aside
                className={`w-full lg:w-[350px] xl:w-[380px] shrink-0 px-4 sm:px-8 lg:py-4 lg:pr-4 lg:pl-1 flex flex-col lg:overflow-hidden ${
                  isMobile ? 'pb-24' : 'pb-8 lg:pb-4'
                }`}
              >
                <div className="flex-1 rounded-2xl bg-[var(--app-stage)] border border-[var(--edge-bot-card)] flex flex-col overflow-hidden min-h-0">
                  <div className="px-5 py-4 border-b border-[var(--edge-hairline)] flex items-center justify-between gap-2 shrink-0">
                    <div>
                      <h2 className="text-[13.5px] font-medium text-[var(--fg-primary)]">
                        Connection status
                      </h2>
                      <div className="mt-1">{renderDotStatus(connectionSummary, connectionTone)}</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleVerifyConnection}
                      disabled={isRefreshing || Boolean(liveBridge?.syncing)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--fg-icon-alt)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-row-selected)] disabled:opacity-50 transition-colors cursor-pointer"
                      title="Verify connection"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          isRefreshing || liveBridge?.syncing ? 'animate-spin' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-5">
                    {blockers.length > 0 && (
                      <div className="rounded-xl bg-[var(--badge-warn-bg)] border border-[var(--badge-warn-border)] px-3.5 py-3 space-y-1.5 text-[12px]">
                        {blockers.map((b) => (
                          <div key={b} className="flex items-start gap-2 text-[var(--fg-secondary)]">
                            <AlertTriangle className="w-3.5 h-3.5 text-[var(--badge-warn-dot)] shrink-0 mt-0.5" />
                            <span>{formatBlocker(b)}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="divide-y divide-[var(--edge-row-div)] text-[12.5px]">
                      <div className="py-3 flex items-center justify-between gap-3">
                        <span className="text-[var(--fg-muted)]">Credentials</span>
                        {renderDotStatus(
                          integration?.hasAccessToken && integration?.hasAppSecret
                            ? 'Saved'
                            : 'Incomplete',
                          integration?.hasAccessToken && integration?.hasAppSecret ? 'ok' : 'warn',
                        )}
                      </div>
                      <div className="py-3 flex items-center justify-between gap-3">
                        <span className="text-[var(--fg-muted)]">Phone verification</span>
                        {renderDotStatus(
                          integration?.phoneVerificationStatus ?? 'missing',
                          integration?.phoneVerificationStatus === 'verified'
                            ? 'ok'
                            : integration?.phoneVerificationStatus === 'failed'
                              ? 'err'
                              : 'warn',
                        )}
                      </div>
                      <div className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[var(--fg-muted)]">Webhook events</div>
                          <div className="text-[11px] text-[var(--fg-subtle)]">
                            Last: {formatRelativeTime(integration?.lastWebhookEventAt)}
                          </div>
                        </div>
                        {renderDotStatus(
                          integration?.webhookStatus ?? 'pending',
                          integration?.webhookStatus === 'receiving' ||
                            integration?.webhookStatus === 'verified'
                            ? 'ok'
                            : 'warn',
                        )}
                      </div>
                      <div className="py-3 flex items-center justify-between gap-3">
                        <span className="text-[var(--fg-muted)] flex items-center gap-1.5">
                          <Bot className="w-3.5 h-3.5" />
                          <span>AI Bot</span>
                        </span>
                        {renderDotStatus(
                          botConfigured ? linkedBotName || 'Configured' : 'Not linked',
                          botConfigured ? 'ok' : 'warn',
                        )}
                      </div>
                    </div>

                    <div className="border-t border-[var(--edge-row-div)] pt-4 space-y-2.5 text-[12px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[var(--fg-subtle)]">WABA ID</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(integration?.businessAccountId ?? '', 'st-waba')}
                          className="inline-flex items-center gap-1.5 font-mono text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] cursor-pointer"
                        >
                          <span>{integration?.businessAccountId || '—'}</span>
                          {copiedField === 'st-waba' ? (
                            <Check className="w-3 h-3 text-[var(--badge-ok-dot)]" />
                          ) : (
                            <Copy className="w-3 h-3 text-[var(--fg-faint)]" />
                          )}
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[var(--fg-subtle)]">Phone ID</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(integration?.phoneNumberId ?? '', 'st-phone')}
                          className="inline-flex items-center gap-1.5 font-mono text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] cursor-pointer"
                        >
                          <span>{integration?.phoneNumberId || '—'}</span>
                          {copiedField === 'st-phone' ? (
                            <Check className="w-3 h-3 text-[var(--badge-ok-dot)]" />
                          ) : (
                            <Copy className="w-3 h-3 text-[var(--fg-faint)]" />
                          )}
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[var(--fg-subtle)]">Templates synced</span>
                        <span className="text-[var(--fg-secondary)]">
                          {templates.length} · {formatRelativeTime(integration?.lastTemplateSyncAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          )}

          {/* TAB 2: TEMPLATES */}
          {activeTab === 'templates' && (
            <div className="flex-1 flex min-h-0 overflow-hidden">
              <div
                className={`flex-1 overflow-auto scrollbar-thin p-4 sm:p-6 ${
                  isMobile ? 'pb-[calc(76px+env(safe-area-inset-bottom))]' : ''
                }`}
              >
                {filteredTemplates.length === 0 ? (
                  <div className="max-w-[420px] mx-auto py-16 text-center space-y-3">
                    <FileCode2 className="w-6 h-6 text-[var(--fg-muted)] mx-auto" />
                    <div className="text-[14px] font-medium text-[var(--fg-primary)]">
                      No WhatsApp templates synced yet
                    </div>
                    <p className="text-[12.5px] text-[var(--fg-muted)]">
                      Sync approved message templates from your Meta WhatsApp Business Account.
                    </p>
                    <button
                      type="button"
                      onClick={handleSyncTemplates}
                      disabled={isRefreshing || Boolean(liveBridge?.syncing)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:opacity-90 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Sync templates</span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[var(--edge-card-alt)] overflow-x-auto bg-[var(--app-table-alt)]">
                    <table className="w-full min-w-[520px] lg:min-w-0 text-left text-[12.5px]">
                      <thead>
                        <tr className="border-b border-[var(--edge-card-alt)] text-[var(--fg-subtle)] text-[11.5px] font-normal bg-[var(--app-strip-header)]">
                          <th className="py-2.5 px-4 font-normal">Template</th>
                          <th className="py-2.5 px-3 font-normal">Category</th>
                          <th className="py-2.5 px-3 font-normal">Language</th>
                          <th className="py-2.5 px-4 text-right font-normal">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--edge-row-div-alt)]">
                        {filteredTemplates.map((tpl) => {
                          const isSelected = selectedTemplate?.id === tpl.id;
                          return (
                            <tr
                              key={tpl.id}
                              onClick={() => {
                                setSelectedTemplateId(tpl.id);
                                if (!isDesktop) setIsMobileInspectorOpen(true);
                              }}
                              className={`transition-colors cursor-pointer select-none ${
                                isSelected
                                  ? 'bg-[var(--app-table-row-selected-alt)] text-[var(--fg-primary)]'
                                  : 'hover:bg-[var(--app-table-row-hover-alt)] text-[var(--fg-secondary)]'
                              }`}
                            >
                              <td className="py-3 px-4 font-mono text-[12px] text-[var(--fg-primary)] flex items-center gap-2">
                                <FileCode2 className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                                <span className="truncate">{tpl.name}</span>
                              </td>
                              <td className="py-3 px-3 text-[11.5px] text-[var(--fg-icon-alt)]">
                                {tpl.category}
                              </td>
                              <td className="py-3 px-3 font-mono text-[11.5px] text-[var(--fg-muted)]">
                                {tpl.language}
                              </td>
                              <td className="py-3 px-4 text-right">
                                {renderDotStatus(
                                  tpl.status.toUpperCase(),
                                  tpl.status === 'approved'
                                    ? 'ok'
                                    : tpl.status === 'pending'
                                      ? 'warn'
                                      : 'err',
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {isDesktop && (
                <aside className="w-[340px] xl:w-[380px] shrink-0 border-l border-[var(--edge-hairline)] bg-[var(--app-drawer)] overflow-hidden">
                  {templateInspectorBody}
                </aside>
              )}

              <ResponsiveSheet
                isOpen={!isDesktop && isMobileInspectorOpen}
                onClose={() => setIsMobileInspectorOpen(false)}
                variant="drawer"
                side="right"
                ariaLabel="Template details"
              >
                {templateInspectorBody}
              </ResponsiveSheet>
            </div>
          )}

          {/* TAB 3: ACTIVITY */}
          {activeTab === 'activity' && (
            <div className="flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-4 sm:px-8 lg:px-12 py-6 lg:py-8">
              <div className={`max-w-[660px] mx-auto ${isMobile ? 'pb-24' : 'pb-10'}`}>
                {activityItems.length === 0 ? (
                  <div className="py-16 text-center space-y-2">
                    <Clock className="w-6 h-6 text-[var(--fg-muted)] mx-auto" />
                    <div className="text-[14px] font-medium text-[var(--fg-primary)]">
                      No activity yet
                    </div>
                    <p className="text-[12.5px] text-[var(--fg-muted)]">
                      Lifecycle checks, credential updates, and template sync logs appear here.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--edge-row-div)] border-y border-[var(--edge-row-div)]">
                    {activityItems.map((item) => (
                      <div
                        key={item.id}
                        className="py-3 flex items-start justify-between gap-3 text-[12.5px]"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="font-medium text-[var(--fg-primary)] capitalize">
                              {item.title}
                            </span>
                            {renderDotStatus(
                              item.status,
                              item.status === 'ok' || item.status === 'success'
                                ? 'ok'
                                : item.status === 'error' || item.status === 'failed'
                                  ? 'err'
                                  : 'warn',
                            )}
                          </div>
                          {item.detail && (
                            <p className="text-[12px] text-[var(--fg-muted)] break-words">
                              {item.detail}
                            </p>
                          )}
                        </div>
                        <span className="text-[11.5px] font-mono text-[var(--fg-subtle)] shrink-0">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <ConnectWabaWizardModal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        isLive={isLive}
        liveBridge={liveBridge}
        integration={integration}
        callbackUrl={callbackUrl}
        botConfigured={botConfigured}
        onDemoConnected={() => setDemoConnected(true)}
      />
    </div>
  );
};
