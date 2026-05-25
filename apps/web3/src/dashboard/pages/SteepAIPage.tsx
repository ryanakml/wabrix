import React, { useState } from 'react';
import { SteepComposer } from '../components/common/SteepComposer';

interface SteepAIPageProps {
  onSelectPrompt?: (prompt: string) => void;
}

export const SteepAIPage: React.FC<SteepAIPageProps> = ({ onSelectPrompt }) => {
  const [promptText, setPromptText] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);

  const promptSuggestions = [
    'Show order volume by market',
    'Where did we grow this year?',
    'Are we on track with target?',
  ];

  const handleSend = () => {
    if (!promptText.trim()) return;
    const userMessage = promptText.trim();
    setChatHistory((prev) => [...prev, { role: 'user', text: userMessage }]);
    setPromptText('');

    // Simulate AI response based on governed semantic model
    setTimeout(() => {
      setChatHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Analyzing metrics for "${userMessage}" across your verified sources... No data connected yet. Connect your warehouse or use demo data to unlock real-time AI breakdowns.`,
        },
      ]);
    }, 600);
  };

  return (
    <div className="flex-1 flex flex-col h-screen bg-[#121213] text-white relative overflow-hidden select-none">
      {/* Top Header Bar */}
      <header className="h-[48px] px-6 flex items-center justify-between border-b border-[#1e1e20] shrink-0">
        <button
          type="button"
          className="flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-md hover:bg-[#1c1c1e] text-[13px] font-medium text-white transition-colors"
        >
          <span>New AI chat</span>
          <svg className="w-3.5 h-3.5 text-[#8e8e93]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
          </svg>
        </button>

        <button
          onClick={() => {
            setChatHistory([]);
            setPromptText('');
          }}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium text-[#8e8e93] hover:text-white hover:bg-[#1c1c1e] transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>New chat</span>
        </button>
      </header>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-28 relative overflow-y-auto">
        {chatHistory.length === 0 ? (
          /* Empty State / Initial Stage (1:1 with Screenshot 3) */
          <div className="flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200">
            {/* Real Steep Magic Dark Illustration */}
            <div className="w-[120px] h-[120px] flex items-center justify-center mb-1 pointer-events-none">
              <img
                src="/assets/steep/ill-magic-dark-B2QrUOjr.png"
                alt="Foyer AI Magic"
                className="w-full h-full object-contain"
              />
            </div>

            {/* Heading */}
            <h2 className="text-[20px] font-medium text-white mb-4">
              How can I help?
            </h2>

            {/* Suggestion Pills */}
            <div className="flex flex-col items-center space-y-1.5">
              {promptSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => {
                    setPromptText(suggestion);
                    if (onSelectPrompt) onSelectPrompt(suggestion);
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-[#1c1c1e] text-[13px] text-[#c7c7cc] hover:text-white transition-colors group cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5 text-[#8e8e93] group-hover:text-white shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
                  </svg>
                  <span>{suggestion}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Active Chat Thread */
          <div className="w-full max-w-[640px] space-y-4 my-auto py-6">
            {chatHistory.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 text-[13px] leading-relaxed ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-full bg-[#1c1c1e] border border-[#2c2c2e] flex items-center justify-center text-[10px] text-white shrink-0 mt-0.5">
                    ✦
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-xl px-3.5 py-2.5 ${
                    msg.role === 'user'
                      ? 'bg-[#2c2c2e] text-white'
                      : 'bg-[#1c1c1e] text-[#e5e5ea] border border-[#2c2c2e]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Floating Bottom Prompt Input Pill (1:1 with authentic Steep Universal Composer) */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-48px)] max-w-[620px] z-20">
        <SteepComposer
          value={promptText}
          onChange={setPromptText}
          onSubmit={handleSend}
          placeholder="Ask anything..."
          className="shadow-[0_16px_36px_rgba(0,0,0,0.7)]"
        />
      </div>
    </div>
  );
};
