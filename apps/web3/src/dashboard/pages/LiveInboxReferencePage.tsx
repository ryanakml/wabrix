import React, { useState } from 'react';
import {
  mockConversations,
  mockMessagesByConvo,
  mockTemplates,
} from '../mockData';
import type { Conversation, Message, WhatsAppTemplate } from '../types';
import {
  Search,
  Send,
  FileText,
  Paperclip,
  CheckCheck,
  ShieldAlert,
  Sparkles,
  Phone,
  Video,
  MoreVertical,
  ChevronRight,
  X,
} from 'lucide-react';

interface ChatPageProps {
  initialConvoId?: string;
}

export const LiveInboxReferencePage: React.FC<ChatPageProps> = ({ initialConvoId = 'conv-1' }) => {
  const [selectedConvoId, setSelectedConvoId] = useState<string>(initialConvoId);
  const [searchQuery, setSearchQuery] = useState('');
  const [windowFilter, setWindowFilter] = useState<'all' | 'open' | 'closed'>('all');
  const [modeFilter, setModeFilter] = useState<'all' | 'bot' | 'agent'>('all');

  // Input states
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<Record<string, Message[]>>(mockMessagesByConvo);
  const [conversations, setConversations] = useState<Conversation[]>(mockConversations);

  // Template modal / popover state
  const [templatePopoverOpen, setTemplatePopoverOpen] = useState(false);

  // Active conversation
  const activeConvo = conversations.find((c) => c.id === selectedConvoId) || conversations[0];
  const activeMessages = messages[activeConvo.id] || [];

  // Filter conversations
  const filteredConvos = conversations.filter((c) => {
    const matchesSearch =
      c.contactName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery) ||
      c.lastMessage.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesWindow =
      windowFilter === 'all' ||
      (windowFilter === 'open' && c.windowStatus === 'open') ||
      (windowFilter === 'closed' && c.windowStatus === 'closed');

    const matchesMode =
      modeFilter === 'all' ||
      (modeFilter === 'bot' && c.handledBy === 'bot') ||
      (modeFilter === 'agent' && c.handledBy === 'agent');

    return matchesSearch && matchesWindow && matchesMode;
  });

  // Toggle Bot / Human Handoff
  const handleToggleHandoff = () => {
    const newHandledBy = activeConvo.handledBy === 'bot' ? 'agent' : 'bot';
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConvo.id
          ? {
              ...c,
              handledBy: newHandledBy,
              statusBadges:
                newHandledBy === 'bot'
                  ? c.statusBadges.map((b) => (b === 'Needs Handoff' ? 'Bot active' : b))
                  : c.statusBadges.map((b) => (b === 'Bot active' ? 'Needs Handoff' : b)),
            }
          : c
      )
    );
  };

  // Send regular message
  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    const newMsg: Message = {
      id: `m-${Date.now()}`,
      conversationId: activeConvo.id,
      sender: activeConvo.handledBy === 'bot' ? 'bot' : 'agent',
      senderName: activeConvo.handledBy === 'bot' ? 'Wabrix AI Bot' : 'Agent (Ryan)',
      text: inputText,
      timestamp: 'Just now',
      status: 'sent',
    };

    setMessages((prev) => ({
      ...prev,
      [activeConvo.id]: [...(prev[activeConvo.id] || []), newMsg],
    }));

    setInputText('');
  };

  // Send Approved WhatsApp Template
  const handleSendTemplate = (tmpl: WhatsAppTemplate) => {
    const newMsg: Message = {
      id: `m-tmpl-${Date.now()}`,
      conversationId: activeConvo.id,
      sender: 'agent',
      senderName: 'WhatsApp Template',
      text: tmpl.body
        .replace('{{1}}', activeConvo.contactName)
        .replace('{{2}}', 'WBR-88231')
        .replace('{{3}}', 'J&T Express')
        .replace('{{4}}', 'Hari ini 17:00 WIB'),
      timestamp: 'Just now',
      status: 'delivered',
      templateName: tmpl.name,
    };

    setMessages((prev) => ({
      ...prev,
      [activeConvo.id]: [...(prev[activeConvo.id] || []), newMsg],
    }));

    setTemplatePopoverOpen(false);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F7F5F0] text-[#17191C] p-6 lg:p-8 select-none font-sans min-h-screen">
      <div className="max-w-[1240px] mx-auto">
        <div className="h-[calc(100vh-6.5rem)] min-h-[640px] bg-white rounded-2xl border border-black/[0.08] shadow-[0_1px_3px_rgba(0,0,0,0.02),0_8px_30px_rgba(10,23,43,0.04),inset_0_1px_0_rgba(255,255,255,1)] overflow-hidden flex flex-col">
      {/* 3-Column Split Pane Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* ======================================================== */}
        {/* COLUMN 1: Messenger Thread List (280px fixed)            */}
        {/* ======================================================== */}
        <div className="w-[280px] border-r border-black/[0.07] bg-[#FAF9F6]/60 backdrop-blur-md flex flex-col shrink-0">
          {/* Thread List Header */}
          <div className="p-4 border-b border-black/[0.06] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif-editorial text-base font-normal text-[#17191C] tracking-tight">
                  Inbox Threads
                </h2>
                <p className="text-[11px] text-[#777B86] font-mono">
                  {filteredConvos.length} active sessions
                </p>
              </div>
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/50 text-[10px] font-mono font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                STREAMING
              </span>
            </div>

            {/* Linear-style Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8C867E] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-black/[0.08] bg-white text-[#17191C] placeholder:text-[#8C867E] focus:outline-none focus:border-[#C46238] shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-all"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 text-[11px]">
              <select
                value={windowFilter}
                onChange={(e) => setWindowFilter(e.target.value as any)}
                className="flex-1 px-2.5 py-1 rounded-lg border border-black/[0.07] bg-white text-[#5C5852] font-medium text-[11px] focus:outline-none focus:border-[#C46238] shadow-2xs"
              >
                <option value="all">All Windows</option>
                <option value="open">Open (24h)</option>
                <option value="closed">Closed (&gt;24h)</option>
              </select>

              <select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value as any)}
                className="flex-1 px-2.5 py-1 rounded-lg border border-black/[0.07] bg-white text-[#5C5852] font-medium text-[11px] focus:outline-none focus:border-[#C46238] shadow-2xs"
              >
                <option value="all">All Modes</option>
                <option value="bot">Bot Autopilot</option>
                <option value="agent">Human Takeover</option>
              </select>
            </div>
          </div>

          {/* Conversation Thread List (Tactile Cards) */}
          <div className="flex-1 overflow-y-auto divide-y divide-black/[0.04] p-2 space-y-1">
            {filteredConvos.map((convo) => {
              const isSelected = convo.id === selectedConvoId;
              const isOpen = convo.windowStatus === 'open';

              return (
                <div
                  key={convo.id}
                  onClick={() => setSelectedConvoId(convo.id)}
                  className={`p-3 rounded-xl cursor-pointer transition-all border ${
                    isSelected
                      ? 'bg-white border-[#C46238]/40 shadow-[0_2px_8px_rgba(196,98,56,0.08),inset_0_1px_0_rgba(255,255,255,1)] ring-1 ring-[#C46238]/20'
                      : 'hover:bg-white/80 border-transparent hover:border-black/[0.04]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Avatar with Halo Ring */}
                      <div className="relative shrink-0">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#EAE5DC] to-white border border-black/[0.08] flex items-center justify-center font-bold text-xs text-[#17191C] shadow-2xs">
                          {convo.initials}
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-white ${
                            isOpen ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#17191C] truncate tracking-tight">
                          {convo.contactName}
                        </div>
                        <div className="text-[10.5px] text-[#8C867E] font-mono truncate">
                          {convo.phone}
                        </div>
                      </div>
                    </div>

                    <span className="text-[10px] text-[#8C867E] font-mono shrink-0">
                      {convo.lastMessageAt}
                    </span>
                  </div>

                  {/* Badges */}
                  <div className="flex items-center gap-1.5 mt-2">
                    {isOpen ? (
                      <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/50">
                        24H OPEN
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-semibold bg-rose-50 text-rose-800 border border-rose-200/50">
                        LOCKED
                      </span>
                    )}

                    {convo.handledBy === 'bot' ? (
                      <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-semibold bg-[#9B97E8]/15 text-[#6761D6]">
                        BOT
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-semibold bg-amber-50 text-amber-800 border border-amber-200/50">
                        HANDOFF
                      </span>
                    )}
                  </div>

                  {/* Snippet */}
                  <p className="text-xs text-[#5C5852] font-[430] truncate mt-1.5 leading-snug">
                    {convo.lastMessage}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* ======================================================== */}
        {/* COLUMN 2: Active Conversation Feed (Center Flex-1)      */}
        {/* ======================================================== */}
        <div className="flex-1 flex flex-col min-w-0 bg-white">
          {/* Active Conversation Top Bar (Steep Glass) */}
          <div className="h-14 border-b border-black/[0.06] px-5 flex items-center justify-between shrink-0 bg-white/95 backdrop-blur-md gap-4">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="relative shrink-0">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#EAE5DC] to-white border border-black/[0.08] flex items-center justify-center font-bold text-xs text-[#17191C] shadow-2xs">
                  {activeConvo.initials}
                </div>
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-white ${
                    activeConvo.windowStatus === 'open' ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-serif-editorial text-base text-[#17191C] font-normal tracking-tight truncate">
                    {activeConvo.contactName}
                  </span>
                  <span className="text-xs text-[#8C867E] font-mono shrink-0">
                    {activeConvo.phone}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10.5px]">
                  <span
                    className={`font-mono font-semibold ${
                      activeConvo.windowStatus === 'open' ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    ● {activeConvo.windowExpiresIn}
                  </span>
                  <span className="text-[#8C867E]">·</span>
                  <span className="text-[#5C5852] font-[430]">
                    Controller: <strong className="font-semibold text-[#17191C]">{activeConvo.handledBy === 'bot' ? 'Autonomous AI' : 'Human Agent Takeover'}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1.5 text-[#5C5852]">
              <button
                className="p-2 rounded-lg hover:bg-black/[0.04] text-[#8C867E] hover:text-[#17191C] transition-colors"
                title="Call via WhatsApp Cloud"
              >
                <Phone className="w-4 h-4" />
              </button>
              <button
                className="p-2 rounded-lg hover:bg-black/[0.04] text-[#8C867E] hover:text-[#17191C] transition-colors"
                title="Session Video"
              >
                <Video className="w-4 h-4" />
              </button>
              <button
                className="p-2 rounded-lg hover:bg-black/[0.04] text-[#8C867E] hover:text-[#17191C] transition-colors"
                title="More Options"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Message Bubbles Scroll Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#FAF9F6]/40">
            {activeMessages.map((msg) => {
              const isInbound = msg.sender === 'customer';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isInbound ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[72%] rounded-2xl p-4.5 shadow-[0_2px_8px_rgba(0,0,0,0.03)] relative transition-all ${
                      isInbound
                        ? 'bg-[#F4F1EA] text-[#17191C] rounded-tl-xs border border-black/[0.05]'
                        : 'bg-gradient-to-br from-[#C46238] to-[#AC4E27] text-white rounded-tr-xs shadow-[0_4px_16px_rgba(196,98,56,0.22),inset_0_1px_0_rgba(255,255,255,0.25)]'
                    }`}
                  >
                    {/* Sender Header */}
                    <div className="flex items-center justify-between gap-4 mb-1.5 text-[11px] opacity-85 font-medium tracking-tight">
                      <span className="font-semibold">{msg.senderName}</span>
                      {msg.templateName && (
                        <span className="px-2 py-0.2 rounded-full bg-white/20 text-white text-[9.5px] font-mono border border-white/20">
                          Template: {msg.templateName}
                        </span>
                      )}
                    </div>

                    {/* Message Body */}
                    <p className="text-xs sm:text-[13.5px] leading-relaxed whitespace-pre-wrap font-[430]">
                      {msg.text}
                    </p>

                    {/* Dify / Plain Style RAG Citations Card (The WOW factor) */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3.5 pt-3 border-t border-white/20 space-y-2">
                        <div className="text-[10.5px] font-mono font-semibold text-white/90 flex items-center gap-1.5 tracking-wider uppercase">
                          <Sparkles className="w-3.5 h-3.5 text-[#9B97E8]" />
                          Verified Neural Source (RAG)
                        </div>
                        {msg.citations.map((cite) => (
                          <div
                            key={cite.id}
                            className="bg-black/20 backdrop-blur-xs rounded-xl p-3 text-[11.5px] text-white/95 border border-white/15 space-y-1 shadow-inner"
                          >
                            <div className="flex items-center justify-between font-semibold">
                              <span className="flex items-center gap-1.5">
                                <span>📄</span> {cite.sourceTitle}
                              </span>
                              <span className="text-[10px] bg-emerald-400/25 text-emerald-100 px-2 py-0.5 rounded-full font-mono border border-emerald-400/30">
                                Match {(cite.similarityScore * 100).toFixed(0)}%
                              </span>
                            </div>
                            <p className="text-[11px] text-white/80 italic leading-relaxed pt-0.5">
                              "{cite.chunkText}"
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Timestamp & Read Receipts */}
                    <div
                      className={`flex items-center justify-end gap-1.5 mt-2 text-[10px] font-mono ${
                        isInbound ? 'text-[#8C867E]' : 'text-white/80'
                      }`}
                    >
                      <span>{msg.timestamp}</span>
                      {!isInbound && <CheckCheck className="w-3.5 h-3.5 text-white" />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Composer & 24-Hour Window Guard Footer */}
          <div className="p-4 border-t border-black/[0.06] bg-white">
            {activeConvo.windowStatus === 'closed' ? (
              /* Plain-style Contextual Closed Window Bar */
              <div className="bg-[#FDF3E1]/90 border border-[#F3DEB0] rounded-xl px-4 py-3 flex items-center justify-between gap-4 shadow-2xs">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-8 h-8 rounded-lg bg-[#B86E14]/15 text-[#B86E14] flex items-center justify-center shrink-0 border border-[#B86E14]/20">
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-semibold text-[#8C5209] tracking-tight">
                      Meta 24-Hour Service Window Locked
                    </h4>
                    <p className="text-[11px] text-[#A2671A] font-[430] truncate">
                      Freeform messages blocked. Send an approved template to re-open conversation.
                    </p>
                  </div>
                </div>

                {/* Direct Action: In-Place Template Picker Trigger */}
                <div className="relative shrink-0">
                  <button
                    onClick={() => setTemplatePopoverOpen(!templatePopoverOpen)}
                    className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#C46238] hover:bg-[#AF522A] text-white text-xs font-semibold shadow-[0_2px_8px_rgba(196,98,56,0.25)] transition-all whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Send Approved Template
                  </button>

                  {/* Template Picker Popover */}
                  {templatePopoverOpen && (
                    <div className="absolute right-0 bottom-full mb-2 w-80 sm:w-96 bg-white border border-black/[0.08] rounded-2xl shadow-[0_16px_40px_rgba(0,0,0,0.12)] p-4 z-50 text-xs">
                      <div className="flex items-center justify-between pb-2.5 border-b border-black/[0.06]">
                        <div>
                          <span className="font-semibold text-xs text-[#17191C]">
                            Approved WhatsApp Templates
                          </span>
                          <p className="text-[10px] text-[#8C867E]">
                            Synced from Meta Business Manager
                          </p>
                        </div>
                        <button
                          onClick={() => setTemplatePopoverOpen(false)}
                          className="p-1 rounded-md text-[#8C867E] hover:text-[#17191C] hover:bg-black/[0.04]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="divide-y divide-black/[0.05] max-h-64 overflow-y-auto mt-2 space-y-1">
                        {mockTemplates.map((tmpl) => (
                          <div
                            key={tmpl.id}
                            onClick={() => handleSendTemplate(tmpl)}
                            className="p-3 hover:bg-[#FAF9F6] rounded-xl cursor-pointer transition-colors space-y-1 group"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#17191C] font-mono text-xs group-hover:text-[#C46238]">
                                {tmpl.name}
                              </span>
                              <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-semibold bg-emerald-50 text-emerald-700">
                                {tmpl.category}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#5C5852] line-clamp-2 leading-relaxed font-[430]">
                              {tmpl.body}
                            </p>
                            <span className="text-[10.5px] text-[#C46238] font-semibold flex items-center gap-1 pt-1">
                              Transmit & unlock window <ChevronRight className="w-3 h-3" />
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Open Window Active Composer */
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <textarea
                    rows={2}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                        handleSendMessage();
                      }
                    }}
                    placeholder={`Type a WhatsApp message to ${activeConvo.contactName}... (⌘ + Enter to send)`}
                    className="flex-1 p-3 text-xs sm:text-[13px] rounded-xl border border-black/[0.08] bg-white text-[#17191C] placeholder:text-[#8C867E] focus:outline-none focus:border-[#C46238] shadow-[0_1px_2px_rgba(0,0,0,0.02)] resize-none transition-all leading-relaxed"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={!inputText.trim()}
                    className="p-3.5 rounded-xl bg-[#C46238] hover:bg-[#AF522A] disabled:bg-[#DFA58E] text-white transition-all self-end shadow-[0_2px_8px_rgba(196,98,56,0.25)]"
                    title="Send Message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-[#8C867E]">
                  <div className="flex items-center gap-3">
                    <button className="p-1 hover:text-[#17191C] transition-colors" title="Attach file">
                      <Paperclip className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setTemplatePopoverOpen(true)}
                      className="p-1 hover:text-[#17191C] flex items-center gap-1.5 transition-colors"
                      title="Templates"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span className="text-[11px] font-medium">Templates</span>
                    </button>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/50">
                    Meta 24h Window Active
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ======================================================== */}
        {/* COLUMN 3: Customer & Session Inspector (280px fixed)     */}
        {/* ======================================================== */}
        <div className="w-[280px] border-l border-black/[0.07] bg-[#FAF9F6]/60 backdrop-blur-md p-4 overflow-y-auto space-y-4 shrink-0 hidden lg:block">
          {/* Customer Profile Card */}
          <div className="space-y-2.5">
            <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#8C867E]">
              Customer Dossier
            </div>
            <div className="bg-white p-4 rounded-xl border border-black/[0.06] space-y-2 shadow-[0_1px_3px_rgba(0,0,0,0.02),inset_0_1px_0_rgba(255,255,255,1)]">
              <div className="font-serif-editorial text-base text-[#17191C] font-normal tracking-tight">
                {activeConvo.contactName}
              </div>
              <div className="text-xs text-[#5C5852] font-mono">{activeConvo.phone}</div>
              <div className="text-[11px] text-[#8C867E] pt-1 border-t border-black/[0.04] flex justify-between">
                <span>Country: Indonesia (ID)</span>
                <span className="font-mono font-semibold text-[#17191C]">18 msgs</span>
              </div>
            </div>
          </div>

          {/* Meta 24-Hour Window Radial Countdown */}
          <div className="space-y-2">
            <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#8C867E]">
              Meta 24h Window Telemetry
            </div>
            <div className="bg-white p-4 rounded-xl border border-black/[0.06] space-y-3 shadow-[0_1px_3px_rgba(0,0,0,0.02),inset_0_1px_0_rgba(255,255,255,1)]">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#777B86] font-medium">Session State:</span>
                <span
                  className={`font-semibold font-mono text-[11px] ${
                    activeConvo.windowStatus === 'open' ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {activeConvo.windowStatus === 'open' ? 'ACTIVE' : 'LOCKED'}
                </span>
              </div>
              <div className="text-xs font-semibold text-[#17191C] font-mono">
                {activeConvo.windowExpiresIn}
              </div>
              {/* Visual meter */}
              <div className="h-1.5 w-full bg-black/[0.05] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    activeConvo.windowStatus === 'open' ? 'bg-emerald-500 w-3/4' : 'bg-rose-500 w-full'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Automation vs Human Handoff Control */}
          <div className="space-y-2">
            <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#8C867E]">
              Autonomous Control
            </div>
            <div className="bg-white p-4 rounded-xl border border-black/[0.06] space-y-3 shadow-[0_1px_3px_rgba(0,0,0,0.02),inset_0_1px_0_rgba(255,255,255,1)]">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-[#17191C]">
                    {activeConvo.handledBy === 'bot' ? 'Bot Autopilot' : 'Human Agent'}
                  </div>
                  <div className="text-[10.5px] text-[#777B86] font-[430]">
                    {activeConvo.handledBy === 'bot'
                      ? 'AI answers queries autonomously'
                      : 'AI inference paused'}
                  </div>
                </div>

                {/* Tactile Switch Button */}
                <button
                  onClick={handleToggleHandoff}
                  className={`w-11 h-6 rounded-full transition-colors relative p-0.5 shadow-inner ${
                    activeConvo.handledBy === 'bot' ? 'bg-[#9B97E8]' : 'bg-[#C46238]'
                  }`}
                  title="Toggle Bot vs Human Takeover"
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)] transform transition-transform ${
                      activeConvo.handledBy === 'bot' ? 'translate-x-0' : 'translate-x-5'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#8C867E]">
              Classification Tags
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeConvo.tags.map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 rounded-md bg-white border border-black/[0.06] text-[11px] font-medium text-[#5C5852] shadow-2xs"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Internal Notes */}
          <div className="space-y-2">
            <div className="text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-[#8C867E]">
              Internal Session Notes
            </div>
            <div className="bg-white p-3.5 rounded-xl border border-black/[0.06] text-xs text-[#5C5852] leading-relaxed shadow-2xs font-[430]">
              {activeConvo.notes || 'No internal notes recorded yet for this session.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
  );
};

export const ChatPage = LiveInboxReferencePage;
