import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Sparkles,
  RotateCcw,
  PanelLeft,
  Download,
  X,
  Copy,
  Check,
  ChevronRight,
  User,
  Plus,
  Link2,
  Star,
  SquarePen,
  MoreHorizontal,
  Clock,
  Diamond,
  Search,
} from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader';
import { ResponsiveSheet } from '../components/common/ResponsiveSheet';
import SpinnerBars from '../components/common/SpinnerBars';
import { useViewport } from '../hooks/useViewport';
import type { ContactsLiveBridge } from './contactsTypes';

export interface CustomerContact {
  id: string;
  waId: string;
  name: string;
  country: string;
  lastInbound: string;
  windowLabel: string;
  windowOpen: boolean;
  handler: 'AI Bot' | 'Operator' | 'Opted out';
  totalMessages: number;
  ragCitations: number;
  conversationId?: string | null;
}

const SAMPLE_CONTACTS: CustomerContact[] = [
  {
    id: 'c-1',
    waId: '+62 822-6793-3452',
    name: 'Nailan Pratama',
    country: 'ID',
    lastInbound: '2026-11-24 14:42',
    windowLabel: 'Open (23h 14m)',
    windowOpen: true,
    handler: 'AI Bot',
    totalMessages: 18,
    ragCitations: 4,
  },
  {
    id: 'c-2',
    waId: '+1 (555) 891-2345',
    name: 'Sarah Jenkins',
    country: 'US',
    lastInbound: '2026-11-24 14:38',
    windowLabel: 'Open (21h 05m)',
    windowOpen: true,
    handler: 'Operator',
    totalMessages: 26,
    ragCitations: 5,
  },
  {
    id: 'c-3',
    waId: '+65 8129-4410',
    name: 'Marcus Lim',
    country: 'SG',
    lastInbound: '2026-11-24 13:15',
    windowLabel: 'Open (19h 40m)',
    windowOpen: true,
    handler: 'AI Bot',
    totalMessages: 11,
    ragCitations: 3,
  },
  {
    id: 'c-4',
    waId: '+44 20 7946 0912',
    name: 'Alex Chen',
    country: 'UK',
    lastInbound: '2026-11-24 11:20',
    windowLabel: 'Open (17h 50m)',
    windowOpen: true,
    handler: 'Operator',
    totalMessages: 34,
    ragCitations: 7,
  },
  {
    id: 'c-5',
    waId: '+62 811-9482-1022',
    name: 'Rizky Ramadhan',
    country: 'ID',
    lastInbound: '2026-11-24 09:05',
    windowLabel: 'Open (15h 30m)',
    windowOpen: true,
    handler: 'AI Bot',
    totalMessages: 9,
    ragCitations: 2,
  },
  {
    id: 'c-6',
    waId: '+60 12-394-8821',
    name: 'Aisyah Rahman',
    country: 'MY',
    lastInbound: '2026-11-23 18:40',
    windowLabel: 'Open (03h 12m)',
    windowOpen: true,
    handler: 'AI Bot',
    totalMessages: 14,
    ragCitations: 4,
  },
  {
    id: 'c-7',
    waId: '+61 412 889 301',
    name: 'Liam O’Connor',
    country: 'AU',
    lastInbound: '2026-11-22 20:15',
    windowLabel: 'Template only',
    windowOpen: false,
    handler: 'AI Bot',
    totalMessages: 7,
    ragCitations: 2,
  },
  {
    id: 'c-8',
    waId: '+49 1512 3456789',
    name: 'Hannah Weber',
    country: 'DE',
    lastInbound: '2026-11-21 16:00',
    windowLabel: 'Template only',
    windowOpen: false,
    handler: 'AI Bot',
    totalMessages: 12,
    ragCitations: 3,
  },
  {
    id: 'c-9',
    waId: '+62 813-7721-9044',
    name: 'Nadia Putri',
    country: 'ID',
    lastInbound: '2026-11-21 10:30',
    windowLabel: 'Template only',
    windowOpen: false,
    handler: 'Operator',
    totalMessages: 41,
    ragCitations: 9,
  },
  {
    id: 'c-10',
    waId: '+33 6 12 34 56 78',
    name: 'Camille Laurent',
    country: 'FR',
    lastInbound: '2026-11-20 22:10',
    windowLabel: 'Template only',
    windowOpen: false,
    handler: 'AI Bot',
    totalMessages: 6,
    ragCitations: 1,
  },
  {
    id: 'c-11',
    waId: '+46 70 123 45 67',
    name: 'Erik Lindqvist',
    country: 'SE',
    lastInbound: '2026-11-19 14:55',
    windowLabel: 'Template only',
    windowOpen: false,
    handler: 'AI Bot',
    totalMessages: 15,
    ragCitations: 4,
  },
  {
    id: 'c-12',
    waId: '+1 (416) 555-0194',
    name: 'Maya Patel',
    country: 'CA',
    lastInbound: '2026-11-18 08:20',
    windowLabel: 'Template only',
    windowOpen: false,
    handler: 'Opted out',
    totalMessages: 4,
    ragCitations: 1,
  },
];

export interface ContactsPageProps {
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  onOpenChatWithContact?: (contactId: string) => void;
  onOpenMobileNav?: () => void;
  workspaceInitial?: string;
  workspaceName?: string;
  onOpenWorkspace?: () => void;
  onOpenSearch?: () => void;
  liveBridge?: ContactsLiveBridge;
}

export const ContactsPage: React.FC<ContactsPageProps> = ({
  onToggleSidebar,
  isSidebarOpen = true,
  onOpenChatWithContact,
  onOpenMobileNav,
  workspaceInitial = 'F',
  workspaceName = 'Workspace',
  onOpenWorkspace,
  onOpenSearch,
  liveBridge,
}) => {
  const { isMobile, isDesktop } = useViewport();
  const isLive = Boolean(liveBridge);

  // Dual-State: Empty State vs Populated Steep Entities > Customers Table
  const [demoHasData, setDemoHasData] = useState(true);
  const contactsList: CustomerContact[] = isLive
    ? (liveBridge?.contacts ?? []).map((c) => ({
        ...c,
        totalMessages: 0,
        ragCitations: 0,
      }))
    : SAMPLE_CONTACTS;
  const hasData = isLive ? contactsList.length > 0 : demoHasData;

  const [selectedId, setSelectedId] = useState<string | null>(isLive ? null : 'c-1');
  const [isMobileInspectorOpen, setIsMobileInspectorOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'open' | 'bot' | 'operator'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCopied, setIsCopied] = useState(false);

  const filteredContacts = contactsList.filter((c) => {
    if (activeFilter === 'open' && !c.windowOpen) return false;
    if (activeFilter === 'bot' && c.handler !== 'AI Bot') return false;
    if (activeFilter === 'operator' && c.handler !== 'Operator') return false;
    if (
      searchQuery &&
      !c.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !c.waId.includes(searchQuery)
    ) {
      return false;
    }
    return true;
  });

  const selectedContact =
    contactsList.find((c) => c.id === selectedId) || null;

  const handleDownloadCsv = () => {
    const header = ['Name', 'Phone', 'Country', 'Last Inbound', '24h Window', 'Handler'];
    const rows = filteredContacts.map((c) => [
      c.name,
      c.waId,
      c.country,
      c.lastInbound,
      c.windowLabel,
      c.handler,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'whatsapp-contacts.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = (txt: string) => {
    navigator.clipboard.writeText(txt);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 1500);
  };

  const handleSelectContact = (contactId: string) => {
    if (!isDesktop) {
      setSelectedId(contactId);
      setIsMobileInspectorOpen(true);
    } else {
      setSelectedId((prev) => (prev === contactId ? null : contactId));
    }
  };

  const renderInspectorBody = (onClose: () => void) => {
    if (!selectedContact) return null;
    return (
      <div className="w-full h-full flex flex-col overflow-y-auto scrollbar-thin p-5">
        {/* Top-left Close X */}
        <div className="mb-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact details"
            className={`${
              !isDesktop
                ? 'min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center'
                : 'p-1 -ml-1'
            } rounded-md text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Centered Silhouette Avatar + Name + Copyable WA ID */}
        <div className="flex flex-col items-center text-center pb-6 border-b border-[var(--edge-row-div)]">
          <User className="w-7 h-7 text-[var(--fg-icon-alt)] mb-2.5" />
          <h3 className="text-[16px] font-semibold text-[var(--fg-primary)]">
            {selectedContact.name}
          </h3>
          <button
            type="button"
            onClick={() => handleCopy(selectedContact.waId)}
            className="mt-1 inline-flex items-center gap-1.5 text-[12px] text-[var(--fg-muted-alt)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
          >
            {isCopied ? (
              <Check className="w-3 h-3 text-[var(--badge-ok-fg)]" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            <span>{selectedContact.waId}</span>
          </button>
        </div>

        {/* Typed Properties List */}
        <div className="py-5 border-b border-[var(--edge-row-div)] space-y-3.5 text-[12.5px]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2.5 text-[var(--fg-muted)] shrink-0">
              <span className="w-4 h-4 rounded-full bg-[var(--app-chip)] text-[9.5px] font-bold flex items-center justify-center text-[var(--fg-icon-alt)]">
                T
              </span>
              WhatsApp ID
            </span>
            <span className="text-[var(--fg-primary)] tabular-nums truncate">
              {selectedContact.waId}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2.5 text-[var(--fg-muted)] shrink-0">
              <span className="w-4 h-4 rounded-full bg-[var(--app-chip)] text-[9.5px] font-bold flex items-center justify-center text-[var(--fg-icon-alt)]">
                T
              </span>
              Customer
            </span>
            <span className="text-[var(--fg-primary)] truncate">{selectedContact.name}</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2.5 text-[var(--fg-muted)]">
              <span className="w-4 h-4 rounded-full bg-[var(--app-chip)] text-[9.5px] font-bold flex items-center justify-center text-[var(--fg-icon-alt)]">
                T
              </span>
              Country
            </span>
            <span className="text-[var(--fg-primary)]">{selectedContact.country}</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2.5 text-[var(--fg-muted)]">
              <Clock className="w-4 h-4 text-[var(--fg-muted-alt)]" />
              Last inbound
            </span>
            <span className="text-[var(--fg-primary)] tabular-nums">
              {selectedContact.lastInbound}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2.5 text-[var(--fg-muted)]">
              <span className="w-4 h-4 rounded-full bg-[var(--app-chip)] text-[9.5px] font-bold flex items-center justify-center text-[var(--fg-icon-alt)]">
                T
              </span>
              24h Window
            </span>
            <span className="text-[var(--fg-primary)]">{selectedContact.windowLabel}</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2.5 text-[var(--fg-muted)]">
              <span className="w-4 h-4 rounded-full bg-[var(--app-chip)] text-[9.5px] font-bold flex items-center justify-center text-[var(--fg-icon-alt)]">
                T
              </span>
              Handler
            </span>
            <span className="text-[var(--fg-primary)]">{selectedContact.handler}</span>
          </div>
        </div>

        {/* Linked Metrics & Actions */}
        <div className="pt-5 space-y-2 md:space-y-3">
          <div className="text-[12px] font-semibold text-[var(--fg-primary)] mb-1">
            Metrics &amp; thread
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isDesktop) setIsMobileInspectorOpen(false);
              if (onOpenChatWithContact) {
                onOpenChatWithContact(selectedContact.conversationId || selectedContact.id);
              }
            }}
            className="w-full min-h-[44px] md:min-h-0 py-2 md:py-1.5 flex items-center justify-between text-[12.5px] text-[var(--fg-body)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer group"
          >
            <span className="flex items-center gap-2.5">
              <Diamond className="w-3 h-3 fill-[var(--fg-muted)] text-[var(--fg-muted)]" />
              <span>Open in Live Inbox</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-[var(--fg-faint)] group-hover:text-[var(--fg-primary)]" />
          </button>

          {!isLive && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (!isDesktop) setIsMobileInspectorOpen(false);
                  if (onOpenChatWithContact) onOpenChatWithContact(selectedContact.id);
                }}
                className="w-full min-h-[44px] md:min-h-0 py-2 md:py-1.5 flex items-center justify-between text-[12.5px] text-[var(--fg-body)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer group"
              >
                <span className="flex items-center gap-2.5">
                  <Diamond className="w-3 h-3 fill-[var(--fg-muted)] text-[var(--fg-muted)]" />
                  <span>Total messages ({selectedContact.totalMessages})</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--fg-faint)] group-hover:text-[var(--fg-primary)]" />
              </button>

              <div className="py-1.5 flex items-center justify-between text-[12.5px] text-[var(--fg-body)]">
                <span className="flex items-center gap-2.5">
                  <Diamond className="w-3 h-3 fill-[var(--fg-muted)] text-[var(--fg-muted)]" />
                  <span>RAG citations ({selectedContact.ragCitations})</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--fg-faint)]" />
              </div>

              <div className="py-1.5 flex items-center justify-between text-[12.5px] text-[var(--fg-body)]">
                <span className="flex items-center gap-2.5">
                  <Diamond className="w-3 h-3 fill-[var(--fg-muted)] text-[var(--fg-muted)]" />
                  <span>Avg AI reply latency (1.4s)</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[var(--fg-faint)]" />
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent text-[var(--fg-primary)] relative overflow-hidden select-none">
      {/* Top Header Bar: Shared PageHeader (<1024px) & Exact 48px Desktop Header (>=1024px) */}
      {!isDesktop ? (
        <PageHeader
          title="Contacts"
          onOpenMobileNav={onOpenMobileNav}
          workspaceInitial={workspaceInitial}
          workspaceName={workspaceName}
          onOpenWorkspace={onOpenWorkspace}
          onOpenSearch={onOpenSearch}
          actions={
            hasData ? (
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[12px] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer"
                  title="Download CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </button>
                {!isLive && (
                  <button
                    type="button"
                    onClick={() => setDemoHasData(false)}
                    className="flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-all cursor-pointer"
                    title="Switch back to pristine empty state"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Empty state</span>
                  </button>
                )}
              </div>
            ) : !isLive ? (
              <button
                type="button"
                onClick={() => setDemoHasData(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
                title="Load live demo state"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Live demo state</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <header className="h-[48px] px-6 flex items-center justify-between shrink-0 z-10 border-b border-[var(--edge-header)]">
          <div className="flex items-center gap-2">
            {!isSidebarOpen && onToggleSidebar && (
              <button
                onClick={onToggleSidebar}
                className="p-1.5 -ml-2 mr-1 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer"
                title="Open sidebar (Cmd+B)"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            )}
            <h1 className="text-[13.5px] font-medium text-[var(--fg-primary-95)]">Contacts</h1>
          </div>

          {/* Right Header Actions (1:1 with Steep `Download 🔗 ☆ ✎ •••`) */}
          <div className="flex items-center gap-3">
            {hasData ? (
              <>
                <button
                  onClick={handleDownloadCsv}
                  className="flex items-center gap-1.5 text-[12.5px] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                {!isLive && (
                  <>
                    <button className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer">
                      <Link2 className="w-3.5 h-3.5" />
                    </button>
                    <button className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer">
                      <Star className="w-3.5 h-3.5" />
                    </button>
                    <button className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer">
                      <SquarePen className="w-3.5 h-3.5" />
                    </button>
                    <button className="p-1 text-[var(--fg-muted)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer">
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-px h-3.5 bg-[var(--edge-card-empty)]" />
                    <button
                      onClick={() => setDemoHasData(false)}
                      className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-all cursor-pointer"
                      title="Switch back to pristine empty state"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Empty state</span>
                    </button>
                  </>
                )}
              </>
            ) : !isLive ? (
              <button
                onClick={() => setDemoHasData(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
                title="Load live demo state"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Live demo state</span>
              </button>
            ) : null}
          </div>
        </header>
      )}

      {/* ========================================================================= */}
      {/* STATE A: LOADING OR PRISTINE EMPTY STATE                                  */}
      {/* ========================================================================= */}
      {isLive && liveBridge?.loading ? (
        <div className="flex-1 flex items-center justify-center">
          <SpinnerBars />
        </div>
      ) : !hasData ? (
        <div className="flex-1 flex flex-col items-center justify-center px-5 sm:px-6 text-center pb-20 md:pb-0">
          <div className="w-[96px] h-[96px] sm:w-[110px] sm:h-[110px] mb-3 flex items-center justify-center pointer-events-none opacity-90">
            <img
              src="/assets/steep/ill-tables-CT2yH9Iu.png"
              alt="Contacts"
              className="w-full h-full object-contain"
            />
          </div>

          <h2 className="font-serif text-[24px] sm:text-[28px] text-[var(--fg-primary)] font-normal mb-2">
            Contacts
          </h2>

          <p className="text-[var(--fg-muted)] text-[13.5px] sm:text-[14px] leading-relaxed max-w-[380px] mb-6">
            {isLive
              ? 'Contacts appear here automatically when customers message your WhatsApp number.'
              : 'Manage your WhatsApp customer profiles, 24-hour service windows, and conversation history.'}
          </p>

          {!isLive && (
            <button
              type="button"
              onClick={() => setDemoHasData(true)}
              data-touch-target="primary"
              className="min-h-[44px] md:min-h-0 px-4 py-1.5 rounded-full bg-[var(--action-secondary-bg)] text-[var(--fg-primary)] text-[13px] font-medium border border-[var(--edge-control)] hover:bg-[var(--action-secondary-hover)] transition-all cursor-pointer"
            >
              Load demo contacts
            </button>
          )}
        </div>
      ) : (
        /* ========================================================================= */
        /* STATE B: RESPONSIVE CONTACTS LIST / TABLE + DETAIL DRAWER OR SHEET        */
        /* ========================================================================= */
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Left Main Column */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* Steep `+ Add filter` Rounded Strip */}
            <div className="mx-3 sm:mx-6 mt-3 mb-2 px-3 sm:px-3.5 py-2 rounded-xl bg-[var(--app-card)] border border-[var(--edge-card)]/40 dark:border-transparent flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  data-testid="contacts-filter-btn"
                  onClick={() =>
                    setActiveFilter((prev) =>
                      prev === 'all'
                        ? 'open'
                        : prev === 'open'
                        ? 'bot'
                        : prev === 'bot'
                        ? 'operator'
                        : 'all'
                    )
                  }
                  className="min-h-[36px] md:min-h-0 flex items-center gap-1.5 text-[12.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add filter</span>
                </button>

                {activeFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setActiveFilter('all')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 md:py-0.5 rounded-full bg-[var(--app-switch-off)] text-[11.5px] text-[var(--fg-primary)] cursor-pointer"
                  >
                    <span>
                      {activeFilter === 'open'
                        ? '24h Window: Open'
                        : activeFilter === 'bot'
                        ? 'Handler: AI Bot'
                        : 'Handler: Operator'}
                    </span>
                    <X className="w-3 h-3 text-[var(--fg-muted)]" />
                  </button>
                )}
              </div>

              <div className="relative w-full sm:w-[190px]">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-faint)]" />
                <input
                  type="text"
                  data-testid="contacts-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter contacts..."
                  className="w-full bg-transparent pl-8 pr-2 py-1.5 md:py-0.5 text-[16px] md:text-[12px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] focus:outline-none select-text"
                />
              </div>
            </div>

            {isMobile ? (
              /* Mobile (<768px): Stacked Editorial Contact Cards */
              <div className="flex-1 overflow-y-auto scrollbar-thin px-3 pb-[calc(76px+env(safe-area-inset-bottom))] space-y-2">
                {filteredContacts.map((c) => {
                  const isSelected = selectedId === c.id && isMobileInspectorOpen;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      data-testid={`contacts-mobile-card-${c.id}`}
                      onClick={() => handleSelectContact(c.id)}
                      className={`w-full text-left rounded-xl border p-3.5 min-h-[68px] transition-colors cursor-pointer space-y-2 ${
                        isSelected
                          ? 'bg-[var(--app-contact-selected)] border-[var(--edge-strong)]'
                          : 'bg-[var(--app-card)] border-[var(--edge-card-inner)] hover:bg-[var(--app-card-hover)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium text-[var(--fg-primary)] truncate">
                            {c.name}
                          </div>
                          <div className="text-[12px] text-[var(--fg-muted)] font-mono tabular-nums mt-0.5">
                            {c.waId}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-[var(--app-pill)] border border-[var(--edge-card)] text-[11px] font-mono text-[var(--fg-secondary)] shrink-0">
                          {c.country}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11.5px]">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full border ${
                            c.windowOpen
                              ? 'bg-[var(--badge-ok-bg)] border-[var(--badge-ok-border)] text-[var(--badge-ok-fg)]'
                              : 'bg-[var(--app-pill)] border-[var(--edge-card)] text-[var(--fg-muted)]'
                          }`}
                        >
                          {c.windowLabel}
                        </span>
                        <span className="text-[var(--fg-secondary)] font-medium">
                          {c.handler}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Tablet & Desktop (>=768px): Clean Single-Line Steep Table */
              <div className="flex-1 overflow-auto scrollbar-thin px-4 md:px-6 pb-8">
                <table className="w-full min-w-[620px] lg:min-w-0 text-left border-collapse">
                  <thead className="sticky top-0 bg-[var(--app-sheet)] z-10">
                    <tr className="border-b border-[var(--edge-stage)] text-[12px] text-[var(--fg-muted-alt)] font-normal">
                      <th className="py-2.5 pr-4 font-normal">WhatsApp ID</th>
                      <th className="py-2.5 px-4 font-normal">Customer</th>
                      <th className="py-2.5 px-4 font-normal">Country</th>
                      <th className="py-2.5 px-4 font-normal">Last inbound</th>
                      <th className="py-2.5 px-4 font-normal">24h Window</th>
                      <th className="py-2.5 pl-4 font-normal">Handler</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--edge-row-div)] text-[12.5px]">
                    {filteredContacts.map((c) => {
                      const isSelected = selectedId === c.id;
                      return (
                        <tr
                          key={c.id}
                          onClick={() => handleSelectContact(c.id)}
                          className={`h-[40px] transition-colors cursor-pointer ${
                            isSelected ? 'bg-[var(--app-contact-selected)]' : 'hover:bg-[var(--app-card)]'
                          }`}
                        >
                          <td className="py-2 pr-4 text-[var(--fg-body)] tabular-nums">
                            {c.waId}
                          </td>
                          <td className="py-2 px-4 text-[var(--fg-body)]">{c.name}</td>
                          <td className="py-2 px-4 text-[var(--fg-secondary)]">{c.country}</td>
                          <td className="py-2 px-4 text-[var(--fg-secondary)] tabular-nums">
                            {c.lastInbound}
                          </td>
                          <td className="py-2 px-4 text-[var(--fg-secondary)]">
                            {c.windowLabel}
                          </td>
                          <td className="py-2 pl-4 text-[var(--fg-body)]">{c.handler}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right Slide-in Detail Drawer (Docked >=1024px) */}
          {isDesktop && (
            <AnimatePresence initial={false}>
              {selectedContact && (
                <motion.aside
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 330, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ type: 'spring', bounce: 0, duration: 0.34 }}
                  className="shrink-0 max-w-[36%] xl:max-w-none border-l border-[var(--edge-hairline)] bg-[var(--app-drawer)] overflow-hidden"
                >
                  {renderInspectorBody(() => setSelectedId(null))}
                </motion.aside>
              )}
            </AnimatePresence>
          )}

          {/* Overlay Contact Detail Drawer (<1024px) */}
          <ResponsiveSheet
            isOpen={!isDesktop && isMobileInspectorOpen && Boolean(selectedContact)}
            onClose={() => setIsMobileInspectorOpen(false)}
            variant="drawer"
            side="right"
            ariaLabel="Contact details"
            testId="contacts-inspector-sheet"
            className="bg-[var(--app-drawer)]"
          >
            {renderInspectorBody(() => setIsMobileInspectorOpen(false))}
          </ResponsiveSheet>
        </div>
      )}
    </div>
  );
};
