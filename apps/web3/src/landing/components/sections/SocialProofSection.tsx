import { useState } from 'react';

interface CustomerStory {
  id: string;
  quote: string;
  label: string;
  image: string;
  url: string;
  logo: string;
  logoWidth: number;
  alt: string;
}

const CUSTOMER_STORIES: CustomerStory[] = [
  {
    id: 'voi',
    quote: '“I have never seen operator adoption like this in my career.”',
    label: 'Why Voi switched legacy ticketing to Foyer',
    image: '/landing-assets/images/home/customers-voi.jpg',
    url: 'https://wabrix.nylo.me',
    logo: '/landing-assets/images/customers/logos/voi.svg',
    logoWidth: 70,
    alt: 'voi',
  },
  {
    id: 'juni',
    quote: '“Foyer hits the perfect balance between AI speed and human control.”',
    label: 'From fragmented chats to grounded concierge at Juni',
    image: '/landing-assets/images/home/customers-juni.jpg',
    url: 'https://wabrix.nylo.me',
    logo: '/landing-assets/images/customers/logos/juni.svg',
    logoWidth: 80,
    alt: 'Juni',
  },
  {
    id: 'bounce',
    quote: '“We tested 20 tools before choosing Foyer.”',
    label: 'How Bounce unified AI grounding and live operator handoff',
    image: '/landing-assets/images/home/customers-bounce.jpg',
    url: 'https://wabrix.nylo.me',
    logo: '/landing-assets/images/customers/logos/bounce.svg',
    logoWidth: 105,
    alt: 'Bounce',
  },
  {
    id: 'onceupon',
    quote: '“There’s now one calm place where every customer gets a real answer.”',
    label: 'Once Upon’s journey to document-grounded support',
    image: '/landing-assets/images/home/customers-onceupon.jpg',
    url: 'https://wabrix.nylo.me',
    logo: '/landing-assets/images/customers/logos/onceupon.svg',
    logoWidth: 115,
    alt: 'Onceupon',
  },
];

export function SocialProofSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const currentStory = CUSTOMER_STORIES[activeIndex];

  return (
    <div id="customers" className="bg-[#D3E3FC] text-[#17191c] transition-colors duration-500">
      <div className="w-full md:mx-auto md:px-12! lg:px-20! max-w-[1360px] px-0 relative">
        <div className="py-8 md:py-24 lg:py-40">
          <div className="flex flex-col md:flex-row justify-between gap-x-4 w-full">
            {/* Left Column: Eyebrow, Quote, Actions, Tabs */}
            <div className="flex flex-col md:w-[50%] flex-1 xl:pt-8 md:pr-10 xl:pr-20 justify-between">
              {/* Eyebrow Link */}
              <a className="px-6 md:px-0" href="#customers">
                <div className="text-[12px] flex items-center gap-1 group cursor-pointer text-[#17191c] md:mb-8 mb-4">
                  Customer story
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

              {/* Mobile Portrait Carousel (md:hidden) */}
              <div className="md:hidden">
                <div className="overflow-visible">
                  <div className="flex items-end overflow-x-auto overflow-y-visible pt-4 md:pt-8 pb-4 snap-x snap-mandatory scroll-smooth gap-[3%] overscroll-x-contain scrollbar-none px-6">
                    {CUSTOMER_STORIES.map((story, idx) => (
                      <div
                        key={`mobile-story-${story.id}`}
                        onClick={() => setActiveIndex(idx)}
                        className="shrink-0 w-[85%] max-w-[440px] snap-start snap-always cursor-pointer"
                      >
                        <div
                          style={{
                            transform: activeIndex === idx ? 'scale(1)' : 'scale(0.85)',
                            transformOrigin: 'center bottom',
                            transition: 'transform 0.2s ease-out',
                            backgroundImage: `url("${story.image}")`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center center',
                            backgroundColor: 'rgb(211, 227, 252)',
                            backgroundBlendMode: 'multiply',
                          }}
                          className="w-full aspect-square overflow-hidden rounded-2xl sm:rounded-3xl"
                          aria-label="Customer portrait"
                          role="img"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Story Content Block */}
              <div className="mt-2 px-6 md:px-0 mb-8 md:mb-16">
                <div className="min-h-[200px] md:min-h-[220px] lg:min-h-[240px]">
                  <div className="transition-opacity duration-300 opacity-100">
                    <img
                      src={currentStory.logo}
                      alt="Customer story"
                      style={{ width: `${currentStory.logoWidth}px` }}
                      className="mb-4 md:hidden"
                    />
                    <div className="text-left flex flex-col text-[#17191c]">
                      <h2 className="text-left text-3xl sm:text-4xl md:text-[36px] lg:text-[44px] font-serif leading-[1.25] tracking-[-0.015em] text-[#17191c]">
                        {currentStory.quote}
                      </h2>
                      <div className="text-sm md:text-base lg:text-lg text-[#17191c]/60 mt-3 max-w-[580px]">
                        {currentStory.label}
                      </div>
                    </div>
                  </div>
                </div>

                {/* CTA Action Buttons */}
                <div className="flex items-center gap-3 mt-6">
                  <a href={currentStory.url} target="_blank" rel="noreferrer">
                    <button
                      className="group leading-none font-normal focus:outline-none whitespace-nowrap cursor-pointer select-none rounded-full inline-flex items-center justify-center gap-2 transition-colors duration-200 hover:opacity-90 active:opacity-80 bg-[#17191c] text-white px-4 md:px-5 h-10 md:h-11 text-xs md:text-[18px] mix-blend-multiply"
                      type="button"
                    >
                      <span className="pb-0.5">Read the story</span>
                      <span className="relative overflow-hidden inline-block w-4 font-normal opacity-40 group-hover:opacity-60">
                        <span className="inline-block group-hover:translate-x-1 transition-transform">
                          →
                        </span>
                      </span>
                    </button>
                  </a>
                  <a href="/auth/sign-in?return_to=%2Fdashboard%23dashboard%2Finbox">
                    <button
                      className="group leading-none font-normal focus:outline-none whitespace-nowrap cursor-pointer select-none rounded-full inline-flex items-center justify-center gap-2 transition-colors duration-200 hover:bg-black/5 active:bg-black/15 bg-none text-[#17191c] px-4 md:px-5 h-10 md:h-11 text-xs md:text-[18px]"
                      type="button"
                    >
                      <span className="pb-0.5">Open live inbox</span>
                    </button>
                  </a>
                </div>
              </div>

              {/* Desktop Customer Tabs (hidden md:flex) */}
              <div className="hidden md:flex relative w-full border-t border-black/10 pt-4 lg:scale-100 origin-top-left">
                {/* Active Slider Line Indicator */}
                <div
                  className="absolute top-0 h-[2px] bg-[#17191c] transition-all duration-300 ease-out"
                  style={{
                    left: `${activeIndex * 25}%`,
                    width: '25%',
                    transform: 'translateY(-1px)',
                  }}
                />

                {CUSTOMER_STORIES.map((story, idx) => {
                  const isActive = activeIndex === idx;
                  return (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`flex-1 flex items-center justify-center transition-opacity duration-200 cursor-pointer scale-90 lg:scale-100 ${
                        isActive ? 'opacity-100' : 'opacity-40 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={story.logo}
                        alt={story.alt}
                        style={{ width: `${story.logoWidth}px` }}
                        className="block filter grayscale-0"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Square Portrait Card with Multiply Blend (hidden md:block) */}
            <div className="relative overflow-hidden hidden md:block w-[45%] h-auto max-w-[480px] max-h-[480px] aspect-square rounded-3xl mix-blend-multiply">
              <img
                src={currentStory.image}
                alt={currentStory.alt}
                className="w-full h-full object-cover rounded-3xl transition-transform duration-500 ease-out"
                style={{ transform: 'scale(0.8, 0.8)' }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
