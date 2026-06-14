import { ClosingInvitationSection } from './components/sections/ClosingInvitationSection';
import { ConceptSection } from './components/sections/ConceptSection';
import { DeepAnalysisSection } from './components/sections/DeepAnalysisSection';
import { FooterSection } from './components/sections/FooterSection';
import { HeroSection } from './components/sections/HeroSection';
import { NavbarSection } from './components/sections/NavbarSection';
import { ProductDemoSection } from './components/sections/ProductDemoSection';
import { SocialProofSection } from './components/sections/SocialProofSection';
import { TechnicalFoundationSection } from './components/sections/TechnicalFoundationSection';
import './landing.css';

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-[#17191c]">
      <NavbarSection />

      <main>
        <HeroSection />

        <ConceptSection />

        <ProductDemoSection />

        <SocialProofSection />

        <TechnicalFoundationSection />

        <DeepAnalysisSection />

        <ClosingInvitationSection />
      </main>

      <FooterSection />
    </div>
  );
}
