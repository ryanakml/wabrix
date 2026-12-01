import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  RotateCcw,
  PanelLeft,
  Zap,
  Check,
  Undo2,
  Smartphone,
  Sliders,
} from 'lucide-react';
import { WorkbenchPane } from './WorkbenchPane';
import { SimulatorPane } from './SimulatorPane';
import type {
  BotStudioConfig,
  WorkbenchTab,
  PlaygroundTurn,
  SimulatedAttachment,
} from './types';
import {
  DEFAULT_STUDIO_CONFIG,
  INITIAL_SANDBOX_TURNS,
  PERSONA_PRESETS,
  simulateBotTurn,
} from './types';

export interface BotStudioPageProps {
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  onNavigateToKnowledge?: () => void;
  onNavigateToInbox?: () => void;
}

export const BotStudioPage: React.FC<BotStudioPageProps> = ({
  onToggleSidebar,
  isSidebarOpen = true,
  onNavigateToKnowledge,
}) => {
  const [hasData, setHasData] = useState(true);

  // Studio Configuration + Published Snapshot for Unsaved Diff Detection
  const [config, setConfig] = useState<BotStudioConfig>(DEFAULT_STUDIO_CONFIG);
  const [publishedConfig, setPublishedConfig] =
    useState<BotStudioConfig>(DEFAULT_STUDIO_CONFIG);
  const [deployedToast, setDeployedToast] = useState(false);

  // Active Workbench Tab & Mobile Pane Toggle
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('instructions');
  const [mobileView, setMobileView] = useState<'workbench' | 'simulator'>('workbench');

  // Resizable Split State
  const containerRef = useRef<HTMLDivElement>(null);
  const [sandboxWidth, setSandboxWidth] = useState<number>(448);
  const [isDragging, setIsDragging] = useState(false);

  // Live Simulator & Trace Inspector State
  const [turns, setTurns] = useState<PlaygroundTurn[]>(INITIAL_SANDBOX_TURNS);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isTraceOpen, setIsTraceOpen] = useState(false);
  const [activeTraceTurnId, setActiveTraceTurnId] = useState<string | null>(
    INITIAL_SANDBOX_TURNS[0]?.id ?? null
  );
  const [isBotPaused, setIsBotPaused] = useState(false);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(config) !== JSON.stringify(publishedConfig),
    [config, publishedConfig]
  );

  // Drag handler for horizontal split resize
  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pointerOffset = rect.right - e.clientX;
      const minW = 376;
      const maxW = Math.min(620, rect.width * 0.52);
      setSandboxWidth(Math.max(minW, Math.min(maxW, pointerOffset)));
    };

    const handleMouseUp = () => setIsDragging(false);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging]);

  const handleSubmitPrompt = (promptText: string, attachment?: SimulatedAttachment) => {
    if (!promptText.trim() && !attachment) return;
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileView('simulator');
    }
    setIsTraceOpen(false);
    setIsGenerating(true);

    setTimeout(() => {
      const nextTurn = simulateBotTurn(promptText, config, attachment);
      setTurns((prev) => [...prev, nextTurn]);
      setActiveTraceTurnId(nextTurn.id);
      if (nextTurn.outcome === 'handoff') {
        setIsBotPaused(true);
      }
      setIsGenerating(false);
    }, 280);
  };

  const handleSendTemplate = (templateName: string, previewText: string) => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const tmplTurn: PlaygroundTurn = {
      id: `turn-${Date.now()}`,
      timestamp: now,
      userPrompt: `[Template: ${templateName}]`,
      outcome: 'template',
      reasoning: `24-hour service window was closed. Dispatched Meta-approved UTILITY template "${templateName}" via durable outboundQueue.`,
      traceSummary: `HSM ${templateName} · Queued`,
      replyPreview: previewText,
      totalLatencyMs: 28,
      GuardrailMs: 6,
      retrievalMs: 0,
      llmMs: 22,
      topSimilarity: null,
      matchedSource: null,
      matchedSection: null,
      matchedSnippet: null,
      sources: [`template.${templateName}`],
      policies: ['Template-Only Policy', '24h Window Re-opened'],
      tools: [
        {
          name: 'meta_hsm_template_dispatcher',
          label: 'Approved Template',
          status: 'success',
          duration: '28ms',
          defaultOpen: true,
          args: { template: templateName, category: 'UTILITY' },
          result: { status: 'SENT', idempotency_key: `whatsapp:${templateName}` },
        },
      ],
    };
    setTurns((prev) => [...prev, tmplTurn]);
    setActiveTraceTurnId(tmplTurn.id);
  };

  const handlePublish = () => {
    if (hasUnsavedChanges) {
      setPublishedConfig(config);
    }
    setDeployedToast(true);
    setTimeout(() => setDeployedToast(false), 2200);
  };

  const handleDiscardChanges = () => {
    setConfig(publishedConfig);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent text-white relative overflow-hidden select-none font-sans">
      {/* ===================================================================== */}
      {/* TOP STUDIO HEADER BAR (48px — Steep Dark OS Standard)                 */}
      {/* ===================================================================== */}
      <header className="h-[48px] px-6 flex items-center justify-between shrink-0 z-30 border-b border-[#1e1e22] bg-[#161618]">
        <div className="flex items-center gap-2.5 min-w-0">
          {!isSidebarOpen && onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="p-1.5 -ml-2 mr-1 rounded-lg text-[#8e8e93] hover:text-white hover:bg-[#1f1f22] transition-colors cursor-pointer"
              title="Open sidebar (Cmd+B)"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}

          <h1 className="text-[13.5px] font-medium text-white/95 truncate">Bot Studio</h1>
        </div>

        {/* Right Studio Actions */}
        <div className="flex items-center gap-2">
          {hasData ? (
            <>
              {/* Narrow-Viewport Pane Switcher (< lg) */}
              <div className="flex lg:hidden items-center p-0.5 rounded-lg bg-[#121215] border border-[#25252d] text-[11.5px] mr-1">
                <button
                  type="button"
                  onClick={() => setMobileView('workbench')}
                  className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer ${
                    mobileView === 'workbench' ? 'bg-[#26262f] text-white' : 'text-[#8e8e95]'
                  }`}
                >
                  <Sliders className="w-3 h-3" />
                  <span>Config</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileView('simulator')}
                  className={`px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer ${
                    mobileView === 'simulator' ? 'bg-[#26262f] text-white' : 'text-[#8e8e95]'
                  }`}
                >
                  <Smartphone className="w-3 h-3" />
                  <span>Sandbox</span>
                </button>
              </div>

              {hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={handleDiscardChanges}
                  className="px-2.5 py-1 rounded-md text-[11.5px] text-[#a0a0a8] hover:text-white hover:bg-[#1f1f24] transition-colors cursor-pointer flex items-center gap-1"
                  title="Revert unsaved draft edits"
                >
                  <Undo2 className="w-3 h-3" />
                  <span className="hidden sm:inline">Discard</span>
                </button>
              )}

              <button
                type="button"
                onClick={handlePublish}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[12px] font-medium transition-all cursor-pointer ${
                  deployedToast
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : hasUnsavedChanges
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs'
                    : 'bg-[#1e1e24] hover:bg-[#26262d] border border-[#2e2e36] text-[#d4d4dc]'
                }`}
              >
                {deployedToast ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Persona deployed</span>
                  </>
                ) : (
                  <>
                    <Zap
                      className={`w-3.5 h-3.5 ${
                        hasUnsavedChanges ? 'text-white fill-white' : 'text-zinc-400'
                      }`}
                    />
                    <span>
                      {hasUnsavedChanges
                        ? 'Deploy changes'
                        : 'Deploy persona'}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setHasData(false)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] text-[#8e8e93] hover:text-white hover:bg-[#1f1f22] border border-transparent hover:border-[#2a2a2d] transition-all cursor-pointer"
                title="Switch back to pristine empty state"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Empty state</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setHasData(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] text-[#8e8e93] hover:text-white hover:bg-[#1f1f22] border border-transparent hover:border-[#2a2a2d] transition-all cursor-pointer"
              title="Load live studio state"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Live demo state</span>
            </button>
          )}
        </div>
      </header>

      {/* ===================================================================== */}
      {/* STATE A: PRISTINE EMPTY STATE                                         */}
      {/* ===================================================================== */}
      {!hasData ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
          <div className="w-[112px] h-[112px] mb-3 flex items-center justify-center pointer-events-none opacity-90">
            <img
              src="/assets/steep/ill-metrics-B0-lxbDF.png"
              alt="Bot Studio"
              className="w-full h-full object-contain"
            />
          </div>

          <h2 className="font-serif text-[30px] leading-tight text-white font-normal mb-2">
            Bot Studio
          </h2>

          <p className="text-[#8e8e95] text-[14px] leading-relaxed max-w-[410px] mb-7">
            Author grounded WhatsApp AI personas, bind RAG documents, enforce safety guardrails, and verify behavior in a live Cloud API simulator.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setConfig(DEFAULT_STUDIO_CONFIG);
                setHasData(true);
              }}
              className="px-4 py-2 rounded-full bg-white hover:bg-[#e5e5ea] text-black text-[13px] font-medium transition-all cursor-pointer shadow-sm"
            >
              Open Retail Concierge
            </button>
            <button
              type="button"
              onClick={() => {
                const b2b = PERSONA_PRESETS[1];
                setConfig({
                  ...DEFAULT_STUDIO_CONFIG,
                  activePresetId: b2b.id,
                  personaName: 'Foyer B2B Desk',
                  temperature: b2b.temperature,
                  debounceMs: b2b.debounce,
                  systemPrompt: b2b.prompt,
                });
                setHasData(true);
              }}
              className="px-4 py-2 rounded-full bg-[#1c1c20] hover:bg-[#26262c] border border-[#2e2e36] text-white text-[13px] font-medium transition-all cursor-pointer"
            >
              Start from B2B Desk
            </button>
          </div>
        </div>
      ) : (
        /* ===================================================================== */
        /* STATE B: RESIZABLE WORKBENCH + WHATSAPP SIMULATOR + TRACE INSPECTOR   */
        /* ===================================================================== */
        <div ref={containerRef} className="flex-1 flex min-h-0 overflow-hidden relative">
          {/* Left Workbench (Visible on desktop, or when selected on mobile/tablet) */}
          <div
            className={`${
              mobileView === 'workbench' ? 'flex' : 'hidden lg:flex'
            } flex-1 min-w-0 h-full`}
          >
            <WorkbenchPane
              config={config}
              onChange={setConfig}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onRunInSandbox={handleSubmitPrompt}
              onNavigateToKnowledge={onNavigateToKnowledge}
            />
          </div>

          {/* Draggable Resize Handle (Desktop) */}
          <div
            onMouseDown={() => setIsDragging(true)}
            onDoubleClick={() => setSandboxWidth(448)}
            className={`hidden lg:block w-[5px] shrink-0 cursor-col-resize hover:bg-[#38bdf8]/80 transition-colors relative z-20 ${
              isDragging ? 'bg-[#38bdf8]' : 'bg-[#1e1e23]'
            }`}
            title="Drag to resize · Double-click to reset"
          >
            <div className="absolute inset-y-0 -left-1.5 -right-1.5 cursor-col-resize" />
          </div>

          {/* Right WhatsApp Simulator & AI Trace Stage */}
          <div
            className={`${
              mobileView === 'simulator' ? 'flex w-full lg:w-auto' : 'hidden lg:flex'
            } h-full shrink-0`}
          >
            <SimulatorPane
              width={sandboxWidth}
              config={config}
              turns={turns}
              isGenerating={isGenerating}
              isTraceOpen={isTraceOpen}
              onToggleTrace={setIsTraceOpen}
              activeTraceTurnId={activeTraceTurnId}
              onSelectTraceTurn={setActiveTraceTurnId}
              isBotPaused={isBotPaused}
              onResumeBot={() => setIsBotPaused(false)}
              onSubmitPrompt={handleSubmitPrompt}
              onSendTemplate={handleSendTemplate}
              onResetChat={() => {
                const resetTurn = simulateBotTurn(
                  'If I place an order Saturday at 9 PM, when will it ship?',
                  config
                );
                setTurns([resetTurn]);
                setActiveTraceTurnId(resetTurn.id);
                setIsBotPaused(false);
                setIsTraceOpen(false);
              }}
              onToggleWidthPreset={() =>
                setSandboxWidth((prev) => (prev > 410 ? 388 : 476))
              }
            />
          </div>
        </div>
      )}
    </div>
  );
};
