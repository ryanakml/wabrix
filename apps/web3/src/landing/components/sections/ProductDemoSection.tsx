import { useState, useEffect, useRef } from 'react';
import { useRive, EventType } from '@rive-app/react-canvas';

interface FeatureTab {
  id: string;
  label: string;
  artboard: string;
  duration: number; // in seconds
  description: string;
  fallbackImage: string;
}

const FEATURE_TABS: FeatureTab[] = [
  {
    id: 'AI',
    label: 'AI',
    artboard: 'AI',
    duration: 15,
    description:
      'Ask complex questions and get deep, reliable insights. All powered by governed metrics.',
    fallbackImage: '/landing-assets/images/home/product-explore-medium.png',
  },
  {
    id: 'explore',
    label: 'Explore',
    artboard: 'Explore-line',
    duration: 12,
    description:
      'Jump into metrics and explore visualizations in seconds. Go deeper with seamless AI support.',
    fallbackImage: '/landing-assets/images/home/product-explore-medium.png',
  },
  {
    id: 'reports',
    label: 'Reports',
    artboard: 'Reports',
    duration: 17,
    description:
      'Create or generate any type of content. From dashboards and business reviews to deep-dive analysis.',
    fallbackImage: '/landing-assets/images/product/hero-report.png',
  },
  {
    id: 'drilldown',
    label: 'Drill down',
    artboard: 'Drill-down',
    duration: 13.16,
    description:
      'Click on any metric and dive into the row-level details of your customers, transactions, or products.',
    fallbackImage: '/landing-assets/images/home/product-drill-down.png',
  },
  {
    id: 'targets',
    label: 'Targets',
    artboard: 'Targets',
    duration: 8,
    description:
      'Load target data centrally and have it be available for any metric, anywhere in your workspace.',
    fallbackImage: '/landing-assets/images/home/product-targets.png',
  },
  {
    id: 'maps',
    label: 'Maps',
    artboard: 'Maps',
    duration: 6.14,
    description:
      'Simple, intuitive maps made to be explored by everyone. Just open the map and dive into your metrics instantly.',
    fallbackImage: '/landing-assets/images/home/product-maps.png',
  },
];

function RiveAnimationPlayer({
  artboard,
  onSectionDone,
  fallbackImage,
}: {
  artboard: string;
  onSectionDone: () => void;
  fallbackImage: string;
}) {
  const [loadError, setLoadError] = useState(false);

  const { rive, RiveComponent } = useRive({
    src: '/landing-assets/animations/global-animations.riv',
    artboard: artboard,
    stateMachines: 'sectionMachine',
    autoplay: true,
    onLoadError: () => setLoadError(true),
  });

  useEffect(() => {
    if (!rive) return;
    const handleEvent = (event: any) => {
      if (event?.data?.name === 'EndEvent') {
        onSectionDone();
      }
    };
    rive.on(EventType.RiveEvent, handleEvent);
    return () => rive.off(EventType.RiveEvent, handleEvent);
  }, [rive, onSectionDone]);

  if (loadError) {
    return (
      <img
        src={fallbackImage}
        alt={artboard}
        className="w-full h-full object-contain block"
      />
    );
  }

  return (
    <div className="w-full h-full relative">
      {RiveComponent && (
        <RiveComponent className="w-full h-full object-contain block" />
      )}
    </div>
  );
}

export function ProductDemoSection() {
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const activeTab = FEATURE_TABS[activeTabIdx];
  const timerRef = useRef<number | null>(null);

  // Auto-advance progress timer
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
    setActiveTabIdx((prev) => (prev + 1) % FEATURE_TABS.length);
  };

  return (
    <div
      id="product-demo"
      className="py-12 md:pt-20 relative md:pb-32 flex overflow-hidden"
      style={{ background: '#FAFAFB' }}
    >
      {/* Background Atmospheric Glow */}
      <div className="absolute h-[80%] xl:h-[95%] z-0 pointer-events-none aspect-square -translate-x-1/2 left-1/2 xl:left-[63%] -translate-y-1/2 top-[68%] xl:top-[61%] opacity-80 xl:opacity-100">
        <img
          alt=""
          loading="lazy"
          width={1440}
          height={1440}
          decoding="async"
          className="w-full h-full object-cover object-center"
          src="/landing-assets/images/backgrounds/bg-home-showcase.jpg"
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
      <div className="w-full md:mx-auto md:px-12! lg:px-20! max-w-[1360px] px-0 z-10">
        {/* Section Heading & Link */}
        <div className="px-6 md:px-0">
          <a href="#product">
            <div className="text-[12px] flex items-center gap-1 group cursor-pointer text-[#17191c] mb-4">
              Product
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
                className="font-serif text-[40px] sm:text-[48px] md:text-[60px] xl:text-7xl leading-[1.3] overflow-visible tracking-[-0.015em]"
                aria-label="Engage everyone"
              >
                Engage everyone
              </h2>
              <div className="md:max-w-lg max-w-md max-w-[580px] text-lg md:text-xl text-[#17191c]/60 mt-2">
                AI-powered workflows that unlocks deep analysis and reporting for all users.
              </div>
              <div className="mt-6">
                <a href="#product">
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

        {/* Content Row: Left Vertical Accordion Tabs + Right Rive Stage */}
        <div className="flex flex-col w-full mt-4 px-6 md:px-0">
          <div className="flex flex-col lg:flex-row w-full">
            {/* Left Tabs */}
            <div className="flex flex-col mr-10 2xl:mr-16 justify-center w-full lg:w-[282px] shrink-0 pl-2">
              {FEATURE_TABS.map((tab, idx) => {
                const isActive = activeTabIdx === idx;
                return (
                  <div key={tab.id} className="flex flex-col">
                    <button
                      onClick={() => handleTabClick(idx)}
                      className={`text-left relative py-5 transition-opacity w-full text-[#17191c] cursor-pointer ${
                        isActive
                          ? 'opacity-100'
                          : 'opacity-60 hover:opacity-100'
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
                      {/* Bottom divider with active progress bar */}
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-black/10">
                        <span
                          className="block rounded-full bg-[#17191c] h-[2px] -translate-y-[0.5px] transition-all duration-75"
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

            {/* Right Showcase Box */}
            <div className="flex justify-center mx-auto w-full 2xl:w-[960px] max-w-[1280px] 2xl:shrink-0 mt-8 lg:mt-0">
              <div
                className="flex bg-white overflow-hidden rounded-2xl shadow-xl w-full ring-1 ring-black/5"
                style={{ aspectRatio: '20 / 13' }}
              >
                <div className="w-full min-h-0 relative">
                  <RiveAnimationPlayer
                    key={activeTab.id}
                    artboard={activeTab.artboard}
                    onSectionDone={handleNextTab}
                    fallbackImage={activeTab.fallbackImage}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
