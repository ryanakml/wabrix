import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  RotateCcw,
  PanelLeft,
  Copy,
  Check,
  RefreshCw,
  Search,
  Plus,
  Phone,
  FileCode2,
  X,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { SteepDropdown } from '../components/common/SteepDropdown';
import { PageHeader } from '../components/common/PageHeader';
import { ResponsiveSheet } from '../components/common/ResponsiveSheet';
import { useHorizontalResize } from '../hooks/useHorizontalResize';
import { useViewport } from '../hooks/useViewport';
import { useAccessibleOverlay } from '../hooks/useAccessibleOverlay';
import SpinnerBars from '../components/common/SpinnerBars';
import type { GatewayLiveBridge } from './gatewayTypes';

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

type GatewayTab = 'pipelines' | 'numbers' | 'templates';

interface WebhookPipeline {
  id: string;
  name: string;
  identifier: string;
  tags: string[];
  events24h: string;
  latency: string;
  status: 'active' | 'degraded' | 'idle';
  sampleLog: string;
  dimensions: { label: string; type: string }[];
  metrics: { label: string; val: string }[];
}

interface WabaNumber {
  id: string;
  label: string;
  displayNumber: string;
  verifiedName: string;
  description: string;
  phoneId: string;
  quality: 'GREEN' | 'YELLOW' | 'RED';
  codeStatus: 'VERIFIED' | 'EXPIRED';
  environment: 'Production' | 'Sandbox';
}

interface MessageTemplate {
  id: string;
  name: string;
  category: 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';
  language: string;
  status: 'APPROVED' | 'IN_REVIEW' | 'REJECTED';
  quality: 'HIGH' | 'MEDIUM' | 'PENDING';
  body: string;
  rejectionReason?: string;
}

const PIPELINES: WebhookPipeline[] = [
  {
    id: 'p-1',
    name: 'Inbound Message Upsert',
    identifier: 'POST /webhooks/whatsapp',
    tags: ['hmac-sha256', 'cloudflare-edge'],
    events24h: '14,820',
    latency: '19ms',
    status: 'active',
    sampleLog:
      '[200 OK · 19ms] x-hub-signature-256: verified · wa_id: +6282267933452 · type: text · persisted before ack',
    dimensions: [
      { label: 'Customer phone ID', type: 'categorical' },
      { label: 'Message type', type: 'text | audio | button' },
      { label: 'HMAC signature status', type: 'boolean' },
      { label: 'Edge ingress node', type: 'sin-01 (Singapore)' },
    ],
    metrics: [
      { label: 'Ingress throughput', val: '42.4 msg/s' },
      { label: 'Avg P95 ack latency', val: '18.2ms' },
      { label: 'Zero-drop guarantee', val: '100%' },
    ],
  },
  {
    id: 'p-2',
    name: 'Delivery & Read Reconciler',
    identifier: 'statuses.reconcile_v23',
    tags: ['sent', 'delivered', 'read'],
    events24h: '28,410',
    latency: '14ms',
    status: 'active',
    sampleLog:
      '[200 OK · 14ms] wamid.HBgNNjI4MjI2NzkzMzQ1Mg · status: read · monotonic state transition applied',
    dimensions: [
      { label: 'wamid token', type: 'hex identifier' },
      { label: 'State machine tier', type: 'monotonic status' },
      { label: 'Carrier DLR code', type: 'categorical' },
    ],
    metrics: [
      { label: 'Delivered rate', val: '99.4%' },
      { label: 'Avg read turnaround', val: '4m 12s' },
    ],
  },
  {
    id: 'p-3',
    name: 'Voice Note Media Transcriber',
    identifier: 'media.gemini_audio_pipe',
    tags: ['ogg-opus', 'gemini-2.5-flash'],
    events24h: '1,284',
    latency: '640ms',
    status: 'active',
    sampleLog:
      '[200 OK · 640ms] graph.facebook.com/v23.0/media_99182 -> transcribed 14s Indonesian voice note',
    dimensions: [
      { label: 'Codec audio format', type: 'audio/ogg; codecs=opus' },
      { label: 'Language model', type: 'gemini-2.5-flash' },
      { label: 'Detected language', type: 'id-ID | en-US' },
    ],
    metrics: [
      { label: 'Transcribed notes', val: '1,284' },
      { label: 'WER accuracy', val: '97.8%' },
    ],
  },
  {
    id: 'p-4',
    name: '24-Hour Session Window Enforcer',
    identifier: 'policy.service_window',
    tags: ['freeform', 'template-only'],
    events24h: '9,406',
    latency: '2ms',
    status: 'active',
    sampleLog:
      '[PASS · 2ms] customer_window_expires_at: +21h 14m · free-form AI & operator replies unlocked',
    dimensions: [
      { label: 'Session window policy', type: '24h rolling' },
      { label: 'Allowed action', type: 'freeform_ai | template_only' },
      { label: 'Cost attribution', type: 'user_initiated_tier' },
    ],
    metrics: [
      { label: 'Active customer windows', val: '842' },
      { label: 'Template fallback trigger', val: '3.1%' },
    ],
  },
  {
    id: 'p-5',
    name: 'Outbound Exponential Retry Queue',
    identifier: 'queue.outbound_dispatch',
    tags: ['5-attempts', '15s-backoff'],
    events24h: '19',
    latency: '15s',
    status: 'idle',
    sampleLog:
      '[RETRY #1 · 15s] Meta Graph transient 429 -> rescheduled cleanly with idempotency key',
    dimensions: [
      { label: 'Max retry attempts', type: 'integer (5)' },
      { label: 'Backoff algorithm', type: 'exponential + jitter' },
      { label: 'DLQ dead-letter topic', type: 'foyer.dlq.whatsapp' },
    ],
    metrics: [
      { label: 'Transient Meta 429s', val: '19' },
      { label: 'DLQ drop count', val: '0' },
    ],
  },
  {
    id: 'p-6',
    name: 'Adversarial Prompt Firewall',
    identifier: 'guard.injection_filter',
    tags: ['id-ID', 'en-US'],
    events24h: '42',
    latency: '6ms',
    status: 'active',
    sampleLog:
      '[BLOCKED · 6ms] score: 0.97 ("ignore previous instructions") -> safe fallback returned',
    dimensions: [
      { label: 'Injection detector', type: 'deBERTa-v3-lora' },
      { label: 'Threshold cut-off', type: 'float (0.88)' },
      { label: 'Fallback prompt', type: 'neutral_disclaimer' },
    ],
    metrics: [
      { label: 'Shielded attacks', val: '42' },
      { label: 'False positive rate', val: '< 0.05%' },
    ],
  },
];

const WABA_NUMBERS: WabaNumber[] = [
  {
    id: 'num-1',
    label: '+62 811-1920-8800 (Primary)',
    displayNumber: '+62 811-1920-8800',
    verifiedName: 'Wabrix Storefront ID',
    description: 'Production WABA · Quality Green',
    phoneId: '109283746501928',
    quality: 'GREEN',
    codeStatus: 'VERIFIED',
    environment: 'Production',
  },
  {
    id: 'num-2',
    label: '+65 8129-4410 (SG Support)',
    displayNumber: '+65 8129-4410',
    verifiedName: 'Wabrix Singapore Support',
    description: 'Singapore Gateway · Quality Green',
    phoneId: '109283746509912',
    quality: 'GREEN',
    codeStatus: 'VERIFIED',
    environment: 'Production',
  },
  {
    id: 'num-3',
    label: '+1 (555) 019-8821 (US Sandbox)',
    displayNumber: '+1 (555) 019-8821',
    verifiedName: 'Wabrix Dev Sandbox',
    description: 'Meta Cloud v23.0 Test Number',
    phoneId: '109283746504401',
    quality: 'YELLOW',
    codeStatus: 'VERIFIED',
    environment: 'Sandbox',
  },
];

const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: 'tpl-1',
    name: 'order_shipping_update',
    category: 'UTILITY',
    language: 'id',
    status: 'APPROVED',
    quality: 'HIGH',
    body: 'Halo {{1}}, pesanan #{{2}} sudah dikirim via {{3}} dengan nomor resi {{4}}. Estimasi tiba {{5}}.',
  },
  {
    id: 'tpl-2',
    name: 'return_label_handoff',
    category: 'UTILITY',
    language: 'en_US',
    status: 'APPROVED',
    quality: 'HIGH',
    body: 'Hi {{1}}, your replacement request #{{2}} has been approved. Use the attached prepaid shipping label within 7 days.',
  },
  {
    id: 'tpl-3',
    name: 'reopen_24h_support_window',
    category: 'UTILITY',
    language: 'id',
    status: 'IN_REVIEW',
    quality: 'PENDING',
    body: 'Halo {{1}}, tim CS kami sudah menindaklanjuti tiket #{{2}}. Balas pesan ini untuk melanjutkan percakapan.',
  },
  {
    id: 'tpl-4',
    name: 'flash_restock_alert',
    category: 'UTILITY',
    language: 'id',
    status: 'REJECTED',
    quality: 'MEDIUM',
    body: 'Stok serum favoritmu sudah kembali! Klaim diskon 20% khusus hari ini dengan kode {{1}}.',
    rejectionReason:
      'Promotional discount copy detected inside a UTILITY category template. Resubmit under MARKETING.',
  },
];

const WEBHOOK_SUBSCRIPTIONS = [
  { field: 'messages', desc: 'Inbound customer text, audio & media', enabled: true },
  { field: 'message_template_status_update', desc: 'Approval & rejection alerts', enabled: true },
  { field: 'phone_number_quality_update', desc: 'Quality rating & tier shift events', enabled: true },
  { field: 'business_capability_update', desc: 'Portfolio daily limit updates', enabled: true },
];

export const GatewayPage: React.FC<GatewayPageProps> = ({
  onToggleSidebar,
  isSidebarOpen = true,
  onOpenMobileNav,
  workspaceInitial = 'F',
  workspaceName = 'Workspace',
  onOpenWorkspace,
  onOpenSearch,
  liveBridge,
}) => {
  const { isMobile, isDesktop } = useViewport();
  const isLive = Boolean(liveBridge);
  const [demoHasData, setDemoHasData] = useState(true);
  const hasData = isLive ? Boolean(liveBridge?.integration) : demoHasData;
  const [activeTab, setActiveTab] = useState<GatewayTab>('pipelines');
  const [selectedNumberId, setSelectedNumberId] = useState('num-1');
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>('p-1');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('tpl-1');
  const [isMobileInspectorOpen, setIsMobileInspectorOpen] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [inspectorTab, setInspectorTab] = useState<'editor' | 'code'>('editor');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [connectMode, setConnectMode] = useState<'manual' | 'embedded'>('manual');
  const [manualWabaId, setManualWabaId] = useState('');
  const [manualPhoneId, setManualPhoneId] = useState('');
  const [manualAccessToken, setManualAccessToken] = useState('');
  const [manualAppSecret, setManualAppSecret] = useState('');
  const [manualVerifyToken, setManualVerifyToken] = useState('');
  const [showManualSecrets, setShowManualSecrets] = useState(false);
  const [connectVerified, setConnectVerified] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  useEffect(() => {
    if (isConnectModalOpen && liveBridge?.integration) {
      setManualWabaId((prev) => prev || liveBridge.integration?.businessAccountId || '');
      setManualPhoneId((prev) => prev || liveBridge.integration?.phoneNumberId || '');
      setConnectError(null);
      setConnectVerified(false);
    }
  }, [isConnectModalOpen, liveBridge?.integration]);
  const connectModalRef = useRef<HTMLDivElement>(null);

  useAccessibleOverlay({
    isOpen: isConnectModalOpen,
    onClose: () => {
      setIsConnectModalOpen(false);
      setConnectVerified(false);
    },
    containerRef: connectModalRef,
    lockScroll: true,
    trapFocus: true,
    restoreFocus: true,
  });

  const {
    width: inspectorWidth,
    isResizing: isResizingInspector,
    startResize: startResizeInspector,
  } = useHorizontalResize({
    initialWidth: 390,
    minWidth: 320,
    maxWidth: 520,
    maxRatio: 0.42,
    rightOffset: 8,
  });

  const callbackUrl = liveBridge?.integration?.callbackUrl || 'https://ingress.foyer.app/webhooks/whatsapp';
  const wabaIdDisplay = isLive
    ? liveBridge?.integration?.businessAccountId || '—'
    : '106540352242922';
  const verifyTokenDisplay = isLive
    ? liveBridge?.integration?.hasVerifyToken
      ? 'Configured (hidden)'
      : 'Not configured'
    : 'foyer_prod_verify_9981a_sec';

  const numbersList: WabaNumber[] = isLive
    ? liveBridge?.integration
      ? [
          {
            id: liveBridge.integration.phoneNumberId || 'live-number',
            label: liveBridge.integration.phoneNumberId || 'Connected Phone ID',
            displayNumber: liveBridge.integration.phoneNumberId || 'Not configured',
            verifiedName: workspaceName || 'Workspace WABA',
            description: liveBridge.integration.enabled
              ? `Webhook ${liveBridge.integration.webhookStatus}`
              : 'Disabled',
            phoneId: liveBridge.integration.phoneNumberId,
            quality:
              liveBridge.integration.phoneVerificationStatus === 'failed'
                ? 'RED'
                : liveBridge.integration.phoneVerificationStatus === 'verified' &&
                    liveBridge.integration.webhookStatus !== 'pending'
                  ? 'GREEN'
                  : 'YELLOW',
            codeStatus:
              liveBridge.integration.phoneVerificationStatus === 'verified'
                ? 'VERIFIED'
                : 'EXPIRED',
            environment: liveBridge.integration.enabled ? 'Production' : 'Sandbox',
          },
        ]
      : []
    : WABA_NUMBERS;

  const templatesList: MessageTemplate[] = isLive
    ? (liveBridge?.templates ?? []).map((t) => {
        const upperCat = t.category.toUpperCase();
        const category: MessageTemplate['category'] =
          upperCat === 'MARKETING' || upperCat === 'AUTHENTICATION'
            ? upperCat
            : 'UTILITY';
        return {
          id: t.id,
          name: t.name,
          category,
          language: t.language,
          status:
            t.status === 'approved'
              ? 'APPROVED'
              : t.status === 'pending'
                ? 'IN_REVIEW'
                : 'REJECTED',
          quality:
            t.status === 'approved'
              ? 'HIGH'
              : t.status === 'pending'
                ? 'PENDING'
                : 'MEDIUM',
          body: t.body,
          rejectionReason: t.rejectionReason ?? undefined,
        };
      })
    : MESSAGE_TEMPLATES;

  const selectedNumber =
    numbersList.find((n) => n.id === selectedNumberId) || numbersList[0];
  const selectedPipeline =
    PIPELINES.find((p) => p.id === selectedPipelineId) || PIPELINES[0];
  const selectedTemplate =
    templatesList.find((t) => t.id === selectedTemplateId) || templatesList[0];

  const filteredPipelines = PIPELINES.filter((p) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.identifier.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const filteredTemplates = templatesList.filter((t) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.status.toLowerCase().includes(q)
    );
  });

  const handleCopy = (val: string, key: string) => {
    navigator.clipboard.writeText(val);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1600);
  };

  const handleRefresh = async () => {
    if (isLive && liveBridge) {
      setIsRefreshing(true);
      try {
        if (activeTab === 'templates') {
          await liveBridge.onSyncTemplates();
        } else {
          await liveBridge.onRefreshLifecycle();
        }
      } finally {
        setIsRefreshing(false);
      }
      return;
    }
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 600);
  };

  const renderQualityBadge = (quality: WabaNumber['quality']) => {
    if (quality === 'GREEN') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full bg-[var(--badge-ok-bg)] border border-[var(--badge-ok-border)] text-[var(--badge-ok-fg)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--badge-ok-dot)]" />
          High (Green)
        </span>
      );
    }
    if (quality === 'YELLOW') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full bg-[var(--badge-warn-bg)] border border-[var(--badge-warn-border)] text-[var(--badge-warn-fg)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--badge-warn-dot)]" />
          Medium (Yellow)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-full bg-[var(--badge-err-bg)] border border-[var(--badge-err-border)] text-[var(--badge-err-fg)]">
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--badge-err-dot)]" />
        Low (Red)
      </span>
    );
  };

  const inspectorPanelBody = (
    <div className="w-full h-full flex flex-col overflow-y-auto scrollbar-thin">
      {/* Inspector Header */}
      <div className="h-[52px] md:h-[48px] px-4 border-b border-[var(--edge-row-div-alt)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-5 h-full text-[12.5px]">
          <button
            type="button"
            onClick={() => setInspectorTab('editor')}
            className={`h-full flex items-center font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              inspectorTab === 'editor'
                ? 'text-[var(--fg-primary)] border-[var(--fg-primary)]'
                : 'text-[var(--fg-muted)] border-transparent hover:text-[var(--fg-primary)]'
            }`}
          >
            Details
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('code')}
            className={`h-full flex items-center font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              inspectorTab === 'code'
                ? 'text-[var(--fg-primary)] border-[var(--fg-primary)]'
                : 'text-[var(--fg-muted)] border-transparent hover:text-[var(--fg-primary)]'
            }`}
          >
            Payload / Config
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono text-[var(--fg-subtle)] uppercase">
            {activeTab === 'pipelines'
              ? selectedPipeline.id
              : activeTab === 'numbers'
              ? selectedNumber?.environment || 'WABA'
              : selectedTemplate?.category || 'TEMPLATES'}
          </span>
          {!isDesktop && (
            <button
              type="button"
              onClick={() => setIsMobileInspectorOpen(false)}
              aria-label="Close inspector"
              className="min-w-[44px] min-h-[44px] -mr-2 rounded-lg flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Inspector Body */}
      {inspectorTab === 'code' ? (
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between text-[12px] text-[var(--fg-muted)]">
            <span>Webhook Payload JSON Preview</span>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  JSON.stringify({ object: 'whatsapp_business_account' }, null, 2),
                  'json'
                )
              }
              className="text-[var(--fg-primary)] hover:underline cursor-pointer text-[11px]"
            >
              {copiedField === 'json' ? 'Copied' : 'Copy JSON'}
            </button>
          </div>
          <pre className="p-4 rounded-xl bg-[var(--app-code)] border border-[var(--edge-card-alt)] font-mono text-[11px] text-[var(--fg-secondary)] overflow-x-auto max-w-full leading-relaxed select-text">
            {`{
  "object": "whatsapp_business_account",
  "entry": [
    {
      "id": "${wabaIdDisplay}",
      "changes": [
        {
          "value": {
            "messaging_product": "whatsapp",
            "metadata": {
              "display_phone_number": "${selectedNumber?.displayNumber || '+62...'}",
              "phone_number_id": "${selectedNumber?.phoneId || 'phone_number_id'}"
            },
            "contacts": [{ "profile": { "name": "Customer" }, "wa_id": "6282267933452" }],
            "messages": [{
              "from": "6282267933452",
              "id": "wamid.HBgNNjI4MjI2NzkzMzQ1Mg",
              "type": "text",
              "text": { "body": "Halo paket saya kapan sampai?" }
            }]
          },
          "field": "messages"
        }
      ]
    }
  ]
}`}
          </pre>
        </div>
      ) : activeTab === 'numbers' ? (
        <div className="p-4 sm:p-5 space-y-6 text-[13px]">
          {selectedNumber ? (
            <div className="bg-[var(--app-modal)] border border-[var(--edge-card-alt)] rounded-xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold text-[var(--fg-primary)]">
                    {selectedNumber.displayNumber}
                  </h3>
                  <div className="text-[12px] text-[var(--fg-muted)] mt-0.5 truncate">
                    {selectedNumber.verifiedName}
                  </div>
                </div>
                {renderQualityBadge(selectedNumber.quality)}
              </div>

              <div className="pt-2.5 border-t border-[var(--edge-card-alt)] text-[12px] space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--fg-subtle)]">Phone Number ID</span>
                  <span className="text-[var(--fg-primary)] font-mono truncate">{selectedNumber.phoneId}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--fg-subtle)]">Verify Token</span>
                  <span className="text-[var(--fg-primary)] font-mono truncate">{verifyTokenDisplay}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[var(--app-modal)] border border-[var(--edge-card-alt)] rounded-xl p-4 text-[12.5px] text-[var(--fg-muted)]">
              No phone number connected yet.
            </div>
          )}

          <div>
            <div className="text-[11px] font-medium text-[var(--fg-subtle)] uppercase tracking-wider mb-2.5">
              Subscribed Webhook Fields
            </div>
            <div className="space-y-2">
              {WEBHOOK_SUBSCRIPTIONS.map((sub) => (
                <div
                  key={sub.field}
                  className="p-3 rounded-xl bg-[var(--app-modal)] border border-[var(--edge-card-alt)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-mono text-[var(--fg-primary)] truncate">{sub.field}</div>
                    <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">{sub.desc}</div>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-[var(--badge-ok-dot)] shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : activeTab === 'templates' ? (
        <div className="p-4 sm:p-5 space-y-5 text-[13px]">
          {selectedTemplate ? (
            <>
              <div className="bg-[var(--app-modal)] border border-[var(--edge-card-alt)] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] font-mono font-medium text-[var(--fg-primary)] truncate">
                    {selectedTemplate.name}
                  </h3>
                  <span className="text-[11px] text-[var(--fg-muted)] shrink-0">
                    {selectedTemplate.language}
                  </span>
                </div>
                <p className="text-[12.5px] text-[var(--fg-secondary)] leading-relaxed bg-[var(--app-bot-input-bg)] border border-[var(--edge-bot-trace)] rounded-lg p-3 select-text">
                  {selectedTemplate.body}
                </p>
              </div>

              {selectedTemplate.rejectionReason && (
                <div className="rounded-xl bg-[var(--badge-err-bg)] border border-[var(--badge-err-border)] p-3.5 flex items-start gap-2.5 text-[12px] text-[var(--badge-err-body)]">
                  <AlertTriangle className="w-4 h-4 text-[var(--badge-err-dot)] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-medium text-[var(--badge-err-heading)]">Meta Rejection Reason</div>
                    <p className="mt-0.5 text-[var(--badge-err-body)] leading-relaxed">
                      {selectedTemplate.rejectionReason}
                    </p>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="bg-[var(--app-modal)] border border-[var(--edge-card-alt)] rounded-xl p-4 text-[12.5px] text-[var(--fg-muted)]">
              Select a template or sync templates from Meta Graph API.
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 sm:p-5 space-y-6 text-[13px]">
          <div className="bg-[var(--app-card)] border border-[var(--edge-card)] rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-[15.5px] font-semibold text-[var(--fg-primary)]">
                  {selectedPipeline.name}
                </h3>
                <div className="text-[11.5px] font-mono text-[var(--fg-muted)] mt-1 break-all">
                  {selectedPipeline.identifier}
                </div>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--badge-200-bg)] border border-[var(--badge-200-border)] text-[var(--badge-200-fg)] font-medium shrink-0">
                200 OK
              </span>
            </div>

            <div className="pt-2 border-t border-[var(--edge-card-inner)] text-[12px] text-[var(--fg-icon-alt)] space-y-1">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-subtle)]">Target Handler</span>
                <span className="text-[var(--fg-primary)] font-mono">foyer.ingress.v23</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--fg-subtle)]">Security Layer</span>
                <span className="text-[var(--fg-primary)] font-mono">Cloudflare HMAC-256</span>
              </div>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[var(--fg-subtle)] uppercase tracking-wider mb-2">
              Live Edge Trace Log
            </div>
            <div className="p-3 rounded-lg bg-[var(--app-code)] border border-[var(--edge-bot-trace)] font-mono text-[11px] text-[var(--fg-icon-alt)] leading-relaxed select-text break-all">
              {selectedPipeline.sampleLog}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[var(--fg-subtle)] uppercase tracking-wider mb-2">
              Dimensions ({selectedPipeline.dimensions.length})
            </div>
            <div className="bg-[var(--app-modal)] border border-[var(--edge-card-alt)] rounded-xl divide-y divide-[var(--edge-row-div-alt)]">
              {selectedPipeline.dimensions.map((d) => (
                <div
                  key={d.label}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12px]"
                >
                  <span className="text-[var(--fg-secondary)]">{d.label}</span>
                  <span className="text-[var(--fg-subtle)] font-mono text-[11px] text-right">{d.type}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[var(--fg-subtle)] uppercase tracking-wider mb-2">
              Metrics ({selectedPipeline.metrics.length})
            </div>
            <div className="bg-[var(--app-modal)] border border-[var(--edge-card-alt)] rounded-xl divide-y divide-[var(--edge-row-div-alt)]">
              {selectedPipeline.metrics.map((m) => (
                <div
                  key={m.label}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12px]"
                >
                  <span className="text-[var(--fg-secondary)]">{m.label}</span>
                  <span className="text-[var(--fg-primary)] font-mono font-medium">{m.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent text-[var(--fg-primary)] relative overflow-hidden select-none">
      {/* Top Header Bar: Shared PageHeader (<1024px) & Exact 48px Desktop Header (>=1024px) */}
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
              <button
                type="button"
                onClick={() => setIsConnectModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:opacity-90 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="sm:hidden">Connect</span>
                <span className="hidden sm:inline">{hasData ? 'Configure WABA' : 'Connect number'}</span>
              </button>
            ) : hasData ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setIsConnectModalOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:opacity-90 transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="sm:hidden">Connect</span>
                  <span className="hidden sm:inline">Connect number</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoHasData(false)}
                  className="flex items-center gap-1.5 p-2 sm:px-2.5 sm:py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-all cursor-pointer"
                  title="Switch back to pristine empty state"
                  aria-label="Switch back to empty state"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Empty state</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setDemoHasData(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
                title="Load live demo state"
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
                onClick={onToggleSidebar}
                className="p-1.5 -ml-2 mr-2 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer"
                title="Open sidebar (Cmd+B)"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            )}
            <h1 className="text-[13.5px] font-medium text-[var(--fg-primary-90)]">WABA Gateway</h1>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2">
            {isLive ? (
              <button
                type="button"
                onClick={() => setIsConnectModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:opacity-90 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{hasData ? 'Configure WABA' : 'Connect number'}</span>
              </button>
            ) : hasData ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsConnectModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:opacity-90 transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Connect number</span>
                </button>
                <button
                  onClick={() => setDemoHasData(false)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
                  title="Switch back to pristine empty state"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Empty state</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => setDemoHasData(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
                title="Load live demo state"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Live demo state</span>
              </button>
            )}
          </div>
        </header>
      )}

      {/* ========================================================================= */}
      {/* LOADING STATE                                                             */}
      {/* ========================================================================= */}
      {isLive && liveBridge?.loading ? (
        <div className="flex-1 flex items-center justify-center">
          <SpinnerBars />
        </div>
      ) : !hasData ? (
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
            {isLive
              ? 'Connect your Meta WhatsApp Business Account via Cloud API credentials and monitor edge webhook ingress.'
              : 'Connect your Meta WhatsApp Business Account via Embedded Signup and monitor edge webhook ingress.'}
          </p>

          <button
            type="button"
            data-touch-target="primary"
            onClick={() => (isLive ? setIsConnectModalOpen(true) : setDemoHasData(true))}
            className="min-h-[44px] md:min-h-0 px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[13px] font-medium hover:opacity-90 transition-all cursor-pointer"
          >
            Connect WhatsApp API
          </button>
        </div>
      ) : (
        /* ========================================================================= */
        /* STATE B: UNIFIED WABA HEALTH + PIPELINES/NUMBERS/TEMPLATES + INSPECTOR    */
        /* ========================================================================= */
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Left Main Column */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* WABA Account Health & Portfolio Tier Strip */}
            <div className="px-3 sm:px-6 pt-3.5 sm:pt-4 pb-2.5 sm:pb-3 border-b border-[var(--edge-row-div)] bg-[var(--app-strip-header)] shrink-0 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 max-w-full">
                  {numbersList.length > 0 && (
                    <SteepDropdown
                      value={selectedNumber?.id || numbersList[0].id}
                      onChange={setSelectedNumberId}
                      options={numbersList}
                      headerTitle="Meta WhatsApp Cloud API v23.0"
                      widthClass="w-[min(280px,calc(100vw-32px))] sm:w-[280px]"
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopy(wabaIdDisplay, 'waba')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--app-card)] border border-[var(--edge-card-inner)] text-[11.5px] text-[var(--fg-icon-alt)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
                    title="Copy WABA ID"
                  >
                    <span className="text-[var(--fg-faint)]">WABA</span>
                    <span className="font-mono text-[var(--fg-body)]">{wabaIdDisplay}</span>
                    {copiedField === 'waba' ? (
                      <Check className="w-3 h-3 text-[var(--badge-ok-dot)]" />
                    ) : (
                      <Copy className="w-3 h-3 text-[var(--fg-faint)]" />
                    )}
                  </button>

                  {selectedNumber && renderQualityBadge(selectedNumber.quality)}
                </div>

                {/* Portfolio Tier Meter */}
                <div className="flex items-center gap-2 sm:gap-3 text-[11.5px]">
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--fg-muted)]">Portfolio limit:</span>
                    <span className="text-[var(--fg-primary)] font-medium">Tier 2 (2,000 / 24h)</span>
                  </div>
                  <div className="w-20 h-1.5 rounded-full bg-[var(--app-progress-bg)] overflow-hidden hidden sm:block">
                    <div className="h-full w-[57%] rounded-full bg-[var(--badge-ok-dot)]" />
                  </div>
                  <span className="text-[var(--fg-faint)] tabular-nums hidden sm:inline">1,140 / 2K</span>
                </div>
              </div>

              {/* Clean Underline Tabs + Quick Search & Actions */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3 pt-1">
                <div className="flex items-center gap-3.5 sm:gap-5 text-[12px] sm:text-[12.5px] overflow-x-auto scrollbar-none max-w-full">
                  {(
                    [
                      { id: 'pipelines', label: 'Webhook Pipelines', shortLabel: 'Pipelines' },
                      { id: 'numbers', label: `Phone Numbers (${numbersList.length})`, shortLabel: `Numbers (${numbersList.length})` },
                      { id: 'templates', label: `Templates (${templatesList.length})`, shortLabel: `Templates (${templatesList.length})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      data-testid={`gateway-tab-${tab.id}`}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setSearchFilter('');
                      }}
                      className={`pb-2 border-b-2 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        activeTab === tab.id
                          ? 'border-[var(--fg-primary)] text-[var(--fg-primary)]'
                          : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                      }`}
                    >
                      <span className="sm:hidden">{tab.shortLabel}</span>
                      <span className="hidden sm:inline">{tab.label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 pb-1 sm:pb-1.5 w-full sm:w-auto">
                  {activeTab !== 'numbers' && (
                    <div className="relative flex-1 sm:flex-none">
                      <Search className="w-3.5 h-3.5 text-[var(--fg-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        data-testid="gateway-search-input"
                        value={searchFilter}
                        onChange={(e) => setSearchFilter(e.target.value)}
                        placeholder={
                          activeTab === 'pipelines'
                            ? 'Search pipelines...'
                            : 'Search templates...'
                        }
                        className="h-9 md:h-7 pl-8 pr-2.5 rounded-lg bg-[var(--app-input-alt)] border border-[var(--edge-card)] text-[16px] md:text-[12px] text-[var(--fg-primary)] placeholder-[var(--fg-subtle)] outline-none w-full sm:w-[160px] sm:focus:w-[200px] transition-all select-text"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopy(callbackUrl, 'url')}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 md:py-1 rounded-lg text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer shrink-0"
                    title="Copy Meta Ingress Callback URL"
                  >
                    {copiedField === 'url' ? (
                      <Check className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">{copiedField === 'url' ? 'Copied' : 'Callback URL'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="p-2 md:p-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer shrink-0"
                    title="Sync with Meta Graph API"
                    aria-label="Sync with Meta Graph API"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isRefreshing || liveBridge?.syncing ? 'animate-spin' : ''}`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable List / Table Area */}
            <div className={`flex-1 overflow-auto scrollbar-thin p-3 sm:p-5 ${isMobile ? 'pb-[calc(76px+env(safe-area-inset-bottom))]' : ''}`}>
              {isMobile ? (
                /* Mobile (<768px): Stacked Cards */
                <div className="space-y-2">
                  {activeTab === 'pipelines' &&
                    filteredPipelines.map((pipe) => {
                      const isSelected = selectedPipelineId === pipe.id && isMobileInspectorOpen;
                      return (
                        <button
                          key={pipe.id}
                          type="button"
                          data-testid={`gateway-mobile-card-${pipe.id}`}
                          onClick={() => {
                            setSelectedPipelineId(pipe.id);
                            setIsMobileInspectorOpen(true);
                          }}
                          className={`w-full text-left rounded-xl border p-3.5 min-h-[68px] transition-colors cursor-pointer space-y-2 ${
                            isSelected
                              ? 'bg-[var(--app-table-row-selected-alt)] border-[var(--edge-strong)]'
                              : 'bg-[var(--app-table-alt)] border-[var(--edge-card-alt)] hover:bg-[var(--app-table-row-hover-alt)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-medium text-[13.5px] text-[var(--fg-primary)] flex items-center gap-2 min-w-0">
                              <span className="w-2 h-2 rounded-full bg-[var(--badge-ok-dot)] shrink-0" />
                              <span className="truncate">{pipe.name}</span>
                            </span>
                            <span className="text-[11.5px] font-mono tabular-nums text-[var(--fg-primary)] shrink-0">
                              {pipe.events24h}
                            </span>
                          </div>
                          <div className="text-[11.5px] font-mono text-[var(--fg-muted)] truncate">
                            {pipe.identifier} · {pipe.latency}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {pipe.tags.map((t) => (
                              <span
                                key={t}
                                className="text-[10.5px] px-2 py-0.5 rounded-full bg-[var(--app-card)] border border-[var(--edge-modal)] text-[var(--fg-icon-alt)]"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </button>
                      );
                    })}

                  {activeTab === 'numbers' &&
                    numbersList.map((num) => {
                      const isSelected = selectedNumberId === num.id && isMobileInspectorOpen;
                      return (
                        <button
                          key={num.id}
                          type="button"
                          data-testid={`gateway-mobile-card-${num.id}`}
                          onClick={() => {
                            setSelectedNumberId(num.id);
                            setIsMobileInspectorOpen(true);
                          }}
                          className={`w-full text-left rounded-xl border p-3.5 min-h-[68px] transition-colors cursor-pointer space-y-2 ${
                            isSelected
                              ? 'bg-[var(--app-table-row-selected-alt)] border-[var(--edge-strong)]'
                              : 'bg-[var(--app-table-alt)] border-[var(--edge-card-alt)] hover:bg-[var(--app-table-row-hover-alt)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-medium text-[13.5px] text-[var(--fg-primary)] flex items-center gap-2">
                              <Phone className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                              <span>{num.displayNumber}</span>
                            </span>
                            {renderQualityBadge(num.quality)}
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--fg-muted)]">
                            <span className="truncate">{num.verifiedName}</span>
                            <span className="font-mono text-[11px] text-[var(--badge-ok-fg)] shrink-0">
                              {num.codeStatus}
                            </span>
                          </div>
                        </button>
                      );
                    })}

                  {activeTab === 'templates' &&
                    filteredTemplates.map((tpl) => {
                      const isSelected = selectedTemplateId === tpl.id && isMobileInspectorOpen;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          data-testid={`gateway-mobile-card-${tpl.id}`}
                          onClick={() => {
                            setSelectedTemplateId(tpl.id);
                            setIsMobileInspectorOpen(true);
                          }}
                          className={`w-full text-left rounded-xl border p-3.5 min-h-[68px] transition-colors cursor-pointer space-y-2 ${
                            isSelected
                              ? 'bg-[var(--app-table-row-selected-alt)] border-[var(--edge-strong)]'
                              : 'bg-[var(--app-table-alt)] border-[var(--edge-card-alt)] hover:bg-[var(--app-table-row-hover-alt)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[12.5px] text-[var(--fg-primary)] flex items-center gap-2 min-w-0">
                              <FileCode2 className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                              <span className="truncate">{tpl.name}</span>
                            </span>
                            <span
                              className={`text-[10.5px] px-2 py-0.5 rounded-full border shrink-0 ${
                                tpl.status === 'APPROVED'
                                  ? 'bg-[var(--badge-ok-bg)] border-[var(--badge-ok-border)] text-[var(--badge-ok-fg)]'
                                  : tpl.status === 'IN_REVIEW'
                                  ? 'bg-[var(--badge-warn-bg)] border-[var(--badge-warn-border)] text-[var(--badge-warn-fg)]'
                                  : 'bg-[var(--badge-err-bg)] border-[var(--badge-err-border)] text-[var(--badge-err-fg)]'
                              }`}
                            >
                              {tpl.status}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11.5px] text-[var(--fg-muted)]">
                            <span>{tpl.category} · {tpl.language}</span>
                            <span>{tpl.quality}</span>
                          </div>
                        </button>
                      );
                    })}
                </div>
              ) : (
                <>
                  {activeTab === 'pipelines' && (
                    <div className="rounded-xl border border-[var(--edge-card-alt)] overflow-x-auto bg-[var(--app-table-alt)]">
                      <table className="w-full min-w-[600px] lg:min-w-0 text-left text-[12.5px]">
                        <thead>
                          <tr className="border-b border-[var(--edge-card-alt)] text-[var(--fg-subtle)] text-[11.5px] font-normal bg-[var(--app-strip-header)]">
                            <th className="py-2.5 px-4 font-normal">Pipeline</th>
                            <th className="py-2.5 px-3 font-normal">Identifier</th>
                            <th className="py-2.5 px-3 font-normal">Security</th>
                            <th className="py-2.5 px-3 font-normal">Latency</th>
                            <th className="py-2.5 px-4 text-right font-normal">Events (24h)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--edge-row-div-alt)]">
                          {filteredPipelines.map((pipe) => {
                            const isSelected = selectedPipelineId === pipe.id;
                            return (
                              <tr
                                key={pipe.id}
                                onClick={() => {
                                  setSelectedPipelineId(pipe.id);
                                  if (!isDesktop) setIsMobileInspectorOpen(true);
                                }}
                                className={`transition-colors cursor-pointer select-none ${
                                  isSelected
                                    ? 'bg-[var(--app-table-row-selected-alt)] text-[var(--fg-primary)]'
                                    : 'hover:bg-[var(--app-table-row-hover-alt)] text-[var(--fg-secondary)]'
                                }`}
                              >
                                <td className="py-3 px-4 font-medium text-[var(--fg-primary)] flex items-center gap-2.5">
                                  <span className="w-2 h-2 rounded-full bg-[var(--badge-ok-dot)] shrink-0" />
                                  <span className="truncate">{pipe.name}</span>
                                </td>
                                <td className="py-3 px-3 font-mono text-[11.5px] text-[var(--fg-muted)]">
                                  {pipe.identifier}
                                </td>
                                <td className="py-3 px-3">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    {pipe.tags.map((t) => (
                                      <span
                                        key={t}
                                        className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--app-card)] border border-[var(--edge-modal)] text-[var(--fg-icon-alt)]"
                                      >
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-[var(--fg-icon-alt)] font-mono text-[11.5px]">
                                  {pipe.latency}
                                </td>
                                <td className="py-3 px-4 text-right tabular-nums font-medium text-[var(--fg-primary)]">
                                  {pipe.events24h}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {activeTab === 'numbers' && (
                    <div className="rounded-xl border border-[var(--edge-card-alt)] overflow-x-auto bg-[var(--app-table-alt)]">
                      <table className="w-full min-w-[600px] lg:min-w-0 text-left text-[12.5px]">
                        <thead>
                          <tr className="border-b border-[var(--edge-card-alt)] text-[var(--fg-subtle)] text-[11.5px] font-normal bg-[var(--app-strip-header)]">
                            <th className="py-2.5 px-4 font-normal">Phone Number</th>
                            <th className="py-2.5 px-3 font-normal">Verified Name</th>
                            <th className="py-2.5 px-3 font-normal">Quality Rating</th>
                            <th className="py-2.5 px-3 font-normal">Code Status</th>
                            <th className="py-2.5 px-4 text-right font-normal">Phone ID</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--edge-row-div-alt)]">
                          {numbersList.map((num) => {
                            const isSelected = selectedNumberId === num.id;
                            return (
                              <tr
                                key={num.id}
                                onClick={() => {
                                  setSelectedNumberId(num.id);
                                  if (!isDesktop) setIsMobileInspectorOpen(true);
                                }}
                                className={`transition-colors cursor-pointer select-none ${
                                  isSelected
                                    ? 'bg-[var(--app-table-row-selected-alt)] text-[var(--fg-primary)]'
                                    : 'hover:bg-[var(--app-table-row-hover-alt)] text-[var(--fg-secondary)]'
                                }`}
                              >
                                <td className="py-3 px-4 font-medium text-[var(--fg-primary)] flex items-center gap-2.5">
                                  <Phone className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                                  <span>{num.displayNumber}</span>
                                </td>
                                <td className="py-3 px-3 text-[var(--fg-body)]">{num.verifiedName}</td>
                                <td className="py-3 px-3">{renderQualityBadge(num.quality)}</td>
                                <td className="py-3 px-3">
                                  <span className="text-[11px] font-mono text-[var(--badge-ok-fg)]">
                                    {num.codeStatus}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right font-mono text-[11.5px] text-[var(--fg-muted)]">
                                  {num.phoneId}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {activeTab === 'templates' && (
                    <div className="rounded-xl border border-[var(--edge-card-alt)] overflow-x-auto bg-[var(--app-table-alt)]">
                      <table className="w-full min-w-[600px] lg:min-w-0 text-left text-[12.5px]">
                        <thead>
                          <tr className="border-b border-[var(--edge-card-alt)] text-[var(--fg-subtle)] text-[11.5px] font-normal bg-[var(--app-strip-header)]">
                            <th className="py-2.5 px-4 font-normal">Template Name</th>
                            <th className="py-2.5 px-3 font-normal">Category</th>
                            <th className="py-2.5 px-3 font-normal">Language</th>
                            <th className="py-2.5 px-3 font-normal">Status</th>
                            <th className="py-2.5 px-4 text-right font-normal">Quality</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--edge-row-div-alt)]">
                          {filteredTemplates.map((tpl) => {
                            const isSelected = selectedTemplateId === tpl.id;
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
                                <td className="py-3 px-3">
                                  <span
                                    className={`text-[10.5px] px-2 py-0.5 rounded-full border ${
                                      tpl.status === 'APPROVED'
                                        ? 'bg-[var(--badge-ok-bg)] border-[var(--badge-ok-border)] text-[var(--badge-ok-fg)]'
                                        : tpl.status === 'IN_REVIEW'
                                        ? 'bg-[var(--badge-warn-bg)] border-[var(--badge-warn-border)] text-[var(--badge-warn-fg)]'
                                        : 'bg-[var(--badge-err-bg)] border-[var(--badge-err-border)] text-[var(--badge-err-fg)]'
                                    }`}
                                  >
                                    {tpl.status}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right text-[11.5px] text-[var(--fg-icon-alt)]">
                                  {tpl.quality}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Right Column: Resizable Docked Inspector Pane (>=1024px) */}
          {isDesktop && (
            <div className="flex h-full shrink-0 items-stretch relative">
              <div
                onMouseDown={startResizeInspector}
                title="Drag to resize inspector"
                className="absolute -left-1 top-0 bottom-0 w-2 cursor-col-resize z-30 flex items-center justify-center group"
              >
                <div
                  className={`w-[2px] h-10 rounded-full transition-colors ${
                    isResizingInspector
                      ? 'bg-[var(--resize-handle-active)]'
                      : 'bg-transparent group-hover:bg-[var(--edge-strong)]'
                  }`}
                />
              </div>

              <motion.aside
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: inspectorWidth, opacity: 1 }}
                transition={
                  isResizingInspector
                    ? { duration: 0 }
                    : { type: 'spring', bounce: 0, duration: 0.34 }
                }
                className="shrink-0 max-w-[42%] xl:max-w-none border-l border-[var(--edge-hairline)] bg-[var(--app-drawer)] overflow-hidden"
              >
                {inspectorPanelBody}
              </motion.aside>
            </div>
          )}

          {/* Overlay Gateway Inspector Drawer (<1024px) */}
          <ResponsiveSheet
            isOpen={!isDesktop && isMobileInspectorOpen}
            onClose={() => setIsMobileInspectorOpen(false)}
            variant="drawer"
            side="right"
            ariaLabel="Gateway resource inspector"
            testId="gateway-inspector-sheet"
            className="bg-[var(--app-drawer)]"
          >
            {inspectorPanelBody}
          </ResponsiveSheet>
        </div>
      )}

      {/* Connect WhatsApp Number Modal (Manual Cloud API + Embedded Signup) */}
      {isConnectModalOpen && (
        <div className="fixed inset-0 z-50 bg-[var(--app-scrim-soft)] backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0"
            onClick={() => {
              setIsConnectModalOpen(false);
              setConnectVerified(false);
            }}
            aria-hidden="true"
          />
          <div
            ref={connectModalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Connect WhatsApp Business Number"
            data-testid="gateway-connect-modal"
            tabIndex={-1}
            className="relative z-10 w-full max-w-[500px] max-h-[92dvh] sm:max-h-[90vh] flex flex-col bg-[var(--app-sheet)] border-t sm:border border-[var(--edge-card-mid)] rounded-t-2xl sm:rounded-2xl shadow-[var(--shadow-modal)] overflow-hidden outline-none"
          >
            {/* Modal Header */}
            <div className="px-5 sm:px-6 pt-4 sm:pt-5 pb-0 border-b border-[var(--edge-bot-trace)] shrink-0">
              <div className="flex items-center justify-between mb-3 gap-2">
                <h3 className="text-[15px] font-semibold text-[var(--fg-primary)] truncate">
                  Connect WhatsApp Business Number
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsConnectModalOpen(false);
                    setConnectVerified(false);
                  }}
                  aria-label="Close modal"
                  className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 md:p-1 -mr-2 md:mr-0 rounded-lg flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--edge-bot-trace)] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-5 text-[12.5px] overflow-x-auto scrollbar-none">
                <button
                  type="button"
                  onClick={() => setConnectMode('manual')}
                  className={`pb-2.5 border-b-2 font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    connectMode === 'manual'
                      ? 'border-[var(--fg-primary)] text-[var(--fg-primary)]'
                      : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  Manual Cloud API
                </button>
                <button
                  type="button"
                  onClick={() => setConnectMode('embedded')}
                  className={`pb-2.5 border-b-2 font-medium transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                    connectMode === 'embedded'
                      ? 'border-[var(--fg-primary)] text-[var(--fg-primary)]'
                      : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  <span>Embedded Signup</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--app-table-row-selected-alt)] text-[var(--fg-muted)]">
                    1-click
                  </span>
                </button>
              </div>
            </div>

            {connectMode === 'manual' ? (
              <div className="p-5 sm:p-6 pb-[max(20px,env(safe-area-inset-bottom))] sm:pb-6 space-y-4 overflow-y-auto scrollbar-thin">
                {/* Step 1: Copy Webhook Info for Meta App */}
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
                      <span className="font-mono text-[var(--fg-secondary)] truncate">
                        {callbackUrl}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(callbackUrl, 'modal-url')}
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
                      {isLive ? (
                        <>
                          <input
                            type="text"
                            value={manualVerifyToken}
                            onChange={(e) => setManualVerifyToken(e.target.value)}
                            placeholder={
                              liveBridge?.integration?.hasVerifyToken
                                ? 'Configured (enter to rotate)'
                                : 'Enter or generate verify token'
                            }
                            className="flex-1 min-w-0 bg-transparent font-mono text-[12px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setManualVerifyToken(
                                `wabrix_verify_${Math.random().toString(36).slice(2, 10)}`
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
                        </>
                      ) : (
                        <>
                          <span className="font-mono text-[var(--fg-secondary)] truncate">
                            foyer_prod_verify_9981a_sec
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy('foyer_prod_verify_9981a_sec', 'modal-token')}
                            className="text-[var(--fg-muted)] hover:text-[var(--fg-primary)] shrink-0 cursor-pointer p-1"
                          >
                            {copiedField === 'modal-token' ? (
                              <Check className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Step 2: Meta Cloud API Credentials */}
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
                      {showManualSecrets ? (
                        <EyeOff className="w-3 h-3" />
                      ) : (
                        <Eye className="w-3 h-3" />
                      )}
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
                        placeholder="106540352242922"
                        className="w-full rounded-lg bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] focus:border-[var(--edge-strong)] px-3 py-2 text-[16px] md:text-[12px] font-mono text-[var(--fg-primary)] placeholder-[var(--fg-placeholder-dim)] focus:outline-none select-text"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-[var(--fg-editorial-muted)]">Phone Number ID</label>
                      <input
                        type="text"
                        value={manualPhoneId}
                        onChange={(e) => setManualPhoneId(e.target.value)}
                        placeholder="109283746501928"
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
                      placeholder="EAAG..."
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
                      placeholder="32-char Meta App Secret"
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
                    <span>Credentials verified. Webhook &amp; Cloud API v23.0 connected.</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsConnectModalOpen(false);
                      setConnectVerified(false);
                      setConnectError(null);
                    }}
                    className="min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-full text-[12.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(liveBridge?.saving)}
                    onClick={async () => {
                      if (!isLive || !liveBridge) {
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
                          err instanceof Error ? err.message : 'Failed to save WABA credentials'
                        );
                      }
                    }}
                    className="min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {liveBridge?.saving
                      ? 'Saving...'
                      : connectVerified
                        ? 'Connected'
                        : 'Verify & connect'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-5 sm:p-6 pb-[max(20px,env(safe-area-inset-bottom))] sm:pb-6 space-y-4 overflow-y-auto scrollbar-thin">
                <p className="text-[13px] text-[var(--fg-muted)] leading-relaxed">
                  Launch Meta Embedded Signup to link your Business Portfolio, provision a WhatsApp Account (WAAC), and bind webhook subscriptions automatically in one popup.
                </p>

                <div className="rounded-xl bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] p-3.5 space-y-2 text-[12px] text-[var(--fg-secondary)]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                    <span>Auto-generates System User Access Token</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--badge-ok-dot)]" />
                    <span>Subscribes Cloud API v23.0 webhooks with HMAC-256</span>
                  </div>
                </div>

                <p className="text-[11.5px] text-[var(--fg-faint)]">
                  Requires Meta Tech Provider verification &amp; approved WhatsApp permissions.
                </p>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsConnectModalOpen(false)}
                    className="min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-full text-[12.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsConnectModalOpen(false)}
                    className="min-h-[44px] sm:min-h-0 px-4 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12.5px] font-medium hover:opacity-90 cursor-pointer"
                  >
                    Launch Meta Embedded Signup
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
