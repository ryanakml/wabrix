import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { SITE_CONTENT } from '../../data/content';
import { EASE } from '../../data/motionTokens';
import { FoyerSymbol } from '../ui/WordReveal';

export function NavbarSection() {
  const { navigation } = SITE_CONTENT;
  const [activeHref, setActiveHref] = useState<string>('');
  const [isOverDark, setIsOverDark] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const darkSection = document.getElementById('semantic');

      if (darkSection) {
        const rect = darkSection.getBoundingClientRect();
        // Header is 64px tall; switch to dark glass when overlapping the #121212 section
        setIsOverDark(rect.top <= 48 && rect.bottom >= 48);
      }

      const sectionIds = ['product', 'customers', 'semantic', 'plans'];
      let current = '';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 240 && rect.bottom >= 180) {
            current = `#${id}`;
            break;
          }
        }
      }
      if (scrollY < 300) {
        current = '';
      }
      setActiveHref(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: EASE.standard }}
      className={`fixed top-0 left-0 right-0 z-50 h-16 px-5 backdrop-blur-[15.6px] border-b transition-colors duration-500 ${
        isOverDark
          ? 'bg-[#222222]/80 border-white/[0.06] text-white'
          : 'bg-white/80 border-black/[0.05] text-[#17191c]'
      }`}
    >
      <div className="max-w-[1200px] h-full mx-auto flex items-center justify-between">
        {/* Left: Symbol + Wordmark */}
        <div className="flex items-center gap-3">
          <a
            href="#overview"
            aria-label={navigation.brandName}
            className="inline-flex items-center gap-2 hover:opacity-85 transition-opacity"
          >
            <FoyerSymbol
              className={`w-[18px] h-[18px] transition-colors ${
                isOverDark ? 'text-white' : 'text-[#17191c]'
              }`}
            />
            <span
              className={`text-[17px] font-semibold tracking-[-0.015em] transition-colors ${
                isOverDark ? 'text-white' : 'text-[#17191c]'
              }`}
            >
              {navigation.brandName}
            </span>
          </a>
          {navigation.statusBadge && (
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 h-5 px-2 rounded-full text-[11px] font-medium transition-colors ${
                isOverDark
                  ? 'bg-white/[0.08] text-white/80'
                  : 'bg-[#17191c]/[0.05] text-[#17191c]/70'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
              {navigation.statusBadge}
            </span>
          )}
        </div>

        {/* Center: 4 Navigation Links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
          {navigation.links.map((item) => {
            const isActive = activeHref === item.href;
            return (
              <a
                key={item.label}
                href={item.href}
                className={`relative text-[14.5px] leading-[21px] font-[430] transition-colors duration-150 ${
                  isOverDark
                    ? isActive
                      ? 'text-white'
                      : 'text-white/75 hover:text-white'
                    : isActive
                      ? 'text-[#17191c]'
                      : 'text-[#17191c]/80 hover:text-[#17191c]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Secondary & Primary Compact Capsule + Mobile Menu Button */}
        <div className="flex items-center gap-4 sm:gap-6">
          <a
            href={navigation.secondaryAction.href}
            className={`hidden sm:inline-flex items-center text-[14.5px] leading-none font-[430] transition-colors duration-150 ${
              isOverDark
                ? 'text-white/80 hover:text-white'
                : 'text-[#17191c] hover:text-[#17191c]/80'
            }`}
          >
            {navigation.secondaryAction.label}
          </a>
          <motion.a
            href={navigation.primaryAction.href}
            {...(navigation.primaryAction.href.startsWith('http')
              ? { target: '_blank', rel: 'noreferrer' }
              : {})}
            whileHover={{ opacity: 0.9, scale: 1.01 }}
            whileTap={{ opacity: 0.8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EASE.standard }}
            className={`inline-flex items-center justify-center h-8 px-4 rounded-full text-[13.5px] leading-none font-[430] transition-colors shadow-2xs ${
              isOverDark
                ? 'bg-white text-[#000000]'
                : 'bg-[#17191c] text-white'
            }`}
          >
            <span>{navigation.primaryAction.label}</span>
          </motion.a>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer ${
              isOverDark
                ? 'hover:bg-white/10 text-white'
                : 'hover:bg-black/5 text-[#17191c]'
            }`}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: EASE.standard }}
            className={`md:hidden absolute top-16 left-0 right-0 border-b px-6 py-5 shadow-lg backdrop-blur-xl ${
              isOverDark
                ? 'bg-[#1a1a1a]/95 border-white/10 text-white'
                : 'bg-white/95 border-black/[0.06] text-[#17191c]'
            }`}
          >
            <nav className="flex flex-col space-y-2">
              {navigation.links.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 rounded-xl text-[15px] font-medium transition-colors ${
                    isOverDark ? 'hover:bg-white/10' : 'hover:bg-black/[0.04]'
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <a
                href={navigation.secondaryAction.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 rounded-xl text-[15px] opacity-80 transition-colors ${
                  isOverDark ? 'hover:bg-white/10' : 'hover:bg-black/[0.04]'
                }`}
              >
                {navigation.secondaryAction.label}
              </a>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
