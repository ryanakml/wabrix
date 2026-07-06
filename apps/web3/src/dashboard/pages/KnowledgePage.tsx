import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  FileText,
  Globe,
  Upload,
  Plus,
  Sparkles,
  Search,
  RotateCcw,
  PanelLeft,
  X,
  Layers,
  ChevronsUpDown,
  ChevronDown,
  Check,
  Clock,
  Hash,
  Trash2,
} from 'lucide-react';
import { SteepModal } from '../components/common/SteepModal';
import { PageHeader } from '../components/common/PageHeader';
import { ResponsiveSheet } from '../components/common/ResponsiveSheet';
import SpinnerBars from '../components/common/SpinnerBars';
import { useViewport } from '../hooks/useViewport';
import type { KnowledgeDoc, KnowledgeLiveBridge } from './knowledgeTypes';

const SAMPLE_DOCS: KnowledgeDoc[] = [
  {
    id: 'doc-1',
    title: 'store-sop-2026.pdf',
    type: 'pdf',
    formatLabel: 'PDF',
    chunkCount: 8,
    totalTokens: 1240,
    avgSim: 0.94,
    size: '240 KB',
    updatedAt: '2026-11-24 09:15',
    chunks: [
      {
        id: 'c-01',
        section: '§2.1 — Operating Hours & Weekend Queue',
        tokens: 142,
        similarity: 0.94,
        content:
          'Customer support and warehouse fulfillment run Monday–Friday, 09:00–17:00 WIB. Inquiries and orders received on weekends are queued automatically via WhatsApp webhook and processed Monday at 09:00 WIB.',
      },
      {
        id: 'c-02',
        section: '§4.3 — Damaged Items & 7-Day Return SLA',
        tokens: 118,
        similarity: 0.91,
        content:
          'Customers can submit return claims within 7 days of delivery with an unboxing video. Prepaid return labels are issued within 24h and refunds settle within 2 business days.',
      },
    ],
  },
  {
    id: 'doc-2',
    title: 'shipping-policy-overseas.pdf',
    type: 'pdf',
    formatLabel: 'PDF',
    chunkCount: 6,
    totalTokens: 890,
    avgSim: 0.89,
    size: '180 KB',
    updatedAt: '2026-11-22 16:40',
    chunks: [
      {
        id: 'c-03',
        section: '§1.2 — International Priority Express',
        tokens: 135,
        similarity: 0.89,
        content:
          'International Priority delivers in 2–4 business days for orders placed before 14:00 WIB, including automated customs clearance and WhatsApp tracking updates.',
      },
    ],
  },
  {
    id: 'doc-3',
    title: 'foyer.app/faq-public',
    type: 'url',
    formatLabel: 'URL',
    chunkCount: 12,
    totalTokens: 2150,
    avgSim: 0.88,
    size: 'Web Crawl',
    updatedAt: '2026-11-20 11:05',
    chunks: [
      {
        id: 'c-04',
        section: 'FAQ — Domestic & International Payment Methods',
        tokens: 98,
        similarity: 0.88,
        content:
          'Supports QRIS, Virtual Account, GoPay, and OVO for IDR transactions, as well as Visa, Mastercard, and Apple Pay for international customers.',
      },
    ],
  },
  {
    id: 'doc-4',
    title: 'wholesale-pricing-2026.md',
    type: 'markdown',
    formatLabel: 'MD',
    chunkCount: 4,
    totalTokens: 540,
    avgSim: 0.92,
    size: '18 KB',
    updatedAt: '2026-11-18 14:20',
    chunks: [
      {
        id: 'c-05',
        section: 'B2B Tier-1 Volume Discounts',
        tokens: 110,
        similarity: 0.92,
        content:
          'Corporate orders above 50 units unlock a 25% discount off MSRP, custom logo sleeves, and direct escalation to an account manager.',
      },
    ],
  },
];

export interface KnowledgePageProps {
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  onOpenMobileNav?: () => void;
  workspaceInitial?: string;
  workspaceName?: string;
  onOpenWorkspace?: () => void;
  onOpenSearch?: () => void;
  liveBridge?: KnowledgeLiveBridge;
}

export const KnowledgePage: React.FC<KnowledgePageProps> = ({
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

  // Dual-State: Empty State vs Populated Steep Modules Table
  const [localHasData, setLocalHasData] = useState(true);
  const isLive = Boolean(liveBridge);
  const [subTab, setSubTab] = useState<'sources' | 'chunks'>('sources');
  const [formatFilter, setFormatFilter] = useState<'all' | 'pdf' | 'url' | 'markdown'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [isMobileInspectorOpen, setIsMobileInspectorOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addSourceType, setAddSourceType] = useState<'file' | 'url' | 'text'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [textTitleInput, setTextTitleInput] = useState('');
  const [textContentInput, setTextContentInput] = useState('');

  const docs = liveBridge ? liveBridge.docs : SAMPLE_DOCS;
  const hasData = liveBridge ? !liveBridge.loading && docs.length > 0 : localHasData;
  const setHasData = setLocalHasData;

  const filteredDocs = docs.filter((doc) => {
    if (formatFilter !== 'all' && doc.type !== formatFilter) return false;
    if (
      searchQuery &&
      !doc.title.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const allChunks = filteredDocs.flatMap((doc) =>
    doc.chunks.map((c) => ({ ...c, docId: doc.id, docTitle: doc.title }))
  );

  const selectedDoc = docs.find((d) => d.id === selectedDocId) || null;
  const inspectorChunks =
    isLive && liveBridge?.selectedChunks ? liveBridge.selectedChunks : selectedDoc?.chunks ?? [];

  const handleSelectDoc = (docId: string) => {
    if (!isDesktop) {
      setSelectedDocId(docId);
      liveBridge?.onSelectDoc(docId);
      setIsMobileInspectorOpen(true);
    } else {
      setSelectedDocId((prev) => {
        const next = prev === docId ? null : docId;
        liveBridge?.onSelectDoc(next);
        return next;
      });
    }
  };

  const handleIndexSource = async () => {
    if (!liveBridge) {
      setIsAddModalOpen(false);
      setHasData(true);
      return;
    }
    try {
      if (addSourceType === 'file') {
        if (!selectedFile) return;
        await liveBridge.onIngestFile(selectedFile);
        setSelectedFile(null);
      } else if (addSourceType === 'url') {
        if (!urlInput.trim()) return;
        await liveBridge.onIngestUrl(urlInput.trim());
        setUrlInput('');
      } else {
        if (!textContentInput.trim()) return;
        await liveBridge.onIngestText(textTitleInput.trim() || 'Inline SOP', textContentInput.trim());
        setTextTitleInput('');
        setTextContentInput('');
      }
      setIsAddModalOpen(false);
    } catch {
      // Error is surfaced by liveBridge.error inside the modal
    }
  };

  const renderInspectorBody = (onClose: () => void) => {
    if (!selectedDoc) return null;
    return (
      <div className="w-full h-full flex flex-col overflow-y-auto scrollbar-thin p-5">
        {/* Top-left Close X */}
        <div className="mb-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document inspector"
            className={`${
              !isDesktop
                ? 'min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center'
                : 'p-1 -ml-1'
            } rounded-md text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Centered Icon + Title */}
        <div className="flex flex-col items-center text-center pb-6 border-b border-[var(--edge-hairline)]">
          <div className="w-10 h-10 rounded-full bg-[var(--app-sidebar-active)] flex items-center justify-center text-[var(--fg-icon-alt)] mb-3">
            {selectedDoc.type === 'url' ? (
              <Globe className="w-5 h-5" />
            ) : (
              <FileText className="w-5 h-5" />
            )}
          </div>
          <h3 className="text-[16px] font-semibold text-[var(--fg-primary)] break-all">
            {selectedDoc.title}
          </h3>
          <span className="text-[12px] text-[var(--fg-muted-alt)] mt-1">
            gemini-embedding-001 · {selectedDoc.size}
          </span>
        </div>

        {/* Steep Key-Value Properties */}
        <div className="py-5 border-b border-[var(--edge-hairline)] space-y-3.5 text-[12.5px]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-[var(--fg-muted)]">
              <span className="w-4 h-4 rounded-full bg-[var(--app-seg-track)] text-[10px] font-bold flex items-center justify-center text-[var(--fg-icon-alt)]">
                T
              </span>
              Format
            </span>
            <span className="text-[var(--fg-primary)]">{selectedDoc.formatLabel}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-[var(--fg-muted)]">
              <span className="w-4 h-4 rounded-full bg-[var(--app-seg-track)] text-[10px] font-bold flex items-center justify-center text-[var(--fg-icon-alt)]">
                #
              </span>
              Vector chunks
            </span>
            <span className="text-[var(--fg-primary)] tabular-nums">
              {selectedDoc.chunkCount} (900c / 140 overlap)
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-[var(--fg-muted)]">
              <Clock className="w-4 h-4 text-[var(--fg-muted-alt)]" />
              Last indexed
            </span>
            <span className="text-[var(--fg-primary)] tabular-nums">{selectedDoc.updatedAt}</span>
          </div>
        </div>

        {/* Preview Chunks */}
        <div className="pt-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-[12px] font-semibold text-[var(--fg-primary)]">
              Indexed chunks
            </div>
            {isLive && liveBridge?.canManage && (
              <button
                type="button"
                disabled={liveBridge.submitting}
                onClick={() => {
                  void liveBridge.onDeleteSource(selectedDoc.id).then(() => onClose());
                }}
                className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3 h-3" />
                <span>Delete</span>
              </button>
            )}
          </div>
          {liveBridge?.chunksLoading ? (
            <div className="py-6 flex justify-center">
              <SpinnerBars label="Loading chunks…" />
            </div>
          ) : (
            inspectorChunks.map((chunk) => (
              <div
                key={chunk.id}
                className="rounded-xl bg-[var(--app-composer)] border border-[var(--edge-sheet)] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-medium text-[var(--fg-primary)] truncate pr-2">
                    {chunk.section}
                  </span>
                  <span className="text-[var(--fg-muted)] tabular-nums shrink-0">
                    {chunk.tokens} tok
                  </span>
                </div>
                <p className="text-[12px] text-[var(--fg-icon-alt)] leading-relaxed select-text">
                  {chunk.content}
                </p>
              </div>
            ))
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
          title="Knowledge Base"
          onOpenMobileNav={onOpenMobileNav}
          workspaceInitial={workspaceInitial}
          workspaceName={workspaceName}
          onOpenWorkspace={onOpenWorkspace}
          onOpenSearch={onOpenSearch}
          actions={
            hasData ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[12px] text-[var(--fg-primary-90)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer"
                  title="New document"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">New document</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHasData(false)}
                  className="flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-all cursor-pointer"
                  title="Switch back to pristine empty state"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Empty state</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setHasData(true)}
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
            <h1 className="text-[13.5px] font-medium text-[var(--fg-primary-90)]">Knowledge Base</h1>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-3">
            {hasData ? (
              <>
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12.5px] text-[var(--fg-primary-90)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New document</span>
                </button>
                {!isLive && (
                  <button
                    onClick={() => setHasData(false)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] text-[var(--fg-muted)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-header-hover)] border border-transparent hover:border-[var(--edge-control-subtle)] transition-all cursor-pointer"
                    title="Switch back to pristine empty state"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Empty state</span>
                  </button>
                )}
              </>
            ) : !isLive ? (
              <button
                onClick={() => setHasData(true)}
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
      {liveBridge?.loading ? (
        <div className="flex-1 flex flex-col items-center justify-center px-5 pb-20 md:pb-0">
          <SpinnerBars label="Syncing Knowledge Base…" />
        </div>
      ) : !hasData ? (
        <div className="flex-1 flex flex-col items-center justify-center px-5 sm:px-6 text-center pb-20 md:pb-0">
          <div className="w-[96px] h-[96px] sm:w-[110px] sm:h-[110px] mb-3 flex items-center justify-center pointer-events-none opacity-90">
            <img
              src="/assets/steep/ill-reports-CWtcESeO.png"
              alt="Knowledge Base"
              className="w-full h-full object-contain"
            />
          </div>

          <h2 className="font-serif text-[24px] sm:text-[28px] text-[var(--fg-primary)] font-normal mb-2">
            Knowledge Base
          </h2>

          <p className="text-[var(--fg-muted)] text-[13.5px] sm:text-[14px] leading-relaxed max-w-[380px] mb-6">
            Upload documents, FAQs, and web URLs to train your WhatsApp AI chatbot.
          </p>

          <button
            type="button"
            data-touch-target="primary"
            onClick={() => {
              setHasData(true);
              setIsAddModalOpen(true);
            }}
            className="min-h-[44px] md:min-h-0 px-4 py-1.5 rounded-full bg-[var(--action-secondary-bg)] text-[var(--fg-primary)] text-[13px] font-medium border border-[var(--edge-control)] hover:bg-[var(--action-secondary-hover)] transition-all cursor-pointer"
          >
            Add document
          </button>
        </div>
      ) : (
        /* ========================================================================= */
        /* STATE B: POPULATED MODULES / ALL TABLES LAYOUT                            */
        /* ========================================================================= */
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* Left Main Area */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* Steep Rounded Strip (aligned with ContactsPage) */}
            <div className="mx-3 sm:mx-6 mt-3 mb-2 px-3 sm:px-3.5 py-2 rounded-xl bg-[var(--app-card)] border border-[var(--edge-card)]/40 dark:border-transparent flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
              <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                {/* Segmented Toggle: [ Sources | All chunks ] */}
                <div className="flex items-center p-0.5 rounded-lg bg-[var(--app-seg-track)] text-[12px] shrink-0">
                  <button
                    type="button"
                    data-testid="knowledge-tab-sources"
                    onClick={() => setSubTab('sources')}
                    className={`px-2.5 py-1.5 md:py-1 rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      subTab === 'sources'
                        ? 'bg-[var(--app-seg-active)] text-[var(--fg-primary)] font-medium shadow-xs'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                    }`}
                  >
                    Sources
                  </button>
                  <button
                    type="button"
                    data-testid="knowledge-tab-chunks"
                    onClick={() => setSubTab('chunks')}
                    className={`px-2.5 py-1.5 md:py-1 rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      subTab === 'chunks'
                        ? 'bg-[var(--app-seg-active)] text-[var(--fg-primary)] font-medium shadow-xs'
                        : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
                    }`}
                  >
                    All chunks
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setFormatFilter((prev) =>
                      prev === 'all'
                        ? 'pdf'
                        : prev === 'pdf'
                        ? 'url'
                        : prev === 'url'
                        ? 'markdown'
                        : 'all'
                    )
                  }
                  className="flex items-center gap-1.5 px-2 py-1.5 md:py-1 rounded-lg text-[12px] text-[var(--fg-secondary)] hover:text-[var(--fg-primary)] hover:bg-[var(--app-seg-track)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-[var(--fg-muted)] shrink-0" />
                  <span>
                    {formatFilter === 'all'
                      ? 'All formats'
                      : formatFilter.toUpperCase()}
                  </span>
                  <ChevronsUpDown className="w-3 h-3 text-[var(--fg-faint)] shrink-0" />
                </button>
              </div>

              <div className="relative w-full sm:w-[190px]">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-faint)]" />
                <input
                  type="text"
                  data-testid="knowledge-search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    subTab === 'sources' ? 'Search sources...' : 'Search chunks...'
                  }
                  className="w-full bg-transparent pl-8 pr-2 py-1.5 md:py-0.5 text-[16px] md:text-[12px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] focus:outline-none select-text"
                />
              </div>
            </div>

            {/* Index Namespace Heading */}
            <div className="px-4 sm:px-6 pt-3 sm:pt-4 pb-2.5 sm:pb-3 shrink-0">
              <button
                type="button"
                className="flex items-center gap-1.5 text-[15px] font-semibold text-[var(--fg-primary)] hover:text-[var(--fg-primary-90)] cursor-pointer"
              >
                <span>foyer_rag_production</span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--fg-muted-alt)]" />
              </button>
            </div>

            {isMobile ? (
              /* Mobile (<768px): Stacked Cards for Sources & Chunks */
              <div className="flex-1 overflow-y-auto scrollbar-thin px-3 pb-[calc(76px+env(safe-area-inset-bottom))] space-y-2">
                {subTab === 'sources'
                  ? filteredDocs.map((doc) => {
                      const isSelected = selectedDocId === doc.id && isMobileInspectorOpen;
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          data-testid={`knowledge-mobile-card-${doc.id}`}
                          onClick={() => handleSelectDoc(doc.id)}
                          className={`w-full text-left rounded-xl border p-3.5 min-h-[68px] transition-colors cursor-pointer space-y-2.5 ${
                            isSelected
                              ? 'bg-[var(--app-table-row-selected)] border-[var(--edge-strong)]'
                              : 'bg-[var(--app-card)] border-[var(--edge-card-inner)] hover:bg-[var(--app-card-hover)]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-[14px] text-[var(--fg-primary)] truncate">
                              {doc.title}
                            </span>
                            <span className="inline-flex w-6 h-6 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] items-center justify-center text-[var(--fg-secondary)] shrink-0">
                              <Check className="w-3 h-3" />
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] text-[var(--fg-secondary)]">
                              {doc.type === 'url' ? (
                                <Globe className="w-3 h-3 text-[var(--fg-muted)]" />
                              ) : (
                                <FileText className="w-3 h-3 text-[var(--fg-muted)]" />
                              )}
                              <span>{doc.formatLabel}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] text-[var(--fg-secondary)] tabular-nums">
                              <Layers className="w-3 h-3 text-[var(--fg-muted)]" />
                              <span>{doc.chunkCount} chunks</span>
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] text-[var(--fg-secondary)] tabular-nums">
                              <Hash className="w-3 h-3 text-[var(--fg-muted)]" />
                              <span>{doc.totalTokens}</span>
                            </span>
                            <span className="ml-auto text-[11px] font-mono text-[var(--fg-muted)]">
                              sim {doc.avgSim}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  : allChunks.map((chunk) => (
                      <button
                        key={chunk.id}
                        type="button"
                        data-testid={`knowledge-chunk-card-${chunk.id}`}
                        onClick={() => handleSelectDoc(chunk.docId)}
                        className="w-full text-left rounded-xl border border-[var(--edge-card-inner)] bg-[var(--app-card)] hover:bg-[var(--app-card-hover)] p-3.5 min-h-[68px] transition-colors cursor-pointer space-y-2"
                      >
                        <div className="text-[13.5px] font-medium text-[var(--fg-primary)] leading-snug">
                          {chunk.section}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] text-[var(--fg-secondary)] truncate">
                            <FileText className="w-3 h-3 text-[var(--fg-muted)] shrink-0" />
                            <span className="truncate">{chunk.docTitle}</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] text-[var(--fg-secondary)] tabular-nums shrink-0">
                            {chunk.tokens} tok
                          </span>
                        </div>
                      </button>
                    ))}
              </div>
            ) : (
              /* Tablet & Desktop (>=768px): Flat Steep Table */
              <div className="flex-1 overflow-auto scrollbar-thin px-4 md:px-6 pb-12">
                {subTab === 'sources' ? (
                  <table className="w-full min-w-[600px] lg:min-w-0 text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--edge-stage)] text-[12px] text-[var(--fg-muted-alt)] font-normal">
                        <th className="py-2.5 pr-4 font-normal">Source</th>
                        <th className="py-2.5 px-4 font-normal">Format</th>
                        <th className="py-2.5 px-4 font-normal">Chunks</th>
                        <th className="py-2.5 px-4 font-normal">Tokens</th>
                        <th className="py-2.5 px-4 font-normal">Avg similarity</th>
                        <th className="py-2.5 pl-4 text-right font-normal">Indexed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--edge-row-div)] text-[13px]">
                      {filteredDocs.map((doc) => {
                        const isSelected = selectedDocId === doc.id;
                        return (
                          <tr
                            key={doc.id}
                            onClick={() => handleSelectDoc(doc.id)}
                            className={`h-[46px] transition-colors cursor-pointer ${
                              isSelected ? 'bg-[var(--app-table-row-selected)]' : 'hover:bg-[var(--app-table-row-hover)]'
                            }`}
                          >
                            <td className="py-2.5 pr-4 font-medium text-[var(--fg-primary)]">
                              {doc.title}
                            </td>
                            <td className="py-2.5 px-4">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] text-[var(--fg-secondary)] text-[11.5px]">
                                {doc.type === 'url' ? (
                                  <Globe className="w-3 h-3 text-[var(--fg-muted)]" />
                                ) : (
                                  <FileText className="w-3 h-3 text-[var(--fg-muted)]" />
                                )}
                                <span>{doc.formatLabel}</span>
                              </span>
                            </td>
                            <td className="py-2.5 px-4">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] text-[var(--fg-secondary)] text-[11.5px] tabular-nums">
                                <Layers className="w-3 h-3 text-[var(--fg-muted)]" />
                                <span>{doc.chunkCount}</span>
                              </span>
                            </td>
                            <td className="py-2.5 px-4">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] text-[var(--fg-secondary)] text-[11.5px] tabular-nums">
                                <Hash className="w-3 h-3 text-[var(--fg-muted)]" />
                                <span>{doc.totalTokens}</span>
                              </span>
                            </td>
                            <td className="py-2.5 px-4">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] text-[var(--fg-secondary)] text-[11.5px] tabular-nums">
                                <span>{doc.avgSim}</span>
                              </span>
                            </td>
                            <td className="py-2.5 pl-4 text-right">
                              <span className="inline-flex w-6 h-6 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] items-center justify-center text-[var(--fg-secondary)]">
                                <Check className="w-3 h-3" />
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  /* All Chunks Table */
                  <table className="w-full min-w-[520px] lg:min-w-0 text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--edge-stage)] text-[12px] text-[var(--fg-muted-alt)] font-normal">
                        <th className="py-2.5 pr-4 font-normal">Chunk section</th>
                        <th className="py-2.5 px-4 font-normal">Source</th>
                        <th className="py-2.5 pl-4 text-right font-normal">Tokens</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--edge-row-div)] text-[13px]">
                      {allChunks.map((chunk) => (
                        <tr
                          key={chunk.id}
                          onClick={() => handleSelectDoc(chunk.docId)}
                          className="h-[46px] hover:bg-[var(--app-table-row-hover)] transition-colors cursor-pointer"
                        >
                          <td className="py-2.5 pr-4 font-medium text-[var(--fg-primary)]">
                            {chunk.section}
                          </td>
                          <td className="py-2.5 px-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] text-[var(--fg-secondary)] text-[11.5px]">
                              <FileText className="w-3 h-3 text-[var(--fg-muted)]" />
                              <span>{chunk.docTitle}</span>
                            </span>
                          </td>
                          <td className="py-2.5 pl-4 text-right">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--app-pill)] border border-[var(--edge-card)] text-[var(--fg-secondary)] text-[11.5px] tabular-nums">
                              <span>||| {chunk.tokens}</span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>

          {/* Slide-in Right Document & Chunk Inspector Drawer (Docked >=1024px) */}
          {isDesktop && (
            <AnimatePresence initial={false}>
              {selectedDoc && (
                <motion.aside
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 360, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ type: 'spring', bounce: 0, duration: 0.34 }}
                  className="shrink-0 max-w-[40%] xl:max-w-none border-l border-[var(--edge-hairline)] bg-[var(--app-drawer-alt)] overflow-hidden"
                >
                  {renderInspectorBody(() => setSelectedDocId(null))}
                </motion.aside>
              )}
            </AnimatePresence>
          )}

          {/* Overlay Document & Chunk Inspector (<1024px) */}
          <ResponsiveSheet
            isOpen={!isDesktop && isMobileInspectorOpen && Boolean(selectedDoc)}
            onClose={() => setIsMobileInspectorOpen(false)}
            variant="drawer"
            side="right"
            ariaLabel="Document and chunk inspector"
            testId="knowledge-inspector-sheet"
            className="bg-[var(--app-drawer-alt)]"
          >
            {renderInspectorBody(() => setIsMobileInspectorOpen(false))}
          </ResponsiveSheet>
        </div>
      )}

      {/* Add Document Modal */}
      <SteepModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add grounding document"
        badge="VECTOR RAG"
        description="Vectorize documentation or store policies for grounded customer chat responses."
        primaryAction={{
          label: liveBridge?.submitting ? 'Indexing…' : 'Index source',
          loading: liveBridge?.submitting,
          onClick: () => {
            void handleIndexSource();
          },
        }}
        cancelAction={{
          label: 'Cancel',
          onClick: () => setIsAddModalOpen(false),
        }}
      >
        {liveBridge?.error && (
          <div className="mb-3 rounded-xl bg-rose-500/10 border border-rose-500/20 px-3 py-2 text-[12px] text-rose-400">
            {liveBridge.error}
          </div>
        )}

        <div className="flex items-center p-0.5 bg-[var(--app-bot-input-bg)] border border-[var(--edge-sheet)] rounded-lg mb-4 text-[12px]">
          {(['file', 'url', 'text'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setAddSourceType(tab)}
              className={`flex-1 py-2 md:py-1.5 rounded-md transition-colors cursor-pointer capitalize ${
                addSourceType === tab
                  ? 'bg-[var(--app-dropdown-item-active)] text-[var(--fg-primary)] font-medium'
                  : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
              }`}
            >
              {tab === 'file' ? 'Upload PDF / Doc' : tab === 'url' ? 'Web URL' : 'Markdown'}
            </button>
          ))}
        </div>

        {addSourceType === 'file' && (
          <label className="block border border-dashed border-[var(--edge-dropzone)] rounded-xl p-7 text-center bg-[var(--app-dropzone)] cursor-pointer hover:border-[var(--edge-control)] transition-colors">
            <input
              type="file"
              accept=".pdf,.docx,.xlsx,.csv,.txt,.md"
              className="hidden"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
            />
            <Upload className="w-6 h-6 mx-auto text-[var(--fg-muted-alt)] mb-2.5" />
            <p className="text-[13px] text-[var(--fg-primary)] font-medium mb-1">
              {selectedFile ? selectedFile.name : 'Drop or select PDF, DOCX, CSV, or MD'}
            </p>
            <p className="text-[11.5px] text-[var(--fg-muted-alt)]">
              Chunked at 900 chars with gemini-embedding-001
            </p>
          </label>
        )}

        {addSourceType === 'url' && (
          <div className="space-y-2">
            <label className="text-[12px] text-[var(--fg-muted)] block">Public URL</label>
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://yourstore.com/faq"
              className="w-full bg-[var(--app-input)] border border-[var(--edge-card)] focus:border-[#4f46e5] rounded-xl px-3.5 py-2.5 md:py-2 text-[16px] md:text-[13px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] focus:outline-none"
            />
          </div>
        )}

        {addSourceType === 'text' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-[12px] text-[var(--fg-muted)] block">Document Title</label>
              <input
                type="text"
                value={textTitleInput}
                onChange={(e) => setTextTitleInput(e.target.value)}
                placeholder="e.g. Store Return Policy"
                className="w-full bg-[var(--app-input)] border border-[var(--edge-card)] focus:border-[#4f46e5] rounded-xl px-3.5 py-2 text-[16px] md:text-[13px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[12px] text-[var(--fg-muted)] block">SOP Content</label>
              <textarea
                rows={4}
                value={textContentInput}
                onChange={(e) => setTextContentInput(e.target.value)}
                placeholder="Paste return policy or FAQ text..."
                className="w-full bg-[var(--app-input)] border border-[var(--edge-card)] focus:border-[#4f46e5] rounded-xl px-3.5 py-2.5 md:py-2 text-[16px] md:text-[12.5px] text-[var(--fg-primary)] placeholder-[var(--fg-placeholder)] focus:outline-none font-mono"
              />
            </div>
          </div>
        )}
      </SteepModal>
    </div>
  );
};
