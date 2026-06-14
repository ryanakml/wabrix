import { useState, useRef } from 'react';
import { motion } from 'motion/react';

interface USPItem {
  id: number;
  title: string;
  description: string;
  image: string;
  activeBg: string;
  activeText: string;
}

const USP_CARDS: USPItem[] = [
  {
    id: 1,
    title: 'Grounded in docs',
    description:
      'No more hallucinated replies. With Foyer, teams ship governed knowledge sources that power every customer answer.',
    image: '/landing-assets/images/home/usp-1.svg',
    activeBg: 'bg-[#FBE1D1]',
    activeText: 'text-[#5D2A1A]',
  },
  {
    id: 2,
    title: 'Powered by AI',
    description:
      'With AI-powered workflows in Foyer, anyone can resolve nuanced questions, transcribe voice notes, and hand off cleanly.',
    image: '/landing-assets/images/home/usp-2.svg',
    activeBg: 'bg-[#D3E3FC]',
    activeText: 'text-[#194168]',
  },
  {
    id: 3,
    title: 'Designed for handoff',
    description:
      'Operators step in with one click. Customers get instant clarity. And your whole team runs a calmer front desk.',
    image: '/landing-assets/images/home/usp-3.svg',
    activeBg: 'bg-[#D8EFDF]',
    activeText: 'text-[#1F4720]',
  },
];

export function ConceptSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleScrollTo = (direction: 'prev' | 'next') => {
    if (!scrollContainerRef.current) return;
    const scrollAmount = 320;
    scrollContainerRef.current.scrollBy({
      left: direction === 'prev' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  return (
    <section id="product" className="w-full bg-white py-16 md:py-24 select-none">
      {/* Section Header */}
      <div className="w-full md:mx-auto md:px-12 lg:px-20 max-w-[1360px] px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center text-center text-[#17191c]"
        >
          <h2 className="font-serif text-[40px] sm:text-[48px] md:text-[60px] xl:text-7xl leading-[1.3] overflow-visible tracking-[-0.015em]">
            A calmer kind of
            <br />
            customer front desk
          </h2>
        </motion.div>
      </div>

      {/* Cards Container */}
      <div className="w-full md:mx-auto md:px-12 lg:px-20 max-w-[1360px] px-0 mt-8 md:mt-20">
        {/* 1. DESKTOP INTERACTIVE HOVER CARDS (md:flex) */}
        <div className="hidden md:flex flex-row gap-6 transition-transform duration-300 ease-out px-6 lg:px-0">
          {USP_CARDS.map((card, idx) => {
            const isActive = activeIndex === idx;
            return (
              <div
                key={card.id}
                onMouseEnter={() => setActiveIndex(idx)}
                className="flex-1 cursor-pointer"
              >
                <div
                  className={`relative aspect-[3/4] transition-all duration-500 ease-out origin-bottom rounded-3xl p-8 flex flex-col justify-between ${
                    isActive
                      ? `${card.activeBg} ${card.activeText} scale-105 z-10 shadow-lg`
                      : 'bg-[#F7F7F8] text-[#4C4C4C] scale-95 opacity-50 z-0'
                  }`}
                >
                  {/* Card Title */}
                  <span
                    className={`text-[24px] lg:text-[26px] tracking-[-0.015rem] font-[450] leading-[1.18em] w-4/5 transition-opacity duration-300 ${
                      isActive ? 'opacity-100' : 'opacity-60'
                    }`}
                  >
                    {card.title}
                  </span>

                  {/* SVG Illustration */}
                  <div
                    className={`flex items-center justify-center my-auto transition-all duration-500 ease-out ${
                      isActive ? 'scale-100 opacity-100' : 'scale-90 opacity-60'
                    }`}
                  >
                    <img
                      src={card.image}
                      alt={card.title}
                      className="w-[75%] h-auto max-h-[190px] object-contain block pointer-events-none"
                    />
                  </div>

                  {/* Card Description */}
                  <p
                    className={`text-sm lg:text-base leading-snug transition-opacity duration-300 ${
                      isActive ? 'opacity-100' : 'opacity-60'
                    }`}
                  >
                    {card.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* 2. MOBILE HORIZONTAL SNAP CAROUSEL (< md) */}
        <div className="md:hidden">
          <div className="overflow-visible">
            <div
              ref={scrollContainerRef}
              className="flex items-end overflow-x-auto overflow-y-visible pt-4 pb-4 snap-x snap-mandatory scroll-smooth gap-5 px-6 scrollbar-none"
            >
              {USP_CARDS.map((card, idx) => (
                <div
                  key={card.id}
                  onClick={() => setActiveIndex(idx)}
                  className="shrink-0 w-[88%] max-w-[380px] snap-center snap-always"
                >
                  <div
                    className={`rounded-3xl h-[480px] p-7 flex flex-col justify-between transition-all duration-500 ease-out ${
                      activeIndex === idx
                        ? `${card.activeBg} ${card.activeText}`
                        : 'bg-[#F7F7F8] text-[#4C4C4C]'
                    }`}
                  >
                    <span className="text-xl sm:text-2xl font-[450] leading-tight">
                      {card.title}
                    </span>

                    <div className="flex items-center justify-center my-4">
                      <img
                        src={card.image}
                        alt={card.title}
                        className="w-[75%] h-auto max-h-[180px] object-contain"
                      />
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed">
                      {card.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Carousel Navigation Buttons */}
            <div className="flex gap-2 justify-center mt-6">
              <button
                type="button"
                onClick={() => handleScrollTo('prev')}
                aria-label="Previous"
                className="w-10 h-10 rounded-full bg-black/[0.05] hover:bg-black/[0.08] active:bg-black/[0.12] flex items-center justify-center text-[#17191c] transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  fill="none"
                >
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                    d="M8.5 2.5 3.5 7.5l5 5"
                  />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => handleScrollTo('next')}
                aria-label="Next"
                className="w-10 h-10 rounded-full bg-black/[0.05] hover:bg-black/[0.08] active:bg-black/[0.12] flex items-center justify-center text-[#17191c] transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  fill="none"
                >
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                    d="M5.5 2.5 10.5 7.5l-5 5"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
