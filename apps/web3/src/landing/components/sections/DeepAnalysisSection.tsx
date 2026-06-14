import { useState } from 'react';

const AI_FEATURE_CARDS = [
  {
    id: 'trust',
    title: 'Answers you can trust',
    description:
      'Foyer AI is grounded in your uploaded documents so every customer reply cites verified sources.',
    image: '/landing-assets/images/ai/trust.png',
  },
  {
    id: 'generate-reports',
    title: 'Summarize threads instantly',
    description:
      'Turn voice notes, receipts, and long chats into structured context ready for human handoff.',
    image: '/landing-assets/images/ai/generate-reports.png',
  },
  {
    id: 'workflows',
    title: 'Support teams where they work',
    description:
      "Operators and AI agents work from the same shared context through Foyer's inbox, API, and webhooks.",
    image: '/landing-assets/images/ai/workflows.png',
  },
];

export function DeepAnalysisSection() {
  const [activeMobileIdx, setActiveMobileIdx] = useState(0);

  const handlePrev = () => {
    setActiveMobileIdx((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setActiveMobileIdx((prev) => Math.min(AI_FEATURE_CARDS.length - 1, prev + 1));
  };

  return (
    <div
      id="ai"
      className="flex overflow-hidden relative flex-col"
      style={{ background: '#f2f2f3' }}
    >
      {/* Background Soft Atmospheric Blur Image + Noise Filter */}
      <div className="absolute z-0 pointer-events-none aspect-square left-1/2 -translate-x-1/2 overflow-hidden translate-y-10 md:translate-y-40 xl:translate-y-60 bg-[#f2f2f3]">
        <img
          alt=""
          loading="lazy"
          width={1400}
          height={1400}
          decoding="async"
          className="max-w-[1200px] lg:max-w-[1400px]"
          src="/landing-assets/images/ai/bg-ai-section.jpg"
        />
        <div
          className="absolute inset-0 pointer-events-none z-0"
          style={{
            backgroundImage:
              'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.91\' numOctaves=\'2\' seed=\'10\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix type=\'saturate\' values=\'0\'/%3E%3CfeComponentTransfer%3E%3CfeFuncA type=\'discrete\' tableValues=\'0 1\'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\'/%3E%3C/svg%3E")',
            backgroundSize: '180px 180px',
            mixBlendMode: 'overlay',
            opacity: 0.6,
          }}
        />
      </div>

      {/* Main Container */}
      <div className="w-full md:mx-auto md:px-12! lg:px-20! max-w-[1360px] px-0 z-10 py-12 md:pt-28 md:pb-32">
        {/* Section Header */}
        <div className="px-6 md:px-0">
          <a href="/auth/sign-in?return_to=%2Fdashboard%23dashboard%2Fsteep-ai">
            <div className="text-[12px] flex items-center gap-1 group cursor-pointer text-[#17191c] mb-4">
              Foyer AI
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
            <div className="text-left mb-16 max-w-[480px] md:max-w-none flex flex-col text-[#17191c]">
              <h2
                className="font-serif text-[40px] sm:text-[48px] md:text-[60px] xl:text-7xl leading-[1.3] overflow-visible tracking-[-0.015em] text-[#17191c]"
                aria-label="Unlock grounded concierge"
              >
                Unlock grounded concierge
              </h2>
              <div className="md:max-w-lg max-w-md max-w-[580px] text-lg md:text-xl text-[#17191c]/60 mt-3">
                Foyer AI goes beyond scripted replies to deliver nuanced, cited answers grounded in
                your own policies and catalogs.
              </div>
              <div className="mt-6">
                <a href="/auth/sign-in?return_to=%2Fdashboard%23dashboard%2Fsteep-ai">
                  <button
                    className="group leading-none font-normal focus:outline-none whitespace-nowrap cursor-pointer select-none rounded-full inline-flex items-center justify-center gap-2 transition-colors duration-200 hover:bg-black/10 active:bg-black/15 bg-black/5 text-[#17191c] px-4 md:px-5 h-10 md:h-11 md:text-[18px] text-xs"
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

        {/* Central Visual Showcase with Floating Chat Bubbles */}
        <div className="pb-0 md:pb-10 lg:pb-16 xl:pb-24">
          {/* Mobile Display (< 640px) */}
          <div className="relative sm:hidden pl-6 overflow-clip pb-12">
            <img
              src="/landing-assets/images/ai/hero-medium-long.png"
              alt=""
              className="block rounded-l-xl shadow-xl h-[120vw] object-top-left object-cover"
            />
          </div>

          {/* Tablet Display (640px - 1024px) */}
          <div className="relative sm:px-12 md:px-12 hidden sm:block lg:hidden pb-12 overflow-visible">
            <div className="pointer-events-none absolute inset-0 z-10 hidden sm:block lg:hidden">
              {/* Bubble 1: Mary Finance */}
              <div className="absolute z-10 flex flex-col gap-1.5 left-[3%] md:left-0 top-[9%] w-[300px]">
                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white pl-2.5 pr-3.5 py-2.5 shadow-[0_4px_24px_rgba(0,0,0,0.08)] ring-1 ring-black/5">
                  <div className="relative size-6 shrink-0 overflow-hidden rounded-full bg-[#ececec]">
                    <img
                      src="/landing-assets/images/ai/face-2.jpg"
                      alt=""
                      className="absolute max-w-none w-full h-full object-cover"
                    />
                  </div>
                  <span className="whitespace-nowrap text-sm leading-none">
                    <span className="font-medium text-xs text-[#17191c]">Mary</span>{' '}
                    <span className="font-normal text-xs text-[#17191c]/45">Finance</span>
                  </span>
                </div>
                <div className="rounded-[20px] bg-white px-5 py-4 text-xs leading-snug text-[#17191c] shadow-[0_8px_40px_rgba(0,0,0,0.10)] ring-1 ring-black/5">
                  Are subscriptions growing in line with revenue expectations?
                </div>
              </div>

              {/* Bubble 2: Josephine Marketing */}
              <div className="absolute z-10 flex flex-col gap-1.5 right-[3%] md:right-0 top-[64%] w-[280px]">
                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white pl-2.5 pr-3.5 py-2.5 shadow-[0_4px_24px_rgba(0,0,0,0.08)] ring-1 ring-black/5">
                  <div className="relative size-6 shrink-0 overflow-hidden rounded-full bg-[#ececec]">
                    <img
                      src="/landing-assets/images/ai/face-3.jpg"
                      alt=""
                      className="absolute max-w-none w-full h-full object-cover"
                    />
                  </div>
                  <span className="whitespace-nowrap text-sm leading-none">
                    <span className="font-medium text-xs text-[#17191c]">Josephine</span>{' '}
                    <span className="font-normal text-xs text-[#17191c]/45">Marketing</span>
                  </span>
                </div>
                <div className="rounded-[20px] bg-white px-5 py-4 text-xs leading-snug text-[#17191c] shadow-[0_8px_40px_rgba(0,0,0,0.10)] ring-1 ring-black/5">
                  Which campaigns drive the most Ad Conversions? Should we reallocate budget?
                </div>
              </div>
            </div>

            <img
              src="/landing-assets/images/ai/hero-medium-long.png"
              alt=""
              className="relative z-0 w-auto rounded-2xl shadow-2xl mx-auto"
            />
          </div>

          {/* Desktop Display (>= 1024px) */}
          <div className="relative px-20 max-w-[1360px] mx-auto hidden lg:block pb-16 overflow-visible">
            <div className="pointer-events-none absolute inset-0 z-10 hidden lg:block">
              {/* Bubble 1: Mary Finance (Top Left) */}
              <div className="absolute z-10 flex flex-col gap-1.5 left-[0%] 2xl:left-[2%] top-[19%] w-[300px]">
                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white pl-2.5 pr-3.5 py-2.5 shadow-[0_4px_24px_rgba(0,0,0,0.08)] ring-1 ring-black/5">
                  <div className="relative size-6 shrink-0 overflow-hidden rounded-full bg-[#ececec]">
                    <img
                      src="/landing-assets/images/ai/face-2.jpg"
                      alt=""
                      className="absolute max-w-none w-full h-full object-cover"
                    />
                  </div>
                  <span className="whitespace-nowrap text-sm leading-none">
                    <span className="font-medium text-xs text-[#17191c]">Mary</span>{' '}
                    <span className="font-normal text-xs text-[#17191c]/45">Finance</span>
                  </span>
                </div>
                <div className="rounded-[20px] bg-white px-5 py-4 text-xs leading-snug text-[#17191c] shadow-[0_8px_40px_rgba(0,0,0,0.10)] ring-1 ring-black/5">
                  Are subscriptions growing in line with revenue expectations?
                </div>
              </div>

              {/* Bubble 2: Carl Sales (Bottom Left) */}
              <div className="absolute z-10 flex flex-col gap-1.5 bottom-[4%] left-[0%] 2xl:left-[2%] w-[340px]">
                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white pl-2.5 pr-3.5 py-2.5 shadow-[0_4px_24px_rgba(0,0,0,0.08)] ring-1 ring-black/5">
                  <div className="relative size-6 shrink-0 overflow-hidden rounded-full bg-[#ececec]">
                    <img
                      src="/landing-assets/images/ai/face-1.jpg"
                      alt=""
                      className="absolute max-w-none w-full h-full object-cover"
                    />
                  </div>
                  <span className="whitespace-nowrap text-sm leading-none">
                    <span className="font-medium text-xs text-[#17191c]">Carl</span>{' '}
                    <span className="font-normal text-xs text-[#17191c]/45">Sales</span>
                  </span>
                </div>
                <div className="rounded-[20px] bg-white px-5 py-4 text-xs leading-snug text-[#17191c] shadow-[0_8px_40px_rgba(0,0,0,0.10)] ring-1 ring-black/5">
                  Analyze customer segments to understand what&apos;s performing the best and where we
                  have potential to grow
                </div>
              </div>

              {/* Bubble 3: Josephine Marketing (Right) */}
              <div className="absolute z-10 flex flex-col gap-1.5 right-[2%] 2xl:right-[0%] top-[45%] w-[240px] sm:w-[380px]">
                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white pl-2.5 pr-3.5 py-2.5 shadow-[0_4px_24px_rgba(0,0,0,0.08)] ring-1 ring-black/5">
                  <div className="relative size-6 shrink-0 overflow-hidden rounded-full bg-[#ececec]">
                    <img
                      src="/landing-assets/images/ai/face-3.jpg"
                      alt=""
                      className="absolute max-w-none w-full h-full object-cover"
                    />
                  </div>
                  <span className="whitespace-nowrap text-sm leading-none">
                    <span className="font-medium text-xs text-[#17191c]">Josephine</span>{' '}
                    <span className="font-normal text-xs text-[#17191c]/45">Marketing</span>
                  </span>
                </div>
                <div className="rounded-[20px] bg-white px-5 py-4 text-xs leading-snug text-[#17191c] shadow-[0_8px_40px_rgba(0,0,0,0.10)] ring-1 ring-black/5">
                  Which campaigns drive the most Ad Conversions? Should we reallocate budget?
                </div>
              </div>
            </div>

            <img
              src="/landing-assets/images/ai/hero-medium-long.png"
              alt=""
              className="relative z-0 w-full rounded-[20px] xl:rounded-3xl shadow-2xl max-w-[788px] mx-auto block"
            />
          </div>
        </div>

        {/* 3-Card Capability Row */}
        {/* Mobile snap carousel (md:hidden) */}
        <div className="md:hidden">
          <div className="overflow-visible">
            <div className="flex items-end overflow-x-auto overflow-y-visible pt-4 pb-4 snap-x snap-mandatory scroll-smooth gap-[3%] overscroll-x-contain scrollbar-none px-6">
              {AI_FEATURE_CARDS.map((card, idx) => (
                <div
                  key={`mobile-ai-card-${card.id}`}
                  className="shrink-0 w-[85%] max-w-[400px] snap-start snap-always"
                >
                  <div
                    style={{
                      transform: activeMobileIdx === idx ? 'scale(1)' : 'scale(0.85)',
                      transformOrigin: 'bottom',
                      transition: 'transform 0.1s ease-out',
                    }}
                    className="mb-6 relative"
                  >
                    <img
                      src={card.image}
                      alt={card.title}
                      className="w-full h-auto relative rounded-2xl lg:rounded-3xl shadow-md"
                    />
                  </div>
                  <div className="text-base font-medium mb-1 text-[#17191c]">
                    {card.title}
                  </div>
                  <p className="text-sm min-h-[70px] text-[#17191c]/60">
                    {card.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex gap-2 px-6 mt-4">
              <button
                type="button"
                onClick={handlePrev}
                disabled={activeMobileIdx === 0}
                aria-label="Previous"
                className={`text-[#17191c]/50 bg-black/5 rounded-full inline-flex items-center justify-center size-10 ${
                  activeMobileIdx === 0 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-black/10 cursor-pointer'
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none">
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.4"
                    d="M8.063 1.875 3.936 6l4.126 4.125"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={activeMobileIdx === AI_FEATURE_CARDS.length - 1}
                aria-label="Next"
                className={`text-[#17191c]/50 bg-black/5 rounded-full inline-flex items-center justify-center size-10 ${
                  activeMobileIdx === AI_FEATURE_CARDS.length - 1
                    ? 'opacity-50 cursor-not-allowed'
                    : 'hover:bg-black/10 cursor-pointer'
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none">
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.4"
                    d="M3.938 1.875 8.061 6l-4.124 4.125"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Desktop 3-Card Row (hidden md:flex) */}
        <div className="hidden md:flex flex-row gap-7 lg:gap-10 px-6 md:px-0">
          {AI_FEATURE_CARDS.map((card) => (
            <div key={card.id} className="flex-1">
              <div className="rounded-2xl aspect-square overflow-hidden relative shadow-md">
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover rounded-2xl"
                />
              </div>
              <p className="text-base xl:text-lg text-[#17191c] pt-5 font-medium">
                {card.title}
              </p>
              <p className="text-xs xl:text-base text-[#17191c]/60 mt-1">
                {card.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
