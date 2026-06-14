export function ClosingInvitationSection() {
  return (
    <div className="w-full md:mx-auto md:px-12! lg:px-20! max-w-[1360px] px-6 md:px-0 pb-32 md:pb-40 pt-8 md:pt-16 lg:pt-32 lg:pb-50">
      <div className="flex justify-center flex-col lg:flex-row-reverse items-center lg:gap-16">
        {/* Right Graphic: Threshold Door Video */}
        <div className="w-[240px] sm:w-[360px] mx-auto mb-6 lg:mb-0 -scale-x-100 shrink-0">
          <video
            aria-hidden="true"
            className="w-full h-auto object-cover"
            id="door"
            poster="/landing-assets/images/model/get-started-light-fallback.png"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            style={{ clipPath: 'fill-box', borderRadius: '0.01px' }}
          >
            <source src="/landing-assets/videos/door.mp4" type="video/mp4" />
          </video>
        </div>

        {/* Left Copy: Heading, Subtitle, CTAs */}
        <div className="flex flex-col items-center lg:items-start justify-center">
          <div className="flex flex-col text-left text-[#17191c]">
            <h2
              className="text-center lg:text-left text-[36px] sm:text-[42px] md:text-[50px] xl:text-[64px] text-[#17191c] font-serif leading-[1.3] overflow-visible tracking-[-0.015em]"
              aria-label="Get started for free"
            >
              Get started for free
            </h2>
            <div className="text-center lg:text-left text-base md:text-lg max-w-[480px] text-[#17191c]/60 mt-3 leading-normal">
              Step into Foyer. Explore the interactive shared inbox right here or open the live production sandbox.
            </div>
          </div>

          <div className="flex items-center justify-center gap-x-4 mt-8 md:mt-6">
            <a href="/auth/sign-in">
              <button
                className="group leading-none font-normal focus:outline-none whitespace-nowrap cursor-pointer select-none rounded-full inline-flex items-center justify-center gap-2 transition-colors duration-200 hover:opacity-90 active:opacity-80 bg-[#17191c] text-white px-5 h-11 text-[16px] md:text-[18px]"
                type="button"
              >
                <span className="pb-0.5">Open workspace</span>
              </button>
            </a>
            <a
              href="/?preview=demo#dashboard/overview"
              target="_blank"
              rel="noreferrer"
            >
              <button
                className="group leading-none font-normal focus:outline-none whitespace-nowrap cursor-pointer select-none rounded-full inline-flex items-center justify-center gap-2 transition-colors duration-200 hover:bg-black/5 active:bg-black/15 bg-none text-[#17191c] px-5 h-11 text-[16px] md:text-[18px]"
                type="button"
              >
                <span className="pb-0.5">Live demo</span>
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
  );
}
