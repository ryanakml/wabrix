import { FoyerSymbol } from '../ui/WordReveal';

export function FooterSection() {
  return (
    <footer className="bg-[#F7F7F8] text-[#17191c]">
      <div className="w-full md:mx-auto md:px-12! lg:px-20! max-w-[1360px] px-6 md:px-0 py-10 xs:py-12 md:py-10 lg:py-20 xl:py-24">
        {/* 5-Column Grid */}
        <div className="md:max-w-[1200px] mx-auto grid grid-cols-2 md:grid-cols-5 gap-8 md:gap-6">
          {/* Column 1: Logo */}
          <div className="mb-4 md:mb-6 hidden md:block">
            <a aria-label="Foyer home" href="#overview" className="inline-flex items-center gap-2.5 text-[#17191c] hover:opacity-80 transition-opacity">
              <FoyerSymbol className="cursor-pointer w-7 h-7 text-[#17191c]" />
              <span className="text-[18px] font-semibold tracking-[-0.015em]">Foyer</span>
            </a>
          </div>

          {/* Column 2: Explore */}
          <div>
            <div className="mb-2.5 sm:mb-3 md:mb-4 font-medium text-xs text-[#17191c]">
              Platform
            </div>
            <div className="space-y-2.5 sm:space-y-3 md:space-y-4 text-sm text-[#17191c]/60">
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="#overview">
                  Overview
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="/auth/sign-in?return_to=%2Fdashboard%23dashboard%2Finbox">
                  Shared Inbox
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="/auth/sign-in?return_to=%2Fdashboard%23dashboard%2Fknowledge">
                  Knowledge RAG
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="/auth/sign-in?return_to=%2Fdashboard%23dashboard%2Fsteep-ai">
                  Bot Studio
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="/auth/sign-in?return_to=%2Fdashboard%23dashboard%2Fgateway">
                  Edge Gateway
                </a>
              </div>
              <div>
                <a
                  className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors inline-flex items-center gap-0.5"
                  target="_blank"
                  rel="noreferrer"
                  href="https://wabrix.nylo.me"
                >
                  <span>Live Sandbox</span>
                  <span className="opacity-50 text-xs">↗</span>
                </a>
              </div>
            </div>
          </div>

          {/* Column 3: Architecture */}
          <div>
            <div className="mb-2.5 sm:mb-3 md:mb-4 font-medium text-xs text-[#17191c]">
              Architecture
            </div>
            <div className="space-y-2.5 sm:space-y-3 md:space-y-4 text-sm text-[#17191c]/60">
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="#semantic">
                  Cloudflare Ingress
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="#semantic">
                  HMAC Verification
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="#semantic">
                  Convex Real-time State
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="#ai">
                  Document Citations
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="#semantic">
                  24h Window Guard
                </a>
              </div>
            </div>
          </div>

          {/* Column 4: Workspace */}
          <div>
            <div className="mb-2.5 sm:mb-3 md:mb-4 font-medium text-xs text-[#17191c]">
              Workspace
            </div>
            <div className="space-y-2.5 sm:space-y-3 md:space-y-4 text-sm text-[#17191c]/60">
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="#product">
                  About Foyer
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="#customers">
                  Customer stories
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="#front">
                  Front preview
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="#intercom">
                  Intercom preview
                </a>
              </div>
            </div>
          </div>

          {/* Column 5: Contact */}
          <div>
            <div className="mb-2.5 sm:mb-3 md:mb-4 font-medium text-xs text-[#17191c]">
              Contact
            </div>
            <div className="space-y-2.5 sm:space-y-3 md:space-y-4 text-sm text-[#17191c]/60">
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="mailto:hello@foyer.app">
                  hello@foyer.app
                </a>
              </div>
              <div>
                <a
                  className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors inline-flex items-center gap-0.5"
                  target="_blank"
                  rel="noreferrer"
                  href="https://wabrix.nylo.me"
                >
                  <span>foyer.app (Live Demo)</span>
                  <span className="opacity-50 text-xs">↗</span>
                </a>
              </div>
              <div>
                <a className="hover:underline underline-offset-4 hover:text-[#17191c] transition-colors" href="/auth/sign-in">
                  Interactive Dashboard
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Metadata Row */}
        <div className="md:max-w-[1200px] mx-auto mt-16 pt-8 border-t border-black/[0.06] flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#17191c]/50">
          <div>© Foyer · AI Customer Front Desk</div>
          <div>foyer.app</div>
          <div>All systems operational</div>
        </div>
      </div>
    </footer>
  );
}
