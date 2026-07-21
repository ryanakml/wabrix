import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  FileCode2,
  KeyRound,
  Link2,
  Phone,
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
import { useAccessibleOverlay } from '../hooks/useAccessibleOverlay';
import { useViewport } from '../hooks/useViewport';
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

type GatewayTab = 'health' | 'templates' | 'activity';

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
  configure_integration: 'Connect your Meta WhatsApp Cloud API credentials to start.',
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

  const [activeTab, setActiveTab] = useState<GatewayTab>('health');
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [isMobileInspectorOpen, setIsMobileInspectorOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Connect / Configure Modal
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [manualWabaId, setManualWabaId] = useState('');
  const [manualPhoneId, setManualPhoneId] = useState('');
  const [manualAccessToken, setManualAccessToken] = useState('');
  const [manualAppSecret, setManualAppSecret] = useState('');
  const [manualVerifyToken, setManualVerifyToken] = useState('');
  const [showManualSecrets, setShowManualSecrets] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [connectVerified, setConnectVerified] = useState(false);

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

  const templates: GatewayTemplateItem[] = useMemo(
    () =>
      isLive
        ? liveBridge?.templates ?? []
        : demoConnected
          ? DEMO_TEMPLATES
          : [],
    [isLive, liveBridge?.templates, demoConnected],
  );

  const blockers: string[] = isLive ? liveBridge?.blockers ?? [] : [];
  const botConfigured = isLive ? Boolean(liveBridge?.botConfigured) : true;
  const linkedBotName = isLive ? liveBridge?.linkedBotName ?? null : 'Storefront Assistant';
  const canManage = isLive ? Boolean(liveBridge?.canManage) : true;

  const activityItems = useMemo(() => {
    const syncLogs: GatewayTemplateSyncLogItem[] = isLive
      ? liveBridge?.templateSyncLogs ?? []
      : demoConnected
        ? DEMO_SYNC_LOGS
        : [];
    const lifeEvents: GatewayLifecycleEventItem[] = isLive
      ? liveBridge?.lifecycleEvents ?? []
      : demoConnected
        ? DEMO_LIFECYCLE_EVENTS
        : [];

    const combined = [
      ...lifeEvents.map((ev) => ({
        id: `life-${ev.id}`,
        kind: 'lifecycle' as const,
        title: ev.eventType.replace(/_/g, ' '),
        status: ev.status,
        detail: ev.details,
        createdAt: ev.createdAt,
      })),
      ...syncLogs.map((log) => ({
        id: `sync-${log.id}`,
        kind: 'sync' as const,
        title: log.action.replace(/_/g, ' '),
        status: log.status,
        detail: log.lastError,
        createdAt: log.createdAt,
      })),
    ];

    combined.sort((a, b) => b.createdAt - a.createdAt);
    return combined;
  }, [isLive, liveBridge?.lifecycleEvents, liveBridge?.templateSyncLogs, demoConnected]);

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

  const connectModalRef = useRef<HTMLDivElement>(null);
  useAccessibleOverlay({
    isOpen: isConnectModalOpen,
    onClose: () => setIsConnectModalOpen(false),
    containerRef: connectModalRef,
  });

  useEffect(() => {
    if (!isConnectModalOpen) return;
    setManualWabaId(integration?.businessAccountId ?? '');
    setManualPhoneId(integration?.phoneNumberId ?? '');
    setManualAccessToken('');
    setManualAppSecret('');
    setManualVerifyToken('');
    setConnectError(null);
    setConnectVerified(false);
  }, [isConnectModalOpen, integration?.businessAccountId, integration?.phoneNumberId]);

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

  const handleToggleEnabled = async () => {
    if (!isLive || !liveBridge || !integration) return;
    await liveBridge.onSaveIntegration({
      businessAccountId: integration.businessAccountId,
      phoneNumberId: integration.phoneNumberId,
      enabled: !integration.enabled,
    });
  };

  const renderStatusPill = (
    label: string,
    tone: 'ok' | 'warn' | 'err' | 'neutral' = 'neutral',
  ) => {
    const cls =
      tone === 'ok'
        ? 'bg-[var(--badge-ok-bg)] border-[var(--badge-ok-border)] text-[var(--badge-ok-fg)]'
        : tone === 'warn'
          ? 'bg-[var(--badge-warn-bg)] border-[var(--badge-warn-border)] text-[var(--badge-warn-fg)]'
          : tone === 'err'
            ? 'bg-[var(--badge-err-bg)] border-[var(--badge-err-border)] text-[var(--badge-err-fg)]'
            : 'bg-[var(--app-card)] border-[var(--edge-card)] text-[var(--fg-muted)]';
    const dotCls =
      tone === 'ok'
        ? 'bg-[var(--badge-ok-dot)]'
        : tone === 'warn'
          ? 'bg-[var(--badge-warn-dot)]'
          : tone === 'err'
            ? 'bg-[var(--badge-err-dot)]'
            : 'bg-[var(--fg-subtle)]';
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full border ${cls}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${dotCls}`} />
        {label}
      </span>
    );
  };

  const connectionTone: 'ok' | 'warn' | 'err' =
    !integration || integration.connectionStatus === 'not_connected'
      ? 'warn'
      : !integration.enabled || integration.connectionStatus === 'disabled'
        ? 'err'
        : 'ok';

  const connectionLabel =
    !integration || integration.connectionStatus === 'not_connected'
      ? 'Not connected'
      : !integration.enabled || integration.connectionStatus === 'disabled'
        ? 'Disabled'
        : 'Connected';

  const webhookTone: 'ok' | 'warn' =
    integration?.webhookStatus === 'receiving' || integration?.webhookStatus === 'verified'
      ? 'ok'
      : 'warn';

  const webhookLabel =
    integration?.webhookStatus === 'receiving'
      ? 'Receiving events'
      : integration?.webhookStatus === 'verified'
        ? 'Webhook verified'
        : 'Webhook pending';

  const templateInspectorBody = (
    <div className="w-full h-full flex flex-col overflow-y-auto scrollbar-thin">
      <div className="h-[52px] md:h-[48px] px-4 border-b border-[var(--edge-row-div-alt)] flex items-center justify-between gap-2 shrink-0">
        <span className="text-[12.5px] font-medium text-[var(--fg-primary)]">
          Template Details
        </span>
        <div className="flex items-center gap-2">
          {selectedTemplate && (
            <span className="text-[11px] font-mono text-[var(--fg-subtle)] uppercase">
              {selectedTemplate.category}
            </span>
          )}
          {!isDesktop && (
            <button
              type="button"
              onClick={() => setIsMobileInspectorOpen(false)}
              aria-label="Close template details"
              className="min-w-[44px] min-h-[44px] -mr-2 rounded-lg flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {selectedTemplate ? (
        <div className="p-4 sm:p-5 space-y-5 text-[13px]">
          <div className="bg-[var(--app-modal)] border border-[var(--edge-card-alt)] rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-[14px] font-mono font-medium text-[var(--fg-primary)] break-all">
                  {selectedTemplate.name}
                </h3>
                <div className="text-[11.5px] text-[var(--fg-muted)] mt-1">
                  {selectedTemplate.category} · {selectedTemplate.language}
                </div>
              </div>
              {renderStatusPill(
                selectedTemplate.status.toUpperCase(),
                selectedTemplate.status === 'approved'
                  ? 'ok'
                  : selectedTemplate.status === 'pending'
                    ? 'warn'
                    : 'err',
              )}
            </div>

            <div className="text-[12.5px] text-[var(--fg-secondary)] leading-relaxed bg-[var(--app-bot-input-bg)] border border-[var(--edge-bot-trace)] rounded-lg p-3 select-text whitespace-pre-wrap">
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
                  <p className="mt-0.5 text-[var(--badge-err-body)] leading-relaxed">
                    {selectedTemplate.rejectionReason}
                  </p>
                </div>
              </div>
            )}

          {isLive && canManage && liveBridge && (
            <button
              type="button"
              onClick={() => liveBridge.onArchiveTemplate(selectedTemplate.id)}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[var(--edge-card)] text-[12px] text-[var(--fg-muted)] hover:text-[var(--badge-err-fg)] hover:border-[var(--badge-err-border)] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Archive template</span>
            </button>
          )}
        </div>
      ) : (
        <div className="p-5 text-[12.5px] text-[var(--fg-muted)]">
          Select a template to inspect its body and approval status.
        </div>
      )}
    </div>
  );

  const headerActionButton = (
    <button
      type="button"
      onClick={() => setIsConnectModalOpen(true)}
      className="flex items-center gap-1.5 px-3 py-1.5 md:py-1 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:opacity-90 transition-all cursor-pointer"
    >
      <Plus className="w-3.5 h-3.5" />
      <span>{hasConnectedCredentials ? 'Edit Credentials' : 'Connect WABA'}</span>
    </button>
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent text-[var(--fg-primary)] relative overflow-hidden select-none">
      {!isDesktop ? (
        <PageHeader
          title="WABA Gateway"
          onOpenMobileNav={onOpenMobileNav}
          workspaceInitial={workspaceInitial}
          workspaceName={workspaceName}
          onOpenWorkspace={onOpenWorkspace}
          onOpenSearch={onOpenSearch}
          actions={
            isLive ? (
              canManage ? headerActionButton : undefined
            ) : hasConnectedCredentials ? (
              <div className="flex items-center gap-1.5">
                {headerActionButton}
                <button
                  type="button"
                  onClick={() => setDemoConnected(false)}
                  className="p-2 rounded-md text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] cursor-pointer"
                  title="Switch to empty state"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setDemoConnected(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Live demo state</span>
              </button>
            )
          }
        />
      ) : (
        <header className="h-[48px] px-6 flex items-center justify-between shrink-0 z-10 border-b border-[var(--edge-header)]">
          <div className="flex items-center gap-2">
            {!isSidebarOpen && onToggleSidebar && (
              <button
                type="button"
                onClick={onToggleSidebar}
                className="px-2 py-1 -ml-2 mr-1 rounded-lg text-[12px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer"
                title="Open sidebar (Cmd+B)"
              >
                Sidebar
              </button>
            )}
            <h1 className="text-[13.5px] font-medium text-[var(--fg-primary-90)]">
              WABA Gateway
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {isLive ? (
              canManage && headerActionButton
            ) : hasConnectedCredentials ? (
              <>
                {headerActionButton}
                <button
                  type="button"
                  onClick={() => setDemoConnected(false)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Empty state</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setDemoConnected(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Live demo state</span>
              </button>
            )}
          </div>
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
            Connect WhatsApp Cloud API
          </h2>
          <p className="text-[var(--fg-muted)] text-[13.5px] sm:text-[14px] leading-relaxed max-w-[400px] mb-6">
            Link your Meta WhatsApp Business Account using your WABA ID, Phone Number ID, Permanent Token, and Webhook Verify Token.
          </p>
          <button
            type="button"
            onClick={() => (isLive ? setIsConnectModalOpen(true) : setDemoConnected(true))}
            className="min-h-[44px] md:min-h-0 px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[13px] font-medium hover:opacity-90 transition-all cursor-pointer"
          >
            Connect WhatsApp API
          </button>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Account Summary & Tabs Strip */}
          <div className="px-4 sm:px-6 pt-3.5 pb-0 border-b border-[var(--edge-row-div)] bg-[var(--app-strip-header)] shrink-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {renderStatusPill(connectionLabel, connectionTone)}
                {renderStatusPill(webhookLabel, webhookTone)}

                {integration?.businessAccountId && (
                  <button
                    type="button"
                    onClick={() => handleCopy(integration.businessAccountId, 'waba')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--app-card)] border border-[var(--edge-card-inner)] text-[11.5px] text-[var(--fg-icon-alt)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
                    title="Copy WABA ID"
                  >
                    <span className="text-[var(--fg-faint)]">WABA</span>
                    <span className="font-mono text-[var(--fg-body)]">
                      {integration.businessAccountId}
                    </span>
                    {copiedField === 'waba' ? (
                      <Check className="w-3 h-3 text-[var(--badge-ok-dot)]" />
                    ) : (
                      <Copy className="w-3 h-3 text-[var(--fg-faint)]" />
                    )}
                  </button>
                )}

                {integration?.phoneNumberId && (
                  <button
                    type="button"
                    onClick={() => handleCopy(integration.phoneNumberId, 'phone')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--app-card)] border border-[var(--edge-card-inner)] text-[11.5px] text-[var(--fg-icon-alt)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
                    title="Copy Phone Number ID"
                  >
                    <Phone className="w-3 h-3 text-[var(--fg-faint)]" />
                    <span className="font-mono text-[var(--fg-body)]">
                      {integration.phoneNumberId}
                    </span>
                    {copiedField === 'phone' ? (
                      <Check className="w-3 h-3 text-[var(--badge-ok-dot)]" />
                    ) : (
                      <Copy className="w-3 h-3 text-[var(--fg-faint)]" />
                    )}
                  </button>
                )}

                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--app-card)] border border-[var(--edge-card-inner)] text-[11.5px] text-[var(--fg-muted)]">
                  <Bot className="w-3 h-3" />
                  <span>{botConfigured ? linkedBotName || 'Bot active' : 'No bot configured'}</span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={
                    activeTab === 'templates' ? handleSyncTemplates : handleVerifyConnection
                  }
                  disabled={isRefreshing || Boolean(liveBridge?.syncing)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--edge-card)] bg-[var(--app-card)] text-[11.5px] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      isRefreshing || liveBridge?.syncing ? 'animate-spin' : ''
                    }`}
                  />
                  <span>
                    {activeTab === 'templates' ? 'Sync Templates' : 'Verify Connection'}
                  </span>
                </button>
              </div>
            </div>

            {/* Clean Underline Tabs */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-5 text-[12.5px] overflow-x-auto scrollbar-none">
                {(
                  [
                    { id: 'health', label: 'Connection & Health' },
                    { id: 'templates', label: `Templates (${templates.length})` },
                    { id: 'activity', label: `Activity (${activityItems.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`pb-2.5 border-b-2 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
                <div className="relative pb-2 hidden sm:block">
                  <Search className="w-3.5 h-3.5 text-[var(--fg-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2 -mt-1" />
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
          </div>

          {/* Main Tab Content */}
          {activeTab === 'health' && (
            <div
              className={`flex-1 overflow-y-auto scrollbar-thin p-4 sm:p-6 ${
                isMobile ? 'pb-[calc(76px+env(safe-area-inset-bottom))]' : ''
              }`}
            >
              <div className="max-w-[1080px] space-y-5">
                {liveBridge?.error && (
                  <div className="rounded-xl bg-[var(--badge-err-bg)] border border-[var(--badge-err-border)] px-4 py-3 text-[12.5px] text-[var(--badge-err-body)] flex items-center gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-[var(--badge-err-dot)] shrink-0" />
                    <span>{liveBridge.error}</span>
                  </div>
                )}

                {blockers.length > 0 && (
                  <div className="rounded-xl bg-[var(--badge-warn-bg)] border border-[var(--badge-warn-border)] p-4 space-y-2">
                    <div className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--badge-warn-fg)]">
                      <AlertTriangle className="w-4 h-4 text-[var(--badge-warn-dot)] shrink-0" />
                      <span>Action required to complete WhatsApp setup</span>
                    </div>
                    <ul className="space-y-1 text-[12px] text-[var(--fg-secondary)] pl-6 list-disc">
                      {blockers.map((b) => (
                        <li key={b}>{formatBlocker(b)}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Verification Checklist Card */}
                  <div className="rounded-xl border border-[var(--edge-card-alt)] bg-[var(--app-card)] p-5 space-y-4">
                    <div>
                      <h2 className="text-[14px] font-medium text-[var(--fg-primary)]">
                        Verification &amp; Readiness
                      </h2>
                      <p className="text-[12px] text-[var(--fg-muted)] mt-0.5">
                        Live status from your workspace integration and Meta webhook.
                      </p>
                    </div>

                    <div className="divide-y divide-[var(--edge-row-div-alt)] border border-[var(--edge-card-alt)] rounded-xl bg-[var(--app-modal)]">
                      <div className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <KeyRound className="w-4 h-4 text-[var(--fg-muted)] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium text-[var(--fg-primary)]">
                              Cloud API Credentials
                            </div>
                            <div className="text-[11.5px] text-[var(--fg-muted)]">
                              Access Token &amp; App Secret
                            </div>
                          </div>
                        </div>
                        {renderStatusPill(
                          integration?.hasAccessToken && integration?.hasAppSecret
                            ? 'Saved'
                            : 'Incomplete',
                          integration?.hasAccessToken && integration?.hasAppSecret ? 'ok' : 'warn',
                        )}
                      </div>

                      <div className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ShieldCheck className="w-4 h-4 text-[var(--fg-muted)] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium text-[var(--fg-primary)]">
                              Phone Verification
                            </div>
                            <div className="text-[11.5px] text-[var(--fg-muted)]">
                              Meta Graph API number check
                            </div>
                          </div>
                        </div>
                        {renderStatusPill(
                          (integration?.phoneVerificationStatus ?? 'missing').toUpperCase(),
                          integration?.phoneVerificationStatus === 'verified'
                            ? 'ok'
                            : integration?.phoneVerificationStatus === 'failed'
                              ? 'err'
                              : 'warn',
                        )}
                      </div>

                      <div className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Webhook className="w-4 h-4 text-[var(--fg-muted)] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium text-[var(--fg-primary)]">
                              Webhook Events
                            </div>
                            <div className="text-[11.5px] text-[var(--fg-muted)]">
                              Last event: {formatRelativeTime(integration?.lastWebhookEventAt)}
                            </div>
                          </div>
                        </div>
                        {renderStatusPill(webhookLabel, webhookTone)}
                      </div>

                      <div className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Bot className="w-4 h-4 text-[var(--fg-muted)] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium text-[var(--fg-primary)]">
                              AI Bot Profile
                            </div>
                            <div className="text-[11.5px] text-[var(--fg-muted)] truncate">
                              {botConfigured
                                ? linkedBotName || 'Configured in Bot Studio'
                                : 'Configure a bot in Bot Studio to auto-reply'}
                            </div>
                          </div>
                        </div>
                        {renderStatusPill(
                          botConfigured ? 'Linked' : 'Not linked',
                          botConfigured ? 'ok' : 'warn',
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Credentials & Webhook Card */}
                  <div className="rounded-xl border border-[var(--edge-card-alt)] bg-[var(--app-card)] p-5 space-y-4 flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="text-[14px] font-medium text-[var(--fg-primary)]">
                            Credentials &amp; Webhook
                          </h2>
                          <p className="text-[12px] text-[var(--fg-muted)] mt-0.5">
                            Paste the Callback URL into Meta App → WhatsApp → Configuration.
                          </p>
                        </div>
                        {canManage && integration && (
                          <button
                            type="button"
                            onClick={handleToggleEnabled}
                            disabled={Boolean(liveBridge?.saving)}
                            className="px-2.5 py-1 rounded-lg border border-[var(--edge-card)] bg-[var(--app-modal)] text-[11.5px] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] cursor-pointer shrink-0"
                          >
                            {integration.enabled ? 'Disable' : 'Enable'}
                          </button>
                        )}
                      </div>

                      <div className="space-y-2.5 text-[12px]">
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--app-modal)] border border-[var(--edge-card-alt)] px-3 py-2">
                          <span className="text-[var(--fg-muted)] shrink-0">Callback URL</span>
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-[var(--fg-primary)] truncate select-text">
                              {integration?.callbackUrl}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(integration?.callbackUrl ?? '', 'card-url')}
                              className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)] shrink-0 cursor-pointer"
                            >
                              {copiedField === 'card-url' ? (
                                <Check className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="rounded-lg bg-[var(--app-modal)] border border-[var(--edge-card-alt)] px-3 py-2">
                            <div className="text-[11px] text-[var(--fg-muted)]">WABA ID</div>
                            <div className="font-mono text-[var(--fg-primary)] mt-0.5 truncate select-text">
                              {integration?.businessAccountId || '—'}
                            </div>
                          </div>
                          <div className="rounded-lg bg-[var(--app-modal)] border border-[var(--edge-card-alt)] px-3 py-2">
                            <div className="text-[11px] text-[var(--fg-muted)]">
                              Phone Number ID
                            </div>
                            <div className="font-mono text-[var(--fg-primary)] mt-0.5 truncate select-text">
                              {integration?.phoneNumberId || '—'}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                          <div className="rounded-lg bg-[var(--app-modal)] border border-[var(--edge-card-alt)] px-3 py-2">
                            <div className="text-[11px] text-[var(--fg-muted)]">Access Token</div>
                            <div className="text-[12px] font-medium text-[var(--fg-primary)] mt-0.5">
                              {integration?.hasAccessToken ? 'Saved' : 'Missing'}
                            </div>
                          </div>
                          <div className="rounded-lg bg-[var(--app-modal)] border border-[var(--edge-card-alt)] px-3 py-2">
                            <div className="text-[11px] text-[var(--fg-muted)]">App Secret</div>
                            <div className="text-[12px] font-medium text-[var(--fg-primary)] mt-0.5">
                              {integration?.hasAppSecret ? 'Saved' : 'Missing'}
                            </div>
                          </div>
                          <div className="rounded-lg bg-[var(--app-modal)] border border-[var(--edge-card-alt)] px-3 py-2">
                            <div className="text-[11px] text-[var(--fg-muted)]">Verify Token</div>
                            <div className="text-[12px] font-medium text-[var(--fg-primary)] mt-0.5">
                              {integration?.hasVerifyToken ? 'Configured' : 'Missing'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11.5px] text-[var(--fg-muted)] pt-1">
                          <span>
                            Last template sync: {formatRelativeTime(integration?.lastTemplateSyncAt)}
                          </span>
                          <span>Workspace: {workspaceName}</span>
                        </div>

                        {integration?.lastTemplateSyncError && (
                          <div className="rounded-lg bg-[var(--badge-err-bg)] border border-[var(--badge-err-border)] px-3 py-2 text-[11.5px] text-[var(--badge-err-body)]">
                            Last sync error: {integration.lastTemplateSyncError}
                          </div>
                        )}
                      </div>
                    </div>

                    {canManage && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--edge-row-div-alt)]">
                        <button
                          type="button"
                          onClick={() => setIsConnectModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:opacity-90 cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Update Credentials</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleVerifyConnection}
                          disabled={isRefreshing || Boolean(liveBridge?.syncing)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--edge-card)] bg-[var(--app-modal)] text-[12px] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] disabled:opacity-50 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Verify Connection</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="flex-1 flex min-h-0 overflow-hidden">
              <div
                className={`flex-1 overflow-auto scrollbar-thin p-4 sm:p-6 ${
                  isMobile ? 'pb-[calc(76px+env(safe-area-inset-bottom))]' : ''
                }`}
              >
                {filteredTemplates.length === 0 ? (
                  <div className="rounded-xl border border-[var(--edge-card-alt)] bg-[var(--app-card)] p-8 text-center space-y-3">
                    <FileCode2 className="w-6 h-6 text-[var(--fg-muted)] mx-auto" />
                    <div className="text-[13.5px] font-medium text-[var(--fg-primary)]">
                      No WhatsApp templates synced yet
                    </div>
                    <p className="text-[12px] text-[var(--fg-muted)] max-w-[340px] mx-auto">
                      Sync approved message templates directly from your Meta WhatsApp Business Account.
                    </p>
                    <button
                      type="button"
                      onClick={handleSyncTemplates}
                      disabled={isRefreshing || Boolean(liveBridge?.syncing)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:opacity-90 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Sync Templates</span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[var(--edge-card-alt)] overflow-x-auto bg-[var(--app-table-alt)]">
                    <table className="w-full min-w-[540px] lg:min-w-0 text-left text-[12.5px]">
                      <thead>
                        <tr className="border-b border-[var(--edge-card-alt)] text-[var(--fg-subtle)] text-[11.5px] font-normal bg-[var(--app-strip-header)]">
                          <th className="py-2.5 px-4 font-normal">Template Name</th>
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
                                {renderStatusPill(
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

          {activeTab === 'activity' && (
            <div
              className={`flex-1 overflow-y-auto scrollbar-thin p-4 sm:p-6 ${
                isMobile ? 'pb-[calc(76px+env(safe-area-inset-bottom))]' : ''
              }`}
            >
              <div className="max-w-[900px]">
                {activityItems.length === 0 ? (
                  <div className="rounded-xl border border-[var(--edge-card-alt)] bg-[var(--app-card)] p-8 text-center space-y-2">
                    <Clock className="w-6 h-6 text-[var(--fg-muted)] mx-auto" />
                    <div className="text-[13.5px] font-medium text-[var(--fg-primary)]">
                      No lifecycle or template sync events yet
                    </div>
                    <p className="text-[12px] text-[var(--fg-muted)]">
                      Events appear here when credentials are updated, webhooks verify, or templates sync.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[var(--edge-card-alt)] bg-[var(--app-table-alt)] divide-y divide-[var(--edge-row-div-alt)]">
                    {activityItems.map((item) => (
                      <div
                        key={item.id}
                        className="px-4 py-3 flex items-start justify-between gap-3 text-[12.5px]"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-[var(--fg-primary)] capitalize">
                              {item.title}
                            </span>
                            {renderStatusPill(
                              item.status,
                              item.status === 'ok' || item.status === 'success'
                                ? 'ok'
                                : item.status === 'error' || item.status === 'failed'
                                  ? 'err'
                                  : 'neutral',
                            )}
                          </div>
                          {item.detail && (
                            <p className="text-[11.5px] text-[var(--fg-muted)] break-words">
                              {item.detail}
                            </p>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-[var(--fg-subtle)] shrink-0">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Connect / Configure WABA Modal */}
      {isConnectModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
          onClick={() => setIsConnectModalOpen(false)}
        >
          <div
            ref={connectModalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Configure WhatsApp Cloud API"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] rounded-2xl bg-[var(--app-modal)] border border-[var(--edge-sheet)] shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[var(--edge-row-div)] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-medium text-[var(--fg-primary)]">
                  WhatsApp Cloud API Configuration
                </h2>
                <p className="text-[12px] text-[var(--fg-muted)] mt-0.5">
                  Manual Meta Developer App connection
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsConnectModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto scrollbar-thin">
              {/* Step 1: Webhook */}
              <div className="rounded-xl bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-[11.5px] font-medium text-[var(--fg-editorial)]">
                    1. Paste into Meta App → WhatsApp → Configuration
                  </span>
                  <span className="text-[10.5px] text-[var(--fg-faint)]">Subscribe: messages</span>
                </div>

                <div className="grid grid-cols-1 gap-2 text-[11.5px]">
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--app-composer)] border border-[var(--edge-sheet)] px-3 py-1.5">
                    <span className="text-[var(--fg-editorial-muted)] shrink-0">Callback URL</span>
                    <span className="font-mono text-[var(--fg-secondary)] truncate select-text">
                      {integration?.callbackUrl ?? DEMO_INTEGRATION.callbackUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          integration?.callbackUrl ?? DEMO_INTEGRATION.callbackUrl,
                          'modal-url',
                        )
                      }
                      className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)] shrink-0 cursor-pointer p-1"
                    >
                      {copiedField === 'modal-url' ? (
                        <Check className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--app-composer)] border border-[var(--edge-sheet)] px-3 py-1.5">
                    <span className="text-[var(--fg-editorial-muted)] shrink-0">Verify Token</span>
                    <input
                      type="text"
                      value={manualVerifyToken}
                      onChange={(e) => setManualVerifyToken(e.target.value)}
                      placeholder={
                        integration?.hasVerifyToken
                          ? 'Configured (enter to rotate)'
                          : 'Enter or generate verify token'
                      }
                      className="flex-1 min-w-0 bg-transparent font-mono text-[12px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setManualVerifyToken(
                          `wabrix_verify_${Math.random().toString(36).slice(2, 10)}`,
                        )
                      }
                      className="text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] shrink-0 cursor-pointer px-1.5 py-0.5 rounded border border-[var(--edge-sheet)]"
                    >
                      Generate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (manualVerifyToken) handleCopy(manualVerifyToken, 'modal-token');
                      }}
                      className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)] shrink-0 cursor-pointer p-1"
                    >
                      {copiedField === 'modal-token' ? (
                        <Check className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Step 2: Cloud API Credentials */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-medium text-[var(--fg-editorial)]">
                    2. Enter Meta Cloud API credentials
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowManualSecrets((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
                  >
                    {showManualSecrets ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showManualSecrets ? 'Hide secrets' : 'Show secrets'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-[var(--fg-editorial-muted)]">WABA ID</label>
                    <input
                      type="text"
                      value={manualWabaId}
                      onChange={(e) => setManualWabaId(e.target.value)}
                      placeholder="2215594839179646"
                      className="w-full rounded-lg bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3 py-2 text-[16px] md:text-[12px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[var(--fg-editorial-muted)]">
                      Phone Number ID
                    </label>
                    <input
                      type="text"
                      value={manualPhoneId}
                      onChange={(e) => setManualPhoneId(e.target.value)}
                      placeholder="1029662463560881"
                      className="w-full rounded-lg bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3 py-2 text-[16px] md:text-[12px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-[var(--fg-editorial-muted)]">
                    System User Permanent Access Token
                  </label>
                  <input
                    type={showManualSecrets ? 'text' : 'password'}
                    value={manualAccessToken}
                    onChange={(e) => setManualAccessToken(e.target.value)}
                    placeholder={
                      integration?.hasAccessToken ? 'Saved (enter to replace)' : 'EAAG...'
                    }
                    className="w-full rounded-lg bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3 py-2 text-[16px] md:text-[12px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-[var(--fg-editorial-muted)]">
                    Meta App Secret (HMAC-SHA256)
                  </label>
                  <input
                    type={showManualSecrets ? 'text' : 'password'}
                    value={manualAppSecret}
                    onChange={(e) => setManualAppSecret(e.target.value)}
                    placeholder={
                      integration?.hasAppSecret
                        ? 'Saved (enter to replace)'
                        : '32-char Meta App Secret'
                    }
                    className="w-full rounded-lg bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3 py-2 text-[16px] md:text-[12px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                  />
                </div>
              </div>

              {(connectError || liveBridge?.error) && (
                <div className="rounded-lg bg-[var(--badge-err-bg)] border border-[var(--badge-err-border)] px-3 py-2 text-[12px] text-[var(--badge-err-body)] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[var(--badge-err-dot)] shrink-0" />
                  <span>{connectError || liveBridge?.error}</span>
                </div>
              )}

              {connectVerified && (
                <div className="rounded-lg bg-[var(--badge-ok-bg)] border border-[var(--badge-ok-border)] px-3 py-2 text-[12px] text-[var(--badge-ok-fg)] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[var(--badge-ok-dot)] shrink-0" />
                  <span>Credentials saved and connection verified.</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsConnectModalOpen(false)}
                  className="min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-full text-[12.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={Boolean(liveBridge?.saving)}
                  onClick={async () => {
                    if (!isLive || !liveBridge) {
                      setDemoConnected(true);
                      setConnectVerified(true);
                      return;
                    }
                    const wabaId = manualWabaId.trim();
                    const phoneId = manualPhoneId.trim();
                    if (!wabaId || !phoneId) {
                      setConnectError('WABA ID and Phone Number ID are required.');
                      return;
                    }
                    setConnectError(null);
                    try {
                      await liveBridge.onSaveIntegration({
                        businessAccountId: wabaId,
                        phoneNumberId: phoneId,
                        accessToken: manualAccessToken.trim() || undefined,
                        appSecret: manualAppSecret.trim() || undefined,
                        verifyToken: manualVerifyToken.trim() || undefined,
                        enabled: true,
                      });
                      await liveBridge.onRefreshLifecycle();
                      setManualAccessToken('');
                      setManualAppSecret('');
                      setConnectVerified(true);
                    } catch (err) {
                      setConnectError(
                        err instanceof Error ? err.message : 'Failed to save WABA credentials',
                      );
                    }
                  }}
                  className="min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {liveBridge?.saving ? 'Saving...' : 'Save & Verify'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
