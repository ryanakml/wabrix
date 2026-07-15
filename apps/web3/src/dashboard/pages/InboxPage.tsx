import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Sparkles,
  RotateCcw,
  PanelLeft,
  Menu,
  Search,
  Play,
  Pause,
  Plus,
  AtSign,
  Clock,
  ArrowUp,
  X,
  User,
  Copy,
  Check,
  Diamond,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  Mic,
  Info,
  Edit3,
  BookOpen,
  Lock,
} from 'lucide-react';
import { WindowCountdownBar } from '../components/WindowCountdownBar';
import { useHorizontalResize } from '../hooks/useHorizontalResize';
import { useViewport } from '../hooks/useViewport';
import { AutoResizeTextarea } from '../components/common/AutoResizeTextarea';
import { PageHeader } from '../components/common/PageHeader';
import { ResponsiveSheet } from '../components/common/ResponsiveSheet';
import { SteepModal } from '../components/common/SteepModal';
import SpinnerBars from '../components/common/SpinnerBars';
import { AssistantMarkdown } from '../components/AssistantMarkdown';
import type {
  InboxCopilotTurn,
  InboxLiveBridge,
  InboxTemplate,
  InboxThread,
  ThreadMessage,
} from './inboxTypes';

export interface InboxPageProps {
  onOpenKnowledge?: () => void;
  onOpenAgents?: () => void;
  onOpenContacts?: () => void;
  onOpenSettings?: () => void;
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  onOpenMobileNav?: () => void;
  workspaceInitial?: string;
  workspaceName?: string;
  onOpenWorkspace?: () => void;
  onOpenSearch?: () => void;
  onMobileThreadOpenChange?: (isOpen: boolean) => void;
  liveBridge?: InboxLiveBridge;
}

const APPROVED_TEMPLATES: InboxTemplate[] = [
  {
    id: 'tmpl-1',
    name: 'order_followup_v2',
    category: 'UTILITY',
    preview:
      'Halo {{name}}, menindaklanjuti pesanan Anda di Foyer Store — balas pesan ini kapan saja jika membutuhkan bantuan pengiriman.',
  },
  {
    id: 'tmpl-2',
    name: 'restock_notification_id',
    category: 'MARKETING',
    preview:
      'Halo {{name}}, stok paket bundling yang Anda tanyakan sudah tersedia kembali untuk pengiriman hari ini.',
  },
];

const QUICK_SNIPPETS = [
  'Pesanan sebelum pukul 14:00 WIB dikirim di hari yang sama via J&T Express.',
  'Mohon lampirkan video unboxing agar tim kami memproses label retur gratis dalam 24 jam.',
  'Untuk pembelian grosir di atas 50 pcs tersedia diskon 25% dari harga katalog.',
];

const INITIAL_THREADS: InboxThread[] = [
  {
    id: 't-nailan',
    name: 'Nailan Pratama',
    initials: 'NP',
    waId: '+62 822-6793-3452',
    country: 'ID',
    lastTime: '14:42',
    preview: 'Voice note (0:14) · Paket bundling reseller',
    isVoicePreview: true,
    windowOpen: true,
    windowRemaining: '23h 14m',
    handler: 'bot',
    unread: 0,
    tags: ['Reseller', 'ID Market'],
    citationDoc: 'store-sop-2026.pdf · §2.1',
    messages: [
      {
        id: 'm-1',
        sender: 'customer',
        text: 'Siang kak, mau tanya ketersediaan stok untuk reseller minggu ini.',
        time: '14:39',
      },
      {
        id: 'm-2',
        sender: 'customer',
        text: '',
        time: '14:41',
        voiceNote: {
          duration: '0:14',
          transcript:
            'Halo kak, apakah paket bundling skincare reseller ready untuk dikirim hari ini via J&T?',
        },
      },
      {
        id: 'm-3',
        sender: 'bot',
        text: 'Halo Kak Nailan! Berdasarkan katalog gudang kami hari ini, paket bundling skincare reseller ready stock. Pemesanan sebelum pukul 14:00–16:00 WIB diproses dan dikirim di hari yang sama melalui J&T Express.',
        time: '14:42',
        delivery: 'Read',
        ragTrace: {
          source: 'store-sop-2026.pdf · §2.1',
          similarity: 0.94,
          reasoning:
            'Transcribed 14s OGG/Opus audio via Gemini 2.5 Flash → Matched fulfillment cutoff & reseller stock rules in store-sop-2026.pdf.',
          snippet:
            'Fulfillment operations run Monday–Friday, 09:00–17:00 WIB. Same-day J&T dispatch applies to verified reseller orders.',
        },
      },
    ],
  },
  {
    id: 't-sarah',
    name: 'Sarah Jenkins',
    initials: 'SJ',
    waId: '+1 (555) 891-2345',
    country: 'US',
    lastTime: '14:38',
    preview: 'Package #WB-102 arrived with damaged outer seal',
    windowOpen: true,
    windowRemaining: '21h 05m',
    handler: 'operator',
    unread: 2,
    tags: ['Return Claim', 'Priority'],
    citationDoc: 'store-sop-2026.pdf · §4.3',
    copilotSummary:
      'Sarah reported a broken glass bottle in order #WB-102 with an attached unboxing photo. Requesting a replacement under our 7-day guarantee.',
    copilotBadge: {
      label: 'Ticket WB-102',
      detail: 'Free replacement queued',
    },
    copilotDraft:
      'Hi Sarah, so sorry for the broken item! I have already authorized free replacement #WB-102-R. Could you please confirm your shipping address so we can dispatch it today?',
    copilotSources: 2,
    messages: [
      {
        id: 's-1',
        sender: 'customer',
        text: 'Hi team, my order #WB-102 just arrived and one of the glass bottles inside was cracked.',
        time: '14:35',
        attachment: {
          filename: 'order-wb102-unboxing.jpg',
          summary: 'Vision check: Outer carton corner dented; inner seal broken.',
        },
      },
      {
        id: 's-2',
        sender: 'bot',
        text: 'I am very sorry your order arrived damaged, Sarah. Return replacements are covered within 7 days of delivery—I have paused automated replies and alerted a support specialist to issue your prepaid label right away.',
        time: '14:36',
        delivery: 'Read',
        ragTrace: {
          source: 'store-sop-2026.pdf · §4.3',
          similarity: 0.93,
          reasoning:
            'Detected damaged-item claim + photo attachment → Cited 7-day return policy and triggered automatic human takeover.',
          snippet:
            'Customers can initiate return claims within 7 days of delivery. Bot automatically escalates damaged-item claims to an operator.',
        },
      },
      {
        id: 's-3',
        sender: 'note',
        text: 'Replacement #WB-102-R queued in warehouse. Waiting on Sarah to confirm shipping address.',
        time: '14:38',
      },
    ],
  },
  {
    id: 't-marcus',
    name: 'Marcus Lim',
    initials: 'ML',
    waId: '+65 8129-4410',
    country: 'SG',
    lastTime: '13:15',
    preview: 'International Priority shipping timeline to Singapore?',
    windowOpen: true,
    windowRemaining: '19h 40m',
    handler: 'bot',
    unread: 0,
    tags: ['SG Express'],
    citationDoc: 'shipping-policy-overseas.pdf · §1.2',
    copilotSummary:
      'Marcus is inquiring about International Priority delivery speed to Singapore for orders placed before 2 PM today.',
    copilotBadge: {
      label: 'Shipping §1.2',
      detail: '2–4 days door-to-door',
    },
    copilotDraft:
      'Hi Marcus! Orders placed before 14:00 WIB ship today and deliver in 2–4 business days via International Priority with full tracking.',
    copilotSources: 1,
    messages: [
      {
        id: 'ml-1',
        sender: 'customer',
        text: 'Hi, if we place an order from Singapore before 2 PM today, how long does International Priority take?',
        time: '13:14',
      },
      {
        id: 'ml-2',
        sender: 'bot',
        text: 'Hi Marcus! International Priority to Singapore takes 2–4 business days with door-to-door WhatsApp tracking notifications when placed before 14:00 WIB.',
        time: '13:15',
        delivery: 'Read',
        ragTrace: {
          source: 'shipping-policy-overseas.pdf · §1.2',
          similarity: 0.91,
          reasoning: 'Matched International Priority SLA & cutoff window.',
          snippet:
            'International Priority delivers in 2–4 business days for orders placed before 14:00 WIB.',
        },
      },
    ],
  },
  {
    id: 't-alex',
    name: 'Alex Chen',
    initials: 'AC',
    waId: '+44 20 7946 0912',
    country: 'UK',
    lastTime: '11:20',
    preview: 'Could you share Tier-1 pricing for 60 corporate units?',
    windowOpen: true,
    windowRemaining: '17h 50m',
    handler: 'operator',
    unread: 1,
    tags: ['B2B Wholesale', 'VIP'],
    citationDoc: 'wholesale-pricing-2026.md',
    copilotSummary:
      'Alex requested corporate wholesale pricing for 60 gift sets with branded packaging sleeves for their London office.',
    copilotBadge: {
      label: 'Wholesale B2B',
      detail: 'Tier-1 25% discount unlocked',
    },
    copilotDraft:
      'Hello Alex! 60 units qualify for our 25% Tier-1 discount and complimentary custom sleeves. I have your quote ready to review.',
    copilotSources: 3,
    messages: [
      {
        id: 'ac-1',
        sender: 'customer',
        text: 'Hello, we are ordering 60 gift sets for our London team. Do we qualify for custom branded sleeves?',
        time: '11:19',
      },
      {
        id: 'ac-2',
        sender: 'bot',
        text: 'Yes! Orders above 50 units qualify for our Tier-1 25% wholesale discount and custom branded sleeves. Connecting you with our B2B account lead to finalize artwork.',
        time: '11:20',
        delivery: 'Delivered',
        ragTrace: {
          source: 'wholesale-pricing-2026.md',
          similarity: 0.92,
          reasoning: 'Matched >50 unit B2B threshold and escalated to account manager.',
          snippet:
            'Corporate accounts ordering over 50 units qualify for Tier-1 discount (25% off MSRP) and custom branded packaging.',
        },
      },
    ],
  },
  {
    id: 't-rizky',
    name: 'Rizky Ramadhan',
    initials: 'RR',
    waId: '+62 811-9482-1022',
    country: 'ID',
    lastTime: '09:05',
    preview: 'Kalau checkout Sabtu malam diproses jam berapa ya?',
    windowOpen: true,
    windowRemaining: '15h 30m',
    handler: 'bot',
    unread: 0,
    tags: ['General FAQ'],
    citationDoc: 'store-sop-2026.pdf · §2.1',
    messages: [
      {
        id: 'rr-1',
        sender: 'customer',
        text: 'Kak kalau checkout Sabtu malam diproses kapan ya?',
        time: '09:04',
      },
      {
        id: 'rr-2',
        sender: 'bot',
        text: 'Pesanan yang masuk di hari Sabtu atau Minggu tercatat otomatis di antrean kami dan langsung diproses pada hari Senin mulai pukul 09:00 WIB ya Kak Rizky.',
        time: '09:05',
        delivery: 'Read',
      },
    ],
  },
  {
    id: 't-aisyah',
    name: 'Aisyah Rahman',
    initials: 'AR',
    waId: '+60 12-394-8821',
    country: 'MY',
    lastTime: 'Yesterday',
    preview: 'Supported payment methods for international cards',
    windowOpen: true,
    windowRemaining: '03h 12m',
    handler: 'bot',
    unread: 0,
    tags: ['Billing FAQ'],
    citationDoc: 'foyer.app/faq-public',
    messages: [
      {
        id: 'ar-1',
        sender: 'customer',
        text: 'Do you accept Apple Pay or international Visa cards?',
        time: 'Yesterday',
      },
      {
        id: 'ar-2',
        sender: 'bot',
        text: 'Yes, we support international Visa, Mastercard, and Apple Pay in USD, alongside QRIS and Virtual Accounts for domestic IDR orders.',
        time: 'Yesterday',
        delivery: 'Read',
      },
    ],
  },
  {
    id: 't-hannah',
    name: 'Hannah Weber',
    initials: 'HW',
    waId: '+49 1512 3456789',
    country: 'DE',
    lastTime: 'Nov 21',
    preview: 'Perfect, thank you for the customs invoice!',
    windowOpen: false,
    windowRemaining: 'Expired',
    handler: 'bot',
    unread: 0,
    tags: ['EU Customs'],
    citationDoc: 'shipping-policy-overseas.pdf',
    messages: [
      {
        id: 'hw-1',
        sender: 'customer',
        text: 'Perfect, thank you for sending over the customs invoice!',
        time: 'Nov 21',
      },
    ],
  },
  {
    id: 't-nadia',
    name: 'Nadia Putri',
    initials: 'NP',
    waId: '+62 813-7721-9044',
    country: 'ID',
    lastTime: 'Nov 20',
    preview: 'Kabari kalau stok serum batch baru sudah masuk ya',
    windowOpen: false,
    windowRemaining: 'Expired',
    handler: 'operator',
    unread: 0,
    tags: ['Waitlist'],
    citationDoc: 'store-sop-2026.pdf',
    messages: [
      {
        id: 'np-1',
        sender: 'customer',
        text: 'Kabari kalau stok serum batch baru sudah masuk ya kak.',
        time: 'Nov 20',
      },
    ],
  },
];

const WAVEFORM_HEIGHTS = [
  32, 58, 44, 82, 95, 62, 48, 76, 88, 54, 40, 70, 92, 64, 42, 52, 78, 60, 36, 68, 84, 50,
  38, 62, 46, 34, 52, 30,
];

export const InboxPage: React.FC<InboxPageProps> = ({
  onOpenKnowledge,
  onOpenAgents,
  onOpenContacts,
  onToggleSidebar,
  isSidebarOpen = true,
  onOpenMobileNav,
  workspaceInitial = 'F',
  workspaceName = 'Workspace',
  onOpenWorkspace,
  onOpenSearch,
  onMobileThreadOpenChange,
  liveBridge,
}) => {
  const { isMobile, isDesktop } = useViewport();

  // Dual-State: Empty State (State A) vs 3-Island Steep Split Messenger (State B)
  const [localHasData, setLocalHasData] = useState(true);
  const isLive = Boolean(liveBridge);

  // Mobile Master-Detail Drill-Down & Overlay Inspector (<1024px)
  const [mobilePane, setMobilePane] = useState<'list' | 'thread'>('list');
  const [isOverlayInspectorOpen, setIsOverlayInspectorOpen] = useState(false);

  // Threads & Selection
  const [threads, setThreads] = useState<InboxThread[]>(INITIAL_THREADS);
  const [selectedId, setSelectedId] = useState<string>('t-nailan');
  const [filterMode, setFilterMode] = useState<'all' | 'open' | 'bot' | 'operator'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const effectiveThreads = liveBridge ? liveBridge.threads : threads;
  const effectiveSelectedId = liveBridge ? liveBridge.selectedId : selectedId;
  const templates = liveBridge ? liveBridge.templates : APPROVED_TEMPLATES;
  const hasData = liveBridge ? liveBridge.loading || effectiveThreads.length > 0 : localHasData;
  const setHasData = setLocalHasData;

  // Right Island (Section 3): Smooth Split State ('closed' | 'details' | 'copilot')
  const [rightPaneMode, setRightPaneMode] = useState<'closed' | 'details' | 'copilot'>(
    'details'
  );
  const [lastActiveTab, setLastActiveTab] = useState<'details' | 'copilot'>('details');

  // Thread Interactions
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [expandedTraceId, setExpandedTraceId] = useState<string | null>(null);
  const [expandedCopilotSourcesId, setExpandedCopilotSourcesId] = useState<string | null>(null);
  const [composerType, setComposerType] = useState<'reply' | 'note'>('reply');
  const [composerText, setComposerText] = useState('');
  const [isSnippetsOpen, setIsSnippetsOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isCopiedWa, setIsCopiedWa] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);

  // Per-User / Per-Thread Copilot History (1:1 with Active Conversation like Intercom)
  const [threadCopilotTurns, setThreadCopilotTurns] = useState<
    Record<string, { id: string; q: string; a: string; draft?: string }[]>
  >({
    't-sarah': [
      {
        id: 'cp-s1',
        q: 'Does Sarah need to send back the broken glass bottle?',
        a: 'No. SOP §4.3 waives return shipping for broken glassware upon clear photo verification. Prepaid replacement #WB-102-R is pre-approved.',
      },
    ],
    't-alex': [
      {
        id: 'cp-a1',
        q: 'What is the custom sleeve MOQ for corporate orders?',
        a: 'Tier-1 B2B minimum threshold is 50 units for free custom branding sleeves. Alex is ordering 60 units, so he qualifies automatically.',
      },
    ],
  });
  const [copilotInput, setCopilotInput] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onMobileThreadOpenChange?.(isMobile && hasData && mobilePane === 'thread');
  }, [isMobile, hasData, mobilePane, onMobileThreadOpenChange]);

  useEffect(() => {
    return () => onMobileThreadOpenChange?.(false);
  }, [onMobileThreadOpenChange]);

  const activeThread =
    effectiveThreads.find((t) => t.id === effectiveSelectedId) || effectiveThreads[0];

  const filteredThreads = effectiveThreads.filter((t) => {
    if (filterMode === 'open' && !t.windowOpen) return false;
    if (filterMode === 'bot' && t.handler !== 'bot') return false;
    if (filterMode === 'operator' && t.handler !== 'operator') return false;
    if (
      searchQuery &&
      !t.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !t.waId.includes(searchQuery) &&
      !t.preview.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const {
    width: chatListWidth,
    isResizing: isResizingChatList,
    startResize: startResizeChatList,
  } = useHorizontalResize({
    initialWidth: 300,
    minWidth: 240,
    maxWidth: 340,
    maxRatio: 0.24,
    edge: 'right',
  });

  const {
    width: rightPaneWidth,
    isResizing: isResizingRightPane,
    startResize: startResizeRightPane,
  } = useHorizontalResize({
    initialWidth: 350,
    minWidth: 248,
    maxWidth: 420,
    maxRatio: 0.295,
    rightOffset: 8,
  });

  const effectiveChatListWidth = !isDesktop ? 264 : chatListWidth;
  const effectiveRightPaneWidth = rightPaneWidth;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [effectiveSelectedId, activeThread?.messages.length]);

  const handleSelectThread = (id: string) => {
    if (liveBridge) {
      liveBridge.onSelectThread(id);
    } else {
      setSelectedId(id);
      setThreads((prev) =>
        prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t))
      );
      setRightPaneMode('details');
      setLastActiveTab('details');
    }
    if (isMobile) {
      setMobilePane('thread');
    }
  };

  const handleSetHandler = (mode: 'bot' | 'operator') => {
    if (!activeThread) return;
    if (liveBridge) {
      void liveBridge.onSetHandler(activeThread.id, mode);
      return;
    }
    setThreads((prev) =>
      prev.map((t) => (t.id === activeThread.id ? { ...t, handler: mode } : t))
    );
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !composerText.trim()) return;
    const body = composerText.trim();

    if (liveBridge) {
      setComposerText('');
      if (composerType === 'note') {
        void liveBridge.onAddNote(activeThread.id, body);
      } else {
        void liveBridge.onSendReply(activeThread.id, body);
      }
      return;
    }

    const now = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const newMsg: ThreadMessage = {
      id: `msg-${Date.now()}`,
      sender: composerType === 'note' ? 'note' : 'operator',
      text: body,
      time: now,
      delivery: composerType === 'reply' ? 'Sent' : undefined,
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              handler: composerType === 'reply' ? 'operator' : t.handler,
              lastTime: now,
              preview:
                composerType === 'note' ? `Note: ${body}` : body,
              messages: [...t.messages, newMsg],
            }
          : t
      )
    );
    setComposerText('');
  };

  const handleSendCopilotDraft = (draftText: string) => {
    if (!activeThread || !draftText.trim()) return;
    if (liveBridge) {
      void liveBridge.onSendReply(activeThread.id, draftText.trim());
      return;
    }
    const now = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const newMsg: ThreadMessage = {
      id: `copilot-${Date.now()}`,
      sender: 'operator',
      text: draftText.trim(),
      time: now,
      delivery: 'Sent',
    };
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              handler: 'operator',
              lastTime: now,
              preview: draftText.trim(),
              messages: [...t.messages, newMsg],
            }
          : t
      )
    );
  };

  const handleSendTemplate = (tmpl: InboxTemplate) => {
    if (!activeThread) return;
    if (liveBridge) {
      void liveBridge.onSendTemplate(activeThread.id, tmpl.id);
      setIsTemplateModalOpen(false);
      return;
    }
    const rendered = tmpl.preview.replace('{{name}}', activeThread.name.split(' ')[0]);
    const now = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              windowOpen: true,
              windowRemaining: '24h 00m',
              lastTime: now,
              preview: rendered,
              messages: [
                ...t.messages,
                {
                  id: `tmpl-${Date.now()}`,
                  sender: 'operator',
                  text: rendered,
                  time: now,
                  delivery: 'Delivered',
                },
              ],
            }
          : t
      )
    );
    setIsTemplateModalOpen(false);
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !newTagInput.trim()) return;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? { ...t, tags: [...t.tags, newTagInput.trim()] }
          : t
      )
    );
    setNewTagInput('');
    setIsAddingTag(false);
  };

  const activeCopilotTurns: InboxCopilotTurn[] = liveBridge?.copilot
    ? liveBridge.copilot.turns
    : (activeThread ? threadCopilotTurns[activeThread.id] : undefined) || [];

  const copilotBusy = Boolean(liveBridge?.copilot?.activeTurnId);

  const handleCopilotAsk = (q: string) => {
    if (!activeThread || !q.trim() || copilotBusy) return;
    if (liveBridge?.copilot) {
      const text = q.trim();
      setCopilotInput('');
      void liveBridge.copilot.onAsk(activeThread.id, text);
      return;
    }
    const id = `ack-${Date.now()}`;
    const lower = q.toLowerCase();

    let newTurn: { id: string; q: string; a: string; draft?: string };

    if (
      lower.includes('draft') ||
      lower.includes('pesan') ||
      lower.includes('balas') ||
      lower.includes('reply')
    ) {
      const draft = `Halo Kak ${
        activeThread.name.split(' ')[0]
      }, pesanan sebelum pukul 14:00 WIB langsung diproses hari ini via J&T Express. Ada yang bisa kami bantu koordinasikan lebih lanjut?`;
      newTurn = {
        id,
        q,
        a: `Grounded in ${activeThread.citationDoc}. Click below to insert into the reply composer:`,
        draft,
      };
    } else if (
      lower.includes('summarize') ||
      lower.includes('ringkas') ||
      lower.includes('apa')
    ) {
      newTurn = {
        id,
        q,
        a: `${activeThread.name} (${activeThread.country}) has ${activeThread.messages.length} messages in this thread. 24h Meta reply window is ${
          activeThread.windowOpen
            ? `active (${activeThread.windowRemaining} left)`
            : 'expired'
        }, currently assigned to ${
          activeThread.handler === 'bot' ? 'Gemini 2.5 AI Bot' : 'Human Operator'
        }.`,
      };
    } else {
      newTurn = {
        id,
        q,
        a: `Verified against ${activeThread.citationDoc}: 7-day return & same-day fulfillment SLA rules apply for ${activeThread.name}.`,
      };
    }

    setThreadCopilotTurns((prev) => ({
      ...prev,
      [activeThread.id]: [...(prev[activeThread.id] || []), newTurn],
    }));
    setCopilotInput('');
  };

  const handleClearThreadCopilot = () => {
    if (!activeThread) return;
    if (liveBridge?.copilot) {
      void liveBridge.copilot.onClear(activeThread.id);
      return;
    }
    setThreadCopilotTurns((prev) => ({
      ...prev,
      [activeThread.id]: [],
    }));
  };

  // =========================================================================
  // STATE A: PRISTINE EMPTY STATE (1:1 with Steep Placeholder + Ask Island)
  // =========================================================================
  if (!hasData || !activeThread) {
    return (
      <>
        <div className="flex-1 min-w-0 flex flex-col h-full rounded-none border-0 md:rounded-2xl md:border md:border-[var(--edge-sheet)] bg-[var(--app-sheet)] text-[var(--fg-primary)] relative overflow-hidden md:shadow-[var(--shadow-island)] select-none">
          <PageHeader
            title="Live Inbox"
            isSidebarOpen={isSidebarOpen}
            onToggleSidebar={onToggleSidebar}
            onOpenMobileNav={onOpenMobileNav}
            workspaceInitial={workspaceInitial}
            workspaceName={workspaceName}
            onOpenWorkspace={onOpenWorkspace}
            onOpenSearch={onOpenSearch}
            actions={
              !isLive ? (
                <button
                  type="button"
                  onClick={() => setHasData(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 md:py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer shrink-0"
                  title="Load live demo state"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Live demo state</span>
                </button>
              ) : undefined
            }
          />

          <div className="flex-1 flex flex-col items-center justify-center px-5 sm:px-6 text-center pb-20 md:pb-0">
            {liveBridge?.loading ? (
              <SpinnerBars />
            ) : (
              <>
                <div className="w-[96px] h-[96px] sm:w-[110px] sm:h-[110px] mb-3 flex items-center justify-center pointer-events-none opacity-90">
                  <img
                    src="/assets/steep/ill-team-space-dark-DjhrdkYm.png"
                    alt="Live Inbox"
                    className="w-full h-full object-contain"
                  />
                </div>
                <h2 className="font-serif text-[24px] sm:text-[28px] text-[var(--fg-primary)] font-normal mb-2">
                  Live Inbox
                </h2>
                <p className="text-[var(--fg-muted)] text-[13.5px] sm:text-[14px] leading-relaxed max-w-[380px] mb-6">
                  {isLive
                    ? 'No WhatsApp conversations yet. New inbound messages will appear here in real time.'
                    : 'Real-time WhatsApp customer chats and automated AI responses.'}
                </p>
                {!isLive && (
                  <button
                    type="button"
                    onClick={() => setHasData(true)}
                    data-touch-target="primary"
                    className="min-h-[44px] md:min-h-0 px-5 py-2 md:px-4 md:py-1.5 rounded-full bg-[var(--action-secondary-bg)] text-[var(--fg-primary)] text-[13px] font-medium border border-[var(--edge-control)] hover:bg-[var(--action-secondary-hover)] transition-all cursor-pointer"
                  >
                    Simulate chat
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </>
    );
  }

  // =========================================================================
  // STATE B: RESPONSIVE STEEP MESSENGER (Master-Detail <768 | 2-Pane 768 | 3-Island >=1024)
  // =========================================================================
  return (
    <>
      {/* ===================================================================== */}
      {/* ISLAND 1: CONVERSATIONS LIST (Full-bleed mobile / Docked >=768px)      */}
      {/* ===================================================================== */}
      <div
        className={
          isMobile
            ? mobilePane === 'list'
              ? 'flex-1 w-full h-full flex items-stretch min-w-0'
              : 'hidden'
            : 'flex h-full shrink-0 items-stretch'
        }
      >
        <section
          data-testid="inbox-chat-list"
          style={!isMobile ? { width: `${effectiveChatListWidth}px` } : undefined}
          className={`${
            isMobile
              ? 'w-full rounded-none border-0'
              : 'shrink-0 rounded-2xl border border-[var(--edge-sheet)] shadow-[var(--shadow-island)]'
          } h-full bg-[var(--app-sheet)] flex flex-col overflow-hidden select-none`}
        >
        {/* Header (`h-[52px]` mobile / `h-[48px]` >=768px) */}
        {isMobile ? (
          <PageHeader
            title={`Chats (${filteredThreads.length})`}
            workspaceInitial={workspaceInitial}
            workspaceName={workspaceName}
            onOpenWorkspace={onOpenWorkspace}
            onOpenSearch={onOpenSearch}
            actions={
              <button
                type="button"
                onClick={() => setHasData(false)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer shrink-0"
                title="Switch back to pristine empty state"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Empty state</span>
              </button>
            }
          />
        ) : (
          <header className="h-[48px] px-4 flex items-center justify-between border-b border-[var(--edge-row-div)] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              {!isDesktop && onOpenMobileNav && (
                <button
                  type="button"
                  onClick={onOpenMobileNav}
                  data-testid="tablet-nav-trigger"
                  aria-label="Open navigation menu"
                  title="Open navigation menu"
                  className="p-1.5 -ml-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer shrink-0"
                >
                  <Menu className="w-4 h-4" />
                </button>
              )}
              {isDesktop && !isSidebarOpen && onToggleSidebar && (
                <button
                  type="button"
                  onClick={onToggleSidebar}
                  className="p-1.5 -ml-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer shrink-0"
                  title="Open sidebar (Cmd+B)"
                >
                  <PanelLeft className="w-4 h-4" />
                </button>
              )}
              <h1 className="text-[13.5px] font-medium text-[var(--fg-primary-95)]">Chats</h1>
              <span className="px-2 py-0.5 rounded-full bg-[var(--app-btn-muted)] text-[var(--fg-muted)] text-[11px] tabular-nums">
                {filteredThreads.length}
              </span>
            </div>

            {!isLive && (
              <button
                type="button"
                onClick={() => setHasData(false)}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer shrink-0"
                title="Switch back to pristine empty state"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Empty state</span>
              </button>
            )}
          </header>
        )}

        {/* Search & Segmented Filter Strip */}
        <div className="px-3 pt-3 pb-2.5 border-b border-[var(--edge-row-div)] space-y-2 shrink-0">
          <div className="h-[38px] md:h-[32px] rounded-lg bg-[var(--app-card)] border border-[var(--edge-card-inner)] focus-within:border-[var(--edge-input-focus-muted)] px-2.5 flex items-center gap-2 transition-colors">
            <Search className="w-3.5 h-3.5 text-[var(--fg-faint)] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              className="w-full bg-transparent text-[16px] md:text-[12px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] focus:outline-none select-text"
            />
          </div>

          <div className="grid grid-cols-4 p-0.5 rounded-lg bg-[var(--app-card)] text-[12px] md:text-[11.5px]">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'open', label: 'Open' },
                { id: 'bot', label: 'AI Bot' },
                { id: 'operator', label: 'Agent' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`py-1.5 md:py-1 rounded-md transition-colors cursor-pointer text-center ${
                  filterMode === tab.id
                    ? 'bg-[var(--app-seg-active-inbox)] text-[var(--fg-primary)] font-medium shadow-2xs'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Thread Rows */}
        <div className="flex-1 overflow-y-auto scrollbar-thin divide-y divide-[var(--edge-row-div)] pb-[calc(64px+env(safe-area-inset-bottom))] md:pb-0">
          {filteredThreads.map((t) => {
            const isSelected = t.id === activeThread.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`inbox-thread-row-${t.id}`}
                onClick={() => handleSelectThread(t.id)}
                className={`w-full px-3.5 py-3 min-h-[68px] md:min-h-0 flex items-start gap-3 text-left transition-colors cursor-pointer ${
                  isSelected ? 'bg-[var(--app-row-selected)]' : 'hover:bg-[var(--app-row-hover)]'
                }`}
              >
                {/* Muted Steep Monogram */}
                <div className="w-9 h-9 md:w-8 md:h-8 rounded-full bg-[var(--app-seg-track)] border border-[var(--edge-avatar-inbox)] flex items-center justify-center text-[12px] md:text-[11.5px] font-medium text-[var(--fg-secondary)] shrink-0 mt-0.5">
                  {t.initials}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] md:text-[13px] font-medium text-[var(--fg-primary)] truncate">
                      {t.name}
                    </span>
                    <span className="text-[11px] text-[var(--fg-faint)] tabular-nums shrink-0">
                      {t.lastTime}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-[12.5px] md:text-[12px] text-[var(--fg-muted)] truncate flex items-center gap-1">
                      {t.isVoicePreview && (
                        <Mic className="w-3 h-3 text-[var(--inbox-mic)] shrink-0" />
                      )}
                      <span className="truncate">{t.preview}</span>
                    </span>

                    {t.unread > 0 && (
                      <span className="w-4 h-4 rounded-full bg-[var(--inbox-unread-bg)] text-[var(--inbox-unread-fg)] text-[10px] font-semibold flex items-center justify-center shrink-0 tabular-nums">
                        {t.unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

        {/* Gap-centered Resize Handle between Island 1 and Island 2 (Desktop >=1024px only) */}
        {isDesktop && (
          <div
            onMouseDown={startResizeChatList}
            title="Drag to resize chat list"
            className="-mr-2 w-2 cursor-col-resize z-30 flex items-center justify-center group shrink-0"
          >
            <div
              className={`w-[2px] h-10 rounded-full transition-colors ${
                isResizingChatList
                  ? 'bg-[var(--resize-handle-active)]'
                  : 'bg-transparent group-hover:bg-[var(--edge-strong)]'
              }`}
            />
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* UNIFIED STAGE: CONVERSATION + DETAILS / AI AGENT (Merged Sheet)       */}
      {/* ===================================================================== */}
      <div
        className={`${
          isMobile && mobilePane === 'list' ? 'hidden' : 'flex'
        } flex-1 min-w-0 h-full rounded-none border-0 md:rounded-2xl md:border md:border-[var(--edge-stage)] bg-[var(--app-stage)] overflow-hidden md:shadow-[var(--shadow-island)] select-none`}
      >
      <section className="flex-1 min-w-0 lg:min-w-[200px] xl:min-w-[260px] h-full flex flex-col overflow-hidden relative">
        {/* Thread Header (`h-[52px]` mobile / `h-[48px]` >=768px) */}
        <header className="h-[52px] md:h-[48px] px-3 md:px-5 flex items-center justify-between gap-2 border-b border-[var(--edge-row-div)] shrink-0">
          <div className="flex items-center gap-1.5 md:gap-2 min-w-0">
            {isMobile && (
              <button
                type="button"
                data-testid="inbox-mobile-back"
                data-touch-target="primary"
                aria-label="Back to chats list"
                onClick={() => setMobilePane('list')}
                className="min-w-[44px] min-h-[44px] -ml-1.5 flex items-center justify-center rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {/* User Header Profile Trigger */}
            <button
              type="button"
              onClick={() => {
                if (!isDesktop) {
                  setRightPaneMode('details');
                  setLastActiveTab('details');
                  setIsOverlayInspectorOpen(true);
                } else if (rightPaneMode === 'details') {
                  setRightPaneMode('closed');
                } else {
                  setRightPaneMode('details');
                  setLastActiveTab('details');
                }
              }}
              className="flex items-center gap-2 min-w-0 text-left cursor-pointer group focus:outline-none py-1"
              title="Click to view customer details"
            >
              <div className="w-7 h-7 md:w-6 md:h-6 rounded-full bg-[var(--app-seg-track)] border border-[var(--edge-avatar-inbox)] flex items-center justify-center text-[10.5px] font-medium text-[var(--fg-secondary)] shrink-0 group-hover:border-[var(--edge-avatar-inbox-hover)] transition-colors">
                {activeThread.initials}
              </div>
              <span className="text-[13.5px] font-medium text-[var(--fg-primary)] truncate lg:shrink-0 group-hover:text-[var(--fg-body)] group-hover:underline underline-offset-2">
                {activeThread.name}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Bot / Operator Handler Segmented Toggle */}
            <div
              className="flex items-center p-0.5 rounded-lg bg-[var(--app-card)] border border-[var(--edge-card-inner)] text-[11.5px]"
              role="group"
              aria-label="Conversation handler"
            >
              <button
                type="button"
                onClick={() => handleSetHandler('bot')}
                className={`px-2.5 py-1 md:py-0.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeThread.handler === 'bot'
                    ? 'bg-[var(--app-seg-active-btn)] text-[var(--fg-primary)] font-medium'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                }`}
              >
                AI Bot
              </button>
              <button
                type="button"
                onClick={() => handleSetHandler('operator')}
                className={`px-2.5 py-1 md:py-0.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeThread.handler === 'operator'
                    ? 'bg-[var(--app-seg-active-btn)] text-[var(--fg-primary)] font-medium'
                    : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                }`}
              >
                Operator
              </button>
            </div>

            {/* Info Button: Opens Overlay Inspector (<1024px) or Toggles Side Pane (>=1024px) */}
            <button
              type="button"
              data-testid="inbox-mobile-inspector-trigger"
              data-touch-target="primary"
              aria-label={
                isDesktop && rightPaneMode !== 'closed'
                  ? 'Close side panel'
                  : 'Open details and AI copilot'
              }
              onClick={() => {
                if (!isDesktop) {
                  setRightPaneMode(lastActiveTab);
                  setIsOverlayInspectorOpen(true);
                } else if (rightPaneMode !== 'closed') {
                  setRightPaneMode('closed');
                } else {
                  setRightPaneMode(lastActiveTab);
                }
              }}
              className={`min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 md:p-1.5 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                (isDesktop && rightPaneMode !== 'closed') || (!isDesktop && isOverlayInspectorOpen)
                  ? 'bg-[var(--app-seg-active-btn)] text-[var(--fg-primary)]'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)]'
              }`}
              title={
                isDesktop && rightPaneMode !== 'closed'
                  ? 'Close side panel'
                  : `Open ${lastActiveTab === 'copilot' ? 'Copilot' : 'Details'}`
              }
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Coss UI Ambient 24h Window Countdown Bar */}
        <WindowCountdownBar
          windowOpen={activeThread.windowOpen}
          windowRemaining={activeThread.windowRemaining}
          variant="bar"
        />

        {/* Scrollable Conversation Stage */}
        <div className="flex-1 overflow-y-auto scrollbar-thin px-3.5 py-4 md:px-6 md:py-6 flex flex-col gap-4 md:gap-5">
          {liveBridge?.threadLoading && activeThread.messages.length === 0 && (
            <div className="flex-1 flex items-center justify-center">
              <SpinnerBars />
            </div>
          )}

          {activeThread.messages.map((msg) => {
            if (msg.sender === 'note') {
              return (
                <div key={msg.id} className="flex justify-center">
                  <div className="max-w-[92%] md:max-w-[78%] rounded-xl bg-[var(--inbox-note-bg)] border border-[var(--inbox-note-border)] px-3.5 py-2.5 md:px-4 text-[12.5px] text-[var(--inbox-note-fg)] flex items-center justify-between gap-4">
                    <span>
                      <strong className="font-semibold mr-1.5">Team note:</strong>
                      {msg.text}
                    </span>
                    <span className="text-[11px] text-[var(--inbox-note-time)] tabular-nums shrink-0">
                      {msg.time}
                    </span>
                  </div>
                </div>
              );
            }

            const isCustomer = msg.sender === 'customer';
            const isBot = msg.sender === 'bot';
            const isPlaying = playingAudioId === msg.id;
            const isTraceOpen = expandedTraceId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isCustomer ? 'items-start' : 'items-end'
                }`}
              >
                <div
                  className={`max-w-[88%] md:max-w-[74%] rounded-2xl px-3.5 py-2.5 md:px-4 md:py-3 text-[13.5px] leading-relaxed select-text ${
                    isCustomer
                      ? 'bg-[var(--inbox-bubble-cust-bg)] border border-[var(--inbox-bubble-cust-border)] text-[var(--inbox-bubble-cust-fg)] rounded-tl-xs'
                      : isBot
                      ? 'bg-[var(--inbox-bubble-bot-bg)] border border-[var(--inbox-bubble-bot-border)] text-[var(--inbox-bubble-bot-fg)] rounded-tr-xs'
                      : 'bg-[var(--inbox-bubble-op-bg)] border border-[var(--inbox-bubble-op-border)] text-[var(--inbox-bubble-op-fg)] rounded-tr-xs'
                  }`}
                >
                  {/* Attachment Preview Card */}
                  {msg.attachment && (
                    <div className="mb-2.5 rounded-xl bg-[var(--inbox-attach-bg)] border border-[var(--edge-card-mid)] p-3 flex items-start gap-2.5">
                      <ImageIcon className="w-4 h-4 text-[var(--inbox-mic)] shrink-0 mt-0.5" />
                      <div className="text-[12px] min-w-0">
                        <div className="font-medium text-[var(--fg-primary)] truncate">
                          {msg.attachment.filename}
                        </div>
                        <div className="text-[var(--fg-muted)] mt-0.5">
                          {msg.attachment.summary}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Steep Voice Note Waveform Player */}
                  {msg.voiceNote && (
                    <div className="min-w-0 w-full sm:w-auto sm:min-w-[270px] space-y-2.5">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setPlayingAudioId(isPlaying ? null : msg.id)
                          }
                          className="w-8 h-8 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] flex items-center justify-center hover:bg-[var(--action-primary-hover)] transition-colors cursor-pointer shrink-0"
                        >
                          {isPlaying ? (
                            <Pause className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                          )}
                        </button>

                        <div className="flex-1 flex items-center gap-[3px] h-7 min-w-0">
                          {WAVEFORM_HEIGHTS.map((h, idx) => (
                            <span
                              key={idx}
                              style={{ height: `${Math.max(22, h * 0.28)}px` }}
                              className={`flex-1 rounded-full transition-colors ${
                                idx < 11 ? 'bg-[var(--inbox-wave-active)]' : 'bg-[var(--inbox-wave-idle)]'
                              }`}
                            />
                          ))}
                        </div>

                        <span className="text-[11.5px] text-[var(--fg-muted)] tabular-nums shrink-0">
                          {msg.voiceNote.duration}
                        </span>
                      </div>

                      <div className="pl-3 border-l-2 border-[var(--edge-waveform)] text-[12px] text-[var(--fg-icon-alt)] leading-relaxed">
                        <span className="text-[11px] font-medium text-[var(--fg-secondary)] block mb-0.5">
                          Transcript · Gemini 2.5 Flash
                        </span>
                        “{msg.voiceNote.transcript}”
                      </div>
                    </div>
                  )}

                  {msg.text && <p>{msg.text}</p>}

                  {/* Subtle Footer Timestamp & Sender Label */}
                  <div className="mt-1.5 flex items-center justify-end gap-1.5 text-[10.5px] text-[var(--fg-bubble-meta)] tabular-nums">
                    {!isCustomer && (
                      <span>{isBot ? 'AI Bot ·' : 'Operator ·'}</span>
                    )}
                    <span>{msg.time}</span>
                    {msg.delivery && (
                      <span className={msg.delivery === 'Failed' ? 'text-rose-400 font-medium' : undefined}>
                        · {msg.delivery}
                      </span>
                    )}
                  </div>
                  {msg.delivery === 'Failed' && msg.failureMessage && (
                    <div className="mt-1 text-right text-[10.5px] text-rose-400">
                      {msg.failureMessage}
                    </div>
                  )}
                </div>

                {/* Steep AI Collapsible Grounding & Reasoning Trace */}
                {msg.ragTrace && (
                  <div className="mt-1.5 max-w-[90%] md:max-w-[72%] flex flex-col items-end">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedTraceId(isTraceOpen ? null : msg.id)
                      }
                      className="inline-flex items-center gap-1 text-[11.5px] text-[var(--link-source)] hover:underline cursor-pointer"
                    >
                      <FileText className="w-3 h-3" />
                      <span>Grounded in {msg.ragTrace.source}</span>
                      {isTraceOpen ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3" />
                      )}
                    </button>

                    <AnimatePresence initial={false}>
                      {isTraceOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
                          className="overflow-hidden w-full"
                        >
                          <div className="mt-1.5 rounded-xl bg-[var(--app-modal)] border border-[var(--edge-card-mid)] p-3 text-left text-[12px] space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
                              <span>Reasoning trace</span>
                              <span>Similarity {msg.ragTrace.similarity}</span>
                            </div>
                            <p className="text-[var(--fg-secondary)]">{msg.ragTrace.reasoning}</p>
                            <div className="pl-2.5 border-l border-[var(--edge-tag-dashed)] text-[11.5px] text-[var(--fg-muted)]">
                              “{msg.ragTrace.snippet}”
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Steep Composer */}
        <div className="px-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-5 md:pb-4 pt-1 shrink-0 relative">
          {liveBridge?.error && (
            <div className="mb-2 rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 text-[12px] text-rose-400">
              {liveBridge.error}
            </div>
          )}
          {activeThread.optOut && composerType === 'reply' ? (
            <div className="rounded-2xl bg-[var(--app-card)] border border-[var(--edge-card-mid)] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="text-[12.5px]">
                <span className="font-medium text-[var(--fg-primary)]">
                  Contact opted out of WhatsApp messages.
                </span>{' '}
                <span className="text-[var(--fg-muted)]">
                  Switch to Internal Note to log team context without messaging the contact.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setComposerType('note')}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 rounded-full bg-[var(--action-secondary-bg)] text-[var(--fg-primary)] text-[12px] font-medium border border-[var(--edge-control)] hover:bg-[var(--action-secondary-hover)] transition-colors cursor-pointer shrink-0"
              >
                Write internal note
              </button>
            </div>
          ) : !activeThread.windowOpen && composerType === 'reply' ? (
            /* Expired 24h Meta Service Window Banner */
            <div className="rounded-2xl bg-[var(--app-card)] border border-[var(--edge-card-mid)] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="text-[12.5px]">
                <span className="font-medium text-[var(--fg-primary)]">
                  24-hour Meta service window closed.
                </span>{' '}
                <span className="text-[var(--fg-muted)]">
                  Send an approved template to reopen free-form messaging.
                </span>
              </div>
              <button
                type="button"
                data-touch-target="primary"
                onClick={() => setIsTemplateModalOpen(true)}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:bg-[var(--action-primary-hover)] transition-colors cursor-pointer shrink-0"
              >
                Send template
              </button>
            </div>
          ) : (
            /* Active Steep Omni-Composer */
            <form
              data-testid="inbox-composer-form"
              onSubmit={handleSendMessage}
              className={`rounded-2xl border px-3.5 py-2.5 md:px-4 md:py-3 transition-colors ${
                composerType === 'note'
                  ? 'bg-[var(--inbox-note-comp-bg)] border-[var(--inbox-note-comp-border)]'
                  : 'bg-[var(--app-card)] border-[var(--edge-card)] focus-within:border-[var(--edge-input-focus-blue)]'
              }`}
            >
              {/* Quick Snippets Popover */}
              {isSnippetsOpen && (
                <div className="mb-2.5 rounded-xl bg-[var(--app-modal-chrome)] border border-[var(--edge-modal)] p-2 space-y-1">
                  <div className="px-2 py-0.5 text-[11px] text-[var(--fg-muted-alt)] flex items-center justify-between">
                    <span>Approved quick snippets</span>
                    <button
                      type="button"
                      onClick={() => setIsSnippetsOpen(false)}
                      className="hover:text-[var(--fg-primary)] cursor-pointer p-1"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                  {QUICK_SNIPPETS.map((snip) => (
                    <button
                      key={snip}
                      type="button"
                      onClick={() => {
                        setComposerText(snip);
                        setIsSnippetsOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-2 md:py-1.5 rounded-lg text-[12px] text-[var(--fg-secondary)] hover:bg-[var(--app-row-selected)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
                    >
                      {snip}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center p-0.5 rounded-lg bg-[var(--app-composer-sub)] text-[11.5px] shrink-0">
                  <button
                    type="button"
                    onClick={() => setComposerType('reply')}
                    className={`px-2.5 py-1 md:py-0.5 rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      composerType === 'reply'
                        ? 'bg-[var(--app-seg-active-reply)] text-[var(--fg-primary)] font-medium'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                    }`}
                  >
                    WhatsApp reply
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setComposerType('note');
                      setIsSnippetsOpen(false);
                    }}
                    className={`px-2.5 py-1 md:py-0.5 rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      composerType === 'note'
                        ? 'bg-[var(--inbox-note-tab-bg)] text-[var(--inbox-note-tab-fg)] font-medium'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                    }`}
                  >
                    Internal note
                  </button>
                </div>

                {composerType !== 'note' && activeThread.handler !== 'bot' && (
                  <div className="flex items-center gap-3 text-[11.5px] text-[var(--fg-muted)] shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsSnippetsOpen((prev) => !prev)}
                      className="hover:text-[var(--fg-primary)] whitespace-nowrap transition-colors cursor-pointer py-1 md:py-0"
                    >
                      Snippets
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRightPaneMode('copilot');
                        setLastActiveTab('copilot');
                        if (!isDesktop) {
                          setIsOverlayInspectorOpen(true);
                        }
                      }}
                      className="text-[var(--sparkle-accent)] hover:text-[var(--fg-primary)] flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer py-1 md:py-0"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Ask AI</span>
                    </button>
                  </div>
                )}
              </div>

              {composerType === 'reply' && activeThread.handler === 'bot' ? (
                <div className="py-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[12.5px] text-[var(--fg-muted)] min-w-0">
                    <Lock className="w-3.5 h-3.5 shrink-0 text-[var(--fg-muted-alt)]" />
                    <span className="truncate">AI Bot is handling this conversation</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSetHandler('operator')}
                    className="px-3 py-1 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[11.5px] font-medium hover:bg-[var(--action-primary-hover)] transition-colors cursor-pointer shrink-0"
                  >
                    Unlock to reply
                  </button>
                </div>
              ) : (
                <>
                  <AutoResizeTextarea
                    value={composerText}
                    onChange={setComposerText}
                    onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'nearest' })}
                    onSubmit={() => {
                      if (composerText.trim()) {
                        handleSendMessage({ preventDefault: () => {} } as React.FormEvent);
                      }
                    }}
                    placeholder={
                      composerType === 'note'
                        ? 'Leave a private note for your support team...'
                        : `Message ${activeThread.name}...`
                    }
                    maxHeight={140}
                    className="text-[16px] md:text-[13.5px] text-[var(--fg-primary)] placeholder-[var(--fg-muted-alt)]"
                  />

                  <div className="flex items-center justify-between pt-2 md:pt-2.5">
                <div className="flex items-center gap-1 md:gap-3 text-[var(--fg-muted-alt)]">
                  <button
                    type="button"
                    onClick={() => setIsSnippetsOpen((prev) => !prev)}
                    className="p-2 md:p-0 hover:text-[var(--fg-primary)] transition-colors cursor-pointer rounded-lg"
                    title="Insert snippet or media"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenKnowledge}
                    className="p-2 md:p-0 hover:text-[var(--fg-primary)] transition-colors cursor-pointer rounded-lg"
                    title="Cite RAG document"
                  >
                    <AtSign className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsTemplateModalOpen(true)}
                    className="p-2 md:p-0 hover:text-[var(--fg-primary)] transition-colors cursor-pointer rounded-lg"
                    title="Send approved Meta template"
                  >
                    <Clock className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="submit"
                  data-testid="inbox-send-btn"
                  data-touch-target="primary"
                  aria-label="Send message"
                  className={`w-11 h-11 md:w-7 md:h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                    composerText.trim()
                      ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)]'
                      : 'bg-[var(--app-card-hover)] text-[var(--fg-muted-alt)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  <ArrowUp className="w-4 h-4 md:w-3.5 md:h-3.5" />
                </button>
              </div>
              </>
              )}
            </form>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ATTACHED RIGHT PANE (`Details` | `AI Agent` — Docked >=1024px / Sheet <1024px) */}
      {/* ===================================================================== */}
      {(() => {
        const activeInspectorTab = rightPaneMode === 'closed' ? lastActiveTab : rightPaneMode;
        const closeInspector = () => {
          if (isDesktop) {
            setRightPaneMode('closed');
          } else {
            setIsOverlayInspectorOpen(false);
          }
        };

        const inspectorPanelBody = (
          <div className="w-full h-full flex flex-col justify-between bg-[var(--app-drawer)]">
            {/* Header: Clean Underline Tabs (No Pill) */}
            <header className="h-[52px] md:h-[48px] px-4 flex items-center justify-between border-b border-[var(--edge-row-div)] shrink-0">
              <div className="flex items-center gap-5 h-full">
                <button
                  type="button"
                  onClick={() => {
                    setRightPaneMode('details');
                    setLastActiveTab('details');
                  }}
                  className={`h-full flex items-center text-[13px] md:text-[12.5px] font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    activeInspectorTab === 'details'
                      ? 'border-[var(--fg-primary)] text-[var(--fg-primary)]'
                      : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  Details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRightPaneMode('copilot');
                    setLastActiveTab('copilot');
                  }}
                  className={`h-full flex items-center text-[13px] md:text-[12.5px] font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    activeInspectorTab === 'copilot'
                      ? 'border-[var(--fg-primary)] text-[var(--fg-primary)]'
                      : 'border-transparent text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                  }`}
                >
                  AI Agent
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={closeInspector}
                  aria-label="Close panel"
                  className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 md:p-1.5 rounded-md flex items-center justify-center text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] transition-colors cursor-pointer"
                  title="Close panel"
                >
                  <X className="w-4 h-4 md:w-3.5 md:h-3.5" />
                </button>
              </div>
            </header>

            {activeInspectorTab === 'details' ? (
              /* 1:1 Steep Customer CRM Drawer (Customer Profile & Attributes) */
              <div className="flex-1 overflow-y-auto scrollbar-thin p-5">
                <div className="flex flex-col items-center text-center pb-5 border-b border-[var(--edge-row-div)]">
                  <User className="w-7 h-7 text-[var(--fg-icon-alt)] mb-2.5" />
                  <h3 className="text-[15.5px] font-semibold text-[var(--fg-primary)]">
                    {activeThread.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(activeThread.waId);
                      setIsCopiedWa(true);
                      setTimeout(() => setIsCopiedWa(false), 1400);
                    }}
                    className="mt-1 inline-flex items-center gap-1.5 text-[12px] text-[var(--fg-muted-alt)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
                  >
                    {isCopiedWa ? (
                      <Check className="w-3 h-3 text-[var(--reports-flag)]" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{activeThread.waId}</span>
                  </button>
                </div>

                {/* Typed Properties (`T` and Clock) */}
                <div className="py-5 border-b border-[var(--edge-row-div)] space-y-3.5 text-[12.5px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2.5 text-[var(--fg-muted)]">
                      <span className="w-4 h-4 rounded-full bg-[var(--app-chip)] text-[9.5px] font-bold flex items-center justify-center text-[var(--fg-icon-alt)]">
                        T
                      </span>
                      Country
                    </span>
                    <span className="text-[var(--fg-primary)]">{activeThread.country}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2.5 text-[var(--fg-muted)]">
                      <Clock className="w-4 h-4 text-[var(--fg-muted-alt)]" />
                      24h Window
                    </span>
                    <span className="text-[var(--fg-primary)] tabular-nums">
                      {activeThread.windowOpen
                        ? `${activeThread.windowRemaining} left`
                        : 'Expired'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2.5 text-[var(--fg-muted)]">
                      <span className="w-4 h-4 rounded-full bg-[var(--app-chip)] text-[9.5px] font-bold flex items-center justify-center text-[var(--fg-icon-alt)]">
                        T
                      </span>
                      Webhook Auth
                    </span>
                    <span className="text-[var(--fg-primary)]">HMAC Verified</span>
                  </div>

                  {liveBridge && (
                    <>
                      {liveBridge.onSetStatus && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[var(--fg-muted)]">Status</span>
                          <div className="flex items-center p-0.5 rounded-lg bg-[var(--app-card)] border border-[var(--edge-control-subtle)]">
                            {(['open', 'closed'] as const).map((statusVal) => (
                              <button
                                key={statusVal}
                                type="button"
                                onClick={() => void liveBridge.onSetStatus?.(activeThread.id, statusVal)}
                                className={`px-2 py-0.5 rounded-md text-[11px] capitalize cursor-pointer ${
                                  (activeThread.status ?? 'open') === statusVal
                                    ? 'bg-[var(--app-pill-active-alt)] text-[var(--fg-primary)]'
                                    : 'text-[var(--fg-muted)]'
                                }`}
                              >
                                {statusVal}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {liveBridge.onSetHandoff && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[var(--fg-muted)]">Handoff</span>
                          <button
                            type="button"
                            onClick={() =>
                              void liveBridge.onSetHandoff?.(
                                activeThread.id,
                                !activeThread.handoffRequested,
                              )
                            }
                            className={`px-2.5 py-1 rounded-md text-[11px] border cursor-pointer ${
                              activeThread.handoffRequested
                                ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                                : 'bg-[var(--app-card)] border-[var(--edge-control-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                            }`}
                          >
                            {activeThread.handoffRequested ? 'Requested (clear)' : 'Request handoff'}
                          </button>
                        </div>
                      )}

                      {liveBridge.onAssign && liveBridge.teamMembers.length > 0 && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[var(--fg-muted)]">Assignee</span>
                          <select
                            value={activeThread.assignedUserId ?? ''}
                            onChange={(e) =>
                              void liveBridge.onAssign?.(
                                activeThread.id,
                                e.target.value || null,
                              )
                            }
                            className="max-w-[140px] rounded-md bg-[var(--app-card)] border border-[var(--edge-control-subtle)] px-2 py-1 text-[11.5px] text-[var(--fg-primary)] focus:outline-none"
                          >
                            <option value="">Unassigned</option>
                            {liveBridge.teamMembers.map((member) => (
                              <option key={member.userId} value={member.userId}>
                                {member.displayName}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Session Tags */}
                <div className="py-5 border-b border-[var(--edge-row-div)] space-y-2.5">
                  <div className="text-[12px] font-semibold text-[var(--fg-primary)]">Tags</div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeThread.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-full bg-[var(--app-pill-tag)] border border-[var(--edge-modal)] text-[11.5px] text-[var(--fg-secondary)]"
                      >
                        {tag}
                      </span>
                    ))}
                    {!isAddingTag ? (
                      <button
                        type="button"
                        onClick={() => setIsAddingTag(true)}
                        className="px-2.5 py-0.5 rounded-full border border-dashed border-[var(--edge-tag-dashed)] text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] cursor-pointer"
                      >
                        + Add
                      </button>
                    ) : (
                      <form onSubmit={handleAddTag}>
                        <input
                          type="text"
                          autoFocus
                          value={newTagInput}
                          onChange={(e) => setNewTagInput(e.target.value)}
                          onBlur={() => setIsAddingTag(false)}
                          placeholder="Tag..."
                          className="w-24 px-2 py-0.5 rounded-full bg-[var(--app-card)] border border-[var(--edge-tag-input)] text-[16px] md:text-[11.5px] text-[var(--fg-primary)] focus:outline-none"
                        />
                      </form>
                    )}
                  </div>
                </div>

                {/* Steep `◆ ... ›` Linked Views */}
                <div className="pt-5 space-y-2.5">
                  <div className="text-[12px] font-semibold text-[var(--fg-primary)] mb-1">
                    Linked workspace views
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isDesktop) setIsOverlayInspectorOpen(false);
                      onOpenKnowledge?.();
                    }}
                    className="w-full py-2 md:py-1.5 flex items-center justify-between text-[12.5px] text-[var(--fg-body)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer group"
                  >
                    <span className="flex items-center gap-2.5 truncate pr-2">
                      <Diamond className="w-3 h-3 fill-[var(--fg-muted)] text-[var(--fg-muted)] shrink-0" />
                      <span className="truncate">{activeThread.citationDoc}</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--fg-faint)] group-hover:text-[var(--fg-primary)] shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isDesktop) setIsOverlayInspectorOpen(false);
                      onOpenAgents?.();
                    }}
                    className="w-full py-2 md:py-1.5 flex items-center justify-between text-[12.5px] text-[var(--fg-body)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer group"
                  >
                    <span className="flex items-center gap-2.5">
                      <Diamond className="w-3 h-3 fill-[var(--fg-muted)] text-[var(--fg-muted)]" />
                      <span>Bot Studio &amp; Guardrails</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--fg-faint)] group-hover:text-[var(--fg-primary)]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isDesktop) setIsOverlayInspectorOpen(false);
                      onOpenContacts?.();
                    }}
                    className="w-full py-2 md:py-1.5 flex items-center justify-between text-[12.5px] text-[var(--fg-body)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer group"
                  >
                    <span className="flex items-center gap-2.5">
                      <Diamond className="w-3 h-3 fill-[var(--fg-muted)] text-[var(--fg-muted)]" />
                      <span>View in Contacts CRM</span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--fg-faint)] group-hover:text-[var(--fg-primary)]" />
                  </button>
                </div>
              </div>
            ) : (
              /* Intercom-Grade AI Copilot View Adapted to Steep */
              <>
                <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-4 text-[12.5px]">
                  {!isLive && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isDesktop) setIsOverlayInspectorOpen(false);
                          onOpenKnowledge?.();
                        }}
                        className="w-full text-left text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] flex items-center justify-between transition-colors cursor-pointer group"
                      >
                        <span className="truncate">
                          Read thread, searched Knowledge Base
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[var(--fg-faint-alt)] group-hover:text-[var(--fg-primary)] shrink-0" />
                      </button>

                      {/* Section: What happened */}
                      <div className="space-y-2">
                        <h4 className="text-[13px] font-semibold text-[var(--fg-primary)]">
                          What happened
                        </h4>
                        <p className="text-[var(--fg-secondary)] text-[12px] leading-relaxed select-text">
                          {activeThread.copilotSummary ||
                            `${activeThread.name} is in active conversation. Meta 24-hour service window is ${activeThread.windowRemaining} remaining.`}
                        </p>
                        {activeThread.copilotBadge && (
                          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[var(--inbox-copilot-badge-bg)] border border-[var(--inbox-copilot-badge-border)] text-[11.5px]">
                            <span className="font-medium text-[var(--inbox-copilot-badge-label)]">
                              {activeThread.copilotBadge.label}
                            </span>
                            <span className="text-[var(--inbox-copilot-badge-detail)]">
                              {activeThread.copilotBadge.detail}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Section: Draft reply */}
                      <div className="space-y-2 pt-1">
                        <h4 className="text-[13px] font-semibold text-[var(--fg-primary)]">
                          Draft reply
                        </h4>
                        <div className="rounded-xl bg-[var(--app-card)] border border-[var(--edge-card-copilot)] p-3.5 space-y-3 shadow-[var(--shadow-dropdown)]">
                          <p className="text-[var(--fg-body)] text-[12.5px] leading-relaxed select-text">
                            {activeThread.copilotDraft ||
                              `Halo ${activeThread.name.split(' ')[0]}, terima kasih telah menghubungi kami. Tim kami siap membantu kebutuhan Anda.`}
                          </p>

                          {/* Card Footer: Sources count + Edit icon + Send CTA */}
                          <div className="flex items-center justify-between pt-1 border-t border-[var(--edge-card-soft)]">
                            <div className="flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
                              <BookOpen className="w-3 h-3 text-[var(--inbox-copilot-badge-label)]" />
                              <span>
                                {activeThread.copilotSources || 2} sources
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  if (activeThread.handler === 'bot') handleSetHandler('operator');
                                  setComposerType('reply');
                                  setComposerText(activeThread.copilotDraft || '');
                                  if (!isDesktop) setIsOverlayInspectorOpen(false);
                                }}
                                className="p-2 md:p-1.5 rounded-md text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-btn-muted)] transition-colors cursor-pointer"
                                title="Edit in composer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleSendCopilotDraft(
                                    activeThread.copilotDraft ||
                                      `Halo ${activeThread.name.split(' ')[0]}, siap kami bantu!`
                                  );
                                  if (!isDesktop) setIsOverlayInspectorOpen(false);
                                }}
                                className="px-3 py-1.5 rounded-full bg-[var(--inbox-cta-blue)] hover:bg-[var(--inbox-cta-blue-hover)] text-white text-[11.5px] font-medium transition-colors cursor-pointer shadow-md"
                              >
                                Send to {activeThread.name.split(' ')[0]}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Conversational Q&A turns (or Clean Empty State in Live Mode) */}
                  {activeCopilotTurns.length > 0 ? (
                    <div className={isLive ? 'space-y-3.5' : 'pt-2 space-y-3 border-t border-[var(--edge-stage)]'}>
                      <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted-alt)]">
                        <span>Thread Copilot ({activeCopilotTurns.length})</span>
                        <button
                          type="button"
                          onClick={handleClearThreadCopilot}
                          className="hover:text-[var(--fg-primary)] transition-colors cursor-pointer text-[10.5px]"
                        >
                          Reset
                        </button>
                      </div>
                      {activeCopilotTurns.map((t) => {
                        const isCopilotGenerating = t.status === 'queued' || t.status === 'streaming';
                        const canCopilotRetry = t.status === 'failed' || t.status === 'cancelled';
                        return (
                          <div key={t.id} className="space-y-2.5">
                            <div className="flex justify-end">
                              <div className="px-3 py-1.5 rounded-xl bg-[var(--app-bubble-user)] text-[var(--fg-primary)] max-w-[88%] text-[12px]">
                                {t.q}
                              </div>
                            </div>
                            {t.a && (
                              <div className="text-[12px]">
                                <AssistantMarkdown content={t.a} />
                              </div>
                            )}
                            {isCopilotGenerating && (
                              <div className="flex items-center gap-2 text-[11px] text-[var(--fg-muted)]">
                                <span role="status">{t.a ? 'Writing response…' : 'Thinking…'}</span>
                                {liveBridge?.copilot && (
                                  <button
                                    type="button"
                                    onClick={() => void liveBridge.copilot?.onCancel(activeThread.id, t.id)}
                                    className="rounded px-1.5 py-0.5 hover:bg-[var(--app-header-hover-alt)] hover:text-[var(--fg-primary)] cursor-pointer"
                                  >
                                    Stop
                                  </button>
                                )}
                              </div>
                            )}
                            {t.error && (
                              <p role="status" className="text-[11.5px] text-[var(--fg-muted)]">
                                {t.error}
                              </p>
                            )}
                            {t.status === 'cancelled' && (
                              <p role="status" className="text-[11.5px] text-[var(--fg-muted)]">
                                Response stopped
                              </p>
                            )}
                            {canCopilotRetry && liveBridge?.copilot && !copilotBusy && (
                              <button
                                type="button"
                                onClick={() => void liveBridge.copilot?.onRetry(activeThread.id, t.id)}
                                className="rounded px-2 py-0.5 text-[11px] text-[var(--fg-primary)] hover:bg-[var(--app-header-hover-alt)] cursor-pointer"
                              >
                                Retry response
                              </button>
                            )}
                            {t.draft && (
                              <div className="rounded-xl bg-[var(--app-card)] border border-[var(--edge-card-copilot)] p-3.5 space-y-3 shadow-[var(--shadow-dropdown)]">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold text-[var(--fg-primary)]">
                                    Draft reply
                                  </span>
                                  {t.sources && t.sources.length > 0 && (
                                    <span className="px-2 py-0.5 rounded-md bg-[var(--inbox-copilot-badge-bg)] border border-[var(--inbox-copilot-badge-border)] text-[10.5px] font-medium text-[var(--inbox-copilot-badge-label)] truncate max-w-[160px]">
                                      {t.sources[0]}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[var(--fg-body)] text-[12px] leading-relaxed whitespace-pre-wrap select-text">
                                  {t.draft}
                                </p>
                                <div className="flex items-center justify-between pt-1.5 border-t border-[var(--edge-card-soft)]">
                                  {t.sources && t.sources.length > 0 ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedCopilotSourcesId((prev) =>
                                          prev === t.id ? null : t.id,
                                        )
                                      }
                                      title={(
                                        t.sourceDetails ??
                                        t.sources.map((title): { title: string; score?: number } => ({ title }))
                                      )
                                        .map((s) => (s.score !== undefined ? `${s.title} (${s.score}%)` : s.title))
                                        .join(', ')}
                                      className="flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
                                    >
                                      <BookOpen className="w-3 h-3 text-[var(--inbox-copilot-badge-label)]" />
                                      <span>
                                        {t.sources.length} {t.sources.length === 1 ? 'source' : 'sources'}
                                      </span>
                                      <ChevronDown
                                        className={`w-3 h-3 transition-transform ${
                                          expandedCopilotSourcesId === t.id ? 'rotate-180' : ''
                                        }`}
                                      />
                                    </button>
                                  ) : (
                                    <span className="text-[10.5px] text-[var(--fg-muted)]">
                                      {activeThread.handler === 'bot' ? 'Sending pauses AI Bot' : 'Ready to send'}
                                    </span>
                                  )}
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (activeThread.handler === 'bot') handleSetHandler('operator');
                                        setComposerType('reply');
                                        setComposerText(t.draft || '');
                                        if (!isDesktop) setIsOverlayInspectorOpen(false);
                                      }}
                                      className="p-2 md:p-1.5 rounded-md text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-btn-muted)] transition-colors cursor-pointer"
                                      title="Edit in composer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    {activeThread.windowOpen && !activeThread.optOut && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          handleSendCopilotDraft(t.draft || '');
                                          if (!isDesktop) setIsOverlayInspectorOpen(false);
                                        }}
                                        className="px-3 py-1 rounded-full bg-[var(--inbox-cta-blue)] hover:bg-[var(--inbox-cta-blue-hover)] text-white text-[11px] font-medium transition-colors cursor-pointer shadow-md"
                                      >
                                        Send to {activeThread.name.split(' ')[0]}
                                      </button>
                                    )}
                                  </div>
                                </div>
                                {expandedCopilotSourcesId === t.id && t.sources && t.sources.length > 0 && (
                                  <div className="pt-2 border-t border-[var(--edge-card-soft)] space-y-1">
                                    {(
                                      t.sourceDetails ??
                                      t.sources.map((title): { title: string; score?: number } => ({ title }))
                                    ).map((src, idx) => (
                                        <div
                                          key={`${src.title}-${idx}`}
                                          className="flex items-center justify-between gap-2 text-[11px] text-[var(--fg-secondary)]"
                                        >
                                          <span className="truncate">{src.title}</span>
                                          {src.score !== undefined && (
                                            <span className="text-[10.5px] text-[var(--fg-muted)] tabular-nums shrink-0">
                                              {src.score}%
                                            </span>
                                          )}
                                        </div>
                                      ),
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : isLive ? (
                    <div className="pt-8 px-1">
                      <h3 className="text-[14px] font-semibold text-[var(--fg-primary)] mb-1">
                        How can I help?
                      </h3>
                      <p className="text-[12px] text-[var(--fg-muted)] mb-4 leading-relaxed">
                        Ask about {activeThread.name.split(' ')[0]}’s conversation or generate a draft on demand.
                      </p>
                      <div className="space-y-2.5">
                        {[
                          'Summarize what happened and draft a reply',
                          'Summarize customer issue and SLA',
                          'Draft an alternative polite response',
                        ].map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => handleCopilotAsk(prompt)}
                            className="w-full flex items-start gap-2.5 text-left py-1 text-[12px] text-[var(--fg-body-soft)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer group"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[var(--sparkle-accent)] shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                            <span>{prompt}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopilotAsk('Draft alternative polite response')}
                        className="px-2.5 py-1.5 md:py-1 rounded-lg bg-[var(--app-pill-copilot)] hover:bg-[var(--app-btn-muted-hover)] text-[var(--fg-icon-alt)] hover:text-[var(--fg-primary)] text-[11px] transition-colors cursor-pointer border border-[var(--edge-card-copilot)]"
                      >
                        Draft alternative
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopilotAsk('Summarize customer issue and SLA')}
                        className="px-2.5 py-1.5 md:py-1 rounded-lg bg-[var(--app-pill-copilot)] hover:bg-[var(--app-btn-muted-hover)] text-[var(--fg-icon-alt)] hover:text-[var(--fg-primary)] text-[11px] transition-colors cursor-pointer border border-[var(--edge-card-copilot)]"
                      >
                        Summarize issue
                      </button>
                    </div>
                  )}
                </div>

                {/* Intercom Bottom Omni Input Bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCopilotAsk(copilotInput);
                  }}
                  className="p-3 shrink-0 border-t border-[var(--edge-row-div)]"
                >
                  <div className="rounded-xl bg-[var(--app-composer-copilot)] border border-[var(--edge-card-mid)] focus-within:border-[var(--edge-input-focus-blue)] px-3 py-2 transition-colors flex items-end justify-between gap-2">
                    <AutoResizeTextarea
                      value={copilotInput}
                      onChange={setCopilotInput}
                      onFocus={(e) => e.currentTarget.scrollIntoView({ block: 'nearest' })}
                      onSubmit={() => handleCopilotAsk(copilotInput)}
                      placeholder="Ask Copilot about this conversation..."
                      maxHeight={120}
                      className="text-[16px] md:text-[12px] text-[var(--fg-primary)] placeholder-[var(--fg-faint-alt)]"
                    />
                    <button
                      type="submit"
                      disabled={!copilotInput.trim() || copilotBusy}
                      className={`w-10 h-10 md:w-6 md:h-6 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        copilotInput.trim()
                          ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] hover:bg-[var(--action-primary-hover)]'
                          : 'bg-[var(--app-chip)] text-[var(--fg-disabled-dim)]'
                      }`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        );

        return (
          <>
            {isDesktop && (
              <AnimatePresence initial={false}>
                {rightPaneMode !== 'closed' && (
                  <div className="flex h-full shrink-0 items-stretch relative">
                    {/* Vertical Splitter Resize Handle */}
                    <div
                      onMouseDown={startResizeRightPane}
                      title="Drag to resize panel"
                      className="absolute -left-1 top-0 bottom-0 w-2 cursor-col-resize z-30 flex items-center justify-center group"
                    >
                      <div
                        className={`w-[2px] h-10 rounded-full transition-colors ${
                          isResizingRightPane
                            ? 'bg-[var(--resize-handle-active)]'
                            : 'bg-transparent group-hover:bg-[var(--edge-strong)]'
                        }`}
                      />
                    </div>

                    <motion.aside
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: effectiveRightPaneWidth, opacity: 1 }}
                      exit={{ width: 0, opacity: 0 }}
                      transition={
                        isResizingRightPane
                          ? { duration: 0 }
                          : { type: 'spring', bounce: 0, duration: 0.34 }
                      }
                      className="h-full shrink-0 border-l border-[var(--edge-row-div)] bg-[var(--app-drawer)] overflow-hidden"
                    >
                      {inspectorPanelBody}
                    </motion.aside>
                  </div>
                )}
              </AnimatePresence>
            )}

            <ResponsiveSheet
              isOpen={!isDesktop && isOverlayInspectorOpen}
              onClose={() => setIsOverlayInspectorOpen(false)}
              variant="drawer"
              side="right"
              ariaLabel="Conversation details and AI agent"
              testId="inbox-inspector-sheet"
            >
              {inspectorPanelBody}
            </ResponsiveSheet>
          </>
        );
      })()}
      </div>

      {/* Approved WhatsApp Template Modal */}
      <SteepModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        title="Send approved Meta template"
        maxWidthClass="max-w-[480px]"
        cancelAction={{ label: 'Close' }}
      >
        <div className="space-y-3">
          {templates.map((tmpl) => (
            <div
              key={tmpl.id}
              className="rounded-xl bg-[var(--app-drawer)] border border-[var(--edge-card-soft)] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="font-mono text-[var(--fg-primary)]">{tmpl.name}</span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--app-table-row-selected-alt)] text-[var(--fg-muted)]">
                  {tmpl.category}
                </span>
              </div>
              <p className="text-[12.5px] text-[var(--fg-secondary)] leading-relaxed">
                {tmpl.preview.replace(
                  '{{name}}',
                  activeThread.name.split(' ')[0]
                )}
              </p>
              <button
                type="button"
                onClick={() => handleSendTemplate(tmpl)}
                className="min-h-[44px] sm:min-h-0 px-3.5 py-1.5 rounded-full bg-[var(--action-primary-bg)] text-[var(--action-primary-fg)] text-[12px] font-medium hover:bg-[var(--action-primary-hover)] cursor-pointer"
              >
                Send template
              </button>
            </div>
          ))}
        </div>
      </SteepModal>
    </>
  );
};
