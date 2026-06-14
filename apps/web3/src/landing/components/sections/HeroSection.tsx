import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONTENT } from '../../data/content';

gsap.registerPlugin(ScrollTrigger);

const isSafari =
  typeof navigator !== 'undefined' &&
  /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

const BLOCK_SHADOW =
  '0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.05)';

// Exact coordinate mathematical functions directly reverse-engineered from Steep production
const getHeroCopyPos = (ea: number) => ({ opacity: 1, y: -90 + ea });
const getPinkPos = (ea: number) => ({ x: 1100, y: -560 + ea });
const getBluePos = (ea: number) => ({ x: -480, y: -750 + ea });
const getGrayPos = (ea: number) => ({ x: -20, y: -280 + ea });
const getAskPos = (ea: number) => ({ opacity: 1, x: 660, y: -190 + ea, width: 400 });
const getCursorLeftPos = (ea: number) => {
  const t = getGrayPos(ea);
  return { x: t.x - 50, y: t.y + 70 };
};
const getCursorRightPos = (ea: number) => {
  const t = getAskPos(ea);
  return { scale: 0.9, x: t.x + 120, y: t.y + 40 };
};

const BANNER_INIT = { autoAlpha: 1, y: 0 };
const BANNER_END = { autoAlpha: 0, y: -40, duration: 0.3 };
const HERO_COPY_END = { opacity: 0, scale: 0.5, y: -300, duration: 0.5 };
const APP_WINDOW_INIT = { scale: 0.8, y: 800, opacity: 0 };
const APP_WINDOW_END = { scale: 1, y: 200, opacity: 1 };
const CAROUSEL_INIT = { y: 800 };
const CAROUSEL_END = { y: 280 };
const PINK_END = { x: 860, y: APP_WINDOW_END.y - 600 };
const BLUE_END = { x: 247, y: APP_WINDOW_END.y - 600 };
const GRAY_END = { x: 247, y: APP_WINDOW_END.y - 354 };
const ASK_END = { x: 248, y: APP_WINDOW_END.y - 740, width: 600 };
const CURSOR_LEFT_END = { x: GRAY_END.x - 30, y: GRAY_END.y + 60 };
const CURSOR_RIGHT_END = { x: ASK_END.x + 480, y: ASK_END.y + 60 };
const BG_INIT = { y: 0 };
const BG_END = { y: -130 };
const HOME_CONTENT_INIT = { opacity: 0, top: 28, left: 300, y: 200 };
const HOME_CONTENT_END = { opacity: 1, y: 84 };

const CUSTOMER_LOGOS = [
  { src: '/landing-assets/images/customers/logos/voi.svg', alt: 'Voi' },
  { src: '/landing-assets/images/customers/logos/framer.svg', alt: 'Framer' },
  { src: '/landing-assets/images/customers/logos/veo.svg', alt: 'Veo' },
  { src: '/landing-assets/images/customers/logos/geoguessr.svg', alt: 'GeoGuessr' },
  { src: '/landing-assets/images/customers/logos/monta.svg', alt: 'Monta' },
  { src: '/landing-assets/images/customers/logos/bounce.svg', alt: 'Bounce' },
  { src: '/landing-assets/images/customers/logos/wunderflats.svg', alt: 'Wunderflats' },
  { src: '/landing-assets/images/customers/logos/hairburst.svg', alt: 'Hairburst' },
  { src: '/landing-assets/images/customers/logos/alloy.svg', alt: 'Alloy' },
  { src: '/landing-assets/images/customers/logos/lumiq.svg', alt: 'LumiQ' },
  { src: '/landing-assets/images/customers/logos/juni.svg', alt: 'Juni' },
  { src: '/landing-assets/images/customers/logos/instabox.svg', alt: 'Instabox' },
  { src: '/landing-assets/images/customers/logos/cabonline.svg', alt: 'Cabonline' },
  { src: '/landing-assets/images/customers/logos/onceupon.svg', alt: 'Onceupon' },
  { src: '/landing-assets/images/customers/logos/budbee.svg', alt: 'Budbee' },
  { src: '/landing-assets/images/customers/logos/goals.svg', alt: 'Goals' },
  { src: '/landing-assets/images/customers/logos/philadelphia.svg', alt: 'Philadelphia Inquirer' },
];

function useWindowDimensions() {
  const [dimensions, setDimensions] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
    hasMeasured: false,
  });

  useEffect(() => {
    const handleResize = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
        hasMeasured: true,
      });
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const { width, height } = dimensions;
  const s =
    width === 0 || width >= 1360
      ? 1
      : Math.max((width - 160) / 1200, 0.5);
  const a = Math.max(0, Math.min(1, (height - 800) / 400));

  return {
    scaleFactor: s,
    width,
    height,
    containerHeight: 1480 * s,
    yOffset: 200 * a,
    hasMeasured: dimensions.hasMeasured,
  };
}

export function HeroSection() {
  const { hero } = SITE_CONTENT;
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pinkRef = useRef<HTMLDivElement>(null);
  const blueRef = useRef<HTMLDivElement>(null);
  const grayRef = useRef<HTMLDivElement>(null);
  const appWindowRef = useRef<HTMLDivElement>(null);
  const askRef = useRef<HTMLDivElement>(null);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const cursorLeftRef = useRef<HTMLDivElement>(null);
  const cursorRightRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const contentStartRef = useRef<HTMLDivElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);

  const { scaleFactor, width, containerHeight, yOffset } =
    useWindowDimensions();
  const [isMounted, setIsMounted] = useState(false);

  useLayoutEffect(() => {
    if (
      width < 1024 ||
      !containerRef.current ||
      !stageRef.current ||
      !pinkRef.current ||
      !blueRef.current ||
      !grayRef.current ||
      !cursorLeftRef.current ||
      !cursorRightRef.current ||
      !askRef.current ||
      !heroCopyRef.current ||
      !appWindowRef.current ||
      !bgRef.current ||
      !carouselRef.current ||
      !contentRef.current ||
      !contentStartRef.current ||
      !bannerRef.current
    ) {
      return;
    }

    gsap.set(containerRef.current, { height: containerHeight });
    gsap.set(stageRef.current, {
      x: '-50%',
      y: '0%',
      scale: scaleFactor,
      transformOrigin: 'top center',
    });

    const ctx = gsap.context(() => {
      if (isSafari) gsap.defaults({ force3D: true });

      const heroCopyInit = getHeroCopyPos(yOffset);
      const pinkInit = getPinkPos(yOffset);
      const blueInit = getBluePos(yOffset);
      const grayInit = getGrayPos(yOffset);
      const askInit = getAskPos(yOffset);
      const cursorLeftInit = getCursorLeftPos(yOffset);
      const cursorRightInit = getCursorRightPos(yOffset);

      gsap.set(appWindowRef.current, APP_WINDOW_INIT);
      gsap.set(pinkRef.current, pinkInit);
      gsap.set(blueRef.current, blueInit);
      gsap.set(grayRef.current, grayInit);
      gsap.set(cursorLeftRef.current, cursorLeftInit);
      gsap.set(cursorRightRef.current, cursorRightInit);
      gsap.set(askRef.current, askInit);
      gsap.set(heroCopyRef.current, heroCopyInit);
      gsap.set(carouselRef.current, CAROUSEL_INIT);
      gsap.set(bgRef.current, BG_INIT);
      gsap.set(contentRef.current, HOME_CONTENT_INIT);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          pin: true,
          scrub: isSafari ? 0.6 : 0.8,
          end: () => `+=${1.2 * containerHeight}`,
          anticipatePin: isSafari ? 0.5 : 0,
          invalidateOnRefresh: true,
          refreshPriority: 1,
        },
      });

      tl.fromTo(heroCopyRef.current, heroCopyInit, HERO_COPY_END, 0);
      tl.fromTo(
        pinkRef.current,
        { ...pinkInit, '--shadow-opacity': 1 },
        { ...PINK_END, '--shadow-opacity': 0 },
        0
      );
      tl.fromTo(
        blueRef.current,
        { ...blueInit, '--shadow-opacity': 1 },
        { ...BLUE_END, '--shadow-opacity': 0 },
        0
      );
      tl.fromTo(cursorLeftRef.current, cursorLeftInit, CURSOR_LEFT_END, 0);
      tl.fromTo(cursorRightRef.current, cursorRightInit, CURSOR_RIGHT_END, 0);
      tl.fromTo(
        grayRef.current,
        { ...grayInit, '--shadow-opacity': 1 },
        { ...GRAY_END, '--shadow-opacity': 0 },
        0
      );
      tl.fromTo(
        askRef.current,
        { ...askInit, '--shadow-opacity': 1 },
        { ...ASK_END, '--shadow-opacity': 1 },
        0
      );
      tl.fromTo(bannerRef.current, BANNER_INIT, BANNER_END, 0);
      tl.fromTo('.ai-button-text', { opacity: 1 }, { opacity: 0 }, 0);
      tl.fromTo(appWindowRef.current, APP_WINDOW_INIT, APP_WINDOW_END, 0);
      tl.fromTo(carouselRef.current, CAROUSEL_INIT, CAROUSEL_END, 0);
      tl.fromTo(bgRef.current, BG_INIT, BG_END, 0);

      tl.to(
        '.ai-button-text-typed',
        { width: 'auto', duration: 0.4, ease: 'none', y: -6 },
        0.2
      );
      tl.to(
        askRef.current,
        { x: 594, width: 486, '--shadow-opacity': 0, duration: 0.5, y: '-=80' },
        0.7
      );
      tl.to(
        '.ai-button-container',
        { backgroundColor: '#F3F3F5', height: 45, duration: 0.5 },
        0.7
      );
      tl.to('.ai-button-icons', { opacity: 0, duration: 0.2 }, 0.6);
      tl.to(cursorRightRef.current, { opacity: 0, duration: 0.3 }, 0.6);
      tl.to(cursorLeftRef.current, { opacity: 0, duration: 0.3 }, 0.6);
      tl.to(pinkRef.current, { opacity: 0, duration: 0.3 }, 0.7);
      tl.to(blueRef.current, { opacity: 0, duration: 0.3 }, 0.7);
      tl.to(grayRef.current, { opacity: 0, duration: 0.3 }, 0.7);
      tl.to(contentStartRef.current, { opacity: 0, duration: 0.3 }, 0.6);
      tl.to(contentRef.current, HOME_CONTENT_END, 0.7);
    }, containerRef);

    setIsMounted(true);

    return () => {
      ctx.revert();
      setIsMounted(false);
    };
  }, [scaleFactor, width, containerHeight, yOffset]);

  return (
    <section id="overview" className="relative w-full bg-white select-none">
      {/* 1. DESKTOP VIEWPORT (≥ 1024px) - LITERALLY IDENTICAL TO STEEP PRODUCTION */}
      <div className="hidden lg:block">
        <div
          ref={containerRef}
          className="bg-gradient-to-b from-[#F7F7F8] to-white relative w-full overflow-hidden"
          style={{ height: containerHeight || 1282 }}
        >
          {/* Atmospheric Background Image */}
          <div
            ref={bgRef}
            className="absolute inset-0 w-full max-h-[1440px] transform-gpu pointer-events-none"
          >
            <img
              src="/landing-assets/images/backgrounds/bg-home.jpg"
              alt=""
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          </div>

          {/* Authentic SVG Noise Overlay */}
          <div
            className="absolute inset-0 pointer-events-none z-0 h-full"
            style={{
              backgroundImage:
                'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.91\' numOctaves=\'2\' seed=\'10\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix type=\'saturate\' values=\'0\'/%3E%3CfeComponentTransfer%3E%3CfeFuncA type=\'discrete\' tableValues=\'0 1\'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\'/%3E%3C/svg%3E")',
              backgroundSize: '180px 180px',
              mixBlendMode: 'overlay',
              opacity: 0.6,
            }}
          />

          {/* Banner Announcement */}
          <div
            ref={bannerRef}
            className="absolute top-[103px] inset-x-0 z-20 flex justify-center transform-gpu"
          >
            <a
              href="#changelog"
              className="group inline-flex items-center gap-2.5 rounded-full border border-black/[0.04] bg-black/[0.04] px-4 py-[9px] text-[15px] whitespace-nowrap font-normal leading-[21px] text-[#17191c] tabular-nums transition-colors hover:bg-black/[0.07]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                fill="none"
                className="size-[18px] shrink-0"
              >
                <path
                  fill="currentColor"
                  fillRule="evenodd"
                  d="M9 1.14q.435.001.843.053a4.3 4.3 0 0 0-.617 1.413A6 6 0 0 0 9 2.603c-1.314 0-2.278.44-2.978 1.218-.72.801-1.22 2.03-1.441 3.701l-.633 4.853h10.117l-.585-4.396c.505-.001.99-.09 1.442-.25l.618 4.646h.849a.731.731 0 0 1 0 1.462h-4.076c-.309 1.642-1.619 2.957-3.304 2.957-1.686 0-2.996-1.315-3.304-2.957H1.611a.732.732 0 0 1 0-1.462h.864l.656-5.044c.243-1.84.816-3.389 1.803-4.487C5.94 1.723 7.318 1.14 9 1.14M7.089 13.838c.276.968 1.074 1.607 1.92 1.607s1.645-.639 1.92-1.607z"
                  clipRule="evenodd"
                />
                <path
                  fill="#EB8080"
                  d="M16.277 3.621a2.813 2.813 0 1 1-5.625 0 2.813 2.813 0 0 1 5.625 0"
                />
              </svg>
              <span className="pb-px">{hero.announcement.label}</span>
              <span className="relative flex shrink-0 overflow-hidden opacity-50">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  fill="none"
                  className="size-4"
                >
                  <path
                    fill="currentColor"
                    fillRule="evenodd"
                    d="M8.005 2.005a.7.7 0 0 1 .99 0l5.5 5.5a.7.7 0 0 1 0 .99l-5.5 5.5a.7.7 0 1 1-.99-.99L12.31 8.7H1.5a.7.7 0 1 1 0-1.4h10.81L8.005 2.995a.7.7 0 0 1 0-.99"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
            </a>
          </div>

          {/* 1200px Unified Coordinate Stage Container */}
          <div
            ref={stageRef}
            className="absolute left-1/2 top-0 transform-gpu"
            style={{
              visibility: isMounted ? 'visible' : 'hidden',
              width: 1200,
              height: 880,
            }}
          >
            {/* HERO COPY (m): Title, Subtitle, CTAs */}
            <div
              ref={heroCopyRef}
              className="top-[35%] absolute left-0 w-[1200px] z-10 flex flex-col items-center justify-center text-center transform-gpu"
            >
              <h1 className="text-center font-serif text-[100px] leading-[1.05] tracking-tight text-[#17191c] overflow-visible">
                For companies <br /> that run on trust
              </h1>
              <p className="text-center text-[#17191c]/60 leading-normal text-lg md:text-xl max-w-[780px] mt-4">
                Foyer is an AI concierge &amp; shared workspace that brings grounded answers into everyday conversations,
                <br className="hidden sm:inline" /> so every team knows what’s happening and can act on it.
              </p>
              <div className="mt-6 flex items-center justify-center gap-x-2">
                <a
                  href="/auth/sign-in"
                  className="group leading-none focus:outline-none whitespace-nowrap cursor-pointer select-none rounded-full inline-flex items-center justify-center gap-2 transition-colors duration-200 hover:opacity-90 active:opacity-80 bg-[#17191c] text-white px-5 h-11 text-[18px]"
                >
                  <span className="pb-0.5">{hero.primaryCta}</span>
                </a>
                <a
                  href="/?preview=demo#dashboard/overview"
                  target="_blank"
                  rel="noreferrer"
                  className="group leading-none focus:outline-none whitespace-nowrap cursor-pointer select-none rounded-full inline-flex items-center justify-center gap-2 transition-colors duration-200 hover:bg-black/5 active:bg-black/15 bg-none text-[#17191c] px-5 h-11 text-[18px]"
                >
                  <span className="pb-0.5">{hero.secondaryCta}</span>
                </a>
              </div>
            </div>

            {/* CLEAN DESKTOP SHELL (c) */}
            <div
              ref={appWindowRef}
              className="w-[1200px] transform-gpu relative overflow-hidden rounded-3xl shadow-xl"
            >
              <img
                src="/landing-assets/images/home-site-25/hero-desktop-clean.png"
                alt="Foyer Workspace Desktop"
                width={1200}
                height={880}
                className="w-full h-auto block"
              />
              <div
                ref={contentStartRef}
                className="absolute top-22 left-62 transform-gpu"
              >
                <img
                  src="/landing-assets/images/home-site-25/home-content-start.png"
                  alt=""
                  width={906}
                  height={790}
                />
              </div>
              <div ref={contentRef} className="absolute transform-gpu">
                <img
                  src="/landing-assets/images/home-site-25/home-content.png"
                  alt=""
                  width={800}
                  height={790}
                />
              </div>
            </div>

            {/* CARD 1: REGISTRATIONS (o - Pink Block) */}
            <div
              ref={pinkRef}
              className="absolute transform-gpu before:absolute before:inset-0 before:rounded-xl before:shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.05)] select-none"
              style={{
                boxShadow: BLOCK_SHADOW,
                borderRadius: '12px',
              }}
            >
              <img
                src="/landing-assets/images/home/hero-pink-block.svg"
                alt="Registrations"
                width={294}
                height={235}
                className="rounded-xl relative block pointer-events-none"
              />
            </div>

            {/* CARD 2: REGION (n - Blue Block) */}
            <div
              ref={blueRef}
              className="absolute transform-gpu before:absolute before:inset-0 before:rounded-xl before:shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.05)] select-none"
              style={{
                boxShadow: BLOCK_SHADOW,
                borderRadius: '12px',
              }}
            >
              <img
                src="/landing-assets/images/home/hero-blue-block.svg"
                alt="Region"
                width={600}
                height={235}
                className="rounded-xl relative block pointer-events-none"
              />
            </div>

            {/* CARD 3: ACTIVATION (l - Gray Block) */}
            <div
              ref={grayRef}
              className="absolute transform-gpu before:absolute before:inset-0 before:rounded-xl before:shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.05)] select-none"
              style={{
                boxShadow: BLOCK_SHADOW,
                borderRadius: '12px',
              }}
            >
              <img
                src="/landing-assets/images/home/hero-gray-block.svg"
                alt="Activation"
                width={294}
                height={200}
                className="rounded-xl relative block pointer-events-none"
              />
            </div>

            {/* CURSOR LEFT: JB (p) */}
            <div
              ref={cursorLeftRef}
              className="absolute transform-gpu select-none pointer-events-none z-30"
            >
              <img
                src="/landing-assets/images/home/hero-cursor-left.svg"
                alt="JB Cursor"
                width={61}
                height={67}
                className="block"
              />
            </div>

            {/* PROMPT CONTAINER: Ask anything... (u) */}
            <div
              ref={askRef}
              className="absolute transform-gpu before:absolute before:inset-0 before:rounded-2xl before:shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.05)]"
              style={{
                boxShadow: BLOCK_SHADOW,
                borderRadius: '20px',
              }}
            >
              <div className="ai-button-container relative bg-white rounded-[20px] overflow-hidden flex w-full h-[100px] flex-col justify-between pr-3 pl-5 pt-4 pb-3">
                <div className="relative">
                  <span className="ai-button-text text-[#777b86] text-[15px] font-normal leading-normal">
                    Ask anything...
                  </span>
                  <span className="ai-button-text-typed absolute left-0 top-0 text-[#17191c] text-[15px] font-normal leading-normal whitespace-nowrap overflow-hidden w-0">
                    What’s the impact on subscriptions from the big launch this month?
                  </span>
                </div>
                <div className="ai-button-icons flex justify-between items-center">
                  <div className="flex items-center gap-2 text-[#17191c]">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="none"
                    >
                      <path
                        fill="currentColor"
                        d="M9.407 8.276q.14-.672.156-.914.035-.259.035-.396 0-.57-.347-1-.348-.432-1.008-.432-.642 0-1.146.414-.487.414-.764 1.104a3.9 3.9 0 0 0-.278 1.5q0 .793.382 1.258.381.466 1.077.466.712 0 1.216-.552.503-.552.677-1.448m2.188 2.052q.522 0 .99-.38.47-.397.765-1.155.313-.758.313-1.862 0-1.466-.678-2.517a4.3 4.3 0 0 0-1.841-1.638q-1.164-.57-2.675-.57-1.268 0-2.38.466t-1.945 1.31a6.1 6.1 0 0 0-1.285 1.949 6.2 6.2 0 0 0-.47 2.431q0 1.69.747 2.914a5 5 0 0 0 2.067 1.845q1.32.638 2.988.638 1.18 0 2.171-.276a6.6 6.6 0 0 0 1.894-.88l.642 1.035a6.6 6.6 0 0 1-2.206 1.034A9.4 9.4 0 0 1 8.208 15a8.8 8.8 0 0 1-2.83-.448 6.8 6.8 0 0 1-2.294-1.31 6.04 6.04 0 0 1-1.546-2.087Q1 9.915 1 8.345q0-1.534.556-2.862a7.2 7.2 0 0 1 1.598-2.328A7.4 7.4 0 0 1 5.55 1.57 7.7 7.7 0 0 1 8.52 1q1.355 0 2.519.414a6.2 6.2 0 0 1 2.067 1.19 5.1 5.1 0 0 1 1.39 1.844Q15 5.518 15 6.845q0 1.535-.521 2.569-.52 1.035-1.338 1.552-.816.516-1.702.517-.799 0-1.285-.31a1.63 1.63 0 0 1-.678-.845q-.346.569-.972.896-.626.31-1.338.31-.765 0-1.372-.344a2.42 2.42 0 0 1-.955-1q-.348-.673-.348-1.604 0-1.155.452-2.12.469-.984 1.268-1.57a2.87 2.87 0 0 1 1.772-.603q.833 0 1.337.38.521.378.695.844l.226-1.086h1.407l-.851 4.638q-.123.69.104.983.226.276.694.276"
                      />
                    </svg>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      fill="none"
                    >
                      <path
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.2"
                        d="M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12Zm0-8.5v3l2 1"
                      />
                    </svg>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      fill="none"
                    >
                      <path
                        fill="currentColor"
                        fillRule="evenodd"
                        d="M7.47 2.47a.75.75 0 0 1 1.06 0l4 4a.75.75 0 1 1-1.06 1.06L8.75 4.81v6.44a.75.75 0 0 1-1.5 0V4.81L4.53 7.53a.75.75 0 0 1-1.06-1.06l4-4Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* CURSOR RIGHT: AF (f) */}
            <div
              ref={cursorRightRef}
              className="absolute transform-gpu select-none pointer-events-none z-30"
            >
              <img
                src="/landing-assets/images/home/hero-cursor-right.svg"
                alt="AF Cursor"
                width={60}
                height={76}
                className="block"
              />
            </div>

            {/* CUSTOMER LOGOS CAROUSEL (y) */}
            <div
              ref={carouselRef}
              className="absolute transform-gpu z-40 w-[110%] left-[-5%]"
            >
              <div className="w-full">
                <div className="md:w-full py-6 flex flex-col mx-auto gap-5 md:gap-6 justify-center items-center">
                  <div className="text-[13.5px] font-normal text-[#17191c]/50">
                    Trusted by teams at
                  </div>
                  <div className="w-full relative overflow-hidden">
                    {/* Gradient edge masks */}
                    <div className="absolute left-0 top-0 bottom-0 w-[18%] bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
                    <div className="absolute right-0 top-0 bottom-0 w-[18%] bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

                    {/* Infinite looping track from right to left */}
                    <div className="flex flex-row animate-carousel" style={{ width: 'fit-content' }}>
                      <div className="flex flex-row gap-8 md:gap-16 items-center shrink-0 pr-8 md:pr-16">
                        {CUSTOMER_LOGOS.map((logo, idx) => (
                          <div
                            key={`logo-1-${logo.alt}-${idx}`}
                            className="shrink-0 flex items-center justify-center"
                          >
                            <img
                              src={logo.src}
                              alt={logo.alt}
                              className="h-8 md:h-10 w-auto max-w-full object-contain filter grayscale opacity-75 hover:grayscale-0 hover:opacity-100 transition-all"
                            />
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-row gap-8 md:gap-16 items-center shrink-0 pr-8 md:pr-16">
                        {CUSTOMER_LOGOS.map((logo, idx) => (
                          <div
                            key={`logo-2-${logo.alt}-${idx}`}
                            className="shrink-0 flex items-center justify-center"
                          >
                            <img
                              src={logo.src}
                              alt={logo.alt}
                              className="h-8 md:h-10 w-auto max-w-full object-contain filter grayscale opacity-75 hover:grayscale-0 hover:opacity-100 transition-all"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. MOBILE VIEWPORT (< 1024px) */}
      <div className="block lg:hidden z-10 flex justify-center pt-[22%] md:pt-[15%] relative bg-white overflow-hidden pb-16">
        <div className="absolute inset-x-0 top-0 h-[70%] sm:h-full">
          <img
            src="/landing-assets/images/backgrounds/bg-home-square.jpg"
            alt=""
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-white to-transparent" />
        </div>

        <div className="text-center w-full flex flex-col items-center h-full relative z-10 px-6">
          {/* Banner pill */}
          <div className="relative mb-8">
            <a
              href="#changelog"
              className="group inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-black/[0.04] px-4 py-2 text-[14px] text-[#17191c]"
            >
              <span>{hero.announcement.label}</span>
              <span>→</span>
            </a>
          </div>

          <h1 className="text-center text-[44px] xs:text-[54px] sm:text-[64px] font-serif leading-[1.1] tracking-tight text-[#17191c]">
            For companies <br /> that run on trust
          </h1>

          <p className="text-center text-base sm:text-lg text-[#17191c]/60 max-w-[500px] mt-4 leading-normal">
            {hero.subheadline}
          </p>

          <div className="flex items-center justify-center gap-x-2 mt-6">
            <a
              href="/auth/sign-in"
              className="rounded-full bg-[#17191c] text-white px-5 h-11 inline-flex items-center justify-center text-[16px] font-medium"
            >
              {hero.primaryCta}
            </a>
            <a
              href="/?preview=demo#dashboard/overview"
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-transparent text-[#17191c] px-5 h-11 inline-flex items-center justify-center text-[16px]"
            >
              {hero.secondaryCta}
            </a>
          </div>

          {/* Mobile Preview Display */}
          <div className="relative mt-10 w-full overflow-x-clip overflow-y-visible sm:hidden">
            <img
              src="/landing-assets/images/home-site-25/hero-medium.png"
              alt="Hero Section"
              width={2400}
              height={1760}
              className="w-[160%] max-w-none h-auto ml-[10%] drop-shadow-xl"
            />
            <img
              src="/landing-assets/images/home-site-25/hero-mobile.png"
              alt="Hero Section mobile"
              width={786}
              height={1704}
              className="absolute top-[23%] left-[6%] w-[46%] h-auto drop-shadow-2xl"
            />
          </div>
          <div className="relative w-[96%] overflow-hidden hidden sm:block p-8 md:p-20">
            <img
              src="/landing-assets/images/home-site-25/hero-medium.png"
              alt="Hero Section small"
              width={2400}
              height={1760}
              className="w-full h-auto drop-shadow-xl"
            />
            <img
              src="/landing-assets/images/home-site-25/hero-mobile.png"
              alt="Hero Section mobile"
              width={786}
              height={1704}
              className="absolute top-[36%] left-[16%] w-[22%] h-auto drop-shadow-xl"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
