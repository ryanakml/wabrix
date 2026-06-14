import { useState, useEffect, useRef } from 'react';

interface SemanticTab {
  id: string;
  label: string;
  duration: number; // in seconds
  description: string;
  image: string;
  bordered: boolean;
}

const SEMANTIC_TABS: SemanticTab[] = [
  {
    id: 'Semantic platform',
    label: 'Semantic platform',
    duration: 12,
    description:
      'Define metrics, dimensions, entities and power all of your analysis and reporting with governed building blocks.',
    image: '/landing-assets/images/home/model-start.jpg',
    bordered: false,
  },
  {
    id: 'Foyer API',
    label: 'Foyer API',
    duration: 6.14,
    description:
      'Connect your webhooks anywhere. Stream verified events, trigger workflows, or embed into your own stack.',
    image: '/landing-assets/images/home/model-api.jpg',
    bordered: false,
  },
  {
    id: 'Metrics catalog',
    label: 'Metrics catalog',
    duration: 13.16,
    description:
      'Organize and publish all your metric in one place. No more documentation that no one looks at.',
    image: '/landing-assets/images/home/model-metric-catalog.png',
    bordered: true,
  },
  {
    id: 'Define in code',
    label: 'Define in code',
    duration: 8,
    description:
      'Manage your semantic model in code with peer reviews and strong version control.',
    image: '/landing-assets/images/home/model-code.png',
    bordered: true,
  },
  {
    id: 'Manage in app',
    label: 'Manage in app',
    duration: 7.29,
    description:
      'Manage your semantic model efficiently using the comprehensive admin interface.',
    image: '/landing-assets/images/home/model-define-ui.png',
    bordered: true,
  },
];

export function TechnicalFoundationSection() {
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const activeTab = SEMANTIC_TABS[activeTabIdx];
  const timerRef = useRef<number | null>(null);

  // Auto-advancing progress timer
  useEffect(() => {
    setProgress(0);
    const durationMs = activeTab.duration * 1000;
    const intervalMs = 50;
    const step = (intervalMs / durationMs) * 100;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNextTab();
          return 0;
        }
        return prev + step;
      });
    }, intervalMs);

    timerRef.current = timer;
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeTabIdx]);

  const handleTabClick = (idx: number) => {
    setActiveTabIdx(idx);
  };

  const handleNextTab = () => {
    setActiveTabIdx((prev) => (prev + 1) % SEMANTIC_TABS.length);
  };

  return (
    <div
      id="semantic"
      className="relative py-16 md:pt-30 lg:pb-40 bg-[#121212] flex justify-center text-white overflow-hidden"
    >
      {/* Background Subtle Gradient Overlay */}
      <div
        className="absolute inset-0 pointer-events-none z-0 opacity-50"
        style={{
          background:
            'linear-gradient(180deg, rgba(255, 255, 255, 0.00) 10%, rgba(255, 255, 255, 0.10) 100%), #121212',
        }}
      />

      {/* Background SVG Noise Texture */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.25\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix type=\'saturate\' values=\'0\'/%3E%3CfeComponentTransfer%3E%3CfeFuncA type=\'discrete\' tableValues=\'0 1\'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\'/%3E%3C/svg%3E")',
          backgroundSize: '80px 80px',
          mixBlendMode: 'overlay',
          opacity: 0.3,
        }}
      />

      {/* Main Container */}
      <div className="w-full md:mx-auto md:px-12! lg:px-20! max-w-[1360px] px-6 md:px-0 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col items-start mb-12 lg:mb-20 gap-8">
          <div>
            <a href="/auth/sign-in?return_to=%2Fdashboard%23dashboard%2Fgateway">
              <div className="text-[12px] flex items-center gap-1 group cursor-pointer text-white mb-4">
                Grounded architecture
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="12"
                  height="12"
                  fill="none"
                  className="w-3 h-3 opacity-25 mt-[3px] group-hover:opacity-50 duration-150 group-hover:translate-x-1"
                >
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.4"
                    d="M3.938 1.875 8.061 6l-4.124 4.125"
                  />
                </svg>
              </div>
            </a>

            <div className="flex flex-col items-start">
              <div className="mb-8 text-white flex flex-col text-left">
                <h2
                  className="font-serif text-[40px] sm:text-[48px] md:text-[60px] xl:text-7xl leading-[1.3] overflow-visible tracking-[-0.015em] text-white"
                  aria-label="Ship clarity, not canned scripts"
                >
                  Ship clarity,
                  <br className="hidden sm:inline" /> not canned scripts
                </h2>
                <div className="text-white/60 max-w-2xl text-lg md:text-xl mt-3">
                  A complete edge &amp; RAG foundation to govern every customer reply. No more
                  fragile decision trees.
                </div>
                <div className="mt-6">
                  <a
                    href="https://wabrix.nylo.me"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <button
                      className="group leading-none font-normal focus:outline-none whitespace-nowrap cursor-pointer select-none rounded-full inline-flex items-center justify-center gap-2 transition-colors duration-200 hover:bg-white/10 active:bg-white/15 bg-white/5 text-white px-4 md:px-5 h-10 md:h-11 md:text-[18px] text-xs"
                      type="button"
                    >
                      <span className="pb-0.5">Learn more</span>
                      <span className="relative overflow-hidden inline-block w-4 font-normal opacity-25 group-hover:opacity-50">
                        <span className="inline-block group-hover:translate-x-1 transition-transform">
                          →
                        </span>
                      </span>
                    </button>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content Row: Left Accordion Tabs + Right Showcase Visual */}
        <div className="flex xl:flex-row flex-col w-full mt-4">
          {/* Left Vertical Accordion Tabs */}
          <div className="flex flex-col mr-10 2xl:mr-16 justify-center w-full lg:w-[282px] shrink-0">
            {SEMANTIC_TABS.map((tab, idx) => {
              const isActive = activeTabIdx === idx;
              return (
                <div key={tab.id} className="flex flex-col">
                  <button
                    onClick={() => handleTabClick(idx)}
                    className={`text-left relative py-5 transition-opacity w-full text-white cursor-pointer ${
                      isActive ? 'opacity-100' : 'opacity-60 hover:opacity-100'
                    }`}
                  >
                    <p className="text-sm pb-0.5 font-medium">{tab.label}</p>
                    <div
                      className={`grid transition-[grid-template-rows] duration-450 ease-[cubic-bezier(0.25,0.1,0.25,1)] ${
                        isActive ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <span
                          className={`max-w-3xl text-[16px] leading-snug block pt-1 transition-opacity duration-350 delay-100 ease-[cubic-bezier(0.25,0.1,0.25,1)] ${
                            isActive ? 'opacity-50' : 'opacity-0'
                          }`}
                        >
                          {tab.description}
                        </span>
                      </div>
                    </div>
                    {/* Bottom border with animated progress indicator */}
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-white/10">
                      <span
                        className="block rounded-full bg-white h-[2px] -translate-y-[0.5px] transition-all duration-75"
                        style={{
                          width: isActive ? `${progress}%` : '0%',
                        }}
                      />
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Right Showcase Display */}
          <div className="flex justify-center mx-auto w-full 2xl:w-[960px] max-w-[1280px] 2xl:shrink-0 mt-16 xl:mt-0">
            <div className="relative overflow-hidden w-full">
              <img
                src={activeTab.image}
                alt={activeTab.label}
                className={`w-full object-cover aspect-[960/640] rounded-2xl lg:rounded-3xl transition-opacity duration-300 ${
                  activeTab.bordered ? 'ring-1 ring-white/10 shadow-2xl' : ''
                }`}
              />
            </div>
          </div>
        </div>

        {/* Bottom 4-Feature Capability Grid */}
        <div className="mt-20 lg:mt-28">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:divide-x gap-x-10 lg:gap-x-8 xl:gap-x-8 gap-y-8 lg:gap-y-0 text-white divide-white/5">
            {/* Feature 1 */}
            <div className="flex flex-row lg:flex-col max-w-full leading-snug py-2 sm:py-4 xl:pr-4">
              <div className="shrink-0 mr-5 mb-5 lg:mb-7 flex items-center justify-start gap-3 size-9 scale-90 lg:scale-100">
                <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" fill="none">
                  <circle cx="23.699" cy="11.342" r="4.217" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="11.189" cy="13.156" r="4.24" stroke="currentColor" strokeWidth="1.5" />
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="1.5"
                    d="M32.45 27.616c-.974-4.134-4.264-7.485-8.751-7.485s-7.778 3.351-8.752 7.485"
                  />
                  <path
                    fill="currentColor"
                    d="M11.189 20.16c2.496 0 4.598 1.047 6.125 2.668a9 9 0 0 0-.907 1.23c-1.294-1.468-3.102-2.399-5.219-2.399-3.594 0-6.298 2.682-7.11 6.128a.75.75 0 0 1-1.46-.344c.932-3.96 4.125-7.284 8.57-7.284"
                  />
                </svg>
              </div>
              <div className="font-medium text-[16px]">
                Fine-grained permissions
                <div className="text-white/60 font-normal text-sm mt-1">
                  Control who can access metrics and row-level data.
                </div>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex flex-row lg:flex-col max-w-full leading-snug py-2 sm:py-4 xl:pr-4">
              <div className="shrink-0 mr-5 mb-5 lg:mb-7 flex items-center justify-start gap-3 size-9 scale-90 lg:scale-100">
                <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" fill="none">
                  <path
                    fill="currentColor"
                    stroke="currentColor"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                    d="m12.851 29.936 3.949 3.18v-6.232z"
                  />
                  <path
                    fill="currentColor"
                    d="M18 29.25h-.75v1.5H18v-1.5m0-24a.75.75 0 0 0 0 1.5v-1.5M30 18h-.75c0 6.213-5.037 11.25-11.25 11.25v1.5c7.042 0 12.75-5.708 12.75-12.75zM18 6v.75c6.213 0 11.25 5.037 11.25 11.25h1.5c0-7.042-5.708-12.75-12.75-12.75z"
                  />
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                    d="M22.397 22.126 18 18.854v-7.337"
                  />
                  <circle cx="0.8" cy="0.8" r="0.8" fill="currentColor" transform="matrix(-1 0 0 1 14.6 5.76)" />
                  <circle cx="0.8" cy="0.8" r="0.8" fill="currentColor" transform="matrix(-1 0 0 1 10.71 8.468)" />
                  <circle cx="0.8" cy="0.8" r="0.8" fill="currentColor" transform="matrix(-1 0 0 1 8.14 12.399)" />
                  <circle cx="0.8" cy="0.8" r="0.8" fill="currentColor" transform="matrix(-1 0 0 1 7.3 16.826)" />
                  <circle cx="0.8" cy="0.8" r="0.8" fill="currentColor" transform="matrix(-1 0 0 1 8.11 21.254)" />
                  <circle cx="0.8" cy="0.8" r="0.8" fill="currentColor" transform="matrix(-1 0 0 1 10.476 24.977)" />
                </svg>
              </div>
              <div className="font-medium text-[16px]">
                Smart caching
                <div className="text-white/60 font-normal text-sm mt-1">
                  Offload your data warehouse. Instant responses for users.
                </div>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="flex flex-row lg:flex-col max-w-full leading-snug py-2 sm:py-4 xl:pr-4">
              <div className="shrink-0 mr-5 mb-5 lg:mb-7 flex items-center justify-start gap-3 size-9 scale-90 lg:scale-100">
                {/* dbt and Cube icons */}
                <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" fill="none" className="size-9 shrink-0">
                  <path
                    fill="currentColor"
                    d="M30.01 5.967a3.66 3.66 0 0 1 1.115 2.23c0 .356-.094.593-.308 1.043s-2.849 5.007-3.633 6.265a4.79 4.79 0 0 0 0 4.938c.784 1.258 3.42 5.84 3.633 6.29s.308.665.308 1.022a3.5 3.5 0 0 1-1.092 2.207c-.593.615-1.378 1.02-2.207 1.092-.357 0-.594-.094-1.021-.308-.428-.214-5.08-2.777-6.337-3.562-.094-.048-.191-.12-.308-.165l-6.22-3.678c.143 1.186.665 2.327 1.52 3.156.166.166.334.308.522.45-.142.072-.307.143-.45.237-1.258.784-5.84 3.42-6.291 3.633-.45.214-.665.308-1.044.308a3.5 3.5 0 0 1-2.207-1.092 3.66 3.66 0 0 1-1.115-2.23c.023-.356.12-.713.308-1.02.214-.451 2.849-5.033 3.633-6.29.45-.736.687-1.592.687-2.47s-.236-1.734-.687-2.47c-.784-1.306-3.442-5.885-3.633-6.335a2.2 2.2 0 0 1-.308-1.021 3.6 3.6 0 0 1 1.092-2.23 3.64 3.64 0 0 1 2.23-1.092c.357.023.713.12 1.044.308.379.165 3.727 2.113 5.507 3.156l.405.237q.214.14.356.214l.191.12 6.337 3.75a5.22 5.22 0 0 0-2.02-3.608c.143-.071.309-.142.451-.236 1.258-.785 5.84-3.442 6.291-3.633a2.2 2.2 0 0 1 1.044-.308 3.62 3.62 0 0 1 2.207 1.092M18.332 19.685l1.352-1.351a.456.456 0 0 0 0-.665l-1.352-1.35a.456.456 0 0 0-.664 0l-1.352 1.35a.456.456 0 0 0 0 .665l1.352 1.351c.165.166.473.166.664 0"
                  />
                </svg>
              </div>
              <div className="font-medium text-[16px]">
                dbt + Cube integrations
                <div className="text-white/60 font-normal text-sm mt-1">
                  Seamless integrations to stand-alone semantic layers.
                </div>
              </div>
            </div>

            {/* Feature 4 */}
            <div className="flex flex-row lg:flex-col max-w-full leading-snug py-2 sm:py-4 xl:pr-4">
              <div className="shrink-0 mr-5 mb-5 lg:mb-7 flex items-center justify-start gap-3 size-9 scale-90 lg:scale-100">
                <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" fill="none">
                  <path
                    stroke="currentColor"
                    strokeWidth="1.5"
                    d="m28.558 11.552-9.28-5.524a2.5 2.5 0 0 0-2.557 0l-9.279 5.524a1 1 0 0 0 0 1.718l9.278 5.533a2.5 2.5 0 0 0 2.56 0l9.278-5.533a1 1 0 0 0 0-1.718Z"
                  />
                  <path
                    stroke="currentColor"
                    strokeWidth="1.5"
                    d="m10.721 15.2-3.279 1.952a1 1 0 0 0 0 1.718l9.278 5.534a2.5 2.5 0 0 0 2.56 0l9.278-5.534a1 1 0 0 0 0-1.718l-3.28-1.952"
                  />
                  <path
                    stroke="currentColor"
                    strokeWidth="1.5"
                    d="m10.665 20.8-3.223 1.918a1 1 0 0 0 0 1.718l9.278 5.534a2.5 2.5 0 0 0 2.56 0l9.278-5.534a1 1 0 0 0 0-1.718L25.335 20.8"
                  />
                </svg>
              </div>
              <div className="font-medium text-[16px]">
                OSI ready
                <div className="text-white/60 font-normal text-sm mt-1">
                  Compatible with latest industry standards for interoperability.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
